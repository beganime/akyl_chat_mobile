import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, AppState } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { notificationsService } from '../services/notifications';
import AuthStack from './AuthStack';
import MainStack from './MainStack';
import { colors } from '../constants/theme';

function MainApp() {
  useEffect(() => {
    notificationsService.setupPushNotifications();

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
      <View style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bg,
      }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary: colors.primary,
          background: colors.bg,
          card: colors.bgCardSolid,
          text: colors.textPrimary,
          border: colors.border,
          notification: colors.primary,
        },
        fonts: {
          regular: { fontFamily: 'System', fontWeight: '400' },
          medium: { fontFamily: 'System', fontWeight: '500' },
          bold: { fontFamily: 'System', fontWeight: '700' },
          heavy: { fontFamily: 'System', fontWeight: '800' },
        },
      }}
    >
      {isAuthenticated ? <MainApp /> : <AuthStack />}
    </NavigationContainer>
  );
}