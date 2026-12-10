import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Share, Switch } from 'react-native';
import MapView, { Circle, Marker, Polyline, PROVIDER_GOOGLE, MapPressEvent } from 'react-native-maps';
import {
  Crosshair,
  Navigation,
  Share2,
  Thermometer,
  BatteryCharging,
  Wifi,
  Radar,
  AlertTriangle,
  Lock,
} from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import {
  BikeRecord,
  GeoFenceConfig,
  ParkGuardConfig,
  TelemetryData,
  UserRole,
} from '../types/ridetrace';
import { calculateDistanceMeters } from '../services/safety';

interface LiveMapScreenProps {
  role: UserRole;
  bike: BikeRecord | null;
  telemetry: TelemetryData;
  routeHistory: { latitude: number; longitude: number }[];
  geofence: GeoFenceConfig;
  parkGuard: ParkGuardConfig;
  onUpdateGeofence: (next: GeoFenceConfig) => void;
}

const RADIUS_OPTIONS = [
  { label: '200m', meters: 200 },
  { label: '500m', meters: 500 },
  { label: '1 km', meters: 1000 },
  { label: '2 km', meters: 2000 },
  { label: '5 km', meters: 5000 },
];

export const LiveMapScreen: React.FC<LiveMapScreenProps> = ({
  role,
  bike,
  telemetry,
  routeHistory,
  geofence,
  parkGuard,
  onUpdateGeofence,
}) => {
  const mapRef = useRef<MapView | null>(null);
  const [showFenceControls, setShowFenceControls] = useState(false);

  const bikeTitle = bike?.device_name || 'Yamaha FZ';
  const serial = bike?.device_serial || 'RT-001';

  const distanceFromFence = geofence.enabled
    ? calculateDistanceMeters(
        geofence.centerLat,
        geofence.centerLon,
        telemetry.lat,
        telemetry.lon
      )
    : 0;
  const isGeofenceBreached = geofence.enabled && distanceFromFence > geofence.radiusMeters;

  const recenter = () => {
    mapRef.current?.animateToRegion(
      {
        latitude: telemetry.lat,
        longitude: telemetry.lon,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      450
    );
  };

  const handleShareLocation = async () => {
    const mapsUrl = `https://maps.google.com/?q=${telemetry.lat},${telemetry.lon}`;
    await Share.share({
      message: `RideTrace Live Location (${bikeTitle} - ${serial}): ${mapsUrl}`,
    });
  };

  const handleMapPress = (e: MapPressEvent) => {
    if (!showFenceControls) return;
    const { latitude, longitude } = e.nativeEvent.coordinate;
    onUpdateGeofence({
      ...geofence,
      enabled: true,
      centerLat: latitude,
      centerLon: longitude,
    });
  };

  const handleToggleFence = (enabled: boolean) => {
    if (enabled) {
      // If turning on for the first time or far away, anchor near current bike if still at default
      onUpdateGeofence({
        ...geofence,
        enabled: true,
        centerLat: geofence.centerLat || telemetry.lat,
        centerLon: geofence.centerLon || telemetry.lon,
      });
    } else {
      onUpdateGeofence({ ...geofence, enabled: false });
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        onPress={handleMapPress}
        initialRegion={{
          latitude: telemetry.lat,
          longitude: telemetry.lon,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        }}
      >
        {routeHistory.length > 1 && (
          <Polyline
            coordinates={routeHistory}
            strokeColor={Colors.primary}
            strokeWidth={4}
          />
        )}

        {/* Per-Phone Safe Zone Geo-Fence Circle */}
        {geofence.enabled && (
          <Circle
            center={{ latitude: geofence.centerLat, longitude: geofence.centerLon }}
            radius={geofence.radiusMeters}
            strokeColor={isGeofenceBreached ? Colors.coral : Colors.primary}
            strokeWidth={2}
            fillColor={
              isGeofenceBreached
                ? 'rgba(239, 68, 68, 0.14)'
                : 'rgba(29, 99, 237, 0.12)'
            }
          />
        )}

        {/* Rider-Only Anti-Theft Park Guard Perimeter (25m) */}
        {role === 'RIDER' && parkGuard.enabled && (
          <Circle
            center={{ latitude: parkGuard.parkedLat, longitude: parkGuard.parkedLon }}
            radius={25}
            strokeColor={Colors.emerald}
            strokeWidth={2}
            fillColor="rgba(16, 185, 129, 0.16)"
          />
        )}

        <Marker
          coordinate={{ latitude: telemetry.lat, longitude: telemetry.lon }}
          title={`${bikeTitle} (${serial})`}
          description={`Speed: ${Math.round(telemetry.speed)} km/h • Lean: ${telemetry.lean_angle.toFixed(1)}°`}
        >
          <View style={styles.markerHalo}>
            <View style={styles.markerCore} />
          </View>
        </Marker>
      </MapView>

      {/* Top Floating Bar */}
      <View style={[styles.topBar, CardShadow]}>
        <View style={styles.topBarLeft}>
          <View style={styles.liveDot} />
          <View>
            <Text style={styles.topTitle}>
              {bikeTitle} • {serial}
            </Text>
            <Text style={styles.topSub}>
              {telemetry.speed > 2 ? 'Moving • 4G Live' : 'Parked • Monitoring'}
            </Text>
          </View>
        </View>
        <View style={styles.topActions}>
          <TouchableOpacity
            style={[
              styles.iconActionBtn,
              (showFenceControls || geofence.enabled) && styles.iconActionBtnActive,
            ]}
            onPress={() => setShowFenceControls((v) => !v)}
            activeOpacity={0.75}
          >
            <Radar
              size={18}
              color={showFenceControls || geofence.enabled ? '#FFFFFF' : Colors.primary}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconActionBtn} onPress={recenter} activeOpacity={0.75}>
            <Crosshair size={18} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Live Geo-Fence Breach Banner */}
      {isGeofenceBreached && (
        <View style={[styles.breachBanner, CardShadow]}>
          <AlertTriangle size={16} color="#FFFFFF" />
          <Text style={styles.breachBannerText}>
            Safe Zone Breach! Bike is {Math.round(distanceFromFence)}m outside your zone
          </Text>
        </View>
      )}

      {/* Floating Telemetry Pill */}
      <View
        style={[
          styles.speedPill,
          CardShadow,
          { top: isGeofenceBreached ? 132 : 84 },
        ]}
      >
        <Text style={styles.speedPillText}>
          {Math.round(telemetry.speed)} km/h • {Math.abs(telemetry.lean_angle).toFixed(1)}°
        </Text>
      </View>

      {/* Floating Geo-Fence Config Panel (Local to This Device) */}
      {showFenceControls && (
        <View style={[styles.fencePanel, CardShadow]}>
          <View style={styles.fenceHeaderRow}>
            <View>
              <Text style={styles.fenceTitle}>Safe Zone (Geo-Fence)</Text>
              <Text style={styles.fenceSub}>
                Private to this phone • Tap map to move center
              </Text>
            </View>
            <Switch
              value={geofence.enabled}
              onValueChange={handleToggleFence}
              trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.radiusRow}>
            {RADIUS_OPTIONS.map((opt) => {
              const selected = geofence.radiusMeters === opt.meters;
              return (
                <TouchableOpacity
                  key={opt.meters}
                  style={[styles.radiusPill, selected && styles.radiusPillActive]}
                  onPress={() =>
                    onUpdateGeofence({
                      ...geofence,
                      enabled: true,
                      radiusMeters: opt.meters,
                    })
                  }
                  activeOpacity={0.8}
                >
                  <Text style={[styles.radiusText, selected && styles.radiusTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={styles.centerBikeBtn}
            onPress={() =>
              onUpdateGeofence({
                ...geofence,
                enabled: true,
                centerLat: telemetry.lat,
                centerLon: telemetry.lon,
              })
            }
            activeOpacity={0.8}
          >
            <Text style={styles.centerBikeBtnText}>Set Safe Zone Center at Current Bike Location</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Bottom Sheet Card */}
      <View style={[styles.bottomSheet, CardShadow]}>
        <View style={styles.handle} />
        <View style={styles.sheetHeader}>
          <View>
            <Text style={styles.sheetTitle}>Live GPS Coordinates</Text>
            <Text style={styles.sheetCoords}>
              {telemetry.lat.toFixed(5)}° N, {telemetry.lon.toFixed(5)}° E
            </Text>
          </View>
          <View style={styles.badgeRow}>
            {role === 'RIDER' && parkGuard.enabled && (
              <View style={styles.parkChip}>
                <Lock size={11} color={Colors.emerald} />
                <Text style={styles.parkChipText}>Park Guard</Text>
              </View>
            )}
            <Text style={styles.updatedBadge}>Live Sync</Text>
          </View>
        </View>

        <View style={styles.stripRow}>
          <View style={styles.stripItem}>
            <Thermometer size={14} color={Colors.amber} />
            <Text style={styles.stripText}>{telemetry.engine_temp.toFixed(0)}°C</Text>
          </View>
          <View style={styles.stripItem}>
            <BatteryCharging size={14} color={Colors.emerald} />
            <Text style={styles.stripText}>{Math.round(telemetry.battery_pct)}%</Text>
          </View>
          <View style={styles.stripItem}>
            <Wifi size={14} color={Colors.primary} />
            <Text style={styles.stripText}>
              {geofence.enabled ? `Zone ${geofence.radiusMeters >= 1000 ? `${geofence.radiusMeters / 1000}km` : `${geofence.radiusMeters}m`}` : '4G Strong'}
            </Text>
          </View>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.primaryBtn} onPress={recenter} activeOpacity={0.85}>
            <Navigation size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Center on Bike</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handleShareLocation}
            activeOpacity={0.8}
          >
            <Share2 size={16} color={Colors.textPrimary} />
            <Text style={styles.secondaryBtnText}>Share Trip</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  map: {
    flex: 1,
  },
  markerHalo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(29, 99, 237, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerCore: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.primary,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  topBar: {
    position: 'absolute',
    top: 14,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.emerald,
  },
  topTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  topSub: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionBtnActive: {
    backgroundColor: Colors.primary,
  },
  breachBanner: {
    position: 'absolute',
    top: 82,
    left: 16,
    right: 16,
    backgroundColor: Colors.coral,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  breachBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  speedPill: {
    position: 'absolute',
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  speedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  fencePanel: {
    position: 'absolute',
    bottom: 204,
    left: 14,
    right: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
  },
  fenceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fenceTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fenceSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  radiusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  radiusPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
  },
  radiusPillActive: {
    backgroundColor: Colors.primary,
  },
  radiusText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  radiusTextActive: {
    color: '#FFFFFF',
  },
  centerBikeBtn: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  centerBikeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  sheetCoords: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  parkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.emeraldSoft,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  parkChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.emerald,
  },
  updatedBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald,
    backgroundColor: Colors.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  stripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginBottom: 14,
  },
  stripItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stripText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.primary,
    borderRadius: 13,
    paddingVertical: 12,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 13,
    paddingVertical: 12,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
});
