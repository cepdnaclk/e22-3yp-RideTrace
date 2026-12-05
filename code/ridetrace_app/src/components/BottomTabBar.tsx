import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Home, MapPin, Route, Wind, Shield } from 'lucide-react-native';
import { Colors } from '../theme/tokens';
import { TabKey } from '../types/ridetrace';

interface BottomTabBarProps {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
}

const TABS: { key: TabKey; label: string; Icon: React.ComponentType<any> }[] = [
  { key: 'HOME', label: 'Home', Icon: Home },
  { key: 'MAP', label: 'Live Map', Icon: MapPin },
  { key: 'TRIPS', label: 'Trips', Icon: Route },
  { key: 'EMISSION', label: 'Emission', Icon: Wind },
  { key: 'PROFILE', label: 'Guardians', Icon: Shield },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onSelect }) => {
  return (
    <View style={styles.wrapper}>
      <View style={styles.bar}>
        {TABS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <TouchableOpacity
              key={key}
              style={styles.tabItem}
              onPress={() => onSelect(key)}
              activeOpacity={0.7}
            >
              <View style={[styles.iconPill, isActive && styles.iconPillActive]}>
                <Icon
                  size={20}
                  color={isActive ? Colors.primary : Colors.textMuted}
                  strokeWidth={isActive ? 2.4 : 1.9}
                />
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: Platform.OS === 'ios' ? 22 : 10,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 58,
  },
  iconPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  iconPillActive: {
    backgroundColor: Colors.primarySoft,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  labelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
});
