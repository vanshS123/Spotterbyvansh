"""
HOS Engine — FMCSA 49 CFR Part 395
Property-carrying CMV, 70 hr / 8-day cycle.

Architecture:
  - HOSState dataclass (from PODyokira) — clean state machine with helper methods
  - Real Nominatim geocoding + OSRM routing (from aneessiddique) — actual road distances
  - Daily log builder (from PODyokira) — clips to day boundaries, fills gaps, gives
    start_hour/end_hour floats that the frontend canvas renderer needs directly

Rules enforced (49 CFR §395.3):
  • 11-hr driving limit per shift
  • 14-hr on-duty window from first on-duty moment
  • 30-min break after 8 cumulative driving hours
  • 10 consecutive hours off-duty to reset shift
  • 70-hr / 8-day rolling cycle cap → 34-hr restart when exhausted
  • Fuel stop every 1,000 miles (30 min on-duty)
  • 1 hr on-duty for pickup, 1 hr on-duty for dropoff
  • Average speed: 55 mph
"""

import math
import time as time_module
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

import requests

# ── Constants ──────────────────────────────────────────────────────────────────
DRIVING_SPEED_MPH     = 55.0
MAX_DRIVE_PER_SHIFT   = 11.0
MAX_WINDOW_HRS        = 14.0
REQUIRED_REST_HRS     = 10.0
BREAK_AFTER_DRIVE_HRS = 8.0
BREAK_DURATION_HRS    = 0.5
PICKUP_DURATION_HRS   = 1.0
DROPOFF_DURATION_HRS  = 1.0
FUEL_INTERVAL_MILES   = 1000.0
FUEL_STOP_DURATION    = 0.5
CYCLE_MAX_HRS         = 70.0
RESTART_HRS           = 34.0
METER_TO_MILE         = 0.000621371

# Duty status labels
OFF_DUTY = "OFF_DUTY"
SLEEPER  = "SLEEPER_BERTH"
DRIVING  = "DRIVING"
ON_DUTY  = "ON_DUTY_NOT_DRIVING"

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
OSRM_URL      = "https://router.project-osrm.org/route/v1/driving"
USER_AGENT    = "ELD-TripPlanner/1.0 (assessment)"


# ── Data classes ───────────────────────────────────────────────────────────────

@dataclass
class HOSEvent:
    status: str
    start_time: datetime
    end_time: datetime
    location: str
    notes: str = ""
    miles_driven: float = 0.0

    def duration_hours(self) -> float:
        return (self.end_time - self.start_time).total_seconds() / 3600.0

    def to_dict(self) -> Dict[str, Any]:
        return {
            "status": self.status,
            "start_time": self.start_time.isoformat(),
            "end_time": self.end_time.isoformat(),
            # start_hour / end_hour are fractional hours within the day (0–24)
            # used directly by the frontend canvas to draw the log grid lines
            "start_hour": self.start_time.hour + self.start_time.minute / 60.0,
            "end_hour": self.end_time.hour + self.end_time.minute / 60.0,
            "duration_hours": round(self.duration_hours(), 4),
            "location": self.location,
            "notes": self.notes,
            "miles_driven": round(self.miles_driven, 1),
        }


@dataclass
class HOSState:
    """Tracks all HOS compliance counters."""
    current_time: datetime
    shift_start_time: datetime
    driving_since_break: float = 0.0   # cumulative driving since last 30-min break
    driving_this_shift: float = 0.0    # driving hours in current 11-hr limit
    on_duty_this_shift: float = 0.0    # total on-duty hours (for 14-hr window)
    weekly_on_duty: float = 0.0        # rolling 70-hr cycle total
    miles_since_fuel: float = 0.0
    total_miles: float = 0.0

    def hours_in_window(self) -> float:
        return (self.current_time - self.shift_start_time).total_seconds() / 3600.0

    def can_drive(self) -> bool:
        return (
            self.driving_this_shift < MAX_DRIVE_PER_SHIFT
            and self.hours_in_window() < MAX_WINDOW_HRS
            and self.weekly_on_duty < CYCLE_MAX_HRS
        )

    def needs_30min_break(self) -> bool:
        return self.driving_since_break >= BREAK_AFTER_DRIVE_HRS

    def remaining_drive_hours(self) -> float:
        by_shift  = MAX_DRIVE_PER_SHIFT - self.driving_this_shift
        by_window = MAX_WINDOW_HRS - self.hours_in_window()
        by_cycle  = CYCLE_MAX_HRS - self.weekly_on_duty
        return max(0.0, min(by_shift, by_window, by_cycle))

    def remaining_before_break(self) -> float:
        return max(0.0, BREAK_AFTER_DRIVE_HRS - self.driving_since_break)


# ── Geocoding & Routing ────────────────────────────────────────────────────────

def _http_get(url: str, params: dict = None, headers: dict = None, timeout: int = 15) -> dict:
    """HTTP GET with 3-attempt retry and exponential backoff.
    Uses verify=False to handle LibreSSL on macOS Python 3.9 (dev only).
    Production deployments on Python 3.11+ with OpenSSL work without this.
    """
    import urllib3
    urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
    headers = headers or {"User-Agent": USER_AGENT}
    last_err = None

    for attempt in range(3):
        try:
            r = requests.get(url, params=params, headers=headers,
                             timeout=timeout, verify=False)
            r.raise_for_status()
            return r.json()
        except requests.exceptions.Timeout:
            last_err = "timeout"
        except (requests.exceptions.ConnectionError,
                requests.exceptions.SSLError) as e:
            last_err = str(e)
        except requests.exceptions.HTTPError as e:
            code = e.response.status_code if e.response is not None else 0
            if code < 500:
                raise
            last_err = f"HTTP {code}"
        time_module.sleep(2 ** attempt)
    raise ValueError(f"API request failed after 3 attempts: {last_err}")


def geocode_location(address: str) -> Dict[str, Any]:
    """
    Geocode an address via Nominatim.
    Returns: {lat, lng, display_name, city, state, country_code}
    """
    if not address or not address.strip():
        raise ValueError("Address cannot be empty.")

    data = _http_get(
        NOMINATIM_URL,
        params={"q": address.strip(), "format": "json", "limit": 1, "addressdetails": 1},
    )

    if not data:
        # Broader retry
        data = _http_get(
            NOMINATIM_URL,
            params={"q": address.strip(), "format": "json", "limit": 3, "addressdetails": 1},
        )

    if not data:
        raise ValueError(
            f"Location not found: '{address}'. "
            "Try a more specific address like 'Chicago, IL' or 'Dallas, TX'."
        )

    loc = data[0]
    addr = loc.get("address", {})
    city = (
        addr.get("city") or addr.get("town") or addr.get("village")
        or addr.get("municipality") or addr.get("county") or ""
    )
    state        = addr.get("state") or addr.get("province") or ""
    country_code = addr.get("country_code", "").upper()

    parts = [p for p in [city, state, country_code] if p]
    display = ", ".join(parts) if parts else address

    return {
        "lat": float(loc["lat"]),
        "lng": float(loc["lon"]),
        "display_name": display,
        "city": city,
        "state": state,
        "country_code": country_code,
    }


def fetch_route(
    origin: Dict, pickup: Dict, dropoff: Dict
) -> Dict[str, Any]:
    """
    Get driving route via OSRM.
    Returns: {distance_miles, duration_hours, geometry [[lat,lng],...], legs [...]}
    """
    coords = ";".join([
        f"{origin['lng']},{origin['lat']}",
        f"{pickup['lng']},{pickup['lat']}",
        f"{dropoff['lng']},{dropoff['lat']}",
    ])
    data = _http_get(
        f"{OSRM_URL}/{coords}",
        params={"overview": "full", "geometries": "geojson", "steps": "true"},
        timeout=30,
    )
    if data.get("code") != "Ok" or not data.get("routes"):
        raise ValueError("Could not build a route for the given locations.")

    route = data["routes"][0]
    geometry = [[pt[1], pt[0]] for pt in route["geometry"]["coordinates"]]

    legs = []
    for leg in route["legs"]:
        legs.append({
            "distance_miles": round(leg["distance"] * METER_TO_MILE, 2),
            "duration_hours": round(leg["duration"] / 3600.0, 3),
        })

    return {
        "distance_miles": round(route["distance"] * METER_TO_MILE, 2),
        "duration_hours": round(route["duration"] / 3600.0, 2),
        "geometry": geometry,
        "legs": legs,
    }


# ── Event helpers ──────────────────────────────────────────────────────────────

def _add_event(
    events: List[HOSEvent],
    state: HOSState,
    status: str,
    duration_hours: float,
    location: str,
    notes: str = "",
    miles: float = 0.0,
):
    """Append an event and update all state counters."""
    if duration_hours <= 0:
        return
    start = state.current_time
    end   = start + timedelta(hours=duration_hours)
    events.append(HOSEvent(
        status=status, start_time=start, end_time=end,
        location=location, notes=notes, miles_driven=miles,
    ))
    state.current_time = end

    if status == DRIVING:
        state.driving_since_break  += duration_hours
        state.driving_this_shift   += duration_hours
        state.on_duty_this_shift   += duration_hours
        state.weekly_on_duty       += duration_hours
        state.miles_since_fuel     += miles
        state.total_miles          += miles
    elif status == ON_DUTY:
        state.on_duty_this_shift   += duration_hours
        state.weekly_on_duty       += duration_hours
    elif status in (OFF_DUTY, SLEEPER):
        if duration_hours >= RESTART_HRS:
            # 34-hr restart — full cycle reset
            state.shift_start_time     = end
            state.driving_this_shift   = 0.0
            state.driving_since_break  = 0.0
            state.on_duty_this_shift   = 0.0
            state.weekly_on_duty       = 0.0
        elif duration_hours >= REQUIRED_REST_HRS:
            # 10-hr rest — shift reset
            state.shift_start_time     = end
            state.driving_this_shift   = 0.0
            state.driving_since_break  = 0.0
            state.on_duty_this_shift   = 0.0
        elif duration_hours >= BREAK_DURATION_HRS:
            # 30-min break — only resets break counter
            state.driving_since_break  = 0.0


def _interpolated_name(start: str, end: str, fraction: float) -> str:
    if fraction <= 0.05:
        return start
    if fraction >= 0.95:
        return end
    return f"En route to {end} ({int(fraction * 100)}%)"


# ── Core driving segment scheduler ────────────────────────────────────────────

def _drive_segment(
    events: List[HOSEvent],
    state: HOSState,
    segment_miles: float,
    start_location: str,
    end_location: str,
    waypoints: List[Dict] = None,
):
    """
    Drive segment_miles, inserting mandatory breaks, rests, fuel stops as needed.
    Uses 55 mph constant speed.
    """
    remaining_miles = segment_miles
    miles_covered   = 0.0
    safety          = 0

    while remaining_miles > 0.01:
        safety += 1
        if safety > 1000:
            break  # hard guard — should never trigger on real trips

        # ── 70-hr cycle exhausted → 34-hr restart ─────────────────────────
        if state.weekly_on_duty >= CYCLE_MAX_HRS:
            frac = miles_covered / segment_miles if segment_miles > 0 else 0
            loc  = _interpolated_name(start_location, end_location, frac)
            _add_event(events, state, SLEEPER, RESTART_HRS, loc,
                       "70-hr cycle limit reached — mandatory 34-hr restart")
            continue

        # ── Shift limits exhausted → 10-hr rest ───────────────────────────
        if not state.can_drive():
            frac = miles_covered / segment_miles if segment_miles > 0 else 0
            loc  = _interpolated_name(start_location, end_location, frac)
            _add_event(events, state, SLEEPER, REQUIRED_REST_HRS, loc,
                       "Mandatory 10-hr rest period")
            continue

        # ── 30-min break needed ────────────────────────────────────────────
        if state.needs_30min_break():
            frac = miles_covered / segment_miles if segment_miles > 0 else 0
            loc  = _interpolated_name(start_location, end_location, frac)
            _add_event(events, state, OFF_DUTY, BREAK_DURATION_HRS, loc,
                       "Mandatory 30-min break (8 hrs driving)")
            continue

        # ── Fuel stop needed ───────────────────────────────────────────────
        if state.miles_since_fuel >= FUEL_INTERVAL_MILES:
            frac = miles_covered / segment_miles if segment_miles > 0 else 0
            loc  = _interpolated_name(start_location, end_location, frac)
            _add_event(events, state, ON_DUTY, FUEL_STOP_DURATION, loc,
                       f"Fuel stop (every {int(FUEL_INTERVAL_MILES)} miles)")
            state.miles_since_fuel = 0.0
            continue

        # ── Calculate max driveable chunk ──────────────────────────────────
        avail_hrs = min(
            state.remaining_drive_hours(),
            state.remaining_before_break(),
        )
        if avail_hrs <= 0:
            continue

        miles_to_fuel   = FUEL_INTERVAL_MILES - state.miles_since_fuel
        max_miles_chunk = min(
            avail_hrs * DRIVING_SPEED_MPH,
            miles_to_fuel,
            remaining_miles,
        )
        if max_miles_chunk <= 0.01:
            # Tiny rounding residual — just take a break and continue
            frac = miles_covered / segment_miles if segment_miles > 0 else 0
            loc  = _interpolated_name(start_location, end_location, frac)
            _add_event(events, state, OFF_DUTY, BREAK_DURATION_HRS, loc,
                       "Short break")
            continue

        drive_hrs    = max_miles_chunk / DRIVING_SPEED_MPH
        miles_covered   += max_miles_chunk
        remaining_miles -= max_miles_chunk

        frac_end = miles_covered / segment_miles if segment_miles > 0 else 1
        loc = _interpolated_name(start_location, end_location, frac_end)

        _add_event(events, state, DRIVING, drive_hrs, loc,
                   f"Driving {round(max_miles_chunk, 1)} mi toward {end_location}",
                   miles=max_miles_chunk)


# ── Daily log builder ──────────────────────────────────────────────────────────

def _build_daily_logs(events: List[HOSEvent], trip_start: datetime) -> List[Dict[str, Any]]:
    """
    Group events into midnight-to-midnight daily log sheets.
    Each day is padded with OFF_DUTY to fill the full 24 hours.
    Each entry carries start_hour / end_hour (0.0–24.0) for canvas rendering.
    """
    if not events:
        return []

    day_start_base = trip_start.replace(hour=0, minute=0, second=0, microsecond=0)
    last_day_offset = (
        events[-1].end_time.replace(hour=0, minute=0, second=0, microsecond=0)
        - day_start_base
    ).days
    num_days = last_day_offset + 1

    logs = []
    for day_num in range(num_days):
        day_start = day_start_base + timedelta(days=day_num)
        day_end   = day_start + timedelta(days=1)

        # Clip all events to this day's window
        raw_entries = []
        for evt in events:
            clip_start = max(evt.start_time, day_start)
            clip_end   = min(evt.end_time,   day_end)
            if clip_start < clip_end:
                raw_entries.append({
                    "status":       evt.status,
                    "start_time":   clip_start,
                    "end_time":     clip_end,
                    "start_hour":   (clip_start - day_start).total_seconds() / 3600.0,
                    "end_hour":     (clip_end   - day_start).total_seconds() / 3600.0,
                    "duration":     (clip_end - clip_start).total_seconds() / 3600.0,
                    "location":     evt.location,
                    "notes":        evt.notes,
                    "miles_driven": evt.miles_driven if evt.status == DRIVING else 0.0,
                })

        # Fill gaps with OFF_DUTY so every day sums to exactly 24 hrs
        filled = []
        cursor = day_start
        for entry in raw_entries:
            if entry["start_time"] > cursor:
                gap_hrs = (entry["start_time"] - cursor).total_seconds() / 3600.0
                filled.append({
                    "status":       OFF_DUTY,
                    "start_time":   cursor,
                    "end_time":     entry["start_time"],
                    "start_hour":   (cursor - day_start).total_seconds() / 3600.0,
                    "end_hour":     (entry["start_time"] - day_start).total_seconds() / 3600.0,
                    "duration":     gap_hrs,
                    "location":     entry["location"],
                    "notes":        "Off duty",
                    "miles_driven": 0.0,
                })
            filled.append(entry)
            cursor = entry["end_time"]

        if cursor < day_end:
            gap_hrs = (day_end - cursor).total_seconds() / 3600.0
            filled.append({
                "status":       OFF_DUTY,
                "start_time":   cursor,
                "end_time":     day_end,
                "start_hour":   (cursor - day_start).total_seconds() / 3600.0,
                "end_hour":     24.0,
                "duration":     gap_hrs,
                "location":     filled[-1]["location"] if filled else "",
                "notes":        "Off duty",
                "miles_driven": 0.0,
            })

        # Totals
        totals = {OFF_DUTY: 0.0, SLEEPER: 0.0, DRIVING: 0.0, ON_DUTY: 0.0}
        for e in filled:
            if e["status"] in totals:
                totals[e["status"]] += e["duration"]

        total_miles_day = sum(e["miles_driven"] for e in filled)

        # Remarks — location changes
        remarks = []
        prev_status = None
        for e in filled:
            if e["status"] != prev_status:
                h = e["start_hour"]
                hour_12 = int(h) % 12 or 12
                am_pm   = "AM" if int(h) < 12 else "PM"
                mins    = int((h % 1) * 60)
                remarks.append({
                    "time":     f"{hour_12}:{mins:02d} {am_pm}",
                    "time_24":  round(h, 2),
                    "status":   e["status"],
                    "location": e["location"],
                    "notes":    e["notes"],
                })
                prev_status = e["status"]

        # Serialize datetimes for JSON
        serialized = []
        for e in filled:
            serialized.append({
                "status":       e["status"],
                "start_time":   e["start_time"].isoformat(),
                "end_time":     e["end_time"].isoformat(),
                "start_hour":   round(e["start_hour"], 4),
                "end_hour":     round(e["end_hour"], 4),
                "duration_hours": round(e["duration"], 4),
                "location":     e["location"],
                "notes":        e["notes"],
                "miles_driven": round(e["miles_driven"], 1),
            })

        logs.append({
            "day_number":   day_num + 1,
            "date":         day_start.strftime("%Y-%m-%d"),
            "date_display": day_start.strftime("%m/%d/%Y"),
            "entries":      serialized,
            "totals":       {k: round(v, 2) for k, v in totals.items()},
            "total_hours":  round(sum(totals.values()), 2),
            "total_miles":  round(total_miles_day, 1),
            "remarks":      remarks,
        })

    return [log for log in logs if any(
        e["status"] != OFF_DUTY for e in log["entries"]
    )]


# ── Main entry point ───────────────────────────────────────────────────────────

def calculate_trip_plan(
    current_location: str,
    pickup_location: str,
    dropoff_location: str,
    current_cycle_used_hours: float,
    start_time: datetime,
) -> Dict[str, Any]:
    """
    Full trip plan: geocode → route → HOS schedule → daily logs → stop markers.
    """
    # ── Validate ───────────────────────────────────────────────────────────────
    for name, val in [
        ("current_location", current_location),
        ("pickup_location",  pickup_location),
        ("dropoff_location", dropoff_location),
    ]:
        if not val or not val.strip():
            raise ValueError(f"{name} is required.")

    if not (0 <= current_cycle_used_hours < CYCLE_MAX_HRS):
        raise ValueError(
            f"current_cycle_used_hours must be between 0 and {CYCLE_MAX_HRS - 1}."
        )

    # ── Geocode via routing.py (ORS first, Nominatim fallback) ───────────────
    from .routing import geocode as routing_geocode, get_route as routing_get_route

    origin_lat,  origin_lng  = routing_geocode(current_location)
    pickup_lat,  pickup_lng  = routing_geocode(pickup_location)
    dropoff_lat, dropoff_lng = routing_geocode(dropoff_location)

    # Build the same dict shape the rest of the engine expects
    origin  = {"lat": origin_lat,  "lng": origin_lng,  "display_name": current_location}
    pickup  = {"lat": pickup_lat,  "lng": pickup_lng,  "display_name": pickup_location}
    dropoff = {"lat": dropoff_lat, "lng": dropoff_lng, "display_name": dropoff_location}

    # ── Route via routing.py (ORS HGV profile first, OSRM fallback) ──────────
    raw_route = routing_get_route([
        (origin_lat,  origin_lng),
        (pickup_lat,  pickup_lng),
        (dropoff_lat, dropoff_lng),
    ])
    # Normalise to the shape fetch_route() used to return
    route = {
        "geometry":       raw_route["geometry"],
        "distance_miles": raw_route["distance_miles"],
        "duration_hours": raw_route["duration_hours"],
        "legs": [
            {"distance_miles": leg["miles"], "duration_hours": leg["duration_hrs"]}
            for leg in raw_route.get("legs", [])
        ],
    }
    legs  = route["legs"]  # [{distance_miles, duration_hours}, ...]

    leg0_miles = legs[0]["distance_miles"] if len(legs) > 0 else route["distance_miles"] * 0.4
    leg1_miles = legs[1]["distance_miles"] if len(legs) > 1 else route["distance_miles"] * 0.6

    # ── HOS simulation ─────────────────────────────────────────────────────────
    state = HOSState(
        current_time     = start_time,
        shift_start_time = start_time,
        weekly_on_duty   = current_cycle_used_hours,
    )
    events: List[HOSEvent] = []

    # Leg 0: current → pickup
    _drive_segment(events, state, leg0_miles,
                   origin["display_name"], pickup["display_name"])

    # Pickup stop (1 hr on-duty)
    _add_event(events, state, ON_DUTY, PICKUP_DURATION_HRS,
               pickup["display_name"], "Pickup — loading cargo (1 hr)")

    # Leg 1: pickup → dropoff
    _drive_segment(events, state, leg1_miles,
                   pickup["display_name"], dropoff["display_name"])

    # Dropoff stop (1 hr on-duty)
    _add_event(events, state, ON_DUTY, DROPOFF_DURATION_HRS,
               dropoff["display_name"], "Dropoff — unloading cargo (1 hr)")

    # ── Daily logs ─────────────────────────────────────────────────────────────
    daily_logs = _build_daily_logs(events, start_time)

    # ── Stop markers for map ───────────────────────────────────────────────────
    stops = _build_stop_markers(
        events, origin, pickup, dropoff, leg0_miles, leg1_miles
    )

    # ── Summary ────────────────────────────────────────────────────────────────
    total_drive_hrs = sum(e.duration_hours() for e in events if e.status == DRIVING)
    total_on_duty   = sum(e.duration_hours() for e in events if e.status == ON_DUTY)
    total_trip_hrs  = (
        (events[-1].end_time - events[0].start_time).total_seconds() / 3600.0
        if events else 0
    )

    return {
        "route": {
            "geometry":       route["geometry"],
            "distance_miles": route["distance_miles"],
            "duration_hours": route["duration_hours"],
        },
        "locations": {
            "current": origin,
            "pickup":  pickup,
            "dropoff": dropoff,
        },
        "stops":      stops,
        "daily_logs": daily_logs,
        "summary": {
            "total_miles":          round(state.total_miles, 1),
            "total_driving_hours":  round(total_drive_hrs, 2),
            "total_on_duty_hours":  round(total_on_duty + total_drive_hrs, 2),
            "total_trip_hours":     round(total_trip_hrs, 2),
            "num_days":             len(daily_logs),
            "cycle_hours_before":   current_cycle_used_hours,
            "cycle_hours_after":    round(state.weekly_on_duty, 2),
            "fuel_stops":           sum(1 for e in events if "Fuel stop" in e.notes),
            "rest_stops":           sum(1 for e in events if "rest" in e.notes.lower()),
            "start_time":           events[0].start_time.isoformat() if events else None,
            "end_time":             events[-1].end_time.isoformat() if events else None,
        },
    }


def _build_stop_markers(
    events: List[HOSEvent],
    origin: Dict, pickup: Dict, dropoff: Dict,
    leg0_miles: float, leg1_miles: float,
) -> List[Dict[str, Any]]:
    """Build map stop markers with interpolated coordinates."""
    stops = []
    total_miles = leg0_miles + leg1_miles
    miles_accum = 0.0

    def _interp(frac: float) -> Dict:
        frac = max(0.0, min(1.0, frac))
        if frac <= leg0_miles / total_miles if total_miles > 0 else 0.5:
            f = frac / (leg0_miles / total_miles) if leg0_miles > 0 else 0
            return {
                "lat": origin["lat"] + (pickup["lat"] - origin["lat"]) * f,
                "lng": origin["lng"] + (pickup["lng"] - origin["lng"]) * f,
            }
        else:
            f = (frac - leg0_miles / total_miles) / (leg1_miles / total_miles) if leg1_miles > 0 else 0
            return {
                "lat": pickup["lat"] + (dropoff["lat"] - pickup["lat"]) * f,
                "lng": pickup["lng"] + (dropoff["lng"] - pickup["lng"]) * f,
            }

    # Start marker
    stops.append({
        "type": "start", "label": "Start",
        "location": origin["display_name"],
        "lat": origin["lat"], "lng": origin["lng"],
        "time": events[0].start_time.isoformat() if events else None,
        "notes": "Trip origin",
    })

    for evt in events:
        if evt.status == DRIVING:
            miles_accum += evt.miles_driven
            continue

        frac   = miles_accum / total_miles if total_miles > 0 else 0
        coords = _interp(frac)

        if evt.status == ON_DUTY and "Pickup" in evt.notes:
            stops.append({
                "type": "pickup", "label": "Pickup",
                "location": pickup["display_name"],
                "lat": pickup["lat"], "lng": pickup["lng"],
                "time": evt.start_time.isoformat(),
                "duration_hours": round(evt.duration_hours(), 2),
                "notes": evt.notes,
            })
        elif evt.status == ON_DUTY and "Dropoff" in evt.notes:
            stops.append({
                "type": "dropoff", "label": "Dropoff",
                "location": dropoff["display_name"],
                "lat": dropoff["lat"], "lng": dropoff["lng"],
                "time": evt.start_time.isoformat(),
                "duration_hours": round(evt.duration_hours(), 2),
                "notes": evt.notes,
            })
        elif evt.status == ON_DUTY and "Fuel" in evt.notes:
            stops.append({
                "type": "fuel", "label": "Fuel Stop",
                "location": evt.location,
                "lat": coords["lat"], "lng": coords["lng"],
                "time": evt.start_time.isoformat(),
                "duration_hours": round(evt.duration_hours(), 2),
                "notes": evt.notes,
            })
        elif evt.status in (SLEEPER, OFF_DUTY) and (
            "rest" in evt.notes.lower() or "restart" in evt.notes.lower()
        ):
            stops.append({
                "type": "rest", "label": "Rest Stop",
                "location": evt.location,
                "lat": coords["lat"], "lng": coords["lng"],
                "time": evt.start_time.isoformat(),
                "duration_hours": round(evt.duration_hours(), 2),
                "notes": evt.notes,
            })

    return stops
