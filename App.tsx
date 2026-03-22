// App.tsx
import React, { useEffect, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text, StyleSheet, Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './navigation/RootNavigator';
import { initServerSelection } from './services/api/client';
import { initLocalDb } from './services/localDb';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useThemeStore, useColors } from './store/themeStore';
import { useBackgroundPrefetch } from './hooks/usePrefetch';
import { queryClient } from './services/queryClient';
import { toastConfig } from './config/toastConfig';

function AppContent() {
  useNetworkStatus();
  useBackgroundPrefetch();
  const colors = useColors();

  return (
    <>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <RootNavigator />
      <Toast config={toastConfig} />
    </>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [statusText, setStatusText] = useState('Запуск...');
  const { loadSavedTheme, colors } = useThemeStore();

  useEffect(() => {
    async function init() {
      try {
        setStatusText('Загрузка темы...');
        await loadSavedTheme();

        if (Platform.OS !== 'web') {
          setStatusText('Инициализация базы данных...');
          await initLocalDb();
        }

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

  if (!ready) {
    return (
      <SafeAreaProvider>
        <View style={[styles.splash, { backgroundColor: colors.bg }]}>
          <View style={[styles.logoCircle, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
            <Text style={styles.logoEmoji}>💬</Text>
          </View>
          <Text style={[styles.splashTitle, { color: colors.textPrimary }]}>AkylChat</Text>
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
          <Text style={[styles.splashStatus, { color: colors.textMuted }]}>{statusText}</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppContent />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logoCircle: {
    width: 96, height: 96, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 12,
  },
  logoEmoji: { fontSize: 44 },
  splashTitle: { fontSize: 36, fontWeight: '800', letterSpacing: 1 },
  splashStatus: { marginTop: 16, fontSize: 14 },
});