import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text, StyleSheet, Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import RootNavigator from './navigation/RootNavigator';
import { initServerSelection } from './services/api/client';
import { initLocalDb } from './services/localDb';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { colors } from './constants/theme';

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
      <Toast />
    </>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [statusText, setStatusText] = useState('Запуск...');

  useEffect(() => {
    async function init() {
      try {
        // БД только на мобильном
        if (Platform.OS !== 'web') {
          setStatusText('Инициализация базы данных...');
          await initLocalDb();
        }

        setStatusText('Выбор сервера...');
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
      <View style={styles.splash}>
        <Text style={styles.splashTitle}>AkylChat</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        <Text style={styles.splashStatus}>{statusText}</Text>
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
    backgroundColor: colors.bg,
  },
  splashTitle: {
    fontSize: 36, fontWeight: '800', color: colors.primary, letterSpacing: 1,
  },
  splashStatus: { marginTop: 16, color: colors.textMuted, fontSize: 14 },
});