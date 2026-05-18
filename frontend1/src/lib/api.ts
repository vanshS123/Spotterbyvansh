/**
 * api.ts — calls the Django backend and normalizes the response
 * into the TripPlan shape that RouteMap + ELDLogSheet already consume.
 *
 * Backend: POST http://localhost:8000/api/plan-trip/
 * Returns real geocoded coords, OSRM road distances, and a proper
 * HOS simulation with ISO timestamps.
 */

import type {
  TripPlan,
  TripStop,
  DailyLog,
  LogEntry,
  DutyStatus,
  RouteSegment,
} from "./trip-planner";

const API_BASE =
  typeof window !== "undefined" && window.location.hostname !== "localhost"
    ? "https://your-backend.railway.app/api"   // swap for deployed URL
    : "http://localhost:8000/api";

// ── Backend response types ────────────────────────────────────────────────────

interface BackendStop {
  type: "start" | "pickup" | "dropoff" | "fuel" | "rest";
  label: string;
  location: string;
  lat: number;
  lng: number;
  time: string;           // ISO
  duration_hours?: number;
  notes?: string;
}

interface BackendLogEntry {
  status: "DRIVING" | "OFF_DUTY" | "SLEEPER_BERTH" | "ON_DUTY_NOT_DRIVING";
  start_hour: number;     // 0–24 float
  end_hour: number;
  duration_hours: number;
  location: string;
  notes: string;
}

interface BackendDailyLog {
  day_number: number;
  date: string;           // "YYYY-MM-DD"
  date_display: string;   // "MM/DD/YYYY"
  entries: BackendLogEntry[];
  totals: Record<string, number>;
  total_hours: number;
  total_miles: number;
  remarks: Array<{ time: string; status: string; location: string; notes: string }>;
}

interface BackendResponse {
  route: {
    geometry: [number, number][];   // [lat, lng]
    distance_miles: number;
    duration_hours: number;
  };
  locations: {
    current: { lat: number; lng: number; display_name: string };
    pickup:  { lat: number; lng: number; display_name: string };
    dropoff: { lat: number; lng: number; display_name: string };
  };
  stops: BackendStop[];
  daily_logs: BackendDailyLog[];
  summary: {
    total_miles: number;
    total_driving_hours: number;
    total_on_duty_hours: number;
    total_trip_hours: number;
    num_days: number;
    cycle_hours_before: number;
    cycle_hours_after: number;
    fuel_stops: number;
    rest_stops: number;
    start_time: string;
    end_time: string;
  };
  error?: string;
}

// ── Status mapping: backend → frontend DutyStatus ────────────────────────────

const STATUS_MAP: Record<string, DutyStatus> = {
  DRIVING:              "driving",
  OFF_DUTY:             "off",
  SLEEPER_BERTH:        "sleeper",
  ON_DUTY_NOT_DRIVING:  "onDuty",
};

// ── Stop type mapping: backend → frontend TripStop type ──────────────────────

const STOP_TYPE_MAP: Record<string, TripStop["type"]> = {
  start:   "pickup",   // treat start as pickup for marker purposes
  pickup:  "pickup",
  dropoff: "dropoff",
  fuel:    "fuel",
  rest:    "rest10",
};

// ── Normalizer ────────────────────────────────────────────────────────────────

function normalizeResponse(raw: BackendResponse): TripPlan {
  // Route
  const route: RouteSegment = {
    coordinates: raw.route.geometry,
    distanceMiles: raw.route.distance_miles,
    durationHours: raw.route.duration_hours,
  };

  // Stops — backend gives lat/lng directly, frontend expects location?: [lat,lng]
  const stops: TripStop[] = raw.stops.map((s) => ({
    type: STOP_TYPE_MAP[s.type] ?? "fuel",
    label: s.label,
    atMile: 0,                          // not used by RouteMap (uses s.location)
    atHourFromStart: 0,
    durationHours: s.duration_hours ?? 0,
    location: [s.lat, s.lng] as [number, number],
  }));

  // Daily logs — backend entries already have start_hour/end_hour (0–24)
  const logs: DailyLog[] = raw.daily_logs.map((d) => {
    const entries: LogEntry[] = d.entries.map((e) => ({
      start:  e.start_hour,
      end:    e.end_hour,
      status: STATUS_MAP[e.status] ?? "off",
      note:   e.notes || undefined,
    }));

    const totals: Record<DutyStatus, number> = {
      off:    d.totals["OFF_DUTY"]             ?? 0,
      sleeper: d.totals["SLEEPER_BERTH"]       ?? 0,
      driving: d.totals["DRIVING"]             ?? 0,
      onDuty:  d.totals["ON_DUTY_NOT_DRIVING"] ?? 0,
    };

    return {
      dayIndex: d.day_number - 1,
      date:     d.date,
      entries,
      totals,
      miles:    Math.round(d.total_miles),
      remark:   d.remarks[0]?.location ?? "",
    };
  });

  return {
    route,
    stops,
    totalDistanceMiles: raw.summary.total_miles,
    totalDrivingHours:  raw.summary.total_driving_hours,
    totalElapsedHours:  raw.summary.total_trip_hours,
    logs,
    cycleUsedAtEnd:     raw.summary.cycle_hours_after,
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

export interface PlanTripParams {
  current_location: string;
  pickup_location:  string;
  dropoff_location: string;
  current_cycle_used: number;
  start_time?: string;   // ISO datetime, optional
}

export interface PlanTripResult {
  plan: TripPlan;
  summary: BackendResponse["summary"];
  locations: BackendResponse["locations"];
  rawStops: BackendStop[];
}

export async function planTripFromBackend(
  params: PlanTripParams,
): Promise<PlanTripResult> {
  const res = await fetch(`${API_BASE}/plan-trip/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data: BackendResponse = await res.json();

  if (!res.ok || data.error) {
    throw new Error(data.error ?? `Server error ${res.status}`);
  }

  return {
    plan:      normalizeResponse(data),
    summary:   data.summary,
    locations: data.locations,
    rawStops:  data.stops,
  };
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health/`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}
