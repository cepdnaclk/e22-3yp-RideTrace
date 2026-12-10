import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  SafeAreaView,
  View,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar as RNStatusBar,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Colors } from './src/theme/tokens';
import {
  BikeRecord,
  GeoFenceConfig,
  GuardianEntry,
  LocalSafetySettings,
  SafetyAlertItem,
  SpeedLimitConfig,
  TabKey,
  TelemetryData,
  UserRole,
  UserSession,
} from './src/types/ridetrace';
import {
  addGuardianToBike,
  cancelCrashAlertInCloud,
  extractGuardians,
  fetchBikeBySerial,
  fetchLiveTelemetry,
  loadSavedSession,
  resolveUserBikes,
  revokeGuardianFromBike,
  saveSession,
} from './src/services/firebase';
import {
  DEFAULT_SAFETY_SETTINGS,
  calculateDistanceMeters,
  loadLocalSafetySettings,
  saveLocalSafetySettings,
} from './src/services/safety';
import { SignInScreen } from './src/screens/SignInScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LiveMapScreen } from './src/screens/LiveMapScreen';
import { TripsScreen } from './src/screens/TripsScreen';
import { EmissionScreen } from './src/screens/EmissionScreen';
import { ProfileGuardiansScreen } from './src/screens/ProfileGuardiansScreen';
import { BottomTabBar } from './src/components/BottomTabBar';
import { CrashAlertModal } from './src/components/CrashAlertModal';
import { AlertsModal } from './src/components/AlertsModal';

const DEFAULT_TELEMETRY: TelemetryData = {
  speed: 0,
  lean_angle: 0,
  accel_g: 1.0,
  engine_temp: 42,
  battery_pct: 96,
  crash_state: false,
  lat: 7.2545,
  lon: 80.5916,
  last_updated: Math.floor(Date.now() / 1000),
  monitor_connected: true,
  emission_connected: true,
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<UserSession | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('HOME');
  const [activeBike, setActiveBike] = useState<BikeRecord | null>(null);
  const [guardians, setGuardians] = useState<GuardianEntry[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryData>(DEFAULT_TELEMETRY);
  const [routeHistory, setRouteHistory] = useState<{ latitude: number; longitude: number }[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [crashModalVisible, setCrashModalVisible] = useState(false);

  // Per-phone local safety settings (Geo-Fence, Rider Park Guard, Guardian Speed Limit)
  const [safetySettings, setSafetySettings] =
    useState<LocalSafetySettings>(DEFAULT_SAFETY_SETTINGS);
  const [alerts, setAlerts] = useState<SafetyAlertItem[]>([]);
  const [alertsModalVisible, setAlertsModalVisible] = useState(false);

  // Latch refs so alerts fire once per breach transition instead of every 2s
  const geofenceBreachedRef = useRef(false);
  const parkGuardBreachedRef = useRef(false);
  const overspeedBreachedRef = useRef(false);

  const pushLocalAlert = useCallback(
    (type: SafetyAlertItem['type'], title: string, message: string) => {
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const item: SafetyAlertItem = {
        id: `${type}_${Date.now()}`,
        type,
        title,
        message,
        timestamp: nowStr,
        read: false,
      };
      setAlerts((prev) => [item, ...prev].slice(0, 30));
      Alert.alert(title, message);
    },
    []
  );

  // Restore saved session & local safety settings on launch
  useEffect(() => {
    (async () => {
      const saved = await loadSavedSession();
      if (saved) {
        setSession(saved);
        const bikes = await resolveUserBikes(saved.email, saved.role);
        const matched =
          bikes.find((b) => b.device_serial === saved.activeBikeSerial) || bikes[0] || null;
        setActiveBike(matched);
        setGuardians(extractGuardians(matched));
        const localCfg = await loadLocalSafetySettings(
          saved.email,
          matched?.device_serial || saved.activeBikeSerial
        );
        setSafetySettings(localCfg);
      }
      setBooting(false);
    })();
  }, []);

  // Poll live telemetry (every 2s) and cloud bike metadata (every 10s) from Firebase RTDB
  useEffect(() => {
    if (!session) return;
    const serial = activeBike?.device_serial || session.activeBikeSerial || 'RT-001';
    let mounted = true;

    const pollTelemetry = async () => {
      const live = await fetchLiveTelemetry(serial);
      if (!mounted) return;
      if (live) {
        setTelemetry(live);
        setIsLiveConnected(true);
        setRouteHistory((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.latitude === live.lat && last.longitude === live.lon) return prev;
          return [...prev.slice(-24), { latitude: live.lat, longitude: live.lon }];
        });
        if (live.crash_state) {
          setCrashModalVisible(true);
        }
      } else {
        setIsLiveConnected(false);
      }
    };

    const pollBikeMeta = async () => {
      const freshBike = await fetchBikeBySerial(serial);
      if (!mounted || !freshBike) return;
      setActiveBike(freshBike);
      setGuardians(extractGuardians(freshBike));
    };

    pollTelemetry();
    pollBikeMeta();
    const telemetryTimer = setInterval(pollTelemetry, 2000);
    const bikeTimer = setInterval(pollBikeMeta, 10000);
    return () => {
      mounted = false;
      clearInterval(telemetryTimer);
      clearInterval(bikeTimer);
    };
  }, [session, activeBike?.device_serial]);

  // Evaluate local per-phone safety rules whenever telemetry or settings update
  useEffect(() => {
    if (!session || !isLiveConnected) return;
    const serial = activeBike?.device_serial || session.activeBikeSerial || 'RT-001';

    // 1. Geo-Fence Safe Zone (Private to this phone — Rider or Guardian)
    if (safetySettings.geofence.enabled) {
      const dist = calculateDistanceMeters(
        safetySettings.geofence.centerLat,
        safetySettings.geofence.centerLon,
        telemetry.lat,
        telemetry.lon
      );
      const breached = dist > safetySettings.geofence.radiusMeters;
      if (breached && !geofenceBreachedRef.current) {
        geofenceBreachedRef.current = true;
        pushLocalAlert(
          'GEOFENCE',
          'Safe Zone Breach Alert',
          `${serial} exited your Safe Zone (${Math.round(dist)}m from center).`
        );
      } else if (!breached) {
        geofenceBreachedRef.current = false;
      }
    } else {
      geofenceBreachedRef.current = false;
    }

    // 2. Anti-Theft Park Guard (RIDER ONLY)
    if (session.role === 'RIDER' && safetySettings.parkGuard.enabled) {
      const moveDist = calculateDistanceMeters(
        safetySettings.parkGuard.parkedLat,
        safetySettings.parkGuard.parkedLon,
        telemetry.lat,
        telemetry.lon
      );
      const suspicious =
        moveDist > 25 || telemetry.speed > 3 || Math.abs(telemetry.lean_angle) > 15;
      if (suspicious && !parkGuardBreachedRef.current) {
        parkGuardBreachedRef.current = true;
        pushLocalAlert(
          'PARK_GUARD',
          'Anti-Theft Park Guard Alert',
          `Unauthorized movement detected on ${serial} while parked (${Math.round(moveDist)}m moved).`
        );
      } else if (!suspicious) {
        parkGuardBreachedRef.current = false;
      }
    } else {
      parkGuardBreachedRef.current = false;
    }

    // 3. Overspeed Guard (GUARDIAN ONLY)
    if (session.role === 'GUARDIAN' && safetySettings.speedLimit.enabled) {
      const exceeded = telemetry.speed > safetySettings.speedLimit.limitKmh;
      if (exceeded && !overspeedBreachedRef.current) {
        overspeedBreachedRef.current = true;
        pushLocalAlert(
          'OVERSPEED',
          'Overspeed Alert',
          `${serial} reached ${Math.round(telemetry.speed)} km/h (limit set to ${safetySettings.speedLimit.limitKmh} km/h).`
        );
      } else if (!exceeded) {
        overspeedBreachedRef.current = false;
      }
    } else {
      overspeedBreachedRef.current = false;
    }
  }, [session, activeBike?.device_serial, isLiveConnected, telemetry, safetySettings, pushLocalAlert]);

  const persistSafety = useCallback(
    (next: LocalSafetySettings) => {
      setSafetySettings(next);
      if (session) {
        const serial = activeBike?.device_serial || session.activeBikeSerial || 'RT-001';
        saveLocalSafetySettings(session.email, serial, next);
      }
    },
    [session, activeBike?.device_serial]
  );

  const handleUpdateGeofence = useCallback(
    (geofence: GeoFenceConfig) => {
      geofenceBreachedRef.current = false;
      persistSafety({ ...safetySettings, geofence });
    },
    [safetySettings, persistSafety]
  );

  const handleToggleParkGuard = useCallback(
    (enabled: boolean) => {
      parkGuardBreachedRef.current = false;
      persistSafety({
        ...safetySettings,
        parkGuard: {
          enabled,
          parkedLat: telemetry.lat,
          parkedLon: telemetry.lon,
          lockedAt: enabled ? Date.now() : 0,
        },
      });
    },
    [safetySettings, telemetry.lat, telemetry.lon, persistSafety]
  );

  const handleUpdateSpeedLimit = useCallback(
    (speedLimit: SpeedLimitConfig) => {
      overspeedBreachedRef.current = false;
      persistSafety({ ...safetySettings, speedLimit });
    },
    [safetySettings, persistSafety]
  );

  const handleSignIn = async (params: {
    email: string;
    password: string;
    role: UserRole;
    inviteCode?: string;
  }) => {
    const bikes = await resolveUserBikes(params.email, params.role, params.inviteCode);
    const chosenBike = bikes[0] || null;
    const serial = chosenBike?.device_serial || 'RT-001';

    const newSession: UserSession = {
      email: params.email,
      name: chosenBike?.owner_name || params.email.split('@')[0],
      role: params.role,
      activeBikeSerial: serial,
    };

    await saveSession(newSession);
    const localCfg = await loadLocalSafetySettings(newSession.email, serial);
    setSession(newSession);
    setActiveBike(chosenBike);
    setGuardians(extractGuardians(chosenBike));
    setSafetySettings(localCfg);
    setAlerts([]);
    setActiveTab(params.role === 'GUARDIAN' ? 'MAP' : 'HOME');
  };

  const handleSignOut = async () => {
    await saveSession(null);
    setSession(null);
    setActiveBike(null);
    setGuardians([]);
    setRouteHistory([]);
    setAlerts([]);
    setCrashModalVisible(false);
  };

  const handleCancelCrash = useCallback(async () => {
    setCrashModalVisible(false);
    const serial = activeBike?.device_serial || session?.activeBikeSerial || 'RT-001';
    setTelemetry((prev) => ({ ...prev, crash_state: false }));
    await cancelCrashAlertInCloud(serial);
  }, [activeBike?.device_serial, session?.activeBikeSerial]);

  const handleConfirmSos = useCallback(() => {
    // Cloud alert / SMS fallback dispatch hook
  }, []);

  const handleAddGuardian = async (g: { name: string; email: string; relation: string }) => {
    const serial = activeBike?.device_serial || session?.activeBikeSerial || 'RT-001';
    const entry = await addGuardianToBike(serial, g);
    setGuardians((prev) => [...prev, entry]);
  };

  const handleRevokeGuardian = async (guardianId: string) => {
    const serial = activeBike?.device_serial || session?.activeBikeSerial || 'RT-001';
    await revokeGuardianFromBike(serial, guardianId);
    setGuardians((prev) => prev.filter((item) => item.id !== guardianId));
  };

  const handleOpenAlerts = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
    setAlertsModalVisible(true);
  };

  const unreadAlerts = alerts.filter((a) => !a.read).length;

  if (booting) {
    return (
      <SafeAreaView style={styles.bootWrap}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={Colors.primary} />
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <>
        <StatusBar style="dark" />
        <SignInScreen onSignIn={handleSignIn} />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.screenArea}>
        {activeTab === 'HOME' && (
          <HomeScreen
            session={session}
            bike={activeBike}
            telemetry={telemetry}
            isLiveConnected={isLiveConnected}
            geofence={safetySettings.geofence}
            parkGuard={safetySettings.parkGuard}
            speedLimit={safetySettings.speedLimit}
            unreadAlerts={unreadAlerts}
            onToggleParkGuard={handleToggleParkGuard}
            onUpdateSpeedLimit={handleUpdateSpeedLimit}
            onOpenAlerts={handleOpenAlerts}
            onNavigate={setActiveTab}
            onSimulateCrash={() => setCrashModalVisible(true)}
          />
        )}
        {activeTab === 'MAP' && (
          <LiveMapScreen
            role={session.role}
            bike={activeBike}
            telemetry={telemetry}
            routeHistory={routeHistory}
            geofence={safetySettings.geofence}
            parkGuard={safetySettings.parkGuard}
            onUpdateGeofence={handleUpdateGeofence}
          />
        )}
        {activeTab === 'TRIPS' && <TripsScreen />}
        {activeTab === 'EMISSION' && <EmissionScreen />}
        {activeTab === 'PROFILE' && (
          <ProfileGuardiansScreen
            session={session}
            bike={activeBike}
            guardians={guardians}
            onAddGuardian={handleAddGuardian}
            onRevokeGuardian={handleRevokeGuardian}
            onSignOut={handleSignOut}
          />
        )}
      </View>

      <BottomTabBar activeTab={activeTab} onSelect={setActiveTab} />

      <CrashAlertModal
        visible={crashModalVisible}
        bikeName={activeBike?.device_name || session.activeBikeSerial}
        guardianCount={guardians.length}
        lat={telemetry.lat}
        lon={telemetry.lon}
        onCancel={handleCancelCrash}
        onConfirmSos={handleConfirmSos}
      />

      <AlertsModal
        visible={alertsModalVisible}
        alerts={alerts}
        onClose={() => setAlertsModalVisible(false)}
        onClearAll={() => setAlerts([])}
      />
    </SafeAreaView>
  );
}

const ANDROID_TOP_INSET = Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 36) : 0;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: ANDROID_TOP_INSET,
  },
  screenArea: {
    flex: 1,
  },
  bootWrap: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: ANDROID_TOP_INSET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
