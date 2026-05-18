import { useEffect, useRef, useState } from "react";
import type { TripPlan } from "@/lib/trip-planner";

// Stop type → [color, letter]
const PALETTE: Record<string, [string, string]> = {
  pickup:  ["#22c55e", "P"],
  dropoff: ["#ef4444", "D"],
  fuel:    ["#f59e0b", "F"],
  rest30:  ["#3b82f6", "B"],
  rest10:  ["#6366f1", "R"],
  sleeper: ["#8b5cf6", "S"],
  rest:    ["#6366f1", "R"],
  start:   ["#2563eb", "◉"],
};

export default function RouteMap({ plan }: { plan: TripPlan | null }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef       = useRef<any>(null);
  const layerRef     = useRef<any>(null);
  const [ready, setReady] = useState(false);

  // Init map once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: [39.5, -98.35],
        zoom: 4,
        scrollWheelZoom: false,
        zoomControl: true,
      });

      // CartoDB Positron — clean, professional, light grey style
      // Free, no API key needed, used by many production apps
      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
        {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
          subdomains: "abcd",
          maxZoom: 19,
        }
      ).addTo(map);

      mapRef.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
  }, []);

  // Update layers when plan changes
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    (async () => {
      const L = (await import("leaflet")).default;
      const map = mapRef.current;

      if (layerRef.current) { map.removeLayer(layerRef.current); layerRef.current = null; }
      if (!plan?.route.coordinates.length) return;

      const group = L.layerGroup();

      // Route polyline — accent blue to match dashboard
      L.polyline(plan.route.coordinates as [number, number][], {
        color: "#2563eb",
        weight: 5,
        opacity: 0.85,
      }).addTo(group);

      // Subtle route shadow for depth
      L.polyline(plan.route.coordinates as [number, number][], {
        color: "#1e3a8a",
        weight: 8,
        opacity: 0.15,
      }).addTo(group);

      // Stop markers
      plan.stops.forEach((s) => {
        const loc = s.location as [number, number] | undefined;
        if (!loc || !loc[0] || !loc[1]) return;

        const [color, letter] = PALETTE[s.type] ?? ["#374151", "?"];
        const icon = L.divIcon({
          className: "",
          html: `<div style="
            background:${color};color:#fff;
            width:30px;height:30px;
            border-radius:50% 50% 50% 0;
            transform:rotate(-45deg);
            display:flex;align-items:center;justify-content:center;
            font-size:11px;font-weight:700;
            border:2.5px solid #fff;
            box-shadow:0 3px 10px rgba(0,0,0,.3);
          "><span style="transform:rotate(45deg)">${letter}</span></div>`,
          iconSize:   [30, 30],
          iconAnchor: [15, 30],
        });

        const durationText = s.durationHours
          ? `<div style="color:#6b7280;font-size:11px;margin-top:2px">${s.durationHours}h stop</div>`
          : "";

        L.marker(loc, { icon })
          .bindPopup(`
            <div style="font-family:system-ui;min-width:150px;padding:2px 0">
              <div style="font-weight:700;font-size:13px;color:#0f172a">${s.label}</div>
              ${durationText}
            </div>
          `, { maxWidth: 200 })
          .addTo(group);
      });

      group.addTo(map);
      layerRef.current = group;

      const bounds = L.latLngBounds(
        plan.route.coordinates.map((c) => L.latLng(c[0], c[1]))
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    })();
  }, [plan, ready]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: 320,
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid #eef0f4",
        background: "#e8edf2",
      }}
    />
  );
}
