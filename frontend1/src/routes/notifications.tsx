import { createFileRoute } from "@tanstack/react-router";
import { Bell, CheckCircle, AlertTriangle, Info } from "lucide-react";
import AppLayout from "@/components/AppLayout";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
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

interface Notification {
  id: string;
  type: "success" | "warning" | "info" | "alert";
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    type: "success",
    title: "Trip Completed",
    message: "Your trip from Chicago to Dallas has been successfully completed. Great work!",
    time: "2 hours ago",
    read: false,
  },
  {
    id: "2",
    type: "warning",
    title: "HOS Warning",
    message: "You have 2 hours remaining on your 70-hour cycle. Plan your next rest accordingly.",
    time: "5 hours ago",
    read: false,
  },
  {
    id: "3",
    type: "info",
    title: "Route Update",
    message: "Traffic detected on I-35. Alternative route suggested to save 30 minutes.",
    time: "Yesterday",
    read: true,
  },
  {
    id: "4",
    type: "alert",
    title: "Maintenance Due",
    message: "Your vehicle is due for scheduled maintenance in 500 miles.",
    time: "Yesterday",
    read: true,
  },
  {
    id: "5",
    type: "info",
    title: "New Trip Assigned",
    message: "A new trip from Indianapolis to Memphis has been assigned to you.",
    time: "2 days ago",
    read: true,
  },
  {
    id: "6",
    type: "success",
    title: "Fuel Stop Completed",
    message: "Fuel stop at mile marker 456 logged successfully.",
    time: "3 days ago",
    read: true,
  },
];

function NotificationsPage() {
  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "success":
        return <CheckCircle size={20} />;
      case "warning":
        return <AlertTriangle size={20} />;
      case "info":
        return <Info size={20} />;
      case "alert":
        return <Bell size={20} />;
    }
  };

  const getNotificationColor = (type: Notification["type"]) => {
    switch (type) {
      case "success":
        return colors.green;
      case "warning":
        return colors.amber;
      case "info":
        return colors.accent;
      case "alert":
        return colors.red;
    }
  };

  const unreadCount = mockNotifications.filter((n) => !n.read).length;

  return (
    <AppLayout>
      <div style={{ padding: 24, background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)", minHeight: "100vh" }}>
        {/* Header */}
        <div style={{ marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, color: colors.ink }}>Notifications</h1>
            <p style={{ fontSize: 14, color: colors.mute, margin: "4px 0 0 0" }}>
              {unreadCount > 0
                ? `You have ${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                : "You're all caught up!"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                border: `1px solid ${colors.line}`,
                background: "rgba(30, 41, 59, 0.6)",
                color: colors.accent,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(59, 130, 246, 0.15)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mockNotifications.map((notification) => (
            <div
              key={notification.id}
              style={{
                background: "rgba(20, 25, 40, 0.85)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                borderRadius: 16,
                padding: 20,
                border: `1px solid ${colors.line}`,
                display: "flex",
                gap: 16,
                cursor: "pointer",
                transition: "all 0.2s",
                opacity: notification.read ? 0.7 : 1,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = "0 10px 30px rgba(0, 0, 0, 0.6), 0 4px 10px rgba(59, 130, 246, 0.3)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "none";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              {/* Icon */}
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: getNotificationColor(notification.type) + "22",
                  color: getNotificationColor(notification.type),
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                {getNotificationIcon(notification.type)}
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 6,
                  }}
                >
                  <h3
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      margin: 0,
                      color: colors.ink,
                    }}
                  >
                    {notification.title}
                  </h3>
                  <span style={{ fontSize: 12, color: colors.mute, whiteSpace: "nowrap" }}>
                    {notification.time}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: 14,
                    color: colors.mute,
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  {notification.message}
                </p>
              </div>

              {/* Unread Indicator */}
              {!notification.read && (
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: colors.accent,
                    flexShrink: 0,
                    marginTop: 4,
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Empty State (if no notifications) */}
        {mockNotifications.length === 0 && (
          <div
            style={{
              background: "rgba(20, 25, 40, 0.85)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              borderRadius: 16,
              padding: 60,
              border: `1px solid ${colors.line}`,
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: "50%",
                background: "rgba(30, 41, 59, 0.6)",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 20px",
              }}
            >
              <Bell size={32} style={{ color: colors.mute }} />
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 8px 0", color: colors.ink }}>
              No notifications yet
            </h3>
            <p style={{ fontSize: 14, color: colors.mute, margin: 0 }}>
              When you receive notifications, they'll appear here
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
