import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  StyleSheet,
} from 'react-native';
import {
  Bell,
  Gauge,
  Compass,
  Thermometer,
  BatteryCharging,
  ShieldCheck,
  Cpu,
  Wind,
  MapPin,
  AlertTriangle,
  ChevronRight,
  Lock,
  Radar,
} from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import {
  BikeRecord,
  GeoFenceConfig,
  ParkGuardConfig,
  SpeedLimitConfig,
  TabKey,
  TelemetryData,
  UserSession,
} from '../types/ridetrace';
import { SafetyRing } from '../components/SafetyRing';

interface HomeScreenProps {
  session: UserSession;
  bike: BikeRecord | null;
  telemetry: TelemetryData;
  isLiveConnected: boolean;
  geofence: GeoFenceConfig;
  parkGuard: ParkGuardConfig;
  speedLimit: SpeedLimitConfig;
  unreadAlerts: number;
  onToggleParkGuard: (enabled: boolean) => void;
  onUpdateSpeedLimit: (next: SpeedLimitConfig) => void;
  onOpenAlerts: () => void;
  onNavigate: (tab: TabKey) => void;
  onSimulateCrash: () => void;
}

const SPEED_LIMIT_PRESETS = [50, 60, 70, 80, 90];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  session,
  bike,
  telemetry,
  isLiveConnected,
  geofence,
  parkGuard,
  speedLimit,
  unreadAlerts,
  onToggleParkGuard,
  onUpdateSpeedLimit,
  onOpenAlerts,
  onNavigate,
  onSimulateCrash,
}) => {
  const [customSpeedText, setCustomSpeedText] = useState(String(speedLimit.limitKmh));

  useEffect(() => {
    setCustomSpeedText(String(speedLimit.limitKmh));
  }, [speedLimit.limitKmh]);

  const applyCustomSpeed = () => {
    const parsed = parseInt(customSpeedText.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed >= 20 && parsed <= 200) {
      onUpdateSpeedLimit({ enabled: true, limitKmh: parsed });
    }
  };

  const bikeTitle = bike?.device_name || session.activeBikeSerial || 'RideTrace Unit';
  const serial = bike?.device_serial || session.activeBikeSerial || 'RT-001';
  const safetyScore = telemetry.speed > 85 ? 82 : telemetry.lean_angle > 35 ? 88 : 94;
  const leanDir = telemetry.lean_angle >= 0 ? 'R' : 'L';
  const isOverspeed =
    session.role === 'GUARDIAN' && speedLimit.enabled && telemetry.speed > speedLimit.limitKmh;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.wordmark}>
            Ride<Text style={{ color: Colors.primary }}>Trace</Text>
          </Text>
          <Text style={styles.roleCaption}>
            {session.role === 'RIDER' ? 'Rider Console' : 'Guardian View'} • {session.email}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.bellBtn, CardShadow]}
          onPress={onOpenAlerts}
          activeOpacity={0.75}
        >
          <Bell size={19} color={Colors.textPrimary} />
          {unreadAlerts > 0 && <View style={styles.bellDot} />}
        </TouchableOpacity>
      </View>

      {/* Bike Selector & 4G Online Pill */}
      <View style={[styles.bikePill, CardShadow]}>
        <View style={styles.bikePillLeft}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isLiveConnected ? Colors.emerald : Colors.amber },
            ]}
          />
          <View>
            <Text style={styles.bikeName}>{bikeTitle}</Text>
            <Text style={styles.bikeSub}>
              {serial} • {isLiveConnected ? 'Online • 4G Connected' : 'Standby • Syncing'}
            </Text>
          </View>
        </View>
        <View style={styles.armedChip}>
          <ShieldCheck size={13} color={Colors.emerald} />
          <Text style={styles.armedChipText}>Armed</Text>
        </View>
      </View>

      {/* Guardian Overspeed Live Warning Banner */}
      {isOverspeed && (
        <View style={[styles.overspeedBanner, CardShadow]}>
          <AlertTriangle size={16} color="#FFFFFF" />
          <Text style={styles.overspeedBannerText}>
            Overspeed Alert: {Math.round(telemetry.speed)} km/h (Limit {speedLimit.limitKmh} km/h)
          </Text>
        </View>
      )}

      {/* Hero Safety Score + Mini Map Preview Card */}
      <View style={[styles.heroCard, CardShadow]}>
        <View style={styles.heroTopRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>Crash Detection Active</Text>
            </View>
            <Text style={styles.heroTitle}>Ride Safety Score</Text>
            <Text style={styles.heroDesc}>
              Crash detection is active with a 30-second safety countdown.
            </Text>
          </View>
          <SafetyRing
            size={92}
            strokeWidth={9}
            progress={safetyScore / 100}
            color={Colors.emerald}
            valueLabel={`${safetyScore}`}
            subLabel="/ 100"
          />
        </View>

        <TouchableOpacity
          style={styles.miniMapBar}
          onPress={() => onNavigate('MAP')}
          activeOpacity={0.8}
        >
          <View style={styles.miniMapLeft}>
            <View style={styles.miniMapIcon}>
              <MapPin size={16} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.miniMapTitle}>
                Live GPS &amp; Safe Zone {geofence.enabled ? '(Active)' : ''}
              </Text>
              <Text style={styles.miniMapCoords}>
                {telemetry.lat.toFixed(4)}° N, {telemetry.lon.toFixed(4)}° E
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* ROLE-SPECIFIC SAFETY GUARD */}
      {session.role === 'RIDER' ? (
        /* RIDER ONLY: Anti-Theft Park Guard */
        <View style={[styles.guardCard, CardShadow]}>
          <View style={styles.guardTopRow}>
            <View style={styles.guardLeft}>
              <View
                style={[
                  styles.guardIcon,
                  { backgroundColor: parkGuard.enabled ? Colors.emeraldSoft : Colors.surfaceMuted },
                ]}
              >
                <Lock size={18} color={parkGuard.enabled ? Colors.emerald : Colors.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guardTitle}>Anti-Theft Park Guard</Text>
                <Text style={styles.guardSub}>
                  {parkGuard.enabled
                    ? 'Locked at current spot • Alerts if bike moves >25m or tilts'
                    : 'Enable when parked to alert you of unauthorized movement'}
                </Text>
              </View>
            </View>
            <Switch
              value={parkGuard.enabled}
              onValueChange={onToggleParkGuard}
              trackColor={{ false: Colors.borderStrong, true: Colors.emerald }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      ) : (
        /* GUARDIAN ONLY: Speed Limit Alert (Overspeed Guard) */
        <View style={[styles.guardCard, CardShadow]}>
          <View style={styles.guardTopRow}>
            <View style={styles.guardLeft}>
              <View
                style={[
                  styles.guardIcon,
                  { backgroundColor: speedLimit.enabled ? Colors.amberSoft : Colors.surfaceMuted },
                ]}
              >
                <Gauge size={18} color={speedLimit.enabled ? Colors.amber : Colors.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guardTitle}>Overspeed Guard</Text>
                <Text style={styles.guardSub}>
                  {speedLimit.enabled
                    ? `Alerting when speed exceeds ${speedLimit.limitKmh} km/h`
                    : 'Get alerted when the motorcycle exceeds your speed limit'}
                </Text>
              </View>
            </View>
            <Switch
              value={speedLimit.enabled}
              onValueChange={(enabled) => onUpdateSpeedLimit({ ...speedLimit, enabled })}
              trackColor={{ false: Colors.borderStrong, true: Colors.amber }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.speedChipsRow}>
            {SPEED_LIMIT_PRESETS.map((kmh) => {
              const selected = speedLimit.limitKmh === kmh;
              return (
                <TouchableOpacity
                  key={kmh}
                  style={[styles.speedChip, selected && styles.speedChipActive]}
                  onPress={() => onUpdateSpeedLimit({ enabled: true, limitKmh: kmh })}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.speedChipText, selected && styles.speedChipTextActive]}>
                    {kmh}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.customSpeedRow}>
            <TextInput
              style={styles.customSpeedInput}
              value={customSpeedText}
              onChangeText={(t) => setCustomSpeedText(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="Custom limit (km/h)"
              placeholderTextColor={Colors.textMuted}
              returnKeyType="done"
              onSubmitEditing={applyCustomSpeed}
            />
            <Text style={styles.customSpeedUnit}>km/h</Text>
            <TouchableOpacity
              style={styles.customSpeedBtn}
              onPress={applyCustomSpeed}
              activeOpacity={0.85}
            >
              <Text style={styles.customSpeedBtnText}>Set Limit</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Quick Safe Zone Shortcut */}
      <TouchableOpacity
        style={[styles.fenceShortcut, CardShadow]}
        onPress={() => onNavigate('MAP')}
        activeOpacity={0.8}
      >
        <View style={styles.guardLeft}>
          <View style={[styles.guardIcon, { backgroundColor: Colors.primarySoft }]}>
            <Radar size={18} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.guardTitle}>Safe Zone</Text>
            <Text style={styles.guardSub}>
              {geofence.enabled
                ? `Active • ${geofence.radiusMeters >= 1000 ? `${geofence.radiusMeters / 1000} km` : `${geofence.radiusMeters}m`} radius`
                : 'Tap to configure your Safe Zone on the map'}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={Colors.textMuted} />
      </TouchableOpacity>

      {/* Live Telemetry 2x2 Grid */}
      <Text style={styles.sectionTitle}>Live Telemetry</Text>
      <View style={styles.grid}>
        <View style={[styles.metricCard, CardShadow]}>
          <View style={[styles.metricIconWrap, { backgroundColor: Colors.primarySoft }]}>
            <Gauge size={18} color={Colors.primary} />
          </View>
          <Text style={styles.metricLabel}>Speed</Text>
          <Text style={styles.metricValue}>
            {Math.round(telemetry.speed)}
            <Text style={styles.metricUnit}> km/h</Text>
          </Text>
        </View>

        <View style={[styles.metricCard, CardShadow]}>
          <View style={[styles.metricIconWrap, { backgroundColor: '#F3E8FF' }]}>
            <Compass size={18} color="#7C3AED" />
          </View>
          <Text style={styles.metricLabel}>Lean Angle</Text>
          <Text style={styles.metricValue}>
            {Math.abs(telemetry.lean_angle).toFixed(1)}°
            <Text style={styles.metricUnit}> {leanDir}</Text>
          </Text>
        </View>

        <View style={[styles.metricCard, CardShadow]}>
          <View style={[styles.metricIconWrap, { backgroundColor: Colors.amberSoft }]}>
            <Thermometer size={18} color={Colors.amber} />
          </View>
          <Text style={styles.metricLabel}>Engine Temp</Text>
          <Text style={styles.metricValue}>
            {telemetry.engine_temp.toFixed(0)}
            <Text style={styles.metricUnit}> °C</Text>
          </Text>
        </View>

        <View style={[styles.metricCard, CardShadow]}>
          <View style={[styles.metricIconWrap, { backgroundColor: Colors.emeraldSoft }]}>
            <BatteryCharging size={18} color={Colors.emerald} />
          </View>
          <Text style={styles.metricLabel}>Backup Battery</Text>
          <Text style={styles.metricValue}>
            {Math.round(telemetry.battery_pct)}
            <Text style={styles.metricUnit}>%</Text>
          </Text>
        </View>
      </View>

      {/* Connected Modules */}
      <Text style={styles.sectionTitle}>Connected Modules</Text>
      <View style={styles.addonsRow}>
        <View style={[styles.addonCard, CardShadow]}>
          <View style={[styles.addonIcon, { backgroundColor: Colors.primarySoft }]}>
            <Cpu size={16} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.addonName}>Handlebar Monitor</Text>
            <Text style={[styles.addonStatus, { color: Colors.emerald }]}>
              {telemetry.monitor_connected ? 'Connected' : 'Not Detected'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.addonCard, CardShadow]}
          onPress={() => onNavigate('EMISSION')}
          activeOpacity={0.8}
        >
          <View style={[styles.addonIcon, { backgroundColor: Colors.emeraldSoft }]}>
            <Wind size={16} color={Colors.emerald} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.addonName}>Emission Module</Text>
            <Text style={[styles.addonStatus, { color: Colors.emerald }]}>
              {telemetry.emission_connected ? 'Ready' : 'Not Detected'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Emergency SOS Action */}
      <TouchableOpacity
        style={styles.testCrashBtn}
        onPress={onSimulateCrash}
        activeOpacity={0.8}
      >
        <AlertTriangle size={16} color={Colors.coral} />
        <Text style={styles.testCrashText}>Emergency SOS</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  wordmark: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  roleCaption: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.coral,
  },
  bikePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginBottom: 14,
  },
  bikePillLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  bikeName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  bikeSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  armedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.emeraldSoft,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  armedChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald,
  },
  overspeedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.coral,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
  },
  overspeedBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primarySoft,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  heroDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
    marginTop: 4,
  },
  miniMapBar: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniMapLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  miniMapIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniMapTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  miniMapCoords: {
    fontSize: 11,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  guardCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  guardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  guardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  guardIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  guardSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 15,
  },
  speedChipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  speedChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
  },
  speedChipActive: {
    backgroundColor: Colors.amber,
  },
  speedChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  speedChipTextActive: {
    color: '#FFFFFF',
  },
  customSpeedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  customSpeedInput: {
    flex: 1,
    height: 40,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  customSpeedUnit: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  customSpeedBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customSpeedBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  fenceShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  metricCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  metricIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  addonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  addonCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
  },
  addonIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addonName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  addonStatus: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  testCrashBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.coralSoft,
    borderWidth: 1,
    borderColor: Colors.coralBorder,
    borderRadius: Radii.md,
    paddingVertical: 13,
  },
  testCrashText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.coral,
  },
});
