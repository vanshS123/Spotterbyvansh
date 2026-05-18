import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Calendar, Clock, Truck, CheckCircle } from "lucide-react";
import AppLayout from "@/components/AppLayout";
// import dashboardBg from "@/assets/dashboard-bg.jpg";

export const Route = createFileRoute("/trips")({
  component: TripsPage,
});

const colors = {
  bg: "#0a0e1a",
  panel: "rgba(20, 25, 40, 0.85)",
  ink: "#f1f5f9",
  mute: "#94a3b8",
  line: "rgba(51, 65, 85, 0.5)",
  accent: "#2563eb",
  green: "#22c55e",
  amber: "#f59e0b",
  red: "#ef4444",
};

const card: React.CSSProperties = {
  background: "rgba(20, 25, 40, 0.85)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  borderRadius: 16,
  padding: 20,
  border: "1px solid rgba(51, 65, 85, 0.5)",
  boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
  cursor: "pointer",
  transition: "all 0.2s",
};

interface Trip {
  id: string;
  from: string;
  to: string;
  distance: number;
  status: "completed" | "in-progress" | "scheduled";
  date: string;
  duration: number;
}

const mockTrips: Trip[] = [
  {
    id: "1",
    from: "Chicago, IL",
    to: "Dallas, TX",
    distance: 967,
    status: "in-progress",
    date: "2026-05-18",
    duration: 14.5,
  },
  {
    id: "2",
    from: "Indianapolis, IN",
    to: "Memphis, TN",
    distance: 456,
    status: "scheduled",
    date: "2026-05-20",
    duration: 7.2,
  },
  {
    id: "3",
    from: "Atlanta, GA",
    to: "Miami, FL",
    distance: 663,
    status: "completed",
    date: "2026-05-15",
    duration: 10.8,
  },
  {
    id: "4",
    from: "Houston, TX",
    to: "Phoenix, AZ",
    distance: 1181,
    status: "completed",
    date: "2026-05-12",
    duration: 17.3,
  },
];

function TripsPage() {
  const getStatusColor = (status: Trip["status"]) => {
    switch (status) {
      case "completed":
        return colors.green;
      case "in-progress":
        return colors.accent;
      case "scheduled":
        return colors.amber;
    }
  };

  const getStatusIcon = (status: Trip["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle size={16} />;
      case "in-progress":
        return <Truck size={16} />;
      case "scheduled":
        return <Clock size={16} />;
    }
  };

  return (
    <AppLayout>
      <div style={{ 
        padding: 24,
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed"
      }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          {/* Header */}
          <div style={{ 
            marginBottom: 24,
            background: "rgba(20, 25, 40, 0.85)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            borderRadius: 16,
            padding: "16px 20px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(51, 65, 85, 0.5)"
          }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, color: "#f1f5f9", textShadow: "0 2px 8px rgba(0, 0, 0, 0.5)" }}>
              Trip History
            </h1>
            <p style={{ fontSize: 14, color: "#94a3b8", margin: "4px 0 0 0", textShadow: "0 1px 4px rgba(0, 0, 0, 0.3)" }}>
              View all your past and upcoming trips
            </p>
          </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          {[
            { label: "Total Trips", value: "127", color: colors.accent },
            { label: "Miles Driven", value: "89,432", color: colors.green },
            { label: "Active Trip", value: "1", color: colors.amber },
            { label: "Avg. Distance", value: "704 mi", color: colors.mute },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                ...card,
                cursor: "default",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ fontSize: 12, color: colors.mute, textTransform: "uppercase", letterSpacing: 0.5 }}>
                {stat.label}
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, color: stat.color }}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Trips List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {mockTrips.map((trip) => (
            <div
              key={trip.id}
              style={{
                ...card,
                display: "grid",
                gridTemplateColumns: "auto 1fr auto",
                gap: 20,
                alignItems: "center",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "none";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              {/* Status Badge */}
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: getStatusColor(trip.status) + "22",
                  color: getStatusColor(trip.status),
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {getStatusIcon(trip.status)}
              </div>

              {/* Trip Details */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <MapPin size={16} style={{ color: colors.mute }} />
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{trip.from}</span>
                  </div>
                  <span style={{ color: colors.mute }}>→</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <MapPin size={16} style={{ color: colors.mute }} />
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{trip.to}</span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 13, color: colors.mute }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Calendar size={14} />
                    <span>{new Date(trip.date).toLocaleDateString()}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Clock size={14} />
                    <span>{trip.duration}h</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <MapPin size={14} />
                    <span>{trip.distance} mi</span>
                  </div>
                </div>
              </div>

              {/* Status Label */}
              <div
                style={{
                  padding: "6px 14px",
                  borderRadius: 999,
                  background: getStatusColor(trip.status) + "22",
                  color: getStatusColor(trip.status),
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: "capitalize",
                }}
              >
                {trip.status.replace("-", " ")}
              </div>
            </div>
          ))}
        </div>
        </div>
      </div>
    </AppLayout>
  );
}
