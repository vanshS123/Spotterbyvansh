import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutGrid,
  Navigation,
  MessageSquare,
  Bell,
  Truck,
  LogOut,
  User,
  ChevronDown,
} from "lucide-react";
import { logout } from "@/lib/auth";
import { useNavigate } from "@tanstack/react-router";
import { getDriverProfile } from "@/lib/profile";
import { useState, useEffect } from "react";

const colors = {
  bg: "#0a0e1a",
  panel: "rgba(20, 25, 40, 0.85)",
  ink: "#f1f5f9",
  mute: "#94a3b8",
  line: "rgba(51, 65, 85, 0.5)",
  accent: "#2563eb",
  accentSoft: "rgba(59, 130, 246, 0.15)",
};

interface AppLayoutProps {
  children: React.ReactNode;
  showSidebar?: boolean;
}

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

export default function AppLayout({ children, showSidebar = true }: AppLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [driver, setDriver] = useState(getDriverProfile());
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    setDriver(getDriverProfile());
  }, [location]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (showProfileMenu && !target.closest('[data-profile-menu]')) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showProfileMenu]);

  const handleLogout = () => {
    logout();
    navigate({ to: "/" });
  };

  const isActive = (path: string) => location.pathname === path;

  if (!showSidebar) {
    return <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)" }}>{children}</div>;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)",
        color: colors.ink,
        fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        padding: 24,
        paddingTop: 100,
      }}
    >
      {/* Floating Header */}
      <header
        style={{
          position: "fixed",
          top: 24,
          left: 24,
          right: 24,
          zIndex: 1000,
          background: "rgba(20, 25, 40, 0.85)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderRadius: 20,
          padding: "16px 24px",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
          border: "1px solid rgba(51, 65, 85, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Left: Project Name */}
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            textDecoration: "none",
            color: colors.ink,
            transition: "all 0.2s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateX(4px)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateX(0)";
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
              display: "grid",
              placeItems: "center",
              color: "#fff",
              boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
            }}
          >
            <Truck size={20} strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}>Spotter</div>
            <div style={{ fontSize: 11, color: colors.mute, fontWeight: 500 }}>ELD Planner</div>
          </div>
        </Link>

        {/* Right: Profile & Logout */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Profile Dropdown */}
          <div style={{ position: "relative" }} data-profile-menu>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 14px",
                borderRadius: 12,
                background: "rgba(30, 41, 59, 0.6)",
                border: "1px solid rgba(51, 65, 85, 0.5)",
                cursor: "pointer",
                transition: "all 0.2s ease",
                color: colors.ink,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
                e.currentTarget.style.borderColor = "#3b82f6";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
                e.currentTarget.style.borderColor = "rgba(51, 65, 85, 0.5)";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                }}
              >
                <User size={18} strokeWidth={2.5} />
              </div>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{driver.name}</div>
                <div style={{ fontSize: 10, color: colors.mute }}>ID: {driver.id}</div>
              </div>
              <ChevronDown
                size={16}
                style={{
                  transition: "transform 0.2s ease",
                  transform: showProfileMenu ? "rotate(180deg)" : "rotate(0deg)",
                }}
              />
            </button>

            {/* Dropdown Menu */}
            {showProfileMenu && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  right: 0,
                  minWidth: 200,
                  background: "rgba(20, 25, 40, 0.95)",
                  backdropFilter: "blur(20px)",
                  WebkitBackdropFilter: "blur(20px)",
                  borderRadius: 12,
                  border: "1px solid rgba(51, 65, 85, 0.5)",
                  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
                  overflow: "hidden",
                  zIndex: 1001,
                }}
              >
                <Link
                  to="/profile"
                  onClick={() => setShowProfileMenu(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "12px 16px",
                    textDecoration: "none",
                    color: colors.ink,
                    transition: "background 0.2s ease",
                    borderBottom: `1px solid ${colors.line}`,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#f8fafc";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <User size={16} />
                  <span style={{ fontSize: 14, fontWeight: 500 }}>View Profile</span>
                </Link>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    handleLogout();
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "12px 16px",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "#ef4444",
                    transition: "background 0.2s ease",
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#fee2e2";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "72px 1fr",
          gap: 20,
          maxWidth: 1600,
          margin: "0 auto",
          background: "rgba(15, 23, 42, 0.4)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderRadius: 24,
          padding: 20,
          boxShadow: "0 20px 60px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,0.05)",
          border: "1px solid rgba(51, 65, 85, 0.3)",
        }}
      >
        {/* Enhanced Dark Sidebar */}
        <aside
          style={{
            background: "rgba(20, 25, 40, 0.85)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderRadius: 20,
            padding: "24px 14px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(51, 65, 85, 0.5)",
          }}
        >
          <Link
            to="/dashboard"
            style={sidebarBtn(isActive("/dashboard"))}
            onMouseEnter={(e) => {
              if (!isActive("/dashboard")) {
                e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
                e.currentTarget.style.color = "#60a5fa";
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive("/dashboard")) {
                e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
                e.currentTarget.style.color = "#94a3b8";
              }
            }}
          >
            <Truck size={20} />
          </Link>
          <Link
            to="/overview"
            style={sidebarBtn(isActive("/overview"))}
            onMouseEnter={(e) => {
              if (!isActive("/overview")) {
                e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
                e.currentTarget.style.color = "#60a5fa";
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive("/overview")) {
                e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
                e.currentTarget.style.color = "#94a3b8";
              }
            }}
          >
            <LayoutGrid size={20} />
          </Link>
          <Link
            to="/trips"
            style={sidebarBtn(isActive("/trips"))}
            onMouseEnter={(e) => {
              if (!isActive("/trips")) {
                e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
                e.currentTarget.style.color = "#60a5fa";
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive("/trips")) {
                e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
                e.currentTarget.style.color = "#94a3b8";
              }
            }}
          >
            <Navigation size={20} />
          </Link>
          <Link
            to="/messages"
            style={sidebarBtn(isActive("/messages"))}
            onMouseEnter={(e) => {
              if (!isActive("/messages")) {
                e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
                e.currentTarget.style.color = "#60a5fa";
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive("/messages")) {
                e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
                e.currentTarget.style.color = "#94a3b8";
              }
            }}
          >
            <MessageSquare size={20} />
          </Link>
          <Link
            to="/notifications"
            style={sidebarBtn(isActive("/notifications"))}
            onMouseEnter={(e) => {
              if (!isActive("/notifications")) {
                e.currentTarget.style.background = "rgba(59, 130, 246, 0.2)";
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
                e.currentTarget.style.color = "#60a5fa";
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive("/notifications")) {
                e.currentTarget.style.background = "rgba(30, 41, 59, 0.6)";
                e.currentTarget.style.transform = "none";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.3)";
                e.currentTarget.style.color = "#94a3b8";
              }
            }}
          >
            <Bell size={20} />
          </Link>
          <div style={{ flex: 1 }} />
        </aside>

        {/* Main Content */}
        <main
          style={{
            minWidth: 0,
            background: "rgba(15, 23, 42, 0.3)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            borderRadius: 16,
            overflow: "hidden",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.03)",
            border: "1px solid rgba(51, 65, 85, 0.3)",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
