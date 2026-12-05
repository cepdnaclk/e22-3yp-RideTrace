import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Share } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Crosshair, Navigation, Share2, Thermometer, BatteryCharging, Wifi } from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import { BikeRecord, TelemetryData } from '../types/ridetrace';

interface LiveMapScreenProps {
  bike: BikeRecord | null;
  telemetry: TelemetryData;
  routeHistory: { latitude: number; longitude: number }[];
}

export const LiveMapScreen: React.FC<LiveMapScreenProps> = ({
  bike,
  telemetry,
  routeHistory,
}) => {
  const mapRef = useRef<MapView | null>(null);
  const bikeTitle = bike?.device_name || 'Yamaha FZ';
  const serial = bike?.device_serial || 'RT-001';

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

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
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
        <TouchableOpacity style={styles.recenterBtn} onPress={recenter} activeOpacity={0.75}>
          <Crosshair size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Floating Telemetry Pill */}
      <View style={[styles.speedPill, CardShadow]}>
        <Text style={styles.speedPillText}>
          {Math.round(telemetry.speed)} km/h • {Math.abs(telemetry.lean_angle).toFixed(1)}°
        </Text>
      </View>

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
          <Text style={styles.updatedBadge}>Live Sync</Text>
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
            <Text style={styles.stripText}>4G Strong</Text>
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
    backgroundColor: 'rgba(255,255,255,0.95)',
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
  recenterBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedPill: {
    position: 'absolute',
    top: 84,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.94)',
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
