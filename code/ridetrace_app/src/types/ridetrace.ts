export type UserRole = 'RIDER' | 'GUARDIAN';

export type TabKey = 'HOME' | 'MAP' | 'TRIPS' | 'EMISSION' | 'PROFILE';

export interface UserSession {
  email: string;
  name: string;
  role: UserRole;
  activeBikeSerial: string;
}

export interface GuardianEntry {
  id: string;
  name: string;
  email: string;
  relation: string;
  status: 'ACTIVE' | 'REVOKED';
  addedAt: number;
}

export interface BikeRecord {
  device_serial: string;
  device_name: string;
  bike_make?: string;
  bike_model?: string;
  engine_cc?: number;
  firmware_version?: string;
  owner_name?: string;
  owner_email?: string;
  emergency_mobile?: string;
  status: string;
  invite_code?: string;
  guardians?: Record<
    string,
    {
      name?: string;
      email: string;
      relation?: string;
      status: string;
      added_at?: number;
    }
  >;
}

export interface TelemetryData {
  speed: number;
  lean_angle: number;
  accel_g: number;
  engine_temp: number;
  battery_pct: number;
  crash_state: boolean;
  lat: number;
  lon: number;
  last_updated: number;
  monitor_connected?: boolean;
  emission_connected?: boolean;
}

export interface EmissionReading {
  co_pct: number;
  hc_ppm: number;
  co2_pct: number;
  smoke_pct: number;
  ambient_temp_c: number;
  humidity_pct: number;
  verdict: 'LIKELY_PASS' | 'BORDERLINE' | 'LIKELY_FAIL';
  tested_at: string;
}

export interface TripRecord {
  id: string;
  dateLabel: string;
  route: string;
  distanceKm: number;
  durationMin: number;
  maxSpeedKmh: number;
  safetyScore: number;
  events: string[];
}

export interface GeoFenceConfig {
  enabled: boolean;
  centerLat: number;
  centerLon: number;
  radiusMeters: number;
}

export interface ParkGuardConfig {
  enabled: boolean;
  parkedLat: number;
  parkedLon: number;
  lockedAt: number;
}

export interface SpeedLimitConfig {
  enabled: boolean;
  limitKmh: number;
}

export interface LocalSafetySettings {
  geofence: GeoFenceConfig;
  parkGuard: ParkGuardConfig;
  speedLimit: SpeedLimitConfig;
}

export interface SafetyAlertItem {
  id: string;
  type: 'GEOFENCE' | 'PARK_GUARD' | 'OVERSPEED' | 'CRASH';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}
