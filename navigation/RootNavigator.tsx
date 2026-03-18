import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, AppState } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { notificationsService } from '../services/notifications';
import AuthStack from './AuthStack';
import MainStack from './MainStack';

function MainApp() {
  // Регистрируем push при каждом запуске MainApp
  // (на случай если токен обновился)
  useEffect(() => {
    notificationsService.setupPushNotifications();

    // Сбрасываем бейдж когда приложение в фокусе
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        notificationsService.clearBadge();
      }
    });

    return () => sub.remove();
  }, []);

  return <MainStack />;
}

export default function RootNavigator() {
  const { isAuthenticated, isLoading, loadTokenFromStorage } = useAuthStore();

  useEffect(() => {
    loadTokenFromStorage();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#4a90e2" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainApp /> : <AuthStack />}
    </NavigationContainer>
  );
}