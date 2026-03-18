import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { notificationsService } from '../services/notifications';
import { MainStackParamList } from '../navigation/MainStack';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

export function useNotifications() {
  const navigation = useNavigation<NavProp>();
  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    notificationsService.setupPushNotifications();

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log('[Push] Получено уведомление:', notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;
        console.log('[Push] Нажато уведомление, data:', data);

        if (data?.chat_id && data?.chat_title) {
          navigation.navigate('Chat', {
            chatId: String(data.chat_id),   // String() — не Number()
            title: String(data.chat_title),
          });
        }
      });

    notificationsService.clearBadge();

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);
}