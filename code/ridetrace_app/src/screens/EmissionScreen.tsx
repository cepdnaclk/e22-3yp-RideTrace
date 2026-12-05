import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { CheckCircle2, AlertTriangle, Thermometer, Droplets, Play } from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import { EmissionReading } from '../types/ridetrace';

const INITIAL_READING: EmissionReading = {
  co_pct: 1.8,
  hc_ppm: 310,
  co2_pct: 11.4,
  smoke_pct: 12,
  ambient_temp_c: 28,
  humidity_pct: 64,
  verdict: 'LIKELY_PASS',
  tested_at: 'Today, 09:40 AM',
};

export const EmissionScreen: React.FC = () => {
  const [reading, setReading] = useState<EmissionReading>(INITIAL_READING);
  const [testing, setTesting] = useState(false);

  const runGuidedTest = () => {
    setTesting(true);
    setTimeout(() => {
      const co = Number((1.4 + Math.random() * 1.4).toFixed(1));
      const hc = Math.round(250 + Math.random() * 240);
      const co2 = Number((10.8 + Math.random() * 1.6).toFixed(1));
      const smoke = Math.round(9 + Math.random() * 12);
      const verdict: EmissionReading['verdict'] =
        co > 4.0 || hc > 1000 ? 'LIKELY_FAIL' : co > 3.2 || hc > 800 ? 'BORDERLINE' : 'LIKELY_PASS';

      setReading({
        co_pct: co,
        hc_ppm: hc,
        co2_pct: co2,
        smoke_pct: smoke,
        ambient_temp_c: 28,
        humidity_pct: 63,
        verdict,
        tested_at: 'Just now',
      });
      setTesting(false);
    }, 1200);
  };

  const isPass = reading.verdict === 'LIKELY_PASS';
  const isBorderline = reading.verdict === 'BORDERLINE';
  const verdictColor = isPass ? Colors.emerald : isBorderline ? Colors.amber : Colors.coral;
  const verdictBg = isPass ? Colors.emeraldSoft : isBorderline ? Colors.amberSoft : Colors.coralSoft;
  const verdictBorder = isPass
    ? Colors.emeraldBorder
    : isBorderline
      ? Colors.amberBorder
      : Colors.coralBorder;

  const gasCards = [
    {
      name: 'Carbon Monoxide (CO)',
      value: `${reading.co_pct}%`,
      limit: 'Limit < 4.5%',
      pct: Math.min(100, (reading.co_pct / 4.5) * 100),
      barColor: reading.co_pct > 3.5 ? Colors.amber : Colors.emerald,
    },
    {
      name: 'Hydrocarbons (HC)',
      value: `${reading.hc_ppm} ppm`,
      limit: 'Limit < 1200 ppm',
      pct: Math.min(100, (reading.hc_ppm / 1200) * 100),
      barColor: reading.hc_ppm > 900 ? Colors.amber : Colors.emerald,
    },
    {
      name: 'Carbon Dioxide (CO₂)',
      value: `${reading.co2_pct}%`,
      limit: 'Normal 10–14%',
      pct: Math.min(100, (reading.co2_pct / 16) * 100),
      barColor: Colors.primary,
    },
    {
      name: 'Smoke Opacity',
      value: `${reading.smoke_pct}%`,
      limit: 'Limit < 40%',
      pct: Math.min(100, (reading.smoke_pct / 40) * 100),
      barColor: reading.smoke_pct > 30 ? Colors.amber : Colors.emerald,
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Emission Pre-Check</Text>
          <Text style={styles.subtitle}>Plug-and-play exhaust gas estimation module</Text>
        </View>
        <View style={styles.connectedPill}>
          <View style={styles.connectedDot} />
          <Text style={styles.connectedText}>Connected</Text>
        </View>
      </View>

      {/* Hero Verdict Card */}
      <View
        style={[
          styles.verdictCard,
          CardShadow,
          { backgroundColor: verdictBg, borderColor: verdictBorder },
        ]}
      >
        <View style={styles.verdictTop}>
          {isPass ? (
            <CheckCircle2 size={24} color={verdictColor} />
          ) : (
            <AlertTriangle size={24} color={verdictColor} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.verdictTitle, { color: verdictColor }]}>
              {isPass ? 'Likely to Pass' : isBorderline ? 'Borderline Reading' : 'Likely to Fail'}
            </Text>
            <Text style={styles.verdictTime}>Last guided idle test: {reading.tested_at}</Text>
          </View>
        </View>
        <Text style={styles.disclaimer}>
          Pre-test indicator calibrated against test-centre limits • Not a certified emission
          analyser.
        </Text>
      </View>

      {/* 2x2 Gas Reading Cards */}
      <View style={styles.grid}>
        {gasCards.map((g) => (
          <View key={g.name} style={[styles.gasCard, CardShadow]}>
            <Text style={styles.gasName}>{g.name}</Text>
            <Text style={styles.gasValue}>{g.value}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${g.pct}%`, backgroundColor: g.barColor }]} />
            </View>
            <Text style={styles.gasLimit}>{g.limit}</Text>
          </View>
        ))}
      </View>

      {/* BME280 Ambient Conditions Strip */}
      <View style={[styles.envStrip, CardShadow]}>
        <View style={styles.envItem}>
          <Thermometer size={15} color={Colors.amber} />
          <Text style={styles.envText}>Ambient: {reading.ambient_temp_c}°C</Text>
        </View>
        <View style={styles.envDivider} />
        <View style={styles.envItem}>
          <Droplets size={15} color={Colors.primary} />
          <Text style={styles.envText}>Humidity: {reading.humidity_pct}% RH (BME280)</Text>
        </View>
      </View>

      {/* Start Guided Idle Test CTA */}
      <TouchableOpacity
        style={[styles.primaryBtn, testing && { opacity: 0.7 }]}
        onPress={runGuidedTest}
        disabled={testing}
        activeOpacity={0.85}
      >
        {testing ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Play size={17} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Start Guided Idle Test</Text>
          </>
        )}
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
    paddingTop: 16,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  connectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.emeraldSoft,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  connectedDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.emerald,
  },
  connectedText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald,
  },
  verdictCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 18,
    marginBottom: 18,
  },
  verdictTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  verdictTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  verdictTime: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  disclaimer: {
    fontSize: 11,
    lineHeight: 16,
    color: Colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  gasCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
  },
  gasName: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  gasValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 6,
    marginBottom: 10,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
    marginBottom: 6,
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  gasLimit: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  envStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  envItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  envDivider: {
    width: 1,
    height: 18,
    backgroundColor: Colors.border,
  },
  envText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    height: 52,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
