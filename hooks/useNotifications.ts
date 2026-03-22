// hooks/useNotifications.ts
import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { AppState, AppStateStatus } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../navigation/MainStack';
import { notificationsService } from '../services/notifications';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

export function useNotifications() {
  const navigation = useNavigation<NavProp>();
  const notifListenerRef = useRef<Notifications.EventSubscription | null>(null);
  const responseListenerRef = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    // Инициализируем push
    notificationsService.setupPushNotifications();

    // Слушаем входящие уведомления (приложение открыто)
    notifListenerRef.current = Notifications.addNotificationReceivedListener((notification) => {
      console.log('[Push] Получено:', notification.request.content.title);
      // Badge уже управляется сервером через FCM
    });

    // Слушаем нажатия на уведомления
    responseListenerRef.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      console.log('[Push] Нажато, data:', data);

      if (data?.chat_id) {
        const chatId = String(data.chat_id);
        const chatTitle = data.chat_title ? String(data.chat_title) : 'Чат';

        // Небольшая задержка чтобы приложение успело открыться
        setTimeout(() => {
          navigation.navigate('Chat', {
            chatId,
            title: chatTitle,
          });
        }, 300);
      }

      // Сбрасываем badge после открытия
      notificationsService.clearBadge();
    });

    // Сбрасываем badge когда приложение становится активным
    const appStateSub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        notificationsService.clearBadge();
      }
    });

    return () => {
      notifListenerRef.current?.remove();
      responseListenerRef.current?.remove();
      appStateSub.remove();
    };
  }, []);
}

// Хук для управления badge в зависимости от непрочитанных сообщений
export function useBadgeCount(unreadTotal: number) {
  useEffect(() => {
    if (unreadTotal > 0) {
      notificationsService.setBadge(unreadTotal);
    } else {
      notificationsService.clearBadge();
    }
  }, [unreadTotal]);
}