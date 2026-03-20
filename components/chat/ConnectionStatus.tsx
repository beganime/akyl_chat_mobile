import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { colors } from '../../constants/theme';
import { CheckCircleIcon, WifiOffIcon } from '../common/Icons';

const IS_WEB = Platform.OS === 'web';
interface Props { isConnected: boolean; }

export default function ConnectionStatus({ isConnected }: Props) {
  const translateY = useRef(new Animated.Value(-44)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const wasConnected = useRef(true);

  useEffect(() => {
    if (!isConnected) {
      wasConnected.current = false;
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: !IS_WEB }),
      ]).start();
    } else if (!wasConnected.current) {
      wasConnected.current = true;
      Animated.sequence([
        Animated.parallel([
          Animated.spring(translateY, { toValue: 0, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
          Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: !IS_WEB }),
        ]),
        Animated.delay(1800),
        Animated.parallel([
          Animated.spring(translateY, { toValue: -44, tension: 80, friction: 10, useNativeDriver: !IS_WEB }),
          Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: !IS_WEB }),
        ]),
      ]).start();
    }
  }, [isConnected]);

  return (
    <Animated.View
      style={[
        styles.banner,
        isConnected ? styles.connected : styles.disconnected,
        { transform: [{ translateY }], opacity },
      ]}
      pointerEvents="none"
    >
      {isConnected
        ? <><CheckCircleIcon size={14} color="#fff" /><Text style={styles.text}>Подключено</Text></>
        : <><WifiOffIcon size={14} color="#fff" /><Text style={styles.text}>Нет соединения...</Text></>
      }
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 36,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    zIndex: 100, gap: 7,
  },
  connected: { backgroundColor: colors.success },
  disconnected: { backgroundColor: colors.warning },
  text: { color: '#fff', fontSize: 13, fontWeight: '600' },
});