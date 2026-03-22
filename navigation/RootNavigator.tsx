// navigation/RootNavigator.tsx
import React, { useEffect } from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { View, ActivityIndicator, AppState } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { useColors } from '../store/themeStore';
import { useNotifStore } from '../store/notificationsStore';
import { useNotifications } from '../hooks/useNotifications';
import { notificationsService } from '../services/notifications';
import AuthStack from './AuthStack';
import MainStack from './MainStack';

// Внутренний компонент — вызывается после навигации (нужен navigation context)
function MainApp() {
  useNotifications(); // подписывается на пуши + навигация по тапу

  useEffect(() => {
    notificationsService.setupPushNotifications();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') notificationsService.clearBadge();
    });

    return () => sub.remove();
  }, []);

  return <MainStack />;
}

export default function RootNavigator() {
  const { isAuthenticated, isLoading, loadTokenFromStorage } = useAuthStore();
  const colors = useColors();
  const { loadSettings } = useNotifStore();

  useEffect(() => {
    loadTokenFromStorage();
    loadSettings(); // Загружаем настройки уведомлений
  }, []);

  const navTheme = {
    ...(colors.isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(colors.isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.bg,
      card: colors.headerBg,
      text: colors.textPrimary,
      border: colors.border,
      notification: colors.primary,
    },
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {isAuthenticated ? <MainApp /> : <AuthStack />}
    </NavigationContainer>
  );
}