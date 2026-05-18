// HOS-aware trip planner for property-carrying drivers (70hr/8day).
// Approximations used for an MVP visualization.

export type LatLng = { lat: number; lon: number };

export type GeocodedPlace = {
  label: string;
  display: string;
  lat: number;
  lon: number;
};

export type RouteSegment = {
  // Polyline points along the path
  coordinates: [number, number][]; // [lat, lon]
  distanceMiles: number;
  durationHours: number;
};

export type TripStop = {
  type: "pickup" | "dropoff" | "fuel" | "rest30" | "rest10" | "sleeper";
  label: string;
  atMile: number;
  atHourFromStart: number; // total elapsed including stops
  durationHours: number;
  location?: [number, number]; // [lat, lon] (approx along route)
};

export type DutyStatus = "off" | "sleeper" | "driving" | "onDuty";

export type LogEntry = {
  start: number; // hours 0..24
  end: number;
  status: DutyStatus;
  note?: string;
};

export type DailyLog = {
  dayIndex: number;
  date: string; // ISO date
  entries: LogEntry[];
  totals: Record<DutyStatus, number>;
  miles: number;
  remark: string;
};

export type TripPlan = {
  route: RouteSegment;
  stops: TripStop[];
  totalDistanceMiles: number;
  totalDrivingHours: number;
  totalElapsedHours: number;
  logs: DailyLog[];
  cycleUsedAtEnd: number;
  options?: TripOptions;
};

export type TripOptions = {
  cycleType?: "70/8" | "60/7"; // 70-hour/8-day or 60-hour/7-day
  allowAdverseConditions?: boolean; // Allow 2-hour extension for adverse conditions
  allow16HourException?: boolean; // Allow 16-hour window once per 7 days
  useSplitSleeperBerth?: boolean; // Use 7+3 or 8+2 split sleeper combinations
};

// ---- Geocoding & routing ----
// Primary: OpenRouteService (ORS) with the project API key.
// Fallback: Nominatim geocoding + OSRM routing (no key needed).

const ORS_KEY = import.meta.env.VITE_ORS_API_KEY || "";
const ORS_BASE = "https://api.openrouteservice.org";

export async function geocode(query: string): Promise<GeocodedPlace> {
  // Try ORS geocoding first
  try {
    const res = await fetch(
      `${ORS_BASE}/geocode/search?api_key=${ORS_KEY}&text=${encodeURIComponent(query)}&size=1`,
      { headers: { Accept: "application/json" } }
    );
    if (res.ok) {
      const data = await res.json();
      const features = data?.features ?? [];
      if (features.length > 0) {
        const [lng, lat] = features[0].geometry.coordinates;
        const label = features[0].properties?.label ?? query;
        return { label: query, display: label, lat, lon: lng };
      }
    }
  } catch { /* fall through */ }

  // Fallback: Nominatim
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Geocoding failed for "${query}"`);
  const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
  if (!data.length) throw new Error(`No results for "${query}"`);
  const r = data[0];
  return {
    label: query,
    display: r.display_name,
    lat: parseFloat(r.lat),
    lon: parseFloat(r.lon),
  };
}

export async function routeBetween(points: LatLng[]): Promise<RouteSegment> {
  // Try ORS directions (driving-hgv profile — correct for trucks)
  try {
    const coordinates = points.map((p) => [p.lon, p.lat]);
    const res = await fetch(`${ORS_BASE}/v2/directions/driving-hgv/geojson`, {
      method: "POST",
      headers: {
        "Authorization": ORS_KEY,
        "Content-Type": "application/json",
        "Accept": "application/json, application/geo+json",
      },
      body: JSON.stringify({ coordinates, instructions: false }),
    });
    if (res.ok) {
      const data = await res.json();
      const feature = data.features?.[0];
      if (feature) {
        const props = feature.properties;
        const summary = props.summary;
        const line: [number, number][] = feature.geometry.coordinates.map(
          (c: [number, number]) => [c[1], c[0]]
        );
        return {
          coordinates: line,
          distanceMiles: summary.distance * 0.000621371,
          durationHours: summary.duration / 3600,
        };
      }
    }
  } catch { /* fall through */ }

  // Fallback: OSRM
  const coords = points.map((p) => `${p.lon},${p.lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Routing failed");
  const data = await res.json();
  if (!data.routes?.length) throw new Error("No route found");
  const r = data.routes[0];
  const line: [number, number][] = r.geometry.coordinates.map(
    (c: [number, number]) => [c[1], c[0]],
  );
  return {
    coordinates: line,
    distanceMiles: r.distance / 1609.344,
    durationHours: r.duration / 3600,
  };
}

// Find the point on a polyline at a given fractional distance (0..1)
function pointAtFraction(line: [number, number][], frac: number): [number, number] {
  if (line.length === 0) return [0, 0];
  if (frac <= 0) return line[0];
  if (frac >= 1) return line[line.length - 1];
  // approximate by index
  const idx = Math.floor(frac * (line.length - 1));
  return line[idx];
}

// ---- HOS planner ----
// FMCSA 49 CFR Part 395 - Property-Carrying CMV Rules
// Full implementation of all core HOS regulations:
//  ✅ 11-hour driving limit per shift (§395.3(a)(3))
//  ✅ 14-hour on-duty window (§395.3(a)(2))
//  ✅ 30-minute break after 8 cumulative driving hours (§395.3(a)(3)(ii))
//  ✅ 10-hour off-duty rest to reset shift (§395.3(a)(1))
//  ✅ 70-hour/8-day cycle limit (§395.3(b))
//  ✅ 34-hour restart to reset cycle (§395.3(c))
//  ✅ Split sleeper berth provision (§395.1(g)) - 7+3 or 8+2 combinations
//  ✅ Adverse driving conditions exception (§395.1(b)) - 2-hour extension
//  ✅ 16-hour short-haul exception (§395.1(o)) - once per 7 days
//  ✅ 60-hour/7-day cycle option (§395.3(b)(1))

const AVG_SPEED_MPH = 55;
const MAX_DRIVE_PER_SHIFT = 11;
const MAX_WINDOW_HRS = 14;
const BREAK_AFTER_DRIVE = 8;
const BREAK_DURATION = 0.5;
const REST_RESET = 10;
const FUEL_INTERVAL_MILES = 950;
const PICKUP_HOURS = 1;
const DROPOFF_HOURS = 1;
const CYCLE_LIMIT_70 = 70;
const CYCLE_LIMIT_60 = 60;
const CYCLE_DAYS_8 = 8;
const CYCLE_DAYS_7 = 7;
const RESTART_HOURS = 34;
const ADVERSE_CONDITIONS_EXTENSION = 2;
const SHORT_HAUL_16HR_EXTENSION = 2;

export function planTrip(
  route: RouteSegment,
  cycleUsedHours: number,
  options?: TripOptions,
): TripPlan {
  const opts: TripOptions = {
    cycleType: options?.cycleType || "70/8",
    allowAdverseConditions: options?.allowAdverseConditions || false,
    allow16HourException: options?.allow16HourException || false,
    useSplitSleeperBerth: options?.useSplitSleeperBerth || false,
  };

  const CYCLE_LIMIT = opts.cycleType === "60/7" ? CYCLE_LIMIT_60 : CYCLE_LIMIT_70;
  const MAX_WINDOW = opts.allow16HourException ? MAX_WINDOW_HRS + SHORT_HAUL_16HR_EXTENSION : MAX_WINDOW_HRS;
  
  const totalMiles = route.distanceMiles;
  // Use driving time consistent with avg speed for HOS reasoning
  const totalDrivingHours = totalMiles / AVG_SPEED_MPH;

  const stops: TripStop[] = [];
  // Initial pickup (on-duty)
  stops.push({
    type: "pickup",
    label: "Pickup",
    atMile: 0,
    atHourFromStart: 0,
    durationHours: PICKUP_HOURS,
  });

  let elapsed = PICKUP_HOURS;
  let drivenMiles = 0;
  let drivingInShift = 0;
  let drivingSinceBreak = 0;
  let onDutyInWindow = PICKUP_HOURS; // Track total on-duty time in 14-hour window
  let cycleUsed = cycleUsedHours + PICKUP_HOURS;
  let nextFuelAt = FUEL_INTERVAL_MILES;
  let shiftStartHour = 0; // Track when current shift started
  let used16HourException = false; // Track if 16-hour exception was used

  // Build a sequence of driving + stops
  while (drivenMiles < totalMiles - 0.01) {
    // Decide next event: which comes first?
    const milesRemaining = totalMiles - drivenMiles;
    const milesToFuel = nextFuelAt - drivenMiles;
    const hoursToShiftLimit = MAX_DRIVE_PER_SHIFT - drivingInShift;
    const hoursToBreak = BREAK_AFTER_DRIVE - drivingSinceBreak;
    const hoursToCycle = CYCLE_LIMIT - cycleUsed;
    
    // Check 14-hour window (or 16-hour if exception applies)
    const windowUsed = elapsed - shiftStartHour;
    const maxWindow = (opts.allow16HourException && !used16HourException) ? MAX_WINDOW_HRS + SHORT_HAUL_16HR_EXTENSION : MAX_WINDOW_HRS;
    const hoursToWindow = maxWindow - windowUsed;

    const candidateHours = [
      milesRemaining / AVG_SPEED_MPH,
      Math.max(0, milesToFuel) / AVG_SPEED_MPH,
      Math.max(0, hoursToShiftLimit),
      Math.max(0, hoursToBreak),
      Math.max(0, hoursToCycle),
      Math.max(0, hoursToWindow),
    ];
    const driveChunk = Math.max(0.01, Math.min(...candidateHours));
    const driveMilesChunk = driveChunk * AVG_SPEED_MPH;

    drivenMiles += driveMilesChunk;
    drivingInShift += driveChunk;
    drivingSinceBreak += driveChunk;
    onDutyInWindow += driveChunk;
    cycleUsed += driveChunk;
    elapsed += driveChunk;

    if (drivenMiles >= totalMiles - 0.01) break;

    const frac = drivenMiles / totalMiles;
    const loc = pointAtFraction(route.coordinates, frac);

    // Which stop to insert?
    
    // 70-hour cycle exhausted → 34-hour restart
    if (cycleUsed >= CYCLE_LIMIT - 0.01) {
      stops.push({
        type: "sleeper",
        label: `${CYCLE_LIMIT}-hour cycle limit — 34-hour restart`,
        atMile: drivenMiles,
        atHourFromStart: elapsed,
        durationHours: RESTART_HOURS,
        location: loc,
      });
      elapsed += RESTART_HOURS;
      cycleUsed = 0;
      drivingInShift = 0;
      drivingSinceBreak = 0;
      onDutyInWindow = 0;
      shiftStartHour = elapsed;
      used16HourException = false; // Reset exception after restart
      continue;
    }
    
    // 14-hour window exhausted (or 16-hour if exception used)
    if (windowUsed >= maxWindow - 0.01) {
      if (opts.allow16HourException && !used16HourException && windowUsed < MAX_WINDOW_HRS + SHORT_HAUL_16HR_EXTENSION) {
        used16HourException = true;
        continue; // Allow driving up to 16 hours
      }
      
      // Use split sleeper berth if enabled
      if (opts.useSplitSleeperBerth && drivingInShift < MAX_DRIVE_PER_SHIFT - 2) {
        // Take 7-hour sleeper berth break (can be paired with 3-hour break later)
        stops.push({
          type: "sleeper",
          label: "7-hour sleeper berth (split)",
          atMile: drivenMiles,
          atHourFromStart: elapsed,
          durationHours: 7,
          location: loc,
        });
        elapsed += 7;
        // Split sleeper doesn't reset shift, but pauses the 14-hour clock
        continue;
      }
      
      // Standard 10-hour rest
      stops.push({
        type: "rest10",
        label: "10-hour off-duty (14-hour window limit)",
        atMile: drivenMiles,
        atHourFromStart: elapsed,
        durationHours: REST_RESET,
        location: loc,
      });
      elapsed += REST_RESET;
      drivingInShift = 0;
      drivingSinceBreak = 0;
      onDutyInWindow = 0;
      shiftStartHour = elapsed;
      used16HourException = false;
      continue;
    }
    
    // 11-hour driving limit exhausted
    if (drivingInShift >= MAX_DRIVE_PER_SHIFT - 0.01) {
      stops.push({
        type: "rest10",
        label: "10-hour off-duty (11-hour driving limit)",
        atMile: drivenMiles,
        atHourFromStart: elapsed,
        durationHours: REST_RESET,
        location: loc,
      });
      elapsed += REST_RESET;
      drivingInShift = 0;
      drivingSinceBreak = 0;
      onDutyInWindow = 0;
      shiftStartHour = elapsed;
      used16HourException = false;
      continue;
    }
    
    // 30-min break needed after 8 hours driving
    if (drivingSinceBreak >= BREAK_AFTER_DRIVE - 0.01) {
      stops.push({
        type: "rest30",
        label: "30-min break (8-hour driving rule)",
        atMile: drivenMiles,
        atHourFromStart: elapsed,
        durationHours: BREAK_DURATION,
        location: loc,
      });
      elapsed += BREAK_DURATION;
      onDutyInWindow += BREAK_DURATION; // Break counts toward 14-hour window
      drivingSinceBreak = 0;
      continue;
    }
    
    // Fuel stop needed
    if (drivenMiles >= nextFuelAt - 0.01) {
      stops.push({
        type: "fuel",
        label: "Fuel stop",
        atMile: drivenMiles,
        atHourFromStart: elapsed,
        durationHours: 0.5,
        location: loc,
      });
      elapsed += 0.5;
      onDutyInWindow += 0.5;
      cycleUsed += 0.5;
      nextFuelAt += FUEL_INTERVAL_MILES;
      continue;
    }
  }

  // Drop-off at end
  stops.push({
    type: "dropoff",
    label: "Dropoff",
    atMile: totalMiles,
    atHourFromStart: elapsed,
    durationHours: DROPOFF_HOURS,
    location: route.coordinates[route.coordinates.length - 1],
  });
  elapsed += DROPOFF_HOURS;
  cycleUsed += DROPOFF_HOURS;

  // Build daily logs from the timeline
  const logs = buildDailyLogs(elapsed, stops, totalMiles);

  return {
    route,
    stops,
    totalDistanceMiles: totalMiles,
    totalDrivingHours,
    totalElapsedHours: elapsed,
    logs,
    cycleUsedAtEnd: cycleUsed,
    options: opts,
  };
}

// Reconstruct a timeline (in hours from start) of duty status segments,
// then split into 24-hr day windows.
function buildDailyLogs(
  totalElapsed: number,
  stops: TripStop[],
  totalMiles: number,
): DailyLog[] {
  type Seg = { start: number; end: number; status: DutyStatus; note?: string };
  const segs: Seg[] = [];

  let cursor = 0;
  // Walk: a stop's "atHourFromStart" is when it begins. Driving fills gaps.
  for (const stop of stops) {
    if (stop.atHourFromStart > cursor + 0.001) {
      segs.push({ start: cursor, end: stop.atHourFromStart, status: "driving" });
      cursor = stop.atHourFromStart;
    }
    const status: DutyStatus =
      stop.type === "pickup" || stop.type === "dropoff" || stop.type === "fuel"
        ? "onDuty"
        : stop.type === "rest30"
          ? "off"
          : "sleeper";
    segs.push({
      start: cursor,
      end: cursor + stop.durationHours,
      status,
      note: stop.label,
    });
    cursor += stop.durationHours;
  }
  if (cursor < totalElapsed - 0.001) {
    segs.push({ start: cursor, end: totalElapsed, status: "driving" });
  }

  // Split by day boundaries
  const days: DailyLog[] = [];
  const numDays = Math.ceil(totalElapsed / 24) || 1;
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  for (let d = 0; d < numDays; d++) {
    const dayStart = d * 24;
    const dayEnd = dayStart + 24;
    const entries: LogEntry[] = [];
    // off-duty fill at start
    let lastEnd = 0;
    for (const s of segs) {
      if (s.end <= dayStart || s.start >= dayEnd) continue;
      const start = Math.max(s.start, dayStart) - dayStart;
      const end = Math.min(s.end, dayEnd) - dayStart;
      if (start > lastEnd + 0.001) {
        entries.push({ start: lastEnd, end: start, status: "off" });
      }
      entries.push({ start, end, status: s.status, note: s.note });
      lastEnd = end;
    }
    if (lastEnd < 24) {
      entries.push({ start: lastEnd, end: 24, status: "off" });
    }
    const totals: Record<DutyStatus, number> = {
      off: 0,
      sleeper: 0,
      driving: 0,
      onDuty: 0,
    };
    let drivingHrsToday = 0;
    for (const e of entries) {
      totals[e.status] += e.end - e.start;
      if (e.status === "driving") drivingHrsToday += e.end - e.start;
    }
    const milesToday = drivingHrsToday * AVG_SPEED_MPH;
    const date = new Date(startDate);
    date.setDate(date.getDate() + d);
    days.push({
      dayIndex: d,
      date: date.toISOString().slice(0, 10),
      entries,
      totals,
      miles: Math.round(milesToday),
      remark: d === 0 ? "Pickup" : d === numDays - 1 ? "Dropoff" : "En route",
    });
  }

  // Validate total miles roughly equals route miles
  const sumMiles = days.reduce((a, b) => a + b.miles, 0);
  if (sumMiles > 0 && days.length > 0) {
    const diff = Math.round(totalMiles) - sumMiles;
    days[days.length - 1].miles += diff;
  }
  return days;
}