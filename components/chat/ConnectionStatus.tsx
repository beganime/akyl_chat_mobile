import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors } from '../../constants/theme';

interface Props { isConnected: boolean; }

export default function ConnectionStatus({ isConnected }: Props) {
  const translateY = useRef(new Animated.Value(-40)).current;
  const wasConnected = useRef(true);

  useEffect(() => {
    if (!isConnected) {
      wasConnected.current = false;
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
    } else if (!wasConnected.current) {
      wasConnected.current = true;
      Animated.sequence([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
        Animated.delay(1500),
        Animated.spring(translateY, { toValue: -40, useNativeDriver: true }),
      ]).start();
    }
  }, [isConnected]);

  return (
    <Animated.View style={[
      styles.banner,
      isConnected ? styles.connected : styles.disconnected,
      { transform: [{ translateY }] },
    ]}>
      <Text style={styles.text}>
        {isConnected ? '✓ Подключено' : '⏳ Нет соединения...'}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: 36, alignItems: 'center', justifyContent: 'center', zIndex: 100,
  },
  connected: { backgroundColor: colors.success },
  disconnected: { backgroundColor: colors.warning },
  text: { color: '#fff', fontSize: 13, fontWeight: '600' },
});