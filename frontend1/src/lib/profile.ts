export interface DriverProfile {
  name: string;
  id: string;
  avatar: string;
  phone: string;
  email: string;
  licenseNumber: string;
  licenseState: string;
}

export interface VehicleProfile {
  name: string;
  plate: string;
  payloadLbs: number;
  loadVolumeFt3: number;
  loadLengthFt: number;
  loadWidthFt: number;
  carrierName: string;
  vin: string;
  year: number;
}

export const DEFAULT_DRIVER: DriverProfile = {
  name: "James Lubin",
  id: "236-542-097",
  avatar:
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&crop=faces",
  phone: "+1 (555) 123-4567",
  email: "james.lubin@example.com",
  licenseNumber: "D1234567",
  licenseState: "IL",
};

export const DEFAULT_VEHICLE: VehicleProfile = {
  name: "Freightliner Cascadia",
  plate: "6TRJ244",
  payloadLbs: 26000,
  loadVolumeFt3: 938,
  loadLengthFt: 26,
  loadWidthFt: 8,
  carrierName: "Property Carrier",
  vin: "1FUJGHDV8CLBP1234",
  year: 2020,
};

export function getDriverProfile(): DriverProfile {
  if (typeof window === "undefined") return DEFAULT_DRIVER;
  const saved = localStorage.getItem("driverProfile");
  return saved ? JSON.parse(saved) : DEFAULT_DRIVER;
}

export function getVehicleProfile(): VehicleProfile {
  if (typeof window === "undefined") return DEFAULT_VEHICLE;
  const saved = localStorage.getItem("vehicleProfile");
  return saved ? JSON.parse(saved) : DEFAULT_VEHICLE;
}

export function saveDriverProfile(profile: DriverProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("driverProfile", JSON.stringify(profile));
}

export function saveVehicleProfile(profile: VehicleProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("vehicleProfile", JSON.stringify(profile));
}
