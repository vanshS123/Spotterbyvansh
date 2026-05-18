import { createFileRoute } from "@tanstack/react-router";
import { TrendingUp, TrendingDown, Truck, MapPin, Clock, Fuel } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import AppLayout from "@/components/AppLayout";

export const Route = createFileRoute("/overview")({
  component: OverviewPage,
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
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
};

// Mock data for charts
const weeklyMiles = [
  { day: "Mon", miles: 612 },
  { day: "Tue", miles: 548 },
  { day: "Wed", miles: 701 },
  { day: "Thu", miles: 489 },
  { day: "Fri", miles: 623 },
  { day: "Sat", miles: 556 },
  { day: "Sun", miles: 0 },
];

const hosUsage = [
  { week: "Week 1", hours: 58 },
  { week: "Week 2", hours: 64 },
  { week: "Week 3", hours: 61 },
  { week: "Week 4", hours: 67 },
];

function OverviewPage() {
  return (
    <AppLayout>
      <div style={{ padding: 24, background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)", minHeight: "100vh" }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, color: colors.ink }}>Analytics Overview</h1>
          <p style={{ fontSize: 14, color: colors.mute, margin: "4px 0 0 0" }}>
            Your performance metrics and insights
          </p>
        </div>

        {/* Key Metrics */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          <MetricCard
            icon={<MapPin size={20} />}
            label="Total Miles"
            value="89,432"
            change="+12.5%"
            trend="up"
            color={colors.accent}
          />
          <MetricCard
            icon={<Truck size={20} />}
            label="Trips Completed"
            value="127"
            change="+8.3%"
            trend="up"
            color={colors.green}
          />
          <MetricCard
            icon={<Clock size={20} />}
            label="Avg. HOS Usage"
            value="62.5 hrs"
            change="-3.2%"
            trend="down"
            color={colors.amber}
          />
          <MetricCard
            icon={<Fuel size={20} />}
            label="Fuel Efficiency"
            value="6.8 MPG"
            change="+5.1%"
            trend="up"
            color={colors.green}
          />
        </div>

        {/* Charts */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
          {/* Weekly Miles */}
          <div style={card}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Weekly Mileage</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyMiles}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors.line} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke={colors.mute} />
                <YAxis tick={{ fontSize: 12 }} stroke={colors.mute} />
                <Tooltip
                  contentStyle={{
                    background: colors.panel,
                    border: `1px solid ${colors.line}`,
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="miles" fill={colors.accent} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* HOS Usage Trend */}
          <div style={card}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>HOS Usage Trend</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={hosUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors.line} />
                <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke={colors.mute} />
                <YAxis tick={{ fontSize: 12 }} stroke={colors.mute} domain={[0, 70]} />
                <Tooltip
                  contentStyle={{
                    background: colors.panel,
                    border: `1px solid ${colors.line}`,
                    borderRadius: 8,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke={colors.accent}
                  strokeWidth={3}
                  dot={{ fill: colors.accent, r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Performance Insights */}
        <div style={card}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Performance Insights</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            <InsightCard
              title="On-Time Delivery"
              value="96.8%"
              description="You're consistently meeting delivery deadlines"
              color={colors.green}
            />
            <InsightCard
              title="Safety Score"
              value="9.4/10"
              description="Excellent driving record with no incidents"
              color={colors.green}
            />
            <InsightCard
              title="Fuel Economy"
              value="Above Avg"
              description="Your fuel efficiency is 12% better than fleet average"
              color={colors.accent}
            />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  color: string;
}

function MetricCard({ icon, label, value, change, trend, color }: MetricCardProps) {
  const trendColor = trend === "up" ? colors.green : colors.red;
  const TrendIcon = trend === "up" ? TrendingUp : TrendingDown;

  return (
    <div style={card}>
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 10,
          background: color + "22",
          color: color,
          display: "grid",
          placeItems: "center",
          marginBottom: 12,
        }}
      >
        {icon}
      </div>
      <div style={{ fontSize: 12, color: colors.mute, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 4, color: colors.ink }}>{value}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: trendColor }}>
        <TrendIcon size={14} />
        <span>{change}</span>
      </div>
    </div>
  );
}

interface InsightCardProps {
  title: string;
  value: string;
  description: string;
  color: string;
}

function InsightCard({ title, value, description, color }: InsightCardProps) {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 12,
        background: color + "11",
        border: `1px solid ${color}33`,
      }}
    >
      <div style={{ fontSize: 13, color: colors.mute, marginBottom: 4 }}>{title}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: color, marginBottom: 6 }}>{value}</div>
      <div style={{ fontSize: 12, color: colors.mute, lineHeight: 1.5 }}>{description}</div>
    </div>
  );
}
