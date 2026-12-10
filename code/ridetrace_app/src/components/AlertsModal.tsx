import React from 'react';
import {
  Modal,
  SafeAreaView,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { X, Radar, Lock, Gauge, AlertTriangle, Trash2 } from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import { SafetyAlertItem } from '../types/ridetrace';

interface AlertsModalProps {
  visible: boolean;
  alerts: SafetyAlertItem[];
  onClose: () => void;
  onClearAll: () => void;
}

export const AlertsModal: React.FC<AlertsModalProps> = ({
  visible,
  alerts,
  onClose,
  onClearAll,
}) => {
  const renderIcon = (type: SafetyAlertItem['type']) => {
    switch (type) {
      case 'GEOFENCE':
        return <Radar size={18} color={Colors.primary} />;
      case 'PARK_GUARD':
        return <Lock size={18} color={Colors.coral} />;
      case 'OVERSPEED':
        return <Gauge size={18} color={Colors.amber} />;
      default:
        return <AlertTriangle size={18} color={Colors.coral} />;
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Safety Notifications</Text>
            <Text style={styles.sub}>Alerts triggered on this device</Text>
          </View>
          <View style={styles.headerActions}>
            {alerts.length > 0 && (
              <TouchableOpacity style={styles.iconBtn} onPress={onClearAll}>
                <Trash2 size={17} color={Colors.coral} />
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
              <X size={18} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {alerts.length === 0 ? (
            <View style={[styles.emptyCard, CardShadow]}>
              <Text style={styles.emptyTitle}>All Clear</Text>
              <Text style={styles.emptySub}>
                No Safe Zone, Park Guard, or Overspeed alerts have been triggered yet.
              </Text>
            </View>
          ) : (
            alerts.map((item) => (
              <View key={item.id} style={[styles.alertCard, CardShadow]}>
                <View style={styles.alertIconWrap}>{renderIcon(item.type)}</View>
                <View style={{ flex: 1 }}>
                  <View style={styles.alertTop}>
                    <Text style={styles.alertTitle}>{item.title}</Text>
                    <Text style={styles.alertTime}>{item.timestamp}</Text>
                  </View>
                  <Text style={styles.alertMsg}>{item.message}</Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  sub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: 20,
    gap: 12,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  alertIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
    flex: 1,
  },
  alertTime: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  alertMsg: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
