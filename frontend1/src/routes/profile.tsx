import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { User, Truck, Save } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import {
  type DriverProfile,
  type VehicleProfile,
  getDriverProfile,
  getVehicleProfile,
  saveDriverProfile,
  saveVehicleProfile,
} from "@/lib/profile";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
});

const colors = {
  panel: "rgba(20, 25, 40, 0.85)",
  ink: "#f1f5f9",
  mute: "#94a3b8",
  line: "rgba(51, 65, 85, 0.5)",
  accent: "#2563eb",
  accentSoft: "rgba(59, 130, 246, 0.15)",
  green: "#22c55e",
};

const card: React.CSSProperties = {
  background: "rgba(20, 25, 40, 0.85)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  borderRadius: 16,
  padding: 24,
  border: "1px solid rgba(51, 65, 85, 0.5)",
  boxShadow: "0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  border: `1px solid rgba(51, 65, 85, 0.5)`,
  borderRadius: 10,
  fontSize: 13,
  outline: "none",
  background: "rgba(15, 23, 42, 0.6)",
  color: "#f1f5f9",
  transition: "all 0.2s ease",
};

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  color: "#94a3b8",
  textTransform: "uppercase",
  letterSpacing: 0.4,
  marginBottom: 6,
  display: "block",
};

function ProfilePage() {
  const [driver, setDriver] = useState<DriverProfile>(getDriverProfile);
  const [vehicle, setVehicle] = useState<VehicleProfile>(getVehicleProfile);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    saveDriverProfile(driver);
    saveVehicleProfile(vehicle);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AppLayout>
      <div style={{ padding: 24, background: "linear-gradient(135deg, #0a0e1a 0%, #1a1f2e 100%)", minHeight: "100vh" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          {/* Header */}
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, color: colors.ink }}>
              Profile Settings
            </h1>
            <p style={{ fontSize: 14, color: colors.mute, margin: "4px 0 0 0" }}>
              Manage your driver and vehicle information
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
            {/* Driver Profile */}
            <div style={card}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 24,
                  paddingBottom: 16,
                  borderBottom: `1px solid ${colors.line}`,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: colors.accentSoft,
                    color: colors.accent,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <User size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: colors.ink }}>
                    Driver Information
                  </h2>
                  <p style={{ fontSize: 12, color: colors.mute, margin: "2px 0 0 0" }}>
                    Your personal details
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={labelStyle}>Full Name</label>
                  <input
                    type="text"
                    value={driver.name}
                    onChange={(e) => setDriver({ ...driver, name: e.target.value })}
                    style={inputStyle}
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label style={labelStyle}>Driver ID</label>
                  <input
                    type="text"
                    value={driver.id}
                    onChange={(e) => setDriver({ ...driver, id: e.target.value })}
                    style={inputStyle}
                    placeholder="123-456-789"
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Phone</label>
                    <input
                      type="tel"
                      value={driver.phone}
                      onChange={(e) => setDriver({ ...driver, phone: e.target.value })}
                      style={inputStyle}
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Email</label>
                    <input
                      type="email"
                      value={driver.email}
                      onChange={(e) => setDriver({ ...driver, email: e.target.value })}
                      style={inputStyle}
                      placeholder="driver@example.com"
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                  <div>
                    <label style={labelStyle}>License Number</label>
                    <input
                      type="text"
                      value={driver.licenseNumber}
                      onChange={(e) =>
                        setDriver({ ...driver, licenseNumber: e.target.value })
                      }
                      style={inputStyle}
                      placeholder="D1234567"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>State</label>
                    <input
                      type="text"
                      value={driver.licenseState}
                      onChange={(e) =>
                        setDriver({ ...driver, licenseState: e.target.value })
                      }
                      style={inputStyle}
                      placeholder="IL"
                      maxLength={2}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Vehicle Profile */}
            <div style={card}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 24,
                  paddingBottom: 16,
                  borderBottom: `1px solid ${colors.line}`,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: "rgba(245, 158, 11, 0.15)",
                    color: "#f59e0b",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Truck size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: colors.ink }}>
                    Vehicle Information
                  </h2>
                  <p style={{ fontSize: 12, color: colors.mute, margin: "2px 0 0 0" }}>
                    Your truck specifications
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={labelStyle}>Vehicle Name / Model</label>
                  <input
                    type="text"
                    value={vehicle.name}
                    onChange={(e) => setVehicle({ ...vehicle, name: e.target.value })}
                    style={inputStyle}
                    placeholder="Freightliner Cascadia"
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={labelStyle}>License Plate</label>
                    <input
                      type="text"
                      value={vehicle.plate}
                      onChange={(e) => setVehicle({ ...vehicle, plate: e.target.value })}
                      style={inputStyle}
                      placeholder="6TRJ244"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Year</label>
                    <input
                      type="number"
                      value={vehicle.year}
                      onChange={(e) =>
                        setVehicle({ ...vehicle, year: Number(e.target.value) })
                      }
                      style={inputStyle}
                      placeholder="2020"
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Payload (lbs)</label>
                    <input
                      type="number"
                      value={vehicle.payloadLbs}
                      onChange={(e) =>
                        setVehicle({ ...vehicle, payloadLbs: Number(e.target.value) })
                      }
                      style={inputStyle}
                      placeholder="26000"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Load Volume (ft³)</label>
                    <input
                      type="number"
                      value={vehicle.loadVolumeFt3}
                      onChange={(e) =>
                        setVehicle({ ...vehicle, loadVolumeFt3: Number(e.target.value) })
                      }
                      style={inputStyle}
                      placeholder="938"
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Load Length (ft)</label>
                    <input
                      type="number"
                      value={vehicle.loadLengthFt}
                      onChange={(e) =>
                        setVehicle({ ...vehicle, loadLengthFt: Number(e.target.value) })
                      }
                      style={inputStyle}
                      placeholder="26"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Load Width (ft)</label>
                    <input
                      type="number"
                      value={vehicle.loadWidthFt}
                      onChange={(e) =>
                        setVehicle({ ...vehicle, loadWidthFt: Number(e.target.value) })
                      }
                      style={inputStyle}
                      placeholder="8"
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Carrier Name</label>
                  <input
                    type="text"
                    value={vehicle.carrierName}
                    onChange={(e) =>
                      setVehicle({ ...vehicle, carrierName: e.target.value })
                    }
                    style={inputStyle}
                    placeholder="Property Carrier"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div style={{ display: "flex", justifyContent: "center" }}>
            <button
              onClick={handleSave}
              style={{
                background: saved ? colors.green : "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                color: "#fff",
                border: "none",
                padding: "14px 32px",
                borderRadius: 12,
                fontWeight: 600,
                fontSize: 14,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 10,
                transition: "all 0.2s",
                boxShadow: saved ? "0 4px 12px rgba(34, 197, 94, 0.4)" : "0 4px 12px rgba(59, 130, 246, 0.4)",
              }}
              onMouseEnter={(e) => {
                if (!saved) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 6px 20px rgba(59, 130, 246, 0.5)";
                }
              }}
              onMouseLeave={(e) => {
                if (!saved) {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.4)";
                }
              }}
            >
              <Save size={18} />
              {saved ? "Saved Successfully!" : "Save Profile"}
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
