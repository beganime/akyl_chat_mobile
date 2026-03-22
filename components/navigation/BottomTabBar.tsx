// components/navigation/BottomTabBar.tsx
import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../store/themeStore';

type Tab = 'chats' | 'announcements' | 'profile';

interface Props {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const TABS: Array<{ id: Tab; label: string; icon: string; activeIcon: string }> = [
  { id: 'chats', label: 'Чаты', icon: '💬', activeIcon: '💬' },
  { id: 'announcements', label: 'Объявления', icon: '📋', activeIcon: '📋' },
  { id: 'profile', label: 'Профиль', icon: '👤', activeIcon: '👤' },
];

export default function BottomTabBar({ activeTab, onTabChange }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[
      styles.container,
      {
        backgroundColor: colors.tabBg,
        borderTopColor: colors.border,
        paddingBottom: Math.max(insets.bottom, 8),
      }
    ]}>
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            style={styles.tab}
            onPress={() => onTabChange(tab.id)}
            activeOpacity={0.7}
          >
            {/* Активный индикатор */}
            {isActive && (
              <View style={[styles.activeIndicator, { backgroundColor: colors.primary }]} />
            )}
            <Text style={[styles.icon, { opacity: isActive ? 1 : 0.45 }]}>
              {tab.icon}
            </Text>
            <Text style={[
              styles.label,
              {
                color: isActive ? colors.tabActive : colors.tabInactive,
                fontWeight: isActive ? '700' : '400',
              }
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: -8,
    width: 32,
    height: 3,
    borderRadius: 2,
  },
  icon: { fontSize: 22, marginBottom: 3 },
  label: { fontSize: 11, letterSpacing: 0.3 },
});