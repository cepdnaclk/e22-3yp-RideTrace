import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocalSafetySettings } from '../types/ridetrace';

export const DEFAULT_SAFETY_SETTINGS: LocalSafetySettings = {
  geofence: {
    enabled: false,
    centerLat: 7.2545,
    centerLon: 80.5916,
    radiusMeters: 500,
  },
  parkGuard: {
    enabled: false,
    parkedLat: 7.2545,
    parkedLon: 80.5916,
    lockedAt: 0,
  },
  speedLimit: {
    enabled: false,
    limitKmh: 70,
  },
};

function storageKey(email: string, serial: string): string {
  return `@ridetrace_safety_${email.toLowerCase()}_${serial.toUpperCase()}`;
}

export async function loadLocalSafetySettings(
  email: string,
  serial: string
): Promise<LocalSafetySettings> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(email, serial));
    if (!raw) return DEFAULT_SAFETY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<LocalSafetySettings>;
    return {
      geofence: { ...DEFAULT_SAFETY_SETTINGS.geofence, ...(parsed.geofence || {}) },
      parkGuard: { ...DEFAULT_SAFETY_SETTINGS.parkGuard, ...(parsed.parkGuard || {}) },
      speedLimit: { ...DEFAULT_SAFETY_SETTINGS.speedLimit, ...(parsed.speedLimit || {}) },
    };
  } catch {
    return DEFAULT_SAFETY_SETTINGS;
  }
}

export async function saveLocalSafetySettings(
  email: string,
  serial: string,
  settings: LocalSafetySettings
): Promise<void> {
  try {
    await AsyncStorage.setItem(storageKey(email, serial), JSON.stringify(settings));
  } catch {
    // Ignore storage errors gracefully
  }
}

/**
 * Computes great-circle distance in meters between two WGS84 coordinates (Haversine formula).
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
