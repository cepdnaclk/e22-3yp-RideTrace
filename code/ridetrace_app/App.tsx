import React, { useEffect, useState, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Colors } from './src/theme/tokens';
import {
  BikeRecord,
  GuardianEntry,
  TabKey,
  TelemetryData,
  UserRole,
  UserSession,
} from './src/types/ridetrace';
import {
  addGuardianToBike,
  cancelCrashAlertInCloud,
  extractGuardians,
  fetchLiveTelemetry,
  loadSavedSession,
  resolveUserBikes,
  revokeGuardianFromBike,
  saveSession,
} from './src/services/firebase';
import { SignInScreen } from './src/screens/SignInScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LiveMapScreen } from './src/screens/LiveMapScreen';
import { TripsScreen } from './src/screens/TripsScreen';
import { EmissionScreen } from './src/screens/EmissionScreen';
import { ProfileGuardiansScreen } from './src/screens/ProfileGuardiansScreen';
import { BottomTabBar } from './src/components/BottomTabBar';
import { CrashAlertModal } from './src/components/CrashAlertModal';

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

  // Restore saved session on launch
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
      }
      setBooting(false);
    })();
  }, []);

  // Poll live telemetry from Firebase RTDB every 2 seconds
  useEffect(() => {
    if (!session) return;
    const serial = activeBike?.device_serial || session.activeBikeSerial || 'RT-001';
    let mounted = true;

    const poll = async () => {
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

    poll();
    const timer = setInterval(poll, 2000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [session, activeBike?.device_serial]);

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
    setSession(newSession);
    setActiveBike(chosenBike);
    setGuardians(extractGuardians(chosenBike));
    setActiveTab(params.role === 'GUARDIAN' ? 'MAP' : 'HOME');
  };

  const handleSignOut = async () => {
    await saveSession(null);
    setSession(null);
    setActiveBike(null);
    setGuardians([]);
    setRouteHistory([]);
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
            onNavigate={setActiveTab}
            onSimulateCrash={() => setCrashModalVisible(true)}
          />
        )}
        {activeTab === 'MAP' && (
          <LiveMapScreen bike={activeBike} telemetry={telemetry} routeHistory={routeHistory} />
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
