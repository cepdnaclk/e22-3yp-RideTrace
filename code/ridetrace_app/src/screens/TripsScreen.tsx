import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Clock, Gauge, Route, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import { TripRecord } from '../types/ridetrace';

const SAMPLE_TRIPS: TripRecord[] = [
  {
    id: 'TRP-104',
    dateLabel: 'Today • 08:15 AM',
    route: 'Peradeniya → Kandy City Center',
    distanceKm: 7.8,
    durationMin: 18,
    maxSpeedKmh: 58,
    safetyScore: 96,
    events: ['Smooth Ride'],
  },
  {
    id: 'TRP-103',
    dateLabel: 'Yesterday • 05:40 PM',
    route: 'Faculty of Engineering → Pilimatalawa',
    distanceKm: 11.4,
    durationMin: 24,
    maxSpeedKmh: 66,
    safetyScore: 89,
    events: ['1 Hard Braking Event'],
  },
  {
    id: 'TRP-102',
    dateLabel: '2 days ago • 07:50 AM',
    route: 'Gelioya → University of Peradeniya',
    distanceKm: 9.2,
    durationMin: 21,
    maxSpeedKmh: 54,
    safetyScore: 95,
    events: ['Smooth Ride'],
  },
];

export const TripsScreen: React.FC = () => {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Trips &amp; Analytics</Text>
      <Text style={styles.subtitle}>Recorded journeys and on-device riding behaviour summary</Text>

      {/* Weekly Summary Row */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, CardShadow]}>
          <Text style={styles.summaryLabel}>This Week</Text>
          <Text style={styles.summaryValue}>28.4 km</Text>
        </View>
        <View style={[styles.summaryCard, CardShadow]}>
          <Text style={styles.summaryLabel}>Avg Safety</Text>
          <Text style={[styles.summaryValue, { color: Colors.emerald }]}>93 / 100</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Recent Rides</Text>
      {SAMPLE_TRIPS.map((trip) => {
        const isSmooth = trip.safetyScore >= 92;
        return (
          <View key={trip.id} style={[styles.tripCard, CardShadow]}>
            <View style={styles.tripTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.tripDate}>{trip.dateLabel}</Text>
                <Text style={styles.tripRoute}>{trip.route}</Text>
              </View>
              <View
                style={[
                  styles.scorePill,
                  {
                    backgroundColor: isSmooth ? Colors.emeraldSoft : Colors.amberSoft,
                    borderColor: isSmooth ? Colors.emeraldBorder : Colors.amberBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.scorePillText,
                    { color: isSmooth ? Colors.emerald : Colors.amber },
                  ]}
                >
                  {trip.safetyScore}
                </Text>
              </View>
            </View>

            <View style={styles.metricsRow}>
              <View style={styles.metricItem}>
                <Route size={14} color={Colors.textMuted} />
                <Text style={styles.metricText}>{trip.distanceKm} km</Text>
              </View>
              <View style={styles.metricItem}>
                <Clock size={14} color={Colors.textMuted} />
                <Text style={styles.metricText}>{trip.durationMin} min</Text>
              </View>
              <View style={styles.metricItem}>
                <Gauge size={14} color={Colors.textMuted} />
                <Text style={styles.metricText}>Max {trip.maxSpeedKmh} km/h</Text>
              </View>
            </View>

            <View style={styles.eventRow}>
              {isSmooth ? (
                <CheckCircle2 size={14} color={Colors.emerald} />
              ) : (
                <AlertCircle size={14} color={Colors.amber} />
              )}
              <Text style={styles.eventText}>{trip.events.join(' • ')}</Text>
            </View>
          </View>
        );
      })}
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
    paddingTop: 16,
    paddingBottom: 28,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 3,
    marginBottom: 18,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 22,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  tripCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
  },
  tripTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  tripDate: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tripRoute: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  scorePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  scorePillText: {
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metricText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eventText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
