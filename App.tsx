// App.tsx
import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text, StyleSheet, Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import RootNavigator from './navigation/RootNavigator';
import { initServerSelection } from './services/api/client';
import { initLocalDb } from './services/localDb';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { useThemeStore, useColors } from './store/themeStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 1000 * 60, gcTime: 1000 * 60 * 5 },
  },
});

function AppContent() {
  useNetworkStatus();
  const { themeId } = useThemeStore();
  const colors = useColors();

  return (
    <>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <RootNavigator />
      <Toast />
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
      <View style={[styles.splash, { backgroundColor: colors.bg }]}>
        <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
          <Text style={styles.logoEmoji}>💬</Text>
        </View>
        <Text style={[styles.splashTitle, { color: colors.textPrimary }]}>AkylChat</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        <Text style={[styles.splashStatus, { color: colors.textMuted }]}>{statusText}</Text>
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  logoCircle: {
    width: 96, height: 96, borderRadius: 48,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3, shadowRadius: 16, elevation: 12,
  },
  logoEmoji: { fontSize: 44 },
  splashTitle: {
    fontSize: 36, fontWeight: '800', letterSpacing: 1,
  },
  splashStatus: { marginTop: 16, fontSize: 14 },
});