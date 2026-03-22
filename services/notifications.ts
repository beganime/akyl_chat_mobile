// services/notifications.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import apiClient from './api/client';

// ── Глобальный обработчик — показываем уведомление когда приложение открыто ──
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    // Не показываем баннер если уже в этом чате
    // (chatId берётся из глобального состояния навигации — см. useNotifications)
    return {
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    };
  },
});

export interface RegisterDevicePayload {
  push_token: string;
  device_name: string;
  location: string;
}

function getDeviceName(): string {
  const brand = Device.brand ?? 'Unknown';
  const model = Device.modelName ?? 'Device';
  return `${brand} ${model}`;
}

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
  // ── Запрос разрешения + получение токена ─────────────────────────────────
  registerForPushNotifications: async (): Promise<string | null> => {
    if (Platform.OS === 'web') return null;
    if (!Device.isDevice) {
      console.log('[Push] Эмулятор — пропускаем');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Push] Разрешение не получено');
      return null;
    }

    // Android каналы
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('messages', {
        name: 'Сообщения',
        description: 'Уведомления о новых сообщениях',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FD7A22',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });

      await Notifications.setNotificationChannelAsync('silent', {
        name: 'Тихие уведомления',
        description: 'Уведомления без звука',
        importance: Notifications.AndroidImportance.LOW,
        vibrationPattern: [0],
        enableVibrate: false,
        showBadge: true,
        sound: undefined,
      });
    }

    try {
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: '05102260-bcdd-4e10-a6e0-14f4b2fa0ac7',
      });
      console.log('[Push] Токен:', tokenData.data.substring(0, 30) + '...');
      return tokenData.data;
    } catch (e) {
      console.error('[Push] Ошибка токена:', e);
      return null;
    }
  },

  // ── Регистрация устройства на сервере ─────────────────────────────────────
  registerDevice: async (pushToken: string): Promise<void> => {
    try {
      await apiClient.post('/devices/', {
        push_token: pushToken,
        device_name: getDeviceName(),
        location: getLocationFromLocale(),
      });
      console.log('[Push] Устройство зарегистрировано');
    } catch (e: any) {
      if (e?.response?.status !== 409) {
        console.error('[Push] Ошибка регистрации:', e?.message);
      }
    }
  },

  // ── Полный флоу настройки ────────────────────────────────────────────────
  setupPushNotifications: async (): Promise<void> => {
    const token = await notificationsService.registerForPushNotifications();
    if (token) await notificationsService.registerDevice(token);
  },

  // ── Badge count ───────────────────────────────────────────────────────────
  clearBadge: async (): Promise<void> => {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch {}
  },

  setBadge: async (count: number): Promise<void> => {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch {}
  },

  getBadge: async (): Promise<number> => {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch {
      return 0;
    }
  },

  incrementBadge: async (): Promise<void> => {
    try {
      const current = await Notifications.getBadgeCountAsync();
      await Notifications.setBadgeCountAsync(current + 1);
    } catch {}
  },

  // ── Локальное уведомление (для тестов) ───────────────────────────────────
  scheduleLocal: async (title: string, body: string, data?: Record<string, unknown>): Promise<void> => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data ?? {},
        sound: 'default',
        badge: 1,
      },
      trigger: null, // немедленно
    });
  },

  // ── Проверка статуса разрешений ──────────────────────────────────────────
  getPermissionStatus: async (): Promise<'granted' | 'denied' | 'undetermined'> => {
    if (Platform.OS === 'web') return 'denied';
    try {
      const { status } = await Notifications.getPermissionsAsync();
      return status as 'granted' | 'denied' | 'undetermined';
    } catch {
      return 'undetermined';
    }
  },

  // ── Отмена всех запланированных ──────────────────────────────────────────
  cancelAll: async (): Promise<void> => {
    await Notifications.cancelAllScheduledNotificationsAsync();
  },
};