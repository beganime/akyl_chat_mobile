import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import * as Application from 'expo-application';
import { Platform, Alert } from 'react-native';
import apiClient from './api/client';

// Настройка поведения уведомлений когда приложение открыто
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface RegisterDevicePayload {
  push_token: string;
  device_name: string;
  location: string;
}

// Получаем читабельное имя устройства
function getDeviceName(): string {
  const brand = Device.brand ?? 'Unknown';
  const model = Device.modelName ?? 'Device';
  return `${brand} ${model}`;
}

// Определяем регион по локали системы
function getLocationFromLocale(): string {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    const region = locale.split('-')[1];
    if (!region) return 'Unknown';
    const regionNames = new Intl.DisplayNames(['ru'], { type: 'region' });
    return regionNames.of(region) ?? region;
  } catch {
    return 'Unknown';
  }
}

export const notificationsService = {
  // Запрашиваем разрешение и получаем FCM токен
  registerForPushNotifications: async (): Promise<string | null> => {
    // На эмуляторе push-токены не работают
    if (Platform.OS === 'web') {
        console.log('[Push] Web — пропускаем');
        return null;
    }
    if (!Device.isDevice) {
        console.log('[Push] Эмулятор — пропускаем');
        return null;
    }

    // Проверяем текущий статус разрешения
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    // Запрашиваем если ещё не решено
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Push] Разрешение на уведомления не получено');
      return null;
    }

    // Для Android создаём канал уведомлений
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Сообщения',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4a90e2',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
      });

      await Notifications.setNotificationChannelAsync('messages', {
        name: 'Новые сообщения',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 150],
        lightColor: '#4a90e2',
        sound: 'default',
        showBadge: true,
      });
    }

    try {
      // Получаем FCM токен
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: '05102260-bcdd-4e10-a6e0-14f4b2fa0ac7',
      });
      console.log('[Push] Токен получен:', tokenData.data);
      return tokenData.data;
    } catch (e) {
      console.error('[Push] Ошибка получения токена:', e);
      return null;
    }
  },

  // Регистрируем устройство на сервере
  registerDevice: async (pushToken: string): Promise<void> => {
    const payload: RegisterDevicePayload = {
      push_token: pushToken,
      device_name: getDeviceName(),
      location: getLocationFromLocale(),
    };

    try {
      await apiClient.post('/devices/', payload);
      console.log('[Push] Устройство зарегистрировано на сервере');
    } catch (e: any) {
      // 409 — устройство уже зарегистрировано, это нормально
      if (e?.response?.status !== 409) {
        console.error('[Push] Ошибка регистрации устройства:', e);
      }
    }
  },

  // Полный флоу: получить токен + зарегистрировать на сервере
  setupPushNotifications: async (): Promise<void> => {
    const token = await notificationsService.registerForPushNotifications();
    if (token) {
      await notificationsService.registerDevice(token);
    }
  },

  // Сбрасываем бейдж (счётчик на иконке)
  clearBadge: async (): Promise<void> => {
    await Notifications.setBadgeCountAsync(0);
  },

  // Устанавливаем бейдж
  setBadge: async (count: number): Promise<void> => {
    await Notifications.setBadgeCountAsync(count);
  },
};