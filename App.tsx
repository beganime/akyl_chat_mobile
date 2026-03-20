import React, { useEffect, useState, useRef } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import {
  View, Animated, Text, StyleSheet, Platform, Image,
} from 'react-native';
import Toast from 'react-native-toast-message';
import RootNavigator from './navigation/RootNavigator';
import { initServerSelection } from './services/api/client';
import { initLocalDb } from './services/localDb';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useServerStore } from './store/serverStore';
import { colors } from './constants/theme';
import { toastConfig } from './config/toastConfig';

// useNativeDriver не работает на web
const IS_WEB = Platform.OS === 'web';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 1000 * 60, gcTime: 1000 * 60 * 5 },
  },
});

function AppContent() {
  useNetworkStatus();
  return (
    <>
      <StatusBar style="light" />
      <RootNavigator />
      <Toast config={toastConfig} />
    </>
  );
}

// ── Animated splash ────────────────────────────────────────────────────────────
function SplashScreen({ statusText }: { statusText: string }) {
  const logoScale = useRef(new Animated.Value(0.75)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1, tension: 60, friction: 8,
        useNativeDriver: !IS_WEB,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1, duration: 400,
        useNativeDriver: !IS_WEB,
      }),
    ]).start(() => {
      Animated.timing(textOpacity, {
        toValue: 1, duration: 300,
        useNativeDriver: !IS_WEB,
      }).start();
    });

    // Gentle pulse loop
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06, duration: 1000,
          useNativeDriver: !IS_WEB,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1, duration: 1000,
          useNativeDriver: !IS_WEB,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  return (
    <View style={splash.container}>
      <View style={splash.orb1} />
      <View style={splash.orb2} />
      <View style={splash.orb3} />

      <Animated.View
        style={[
          splash.logoWrap,
          {
            opacity: logoOpacity,
            transform: [
              { scale: IS_WEB ? 1 : Animated.multiply(logoScale, pulseAnim) },
            ],
          },
        ]}
      >
        <View style={splash.logoGlow} />
        <View style={splash.logoContainer}>
          <Image
            source={require('./assets/logo.png')}
            style={splash.logoImage}
            resizeMode="contain"
          />
        </View>
      </Animated.View>

      <Animated.View style={[splash.textBlock, { opacity: textOpacity }]}>
        <Text style={splash.appName}>Akyl Cheshmesi</Text>
        <Text style={splash.tagline}>Безопасный мессенджер</Text>
      </Animated.View>

      <View style={splash.statusWrap}>
        <View style={splash.statusDot} />
        <Text style={splash.statusText}>{statusText}</Text>
      </View>
    </View>
  );
}

// ── Root ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [ready, setReady] = useState(false);
  const [statusText, setStatusText] = useState('Запуск...');
  const { loadFromStorage } = useServerStore();

  useEffect(() => {
    async function init() {
      try {
        if (Platform.OS !== 'web') {
          setStatusText('Инициализация базы данных...');
          await initLocalDb();
        }
        setStatusText('Загрузка настроек...');
        await loadFromStorage();
        setStatusText('Подключение к серверу...');
        await initServerSelection();
      } catch (e) {
        console.error('Init error:', e);
      } finally {
        setReady(true);
      }
    }
    init();
  }, []);

  if (!ready) return <SplashScreen statusText={statusText} />;

  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}

const splash = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orb1: {
    position: 'absolute', width: 320, height: 320, borderRadius: 160,
    backgroundColor: 'rgba(253,122,34,0.09)', top: -80, right: -80,
  },
  orb2: {
    position: 'absolute', width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(91,156,246,0.06)', bottom: 60, left: -80,
  },
  orb3: {
    position: 'absolute', width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(253,122,34,0.05)', bottom: 160, right: 20,
  },
  logoWrap: {
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 28, position: 'relative',
  },
  logoGlow: {
    position: 'absolute',
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(253,122,34,0.15)',
  },
  logoContainer: {
    width: 100, height: 100, borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55, shadowRadius: 24, elevation: 16,
  },
  logoImage: {
    width: 80, height: 80,
  },
  textBlock: { alignItems: 'center', marginBottom: 60 },
  appName: {
    fontSize: 26, fontWeight: '800', color: colors.textPrimary,
    letterSpacing: -0.5, marginBottom: 6,
  },
  tagline: { fontSize: 14, color: colors.textMuted, letterSpacing: 0.3 },
  statusWrap: {
    position: 'absolute', bottom: 56,
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  statusDot: {
    width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary,
  },
  statusText: { fontSize: 13, color: colors.textMuted },
});