// components/chat/ConnectionStatus.tsx
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { useColors } from '../../store/themeStore';

const IS_WEB = Platform.OS === 'web';

interface Props { isConnected: boolean; }

export default function ConnectionStatus({ isConnected }: Props) {
  const colors = useColors();
  const translateY = useRef(new Animated.Value(-40)).current;
  const wasConnected = useRef(true);

  useEffect(() => {
    if (!isConnected) {
      wasConnected.current = false;
      Animated.spring(translateY, { toValue: 0, useNativeDriver: !IS_WEB }).start();
    } else if (!wasConnected.current) {
      wasConnected.current = true;
      Animated.sequence([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: !IS_WEB }),
        Animated.delay(1500),
        Animated.spring(translateY, { toValue: -40, useNativeDriver: !IS_WEB }),
      ]).start();
    }
  }, [isConnected]);

  return (
    <Animated.View
      style={[
        styles.banner,
        {
          backgroundColor: isConnected
            ? colors.success + 'EE'
            : colors.warning + 'EE',
        },
        { transform: [{ translateY }] },
      ]}
    >
      <Text style={styles.text}>
        {isConnected ? '✓ Подключено' : '⏳ Нет соединения...'}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  text: { color: '#fff', fontSize: 13, fontWeight: '600' },
});