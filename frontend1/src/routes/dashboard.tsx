import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Search, LayoutGrid, MapPin, Navigation, Truck,
  MessageSquare, Bell, Plus, Phone, MoreVertical,
  ArrowRight, Fuel, Coffee, Bed, LogOut, Wifi, WifiOff,
  User,
} from "lucide-react";
import RouteMap from "@/components/dashboard/RouteMap";
import ELDLogSheet from "@/components/dashboard/ELDLogSheet";
import FloatingHeader from "@/components/FloatingHeader";
import { geocode, routeBetween, planTrip, type TripPlan } from "@/lib/trip-planner";
import { planTripFromBackend, checkBackendHealth, type PlanTripResult } from "@/lib/api";
import { isAuthenticated, logout } from "@/lib/auth";
import { getDriverProfile, getVehicleProfile, type VehicleProfile } from "@/lib/profile";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
});

// ── Static data ───────────────────────────────────────────────────────────────
const DRIVER = {
  name: "Vansh Sethi",
  id: "236-542-097",
  avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&crop=faces",
};

// ── Design tokens (Dark Theme) ───────────────────────────────────────────────
const C = {
  bg: "#0a0e1a", 
  panel: "rgba(20, 25, 40, 0.85)", 
  ink: "#f1f5f9", 
  mute: "#94a3b8",
  line: "rgba(51, 65, 85, 0.5)", 
  accent: "#3b82f6", 
  accentSoft: "rgba(59, 130, 246, 0.15)",
  accentHover: "#60a5fa",
  green: "#10b981", 
  greenSoft: "rgba(16, 185, 129, 0.15)",
  amber: "#f59e0b", 
  amberSoft: "rgba(245, 158, 11, 0.15)",
  red: "#ef4444",
  redSoft: "rgba(239, 68, 68, 0.15)",
  purple: "#8b5cf6",
  purpleSoft: "rgba(139, 92, 246, 0.15)",
  blue: "#06b6d4",
  blueSoft: "rgba(6, 182, 212, 0.15)",
};

const sidebarBtn = (active = false): React.CSSProperties => ({
  width: 44, 
  height: 44, 
  borderRadius: 12, 
  display: "grid", 
  placeItems: "center",
  background: active ? "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)" : "rgba(30, 41, 59, 0.6)",
  color: active ? "#fff" : "#94a3b8",
  cursor: "pointer", 
  border: active ? "none" : "1px solid rgba(51, 65, 85, 0.5)", 
  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  textDecoration: "none",
  boxShadow: active ? "0 4px 12px rgba(59, 130, 246, 0.5)" : "0 1px 3px rgba(0, 0, 0, 0.3)",
  transform: active ? "translateY(-2px)" : "none",
});

const card: React.CSSProperties = {
  background: "rgba(20, 25, 40, 0.85)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  borderRadius: 16,
  padding: 20,
  border: "1px solid rgba(51, 65, 85, 0.5)",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
};

const cardHover: React.CSSProperties = {
  ...card,
  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5), 0 4px 10px rgba(59, 130, 246, 0.2)",
  transform: "translateY(-2px)",
};

const inputStyle: React.CSSProperties = {
  width: "100%", 
  padding: "12px 14px", 
  border: `1px solid ${C.line}`,
  borderRadius: 12, 
  fontSize: 14, 
  outline: "none",
  background: "rgba(15, 23, 42, 0.6)", 
  color: C.ink, 
  boxSizing: "border-box",
  transition: "all 0.2s ease",
  fontWeight: 500,
};

const inputFocusStyle: React.CSSProperties = {
  ...inputStyle,
  borderColor: C.accent,
  boxShadow: `0 0 0 3px ${C.accentSoft}`,
};

const labelStyle: React.CSSProperties = {
  fontSize: 11, 
  fontWeight: 600, 
  color: C.mute,
  textTransform: "uppercase", 
  letterSpacing: "0.15em", 
  marginBottom: 8, 
  display: "block",
  fontFamily: "ui-monospace, monospace",
};

const iconBtn: React.CSSProperties = {
  width: 40, 
  height: 40, 
  borderRadius: 10, 
  border: `1px solid ${C.line}`,
  background: "rgba(30, 41, 59, 0.6)", 
  display: "grid", 
  placeItems: "center", 
  cursor: "pointer", 
  color: C.ink,
  transition: "all 0.2s ease",
};

const badge = (color: string, bgColor: string): React.CSSProperties => ({
  fontSize: 11,
  fontWeight: 700,
  textTransform: "uppercase",
  padding: "4px 10px",
  borderRadius: 999,
  background: bgColor,
  color: color,
  letterSpacing: 0.5,
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
});
// ── Component ─────────────────────────────────────────────────────────────────
function Dashboard() {
  const navigate = useNavigate();
  useEffect(() => { if (!isAuthenticated()) navigate({ to: "/login" }); }, [navigate]);

  const driver = getDriverProfile();
  const [vehicle, setVehicle] = useState<VehicleProfile>(getVehicleProfile());

  // Reload vehicle profile when component mounts or when returning from profile page
  useEffect(() => {
    const handleFocus = () => {
      setVehicle(getVehicleProfile());
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  // Form state
  const [current, setCurrent] = useState("Chicago, IL");
  const [pickup,  setPickup]  = useState("Indianapolis, IN");
  const [dropoff, setDropoff] = useState("Dallas, TX");
  const [cycle,   setCycle]   = useState(12);
  
  // HOS Options
  const [cycleType, setCycleType] = useState<"70/8" | "60/7">("70/8");
  const [allowAdverseConditions, setAllowAdverseConditions] = useState(false);
  const [allow16HourException, setAllow16HourException] = useState(false);
  const [useSplitSleeperBerth, setUseSplitSleeperBerth] = useState(false);

  // Result state
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [plan,     setPlan]     = useState<TripPlan | null>(null);
  const [result,   setResult]   = useState<PlanTripResult | null>(null);
  const [backendOk, setBackendOk] = useState<boolean | null>(null); // null = checking

  // Load saved trip from localStorage on mount
  useEffect(() => {
    const savedTrip = localStorage.getItem('currentTrip');
    if (savedTrip) {
      try {
        const parsed = JSON.parse(savedTrip);
        if (parsed.plan) setPlan(parsed.plan);
        if (parsed.result) setResult(parsed.result);
        if (parsed.formData) {
          setCurrent(parsed.formData.current || current);
          setPickup(parsed.formData.pickup || pickup);
          setDropoff(parsed.formData.dropoff || dropoff);
          setCycle(parsed.formData.cycle || cycle);
          setCycleType(parsed.formData.cycleType || cycleType);
          setAllowAdverseConditions(parsed.formData.allowAdverseConditions || false);
          setAllow16HourException(parsed.formData.allow16HourException || false);
          setUseSplitSleeperBerth(parsed.formData.useSplitSleeperBerth || false);
        }
      } catch (e) {
        console.error('Failed to load saved trip:', e);
      }
    }
  }, []);

  // Save trip to localStorage whenever it changes
  useEffect(() => {
    if (plan || result) {
      const tripData = {
        plan,
        result,
        formData: {
          current,
          pickup,
          dropoff,
          cycle,
          cycleType,
          allowAdverseConditions,
          allow16HourException,
          useSplitSleeperBerth,
        },
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem('currentTrip', JSON.stringify(tripData));
    }
  }, [plan, result, current, pickup, dropoff, cycle, cycleType, allowAdverseConditions, allow16HourException, useSplitSleeperBerth]);

  // Check backend health on mount
  useEffect(() => {
    checkBackendHealth().then(setBackendOk);
  }, []);

  // ── Generate plan ────────────────────────────────────────────────────────────
  async function runPlan() {
    setLoading(true);
    setError(null);
    setPlan(null);
    setResult(null);

    // Try backend first (real HOS engine + real road distances)
    if (backendOk) {
      try {
        const res = await planTripFromBackend({
          current_location:   current,
          pickup_location:    pickup,
          dropoff_location:   dropoff,
          current_cycle_used: cycle,
          start_time: new Date().toISOString().slice(0, 16),
        });
        setPlan(res.plan);
        setResult(res);
        setLoading(false);
        return;
      } catch (e) {
        // Backend failed — fall through to frontend planner
        console.warn("Backend failed, falling back to frontend planner:", e);
        setBackendOk(false);
      }
    }

    // Fallback: frontend planner (Nominatim + OSRM direct from browser)
    try {
      const [c, p, d] = await Promise.all([
        geocode(current), geocode(pickup), geocode(dropoff),
      ]);
      const route = await routeBetween([
        { lat: c.lat, lon: c.lon },
        { lat: p.lat, lon: p.lon },
        { lat: d.lat, lon: d.lon },
      ]);
      setPlan(planTrip(route, cycle, {
        cycleType,
        allowAdverseConditions,
        allow16HourException,
        useSplitSleeperBerth,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Planning failed");
    } finally {
      setLoading(false);
    }
  }

  function clearTrip() {
    setPlan(null);
    setResult(null);
    localStorage.removeItem('currentTrip');
  }

  // ── Derived stop counts ──────────────────────────────────────────────────────
  const stopCounts = useMemo(() => {
    if (result) {
      // Use backend summary for accurate counts
      return {
        fuel:    result.summary.fuel_stops,
        rest30:  result.rawStops.filter((s) => s.type === "rest" && s.duration_hours === 0.5).length,
        rest10:  result.rawStops.filter((s) => s.type === "rest" && (s.duration_hours ?? 0) >= 10 && (s.duration_hours ?? 0) < 34).length,
        sleeper: result.rawStops.filter((s) => s.type === "rest" && (s.duration_hours ?? 0) >= 34).length,
      };
    }
    if (!plan) return { fuel: 0, rest30: 0, rest10: 0, sleeper: 0 };
    return plan.stops.reduce(
      (acc, s) => { if (s.type in acc) (acc as Record<string, number>)[s.type] += 1; return acc; },
      { fuel: 0, rest30: 0, rest10: 0, sleeper: 0 } as Record<string, number>,
    );
  }, [plan, result]);

  // ── Summary values ───────────────────────────────────────────────────────────
  const summary = result?.summary ?? null;
  const totalMiles    = summary?.total_miles    ?? plan?.totalDistanceMiles ?? 0;
  const totalDriveHrs = summary?.total_driving_hours ?? plan?.totalDrivingHours ?? 0;
  const totalEtaHrs   = summary?.total_trip_hours    ?? plan?.totalElapsedHours  ?? 0;
  const numDays       = summary?.num_days        ?? plan?.logs.length ?? 0;
  const cycleAfter    = summary?.cycle_hours_after   ?? plan?.cycleUsedAtEnd ?? cycle;

  function handleLogout() { logout(); navigate({ to: "/" }); }

  const card: React.CSSProperties = {
    background: "rgba(20, 25, 40, 0.85)",
    backdropFilter: "blur(20px)",
    WebkitBackdropFilter: "blur(20px)",
    borderRadius: 16,
    padding: 20,
    border: `1px solid rgba(51, 65, 85, 0.5)`,
    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  };
  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 12px", border: `1px solid ${C.line}`,
    borderRadius: 10, fontSize: 13, outline: "none",
    background: "rgba(15, 23, 42, 0.6)", color: C.ink, boxSizing: "border-box",
  };
  const labelStyle: React.CSSProperties = {
    fontSize: 11, fontWeight: 600, color: C.mute,
    textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6, display: "block",
  };
  const iconBtn: React.CSSProperties = {
    width: 36, height: 36, borderRadius: 10, border: `1px solid ${C.line}`,
    background: "rgba(30, 41, 59, 0.6)", display: "grid", placeItems: "center", cursor: "pointer", color: C.ink,
  };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)", color: C.ink, fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", padding: 24, paddingTop: 100 }}>
      <FloatingHeader />
      <div style={{ display: "grid", gridTemplateColumns: "72px 360px 1fr", gap: 20, maxWidth: 1600, margin: "0 auto", background: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderRadius: 24, padding: 20, boxShadow: "0 20px 60px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,0.05)", border: "1px solid rgba(51, 65, 85, 0.3)" }}>

        {/* ── SIDEBAR ── */}
        <aside style={{ background: "rgba(20, 25, 40, 0.85)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderRadius: 20, padding: "24px 14px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)", border: "1px solid rgba(51, 65, 85, 0.5)" }}>
          <Link to="/dashboard" style={sidebarBtn(true)}
            onMouseEnter={(e) => {
              if (e.currentTarget.style.background.includes("gradient")) return;
              e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
            }}
            onMouseLeave={(e) => {
              if (e.currentTarget.style.background.includes("gradient")) return;
              e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
            }}>
            <Truck size={20} />
          </Link>
          <Link to="/overview" style={sidebarBtn()}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
              e.currentTarget.style.color = "#60a5fa";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
              e.currentTarget.style.color = "#94a3b8";
            }}>
            <LayoutGrid size={20} />
          </Link>
          <Link to="/trips" style={sidebarBtn()}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
              e.currentTarget.style.color = "#60a5fa";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
              e.currentTarget.style.color = "#94a3b8";
            }}>
            <Navigation size={20} />
          </Link>
          <Link to="/messages" style={sidebarBtn()}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
              e.currentTarget.style.color = "#60a5fa";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
              e.currentTarget.style.color = "#94a3b8";
            }}>
            <MessageSquare size={20} />
          </Link>
          <Link to="/notifications" style={sidebarBtn()}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
              e.currentTarget.style.color = "#60a5fa";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
              e.currentTarget.style.color = "#94a3b8";
            }}>
            <Bell size={20} />
          </Link>
          <div style={{ flex: 1 }} />
        </aside>

        {/* ── MIDDLE PANEL ── */}
        <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: 14, top: 14, color: C.mute }} />
            <input placeholder="Search trips, drivers..." style={{ ...inputStyle, paddingLeft: 42, fontSize: 13 }} 
              onFocus={(e) => {
                e.currentTarget.style.borderColor = C.accent;
                e.currentTarget.style.boxShadow = `0 0 0 3px ${C.accentSoft}`;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = C.line;
                e.currentTarget.style.boxShadow = "none";
              }}
            />
          </div>

          {/* Backend status badge */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: backendOk ? C.greenSoft : backendOk === false ? C.amberSoft : C.blueSoft, borderRadius: 12, border: `1px solid ${backendOk ? C.green : backendOk === false ? C.amber : C.blue}` }}>
            {backendOk === null ? <Spinner size={14} /> : backendOk ? <Wifi size={14} style={{ color: C.green }} /> : <WifiOff size={14} style={{ color: C.amber }} />}
            <span style={{ fontSize: 11, fontWeight: 600, color: backendOk ? C.green : backendOk === false ? C.amber : C.blue }}>
              {backendOk === null ? "Checking backend…" : backendOk ? "Backend connected" : "Backend offline"}
            </span>
          </div>

          {/* Trip form */}
          <div style={card}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)" }} />
              <div style={{ fontSize: 11, fontWeight: 600, color: C.mute, textTransform: "uppercase", letterSpacing: "0.2em", fontFamily: "ui-monospace, monospace" }}>Plan a Trip</div>
            </div>

            <label style={labelStyle}>📍 Current location</label>
            <input value={current} onChange={(e) => setCurrent(e.target.value)} style={inputStyle}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = C.accent;
                e.currentTarget.style.boxShadow = `0 0 0 3px ${C.accentSoft}`;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = C.line;
                e.currentTarget.style.boxShadow = "none";
              }}
            />
            <div style={{ height: 12 }} />

            <label style={labelStyle}>📦 Pickup location</label>
            <input value={pickup} onChange={(e) => setPickup(e.target.value)} style={inputStyle}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = C.accent;
                e.currentTarget.style.boxShadow = `0 0 0 3px ${C.accentSoft}`;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = C.line;
                e.currentTarget.style.boxShadow = "none";
              }}
            />
            <div style={{ height: 12 }} />

            <label style={labelStyle}>🏁 Dropoff location</label>
            <input value={dropoff} onChange={(e) => setDropoff(e.target.value)} style={inputStyle}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = C.accent;
                e.currentTarget.style.boxShadow = `0 0 0 3px ${C.accentSoft}`;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = C.line;
                e.currentTarget.style.boxShadow = "none";
              }}
            />
            <div style={{ height: 12 }} />

            <label style={labelStyle}>⏱ Current cycle used (hrs)</label>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <input type="range" min={0} max={69} step={0.5} value={cycle}
                onChange={(e) => setCycle(Number(e.target.value))}
                style={{ flex: 1, accentColor: C.accent, height: 6, borderRadius: 999 }} />
              <div style={{ 
                fontWeight: 700, 
                fontSize: 16, 
                color: "#fff", 
                background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                padding: "6px 14px",
                borderRadius: 10,
                minWidth: 60,
                textAlign: "center",
                boxShadow: "0 2px 8px rgba(59, 130, 246, 0.3)"
              }}>{cycle}h</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.mute, marginTop: 6, fontWeight: 600 }}>
              <span>0h</span>
              <span style={{ color: C.accent }}>{70 - cycle}h remaining</span>
              <span>70h</span>
            </div>

            <button onClick={runPlan} disabled={loading}
              style={{ 
                marginTop: 16, 
                width: "100%", 
                background: loading ? "#94a3b8" : "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)", 
                color: "#fff", 
                border: "none", 
                padding: "14px 16px", 
                borderRadius: 12, 
                fontWeight: 700, 
                fontSize: 14, 
                cursor: loading ? "wait" : "pointer", 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center", 
                gap: 10, 
                boxShadow: loading ? "none" : "0 4px 12px rgba(59, 130, 246, 0.3)",
                transition: "all 0.3s ease",
                transform: loading ? "none" : "translateY(0)",
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 6px 20px rgba(59, 130, 246, 0.4)";
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.3)";
                }
              }}>
              {loading ? <><Spinner /> {backendOk ? "Calculating via backend…" : "Planning route…"}</> : <><Plus size={16} /> Generate Route & ELD Logs</>}
            </button>

            {plan && (
              <button onClick={clearTrip}
                style={{ 
                  marginTop: 12, 
                  width: "100%", 
                  background: "transparent", 
                  color: "#ef4444", 
                  border: "2px solid rgba(239, 68, 68, 0.3)", 
                  padding: "12px 16px", 
                  borderRadius: 12, 
                  fontWeight: 600, 
                  fontSize: 13, 
                  cursor: "pointer", 
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(239, 68, 68, 0.15)";
                  e.currentTarget.style.borderColor = "#ef4444";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                  e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.3)";
                }}>
                Clear Trip
              </button>
            )}

            {error && (
              <div style={{ marginTop: 12, fontSize: 12, color: C.red, background: C.redSoft, padding: "10px 14px", borderRadius: 10, border: `1px solid ${C.red}`, fontWeight: 600 }}>⚠ {error}</div>
            )}
          </div>

          {/* HOS Options */}
          <div style={card}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)" }} />
              <div style={{ fontSize: 11, fontWeight: 600, color: C.mute, textTransform: "uppercase", letterSpacing: "0.2em", fontFamily: "ui-monospace, monospace" }}>HOS Options (FMCSA §395)</div>
            </div>
            
            <label style={labelStyle}>Cycle Type</label>
            <select value={cycleType} onChange={(e) => setCycleType(e.target.value as "70/8" | "60/7")}
              style={{ ...inputStyle, cursor: "pointer", fontWeight: 600 }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = C.accent;
                e.currentTarget.style.boxShadow = `0 0 0 3px ${C.accentSoft}`;
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = C.line;
                e.currentTarget.style.boxShadow = "none";
              }}>
              <option value="70/8">70-hour / 8-day</option>
              <option value="60/7">60-hour / 7-day</option>
            </select>
            <div style={{ fontSize: 11, color: C.mute, marginTop: 6, fontWeight: 500 }}>
              {cycleType === "70/8" ? "Most common for long-haul operations" : "Typically for operations that don't run every day"}
            </div>
            <div style={{ height: 12 }} />
            
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <label style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 10, 
                cursor: "pointer", 
                padding: "12px 14px",
                background: allow16HourException ? C.accentSoft : "rgba(30, 41, 59, 0.4)",
                borderRadius: 10,
                border: `2px solid ${allow16HourException ? C.accent : C.line}`,
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => {
                if (!allow16HourException) {
                  e.currentTarget.style.background = "rgba(51, 65, 85, 0.4)";
                  e.currentTarget.style.borderColor = C.mute;
                }
              }}
              onMouseLeave={(e) => {
                if (!allow16HourException) {
                  e.currentTarget.style.background = "rgba(30, 41, 59, 0.4)";
                  e.currentTarget.style.borderColor = C.line;
                }
              }}>
                <input type="checkbox" checked={allow16HourException} onChange={(e) => setAllow16HourException(e.target.checked)}
                  style={{ width: 18, height: 18, cursor: "pointer", accentColor: C.accent }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: C.ink, fontWeight: 600 }}>16-hour exception (§395.1(o))</div>
                  <div style={{ fontSize: 10, color: C.mute, marginTop: 2 }}>Extends 14-hour window to 16 hours once per 7 days</div>
                </div>
              </label>
              
              <label style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 10, 
                cursor: "pointer", 
                padding: "12px 14px",
                background: useSplitSleeperBerth ? C.purpleSoft : "rgba(30, 41, 59, 0.4)",
                borderRadius: 10,
                border: `2px solid ${useSplitSleeperBerth ? C.purple : C.line}`,
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => {
                if (!useSplitSleeperBerth) {
                  e.currentTarget.style.background = "rgba(51, 65, 85, 0.4)";
                  e.currentTarget.style.borderColor = C.mute;
                }
              }}
              onMouseLeave={(e) => {
                if (!useSplitSleeperBerth) {
                  e.currentTarget.style.background = "rgba(30, 41, 59, 0.4)";
                  e.currentTarget.style.borderColor = C.line;
                }
              }}>
                <input type="checkbox" checked={useSplitSleeperBerth} onChange={(e) => setUseSplitSleeperBerth(e.target.checked)}
                  style={{ width: 18, height: 18, cursor: "pointer", accentColor: C.purple }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: C.ink, fontWeight: 600 }}>Split sleeper berth (§395.1(g))</div>
                  <div style={{ fontSize: 10, color: C.mute, marginTop: 2 }}>Allows 7+3 or 8+2 hour split rest periods</div>
                </div>
              </label>
              
              <label style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 10, 
                cursor: "pointer", 
                padding: "12px 14px",
                background: allowAdverseConditions ? C.amberSoft : "rgba(30, 41, 59, 0.4)",
                borderRadius: 10,
                border: `2px solid ${allowAdverseConditions ? C.amber : C.line}`,
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => {
                if (!allowAdverseConditions) {
                  e.currentTarget.style.background = "rgba(51, 65, 85, 0.4)";
                  e.currentTarget.style.borderColor = C.mute;
                }
              }}
              onMouseLeave={(e) => {
                if (!allowAdverseConditions) {
                  e.currentTarget.style.background = "rgba(30, 41, 59, 0.4)";
                  e.currentTarget.style.borderColor = C.line;
                }
              }}>
                <input type="checkbox" checked={allowAdverseConditions} onChange={(e) => setAllowAdverseConditions(e.target.checked)}
                  style={{ width: 18, height: 18, cursor: "pointer", accentColor: C.amber }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: C.ink, fontWeight: 600 }}>Adverse conditions (§395.1(b))</div>
                  <div style={{ fontSize: 10, color: C.mute, marginTop: 2 }}>Allows 2-hour extension for unexpected conditions</div>
                </div>
              </label>
            </div>
          </div>

          {/* Cycle bar */}
          <div style={card}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: cycleAfter > (cycleType === "70/8" ? 60 : 50) ? `linear-gradient(135deg, ${C.red} 0%, #dc2626 100%)` : `linear-gradient(135deg, ${C.green} 0%, #059669 100%)` }} />
              <div style={{ fontSize: 11, fontWeight: 600, color: C.mute, textTransform: "uppercase", letterSpacing: "0.2em", fontFamily: "ui-monospace, monospace" }}>
                Cycle Status · {cycleType === "70/8" ? "70hr / 8day" : "60hr / 7day"}
              </div>
            </div>
            <div style={{ height: 10, background: "rgba(51, 65, 85, 0.5)", borderRadius: 999, overflow: "hidden", boxShadow: "inset 0 2px 4px rgba(0,0,0,0.3)" }}>
              <div style={{ 
                width: `${Math.min(100, (cycleAfter / (cycleType === "70/8" ? 70 : 60)) * 100)}%`, 
                height: "100%", 
                background: cycleAfter > (cycleType === "70/8" ? 60 : 50) 
                  ? "linear-gradient(90deg, #ef4444 0%, #dc2626 100%)" 
                  : "linear-gradient(90deg, #10b981 0%, #059669 100%)", 
                transition: "width 0.5s ease",
                boxShadow: "0 0 10px rgba(59, 130, 246, 0.5)"
              }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 12, fontWeight: 600 }}>
              <span style={{ color: C.mute }}>Used after trip</span>
              <span style={{ color: cycleAfter > (cycleType === "70/8" ? 60 : 50) ? C.red : C.green }}>
                {cycleAfter.toFixed(1)} / {cycleType === "70/8" ? "70" : "60"} hrs
              </span>
            </div>
          </div>

          {/* Assumptions */}
          <div style={{ ...card, background: "rgba(18, 22, 49, 0.85)", border: `1px solid ${C.line}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "linear-gradient(135deg, #101010ff 0%, #317a63ff 100%)" }} />
              <div style={{ fontSize: 12, fontWeight: 700, color: C.ink, textTransform: "uppercase", letterSpacing: 0.5 }}>
                Active HOS Rules (FMCSA §395)
              </div>
            </div>
            {[
              { text: `${cycleType === "70/8" ? "70 hr / 8-day" : "60 hr / 7-day"} cycle`, enabled: true },
              { text: "11 hr drive / 14 hr window", enabled: true },
              { text: "10 hr rest between shifts", enabled: true },
              { text: "30-min break after 8 hrs", enabled: true },
              { text: allow16HourException ? "16-hr exception enabled" : "14-hr window (standard)", enabled: allow16HourException },
              { text: useSplitSleeperBerth ? "Split sleeper berth enabled" : "Full 10-hr rest required", enabled: useSplitSleeperBerth },
              { text: allowAdverseConditions ? "Adverse conditions allowed" : "Standard conditions", enabled: allowAdverseConditions },
              { text: "Fuel stop every 1,000 mi", enabled: true },
              { text: "1 hr pickup + 1 hr dropoff", enabled: true },
              { text: "Avg speed 55 mph", enabled: true }
            ].map((rule, i) => (
              <div key={i} style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 10, 
                fontSize: 11, 
                color: rule.enabled ? C.ink : C.mute, 
                padding: "6px 10px",
                background: rule.enabled ? "rgba(16, 185, 129, 0.08)" : "transparent",
                borderRadius: 8,
                marginBottom: 4,
                fontWeight: rule.enabled ? 600 : 500,
                border: rule.enabled ? `1px solid ${C.greenSoft}` : "1px solid transparent"
              }}>
                <span style={{ 
                  width: 6, 
                  height: 6, 
                  borderRadius: "50%", 
                  background: rule.enabled ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : C.mute, 
                  flexShrink: 0,
                  boxShadow: rule.enabled ? "0 0 8px rgba(16, 185, 129, 0.5)" : "none"
                }} />
                {rule.text}
              </div>
            ))}
          </div>
        </section>

        {/* ── RIGHT PANEL ── */}
        <section style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          {/* Driver header */}
          <div style={{ 
            ...card, 
            background: "rgba(20, 25, 40, 0.85)",
            color: C.ink,
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
            border: "1px solid rgba(51, 65, 85, 0.5)"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ position: "relative" }}>
                  <div style={{ 
                    width: 56, 
                    height: 56, 
                    borderRadius: "50%", 
                    background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                    display: "grid",
                    placeItems: "center",
                    color: "#fff",
                    border: "3px solid rgba(59, 130, 246, 0.3)",
                    boxShadow: "0 4px 12px rgba(59, 130, 246, 0.5)"
                  }}>
                    <User size={32} strokeWidth={2.5} />
                  </div>
                  <div style={{ 
                    position: "absolute", 
                    bottom: 0, 
                    right: 0, 
                    width: 16, 
                    height: 16, 
                    background: "#10b981", 
                    border: "3px solid rgba(20, 25, 40, 0.85)", 
                    borderRadius: "50%",
                    boxShadow: "0 0 10px rgba(16, 185, 129, 0.6)"
                  }} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4, color: C.ink }}>{DRIVER.name}</div>
                  <div style={{ fontSize: 12, color: C.mute, display: "flex", alignItems: "center", gap: 8 }}>
                    <span>ID: {DRIVER.id}</span>
                    <span style={{ color: C.line }}>·</span>
                    <span style={badge("#3b82f6", "rgba(59, 130, 246, 0.1)")}>Spotter ELD Planner</span>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button style={{ 
                  ...iconBtn, 
                  background: "rgba(59, 130, 246, 0.08)", 
                  border: "2px solid rgba(59, 130, 246, 0.2)",
                  color: "#3b82f6"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(59, 130, 246, 0.15)";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.2)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(59, 130, 246, 0.08)";
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.boxShadow = "none";
                }}>
                  <MessageSquare size={18} />
                </button>
                <button style={{ 
                  ...iconBtn, 
                  background: "rgba(16, 185, 129, 0.08)", 
                  border: "2px solid rgba(16, 185, 129, 0.2)",
                  color: "#10b981"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(16, 185, 129, 0.15)";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.2)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(16, 185, 129, 0.08)";
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.boxShadow = "none";
                }}>
                  <Phone size={18} />
                </button>
                <button style={{ 
                  ...iconBtn, 
                  background: "rgba(100, 116, 139, 0.08)", 
                  border: "2px solid rgba(100, 116, 139, 0.2)",
                  color: "#64748b"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(100, 116, 139, 0.15)";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(100, 116, 139, 0.2)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(100, 116, 139, 0.08)";
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.boxShadow = "none";
                }}>
                  <MoreVertical size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Vehicle card */}
          <div style={{ 
            ...card, 
            background: "rgba(20, 25, 40, 0.85)", 
            display: "grid", 
            gridTemplateColumns: "1fr 1.2fr", 
            gap: 20, 
            alignItems: "center",
            overflow: "hidden"
          }}>
            <div>
              <div style={{ 
                fontSize: 20, 
                fontWeight: 700, 
                marginBottom: 18,
                color: C.ink
              }}>{vehicle.name}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <StatCard label="Payload" value={`${vehicle.payloadLbs.toLocaleString()} lbs`} icon="⚖️" />
                <StatCard label="Load Volume" value={`${vehicle.loadVolumeFt3} ft³`} icon="📦" />
                <StatCard label="Load Length" value={`${vehicle.loadLengthFt} ft`} icon="📏" />
                <StatCard label="Load Width" value={`${vehicle.loadWidthFt} ft`} icon="↔️" />
              </div>
              <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{
                  border: `2px solid ${C.ink}`,
                  borderRadius: 8,
                  padding: "6px 12px",
                  fontWeight: 700,
                  letterSpacing: 1,
                  fontSize: 14,
                  background: "rgba(30, 41, 59, 0.6)",
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.3)"
                }}>{vehicle.plate}</div>
                <span style={badge(C.accent, C.accentSoft)}>{vehicle.carrierName}</span>
              </div>
            </div>
            <div style={{ 
              position: "relative",
              borderRadius: 12,
              overflow: "hidden",
              boxShadow: "0 4px 20px rgba(15, 23, 42, 0.15)"
            }}>
              <img src="/truck-removed.png" alt="truck" style={{ 
                width: "100%", 
                objectFit: "cover", 
                maxHeight: 200, 
                borderRadius: 12,
                display: "block"
              }} />
              <div style={{
                position: "absolute",
                top: 12,
                right: 12,
                background: "rgba(8, 8, 8, 0.95)",
                backdropFilter: "blur(10px)",
                padding: "6px 12px",
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 700,
                color: C.green,
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.3)"
              }}>
                ✓ Active
              </div>
            </div>
          </div>

          {/* Route + stops */}
          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
            {/* Map */}
            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)" }} />
                  <div style={{ fontWeight: 700, fontSize: 16 }}>Route Map</div>
                </div>
                {plan && <span style={badge(C.blue, C.blueSoft)}>{totalMiles.toFixed(1)} mi · {totalEtaHrs.toFixed(1)} hrs</span>}
              </div>
              {plan && (
                <div style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  gap: 8, 
                  fontSize: 11, 
                  color: C.mute, 
                  marginBottom: 12, 
                  flexWrap: "wrap",
                  padding: "10px 12px",
                  background: "rgba(20, 25, 40, 0.85)",
                  borderRadius: 10,
                  border: `1px solid ${C.accent}30`
                }}>
                  <span style={badge(C.accent, "rgba(59, 130, 246, 0.15)")}>ON THE WAY</span>
                  <span style={{ fontWeight: 600, color: C.ink }}>{current}</span>
                  <ArrowRight size={14} style={{ color: C.accent }} />
                  <span style={{ fontWeight: 600, color: C.ink }}>{pickup}</span>
                  <ArrowRight size={14} style={{ color: C.accent }} />
                  <span style={{ fontWeight: 600, color: C.ink }}>{dropoff}</span>
                </div>
              )}
              <div style={{ 
                borderRadius: 12, 
                overflow: "hidden", 
                border: `2px solid ${C.line}`,
                boxShadow: "0 4px 20px rgba(15, 23, 42, 0.1)"
              }}>
                <RouteMap plan={plan} />
              </div>
              {plan && (
                <>
                  {/* Map Legend */}
                  <div style={{ 
                    marginTop: 14, 
                    padding: 14, 
                    background: "rgba(20, 25, 40, 0.85)", 
                    borderRadius: 12, 
                    border: `1px solid ${C.line}` 
                  }}>
                    <div style={{ 
                      fontSize: 11, 
                      fontWeight: 600, 
                      color: C.mute, 
                      marginBottom: 10, 
                      textTransform: "uppercase", 
                      letterSpacing: "0.2em",
                      fontFamily: "ui-monospace, monospace",
                      display: "flex",
                      alignItems: "center",
                      gap: 6
                    }}>
                      <span>🗺️</span>
                      <span>Map Legend</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, fontSize: 11 }}>
                      <MapLegendItem color="#22c55e" label="Pickup" />
                      <MapLegendItem color="#ef4444" label="Dropoff" />
                      <MapLegendItem color="#f59e0b" label="Fuel Stop" />
                      <MapLegendItem color="#3b82f6" label="30-min Break" />
                      <MapLegendItem color="#6366f1" label="10-hr Rest" />
                      <MapLegendItem color="#8b5cf6" label="34-hr Restart" />
                    </div>
                  </div>
                  {/* Route Stats */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginTop: 14 }}>
                    <StatBox label="Distance" value={`${totalMiles.toFixed(1)} mi`} icon="📏" color={C.blue} />
                    <StatBox label="Drive Time" value={`${totalDriveHrs.toFixed(1)} h`} icon="🚗" color={C.green} />
                    <StatBox label="Total ETA" value={`${totalEtaHrs.toFixed(1)} h`} icon="⏱️" color={C.purple} />
                    <StatBox label="Days" value={`${numDays}`} icon="📅" color={C.amber} />
                  </div>
                </>
              )}
            </div>

            {/* Stops */}
            <div style={card}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)" }} />
                <div style={{ fontSize: 13, fontWeight: 600, color: C.ink, letterSpacing: "-0.01em" }}>Trip Stops</div>
              </div>
              <StopRow icon={<Fuel size={16} />}   color={C.amber}   label="Fuel stops"    value={stopCounts.fuel} />
              <StopRow icon={<Coffee size={16} />} color={C.accent}  label="30-min breaks" value={stopCounts.rest30} />
              <StopRow icon={<Bed size={16} />}    color="#6366f1"   label="10-hr resets"  value={stopCounts.rest10} />
              <StopRow icon={<Bed size={16} />}    color="#8b5cf6"   label="34-hr restarts" value={stopCounts.sleeper} />

              <div style={{ 
                height: 2, 
                background: `linear-gradient(90deg, ${C.line} 0%, transparent 100%)`, 
                margin: "16px 0" 
              }} />
              
              <div style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 8, 
                marginBottom: 12 
              }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent }} />
                <div style={{ fontWeight: 700, fontSize: 14, color: C.ink }}>Stop Schedule</div>
              </div>
              
              <div style={{ 
                maxHeight: 240, 
                overflowY: "auto", 
                paddingRight: 4,
                scrollbarWidth: "thin",
                scrollbarColor: `${C.accent} ${C.line}`
              }}>
                {result?.rawStops.map((s, i) => (
                  <div key={i} style={{ 
                    display: "flex", 
                    justifyContent: "space-between", 
                    padding: "10px 12px", 
                    fontSize: 12, 
                    background: i % 2 === 0 ? "#0f1f2eff" : "transparent",
                    borderRadius: 8,
                    marginBottom: 4,
                    border: `1px solid ${i % 2 === 0 ? C.line : "transparent"}`,
                    transition: "all 0.2s ease"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = C.accentSoft;
                    e.currentTarget.style.borderColor = C.accent;
                    e.currentTarget.style.transform = "translateX(4px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = i % 2 === 0 ? "#0f1e2cff" : "transparent";
                    e.currentTarget.style.borderColor = i % 2 === 0 ? C.line : "transparent";
                    e.currentTarget.style.transform = "none";
                  }}>
                    <span style={{ color: C.ink, fontWeight: 600 }}>{s.label}</span>
                    <span style={{ color: C.mute, fontWeight: 500 }}>{s.duration_hours ? `${s.duration_hours}h` : ""}</span>
                  </div>
                )) ?? plan?.stops.map((s, i) => (
                  <div key={i} style={{ 
                    display: "flex", 
                    justifyContent: "space-between", 
                    padding: "10px 12px", 
                    fontSize: 12, 
                    background: i % 2 === 0 ? "#14293eff" : "transparent",
                    borderRadius: 8,
                    marginBottom: 4,
                    border: `1px solid ${i % 2 === 0 ? C.line : "transparent"}`,
                    transition: "all 0.2s ease"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = C.accentSoft;
                    e.currentTarget.style.borderColor = C.accent;
                    e.currentTarget.style.transform = "translateX(4px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = i % 2 === 0 ? "#112131ff" : "transparent";
                    e.currentTarget.style.borderColor = i % 2 === 0 ? C.line : "transparent";
                    e.currentTarget.style.transform = "none";
                  }}>
                    <span style={{ color: C.ink, fontWeight: 600 }}>{s.label}</span>
                    <span style={{ color: C.mute, fontWeight: 500 }}>mi {Math.round(s.atMile)} · {s.durationHours}h</span>
                  </div>
                )) ?? (
                  <div style={{ 
                    fontSize: 13, 
                    color: C.mute, 
                    textAlign: "center", 
                    padding: "32px 16px",
                    background: "linear-gradient(135deg, #070707ff 0%, #13283dff 100%)",
                    borderRadius: 12,
                    border: `2px dashed ${C.line}`
                  }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>🗺️</div>
                    <div style={{ fontWeight: 600 }}>Generate a trip to see stops</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ELD Log Sheets */}
          <div style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Daily Log Sheets (ELD)</div>
                <div style={{ fontSize: 11, color: C.mute, marginTop: 2 }}>FMCSA 49 CFR Part 395 · Property-Carrying Driver</div>
              </div>
              <div style={{ display: "flex", gap: 10, fontSize: 11 }}>
                <LegendDot color="#60a5fa" label="Off Duty" />
                <LegendDot color="#a78bfa" label="Sleeper" />
                <LegendDot color="#34d399" label="Driving" />
                <LegendDot color="#fbbf24" label="On Duty" />
              </div>
            </div>
            {plan ? (
              <div style={{ display: "grid", gap: 16 }}>
                {plan.logs.map((log) => (
                  <ELDLogSheet 
                    key={log.dayIndex} 
                    log={log}
                    tripData={{
                      from: current,
                      to: dropoff,
                      carrier: vehicle.carrierName,
                      truckNumber: vehicle.plate,
                      driverName: driver.name,
                    }}
                  />
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: C.mute, padding: 32, textAlign: "center", background: "rgba(30, 41, 59, 0.4)", borderRadius: 12 }}>
                🗒 Generate a trip to draw daily log sheets.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: C.mute, marginBottom: 2 }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: 14 }}>{value}</div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div style={{
      background: "rgba(30, 41, 59, 0.6)",
      padding: "10px 12px",
      borderRadius: 10,
      border: `1px solid ${C.line}`,
      transition: "all 0.2s ease"
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateY(-2px)";
      e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.3)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "none";
      e.currentTarget.style.boxShadow = "none";
    }}>
      <div style={{ fontSize: 10, color: C.mute, marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
        <span>{icon}</span>
        <span>{label}</span>
      </div>
      <div style={{ fontWeight: 700, fontSize: 15, color: C.ink }}>{value}</div>
    </div>
  );
}

function StopRow({ icon, color, label, value }: { icon: React.ReactNode; color: string; label: string; value: number }) {
  return (
    <div style={{ 
      display: "flex", 
      alignItems: "center", 
      justifyContent: "space-between", 
      padding: "12px 14px",
      background: `${color}08`,
      borderRadius: 10,
      border: `1px solid ${color}30`,
      marginBottom: 8,
      transition: "all 0.2s ease"
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateX(4px)";
      e.currentTarget.style.boxShadow = `0 4px 12px ${color}20`;
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "none";
      e.currentTarget.style.boxShadow = "none";
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ 
          width: 36, 
          height: 36, 
          borderRadius: 10, 
          background: `${color}15`, 
          color, 
          display: "grid", 
          placeItems: "center",
          boxShadow: `0 2px 8px ${color}20`
        }}>{icon}</div>
        <span style={{ fontSize: 13, fontWeight: 600, color: C.ink }}>{label}</span>
      </div>
      <div style={{
        fontWeight: 700,
        fontSize: 18,
        color,
        background: `${color}10`,
        padding: "4px 12px",
        borderRadius: 8,
        minWidth: 40,
        textAlign: "center"
      }}>{value}</div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, display: "inline-block" }} />
      {label}
    </span>
  );
}

function StatBox({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <div style={{
      background: `linear-gradient(135deg, ${color}08 0%, ${color}15 100%)`,
      padding: "12px",
      borderRadius: 10,
      border: `2px solid ${color}30`,
      transition: "all 0.3s ease",
      textAlign: "center"
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateY(-4px)";
      e.currentTarget.style.boxShadow = `0 8px 20px ${color}30`;
      e.currentTarget.style.borderColor = color;
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "none";
      e.currentTarget.style.boxShadow = "none";
      e.currentTarget.style.borderColor = `${color}30`;
    }}>
      <div style={{ fontSize: 20, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontSize: 10, color: C.mute, marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: 16, color, textShadow: `0 0 20px ${color}40` }}>{value}</div>
    </div>
  );
}

function MapLegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ 
        width: 20, 
        height: 20, 
        borderRadius: "50% 50% 50% 0", 
        transform: "rotate(-45deg)", 
        background: color,
        border: "2px solid #fff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0
      }}>
        <span style={{ 
          transform: "rotate(45deg)", 
          fontSize: 9, 
          fontWeight: 700, 
          color: "#fff" 
        }}>
          {label[0]}
        </span>
      </div>
      <span style={{ fontSize: 11, color: C.ink }}>{label}</span>
    </div>
  );
}

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg className="animate-spin" style={{ width: size, height: size }} viewBox="0 0 24 24" fill="none">
      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
