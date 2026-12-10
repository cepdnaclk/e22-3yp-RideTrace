import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  BikeRecord,
  GuardianEntry,
  TelemetryData,
  UserRole,
  UserSession,
} from '../types/ridetrace';

const SESSION_KEY = '@ridetrace_session_v2';

function getFirebaseBaseUrl(): string {
  const url = (process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || '').trim().replace(/\/$/, '');
  return url;
}

export function isFirebaseConfigured(): boolean {
  return Boolean(getFirebaseBaseUrl());
}

export async function loadSavedSession(): Promise<UserSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export async function saveSession(session: UserSession | null): Promise<void> {
  try {
    if (!session) {
      await AsyncStorage.removeItem(SESSION_KEY);
    } else {
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

function formatBikeName(val: Partial<BikeRecord>, fallbackSerial: string): string {
  const explicit = (val.device_name || '').trim();
  if (explicit && explicit.toUpperCase() !== fallbackSerial.toUpperCase()) {
    return explicit;
  }
  const combined = [val.bike_make, val.bike_model].filter(Boolean).join(' ').trim();
  if (combined) return combined;
  return explicit || fallbackSerial;
}

export async function fetchAllBikes(): Promise<BikeRecord[]> {
  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl) return [];

  try {
    const res = await fetch(`${baseUrl}/bikes.json`);
    if (!res.ok) return [];
    const data = (await res.json()) as Record<string, BikeRecord> | null;
    if (!data) return [];

    return Object.entries(data).map(([key, val]) => {
      const serial = val.device_serial || key;
      return {
        ...val,
        device_serial: serial,
        device_name: formatBikeName(val, serial),
        invite_code: val.invite_code || `RT-${serial.replace(/[^A-Z0-9]/gi, '').slice(-3)}-84K`,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchBikeBySerial(serial: string): Promise<BikeRecord | null> {
  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl || !serial) return null;

  try {
    const res = await fetch(`${baseUrl}/bikes/${encodeURIComponent(serial)}.json`);
    if (!res.ok) return null;
    const val = (await res.json()) as BikeRecord | null;
    if (!val) return null;

    const resolvedSerial = val.device_serial || serial;
    return {
      ...val,
      device_serial: resolvedSerial,
      device_name: formatBikeName(val, resolvedSerial),
      invite_code:
        val.invite_code || `RT-${resolvedSerial.replace(/[^A-Z0-9]/gi, '').slice(-3)}-84K`,
    };
  } catch {
    return null;
  }
}

export async function resolveUserBikes(
  email: string,
  role: UserRole,
  inviteCode?: string
): Promise<BikeRecord[]> {
  const normalized = email.trim().toLowerCase();
  const bikes = await fetchAllBikes();

  if (role === 'RIDER') {
    const owned = bikes.filter(
      (b) => b.owner_email && b.owner_email.trim().toLowerCase() === normalized
    );
    if (owned.length > 0) return owned;
    return bikes.slice(0, 1);
  }

  // GUARDIAN role: match by invite code or guardian email
  const code = (inviteCode || '').trim().toUpperCase();
  const linked = bikes.filter((b) => {
    if (code && (b.device_serial.toUpperCase() === code || (b.invite_code || '').toUpperCase() === code)) {
      return true;
    }
    if (!b.guardians) return false;
    return Object.values(b.guardians).some(
      (g) => g.email && g.email.trim().toLowerCase() === normalized && g.status !== 'REVOKED'
    );
  });

  if (linked.length > 0) return linked;
  return bikes.slice(0, 1);
}

export async function fetchLiveTelemetry(serial: string): Promise<TelemetryData | null> {
  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl || !serial) return null;

  try {
    const res = await fetch(`${baseUrl}/telemetry/${encodeURIComponent(serial)}.json`);
    if (!res.ok) return null;
    const raw = (await res.json()) as Record<string, any> | null;
    if (!raw) return null;

    return {
      speed: Number(raw.speed ?? 0),
      lean_angle: Number(raw.lean_angle ?? 0),
      accel_g: Number(raw.accel_g ?? 1.0),
      engine_temp: Number(raw.engine_temp ?? 0),
      battery_pct: Number(raw.battery_pct ?? 100),
      crash_state: Boolean(raw.crash_state ?? false),
      lat: Number(raw.lat ?? raw.latitude ?? 7.2545),
      lon: Number(raw.lon ?? raw.longitude ?? 80.5916),
      last_updated: Number(raw.last_updated ?? Math.floor(Date.now() / 1000)),
      monitor_connected: raw.monitor_connected !== undefined ? Boolean(raw.monitor_connected) : true,
      emission_connected: raw.emission_connected !== undefined ? Boolean(raw.emission_connected) : true,
    };
  } catch {
    return null;
  }
}

export async function cancelCrashAlertInCloud(serial: string): Promise<void> {
  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl || !serial) return;

  try {
    await fetch(`${baseUrl}/telemetry/${encodeURIComponent(serial)}.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crash_state: false,
        last_updated: Math.floor(Date.now() / 1000),
      }),
    });
  } catch {
    // Non-blocking fallback
  }
}

export function extractGuardians(bike: BikeRecord | null): GuardianEntry[] {
  if (!bike || !bike.guardians) return [];
  return Object.entries(bike.guardians).map(([id, g]) => ({
    id,
    name: g.name || g.email.split('@')[0],
    email: g.email,
    relation: g.relation || 'Family Guardian',
    status: g.status === 'REVOKED' ? 'REVOKED' : 'ACTIVE',
    addedAt: g.added_at || Math.floor(Date.now() / 1000),
  }));
}

export async function addGuardianToBike(
  serial: string,
  guardian: { name: string; email: string; relation: string }
): Promise<GuardianEntry> {
  const id = `guardian_${Date.now()}`;
  const entry: GuardianEntry = {
    id,
    name: guardian.name.trim(),
    email: guardian.email.trim().toLowerCase(),
    relation: guardian.relation.trim() || 'Family Guardian',
    status: 'ACTIVE',
    addedAt: Math.floor(Date.now() / 1000),
  };

  const baseUrl = getFirebaseBaseUrl();
  if (baseUrl && serial) {
    try {
      await fetch(`${baseUrl}/bikes/${encodeURIComponent(serial)}/guardians/${id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: entry.name,
          email: entry.email,
          relation: entry.relation,
          status: 'ACTIVE',
          added_at: entry.addedAt,
        }),
      });
    } catch {
      // Allow optimistic UI update
    }
  }

  return entry;
}

export async function revokeGuardianFromBike(serial: string, guardianId: string): Promise<void> {
  const baseUrl = getFirebaseBaseUrl();
  if (!baseUrl || !serial) return;

  try {
    await fetch(
      `${baseUrl}/bikes/${encodeURIComponent(serial)}/guardians/${encodeURIComponent(guardianId)}.json`,
      { method: 'DELETE' }
    );
  } catch {
    // Allow optimistic UI update
  }
}
