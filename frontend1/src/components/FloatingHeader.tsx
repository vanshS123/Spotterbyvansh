import { Link, useNavigate } from "@tanstack/react-router";
import { User, ChevronDown, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import { logout } from "@/lib/auth";
import { getDriverProfile } from "@/lib/profile";

const colors = {
  ink: "#f1f5f9",
  mute: "#94a3b8",
  line: "rgba(51, 65, 85, 0.5)",
};

export default function FloatingHeader() {
  const navigate = useNavigate();
  const driver = getDriverProfile();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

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

  return (
    <>
      {/* Pulse animation keyframes */}
      <style>{`
        @keyframes pulse-dot {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>

      <header
        style={{
          position: "fixed",
          top: 24,
          left: 24,
          right: 24,
          zIndex: 1000,
          background: "rgba(23, 23, 42, 0.85)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderRadius: 20,
          padding: "6px 24px",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
          border: "1px solid rgba(51, 65, 85, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Left: Project Name - Matching Landing Page Style */}
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 10,
            textDecoration: "none",
            color: colors.ink,
            transition: "all 0.2s ease",
            fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateX(4px)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateX(0)";
          }}
        >
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "#3b82f6",
              marginBottom: 6,
              animation: "pulse-dot 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
            }}
          />
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1 }}>
            Spotter
          </span>
          <span
            style={{
              fontSize: 10,
              fontFamily: "ui-monospace, monospace",
              textTransform: "uppercase",
              letterSpacing: "0.25em",
              opacity: 0.6,
              marginBottom: 2,
              fontWeight: 500,
            }}
          >
            by Vansh
          </span>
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
    </>
  );
}
