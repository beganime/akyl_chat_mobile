// components/navigation/BottomTabBar.tsx
import React, { useRef, useEffect } from 'react';
import {
  View, TouchableOpacity, Text, StyleSheet,
  Animated, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../store/themeStore';
import { ChatIcon, MegaphoneIcon, UserIcon } from '../common/Icons';

type Tab = 'chats' | 'announcements' | 'profile';

interface Props {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

interface TabConfig {
  id: Tab;
  label: string;
  Icon: React.FC<{ size?: number; color?: string; strokeWidth?: number }>;
}

const TABS: TabConfig[] = [
  { id: 'chats',         label: 'Чаты',       Icon: ChatIcon },
  { id: 'announcements', label: 'Объявления',  Icon: MegaphoneIcon },
  { id: 'profile',       label: 'Профиль',     Icon: UserIcon },
];

function TabItem({
  tab,
  isActive,
  onPress,
}: {
  tab: TabConfig;
  isActive: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(opacityAnim, {
      toValue: isActive ? 1 : 0,
      tension: 80,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [isActive]);

  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.88, tension: 100, friction: 8, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity
      style={styles.tab}
      onPress={handlePress}
      activeOpacity={1}
    >
      <Animated.View style={[styles.tabInner, { transform: [{ scale: scaleAnim }] }]}>
        {/* Active pill background */}
        <Animated.View
          style={[
            styles.activePill,
            {
              backgroundColor: colors.primarySubtle,
              borderColor: colors.primary + '30',
              opacity: opacityAnim,
            },
          ]}
        />
        <tab.Icon
          size={22}
          color={isActive ? colors.primary : colors.tabInactive}
          strokeWidth={isActive ? 2.2 : 1.8}
        />
        <Text
          style={[
            styles.label,
            {
              color: isActive ? colors.primary : colors.tabInactive,
              fontWeight: isActive ? '700' : '500',
            },
          ]}
        >
          {tab.label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function BottomTabBar({ activeTab, onTabChange }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.tabBg,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {TABS.map((tab) => (
        <TabItem
          key={tab.id}
          tab={tab}
          isActive={activeTab === tab.id}
          onPress={() => onTabChange(tab.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    position: 'relative',
    minWidth: 64,
  },
  activePill: {
    position: 'absolute',
    inset: 0,
    borderRadius: 14,
    borderWidth: 1,
  },
  label: {
    fontSize: 10.5,
    letterSpacing: 0.2,
    marginTop: 3,
  },
});