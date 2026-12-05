import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { AlertTriangle, MapPin, CheckCircle2, PhoneCall } from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import { SafetyRing } from './SafetyRing';

interface CrashAlertModalProps {
  visible: boolean;
  bikeName: string;
  guardianCount: number;
  lat: number;
  lon: number;
  onCancel: () => void;
  onConfirmSos: () => void;
}

export const CrashAlertModal: React.FC<CrashAlertModalProps> = ({
  visible,
  bikeName,
  guardianCount,
  lat,
  lon,
  onCancel,
  onConfirmSos,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [sosSent, setSosSent] = useState(false);

  useEffect(() => {
    if (!visible) {
      setSecondsLeft(30);
      setSosSent(false);
      return;
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setSosSent(true);
          onConfirmSos();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [visible, onConfirmSos]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={styles.safe}>
        <View style={styles.topGlow} />
        <View style={styles.content}>
          <View style={styles.alertBadge}>
            <AlertTriangle size={15} color={Colors.coral} />
            <Text style={styles.alertBadgeText}>Impact &amp; Abnormal Lean Detected</Text>
          </View>

          <Text style={styles.title}>
            {sosSent ? 'Emergency SOS Dispatched' : 'Possible Crash Detected'}
          </Text>
          <Text style={styles.subtitle}>
            {sosSent
              ? `Push alerts and SMS fallback with live coordinates have been sent to ${Math.max(1, guardianCount)} guardian(s).`
              : `Alerting ${Math.max(1, guardianCount)} guardian(s) and sending SMS fallback with your GPS location when countdown finishes.`}
          </Text>

          <View style={styles.ringWrap}>
            <SafetyRing
              size={184}
              strokeWidth={12}
              progress={secondsLeft / 30}
              color={Colors.coral}
              trackColor={Colors.coralSoft}
              valueLabel={sosSent ? 'SENT' : `${secondsLeft}s`}
              subLabel={sosSent ? 'SOS ACTIVE' : 'REMAINING'}
            />
          </View>

          <View style={[styles.locationCard, CardShadow]}>
            <View style={styles.locationIcon}>
              <MapPin size={18} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationTitle}>{bikeName} • Last Known GPS</Text>
              <Text style={styles.locationCoords}>
                {lat.toFixed(5)}° N, {lon.toFixed(5)}° E
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onCancel}
              activeOpacity={0.85}
            >
              <CheckCircle2 size={20} color="#FFFFFF" />
              <Text style={styles.cancelButtonText}>
                {sosSent ? 'Dismiss Alert' : "I'm OK — Cancel Alert"}
              </Text>
            </TouchableOpacity>

            {!sosSent && (
              <TouchableOpacity
                style={styles.sosButton}
                onPress={() => {
                  setSecondsLeft(0);
                  setSosSent(true);
                  onConfirmSos();
                }}
                activeOpacity={0.8}
              >
                <PhoneCall size={16} color={Colors.coral} />
                <Text style={styles.sosButtonText}>Send Emergency SOS Now</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 36) : 0,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 180,
    backgroundColor: Colors.coralSoft,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.coralBorder,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  alertBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.coral,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  ringWrap: {
    marginVertical: 14,
  },
  locationCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  locationIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  locationCoords: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  actions: {
    width: '100%',
    gap: 12,
    marginTop: 12,
  },
  cancelButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.emerald,
    paddingVertical: 17,
    borderRadius: Radii.md,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sosButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.coralBorder,
    paddingVertical: 14,
    borderRadius: Radii.md,
  },
  sosButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.coral,
  },
});
