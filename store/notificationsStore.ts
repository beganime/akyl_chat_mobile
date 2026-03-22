// store/notificationsStore.ts
import { create } from 'zustand';
import { Platform } from 'react-native';

const STORAGE_KEY = 'akyl_notif_settings';

interface NotifSettings {
  enabled: boolean;
  sound: boolean;
  vibration: boolean;
  showPreview: boolean;   // показывать текст в уведомлении
  silentHoursEnabled: boolean;
  silentFrom: number;     // час начала тихого режима (0-23)
  silentTo: number;       // час конца
}

const DEFAULT: NotifSettings = {
  enabled: true,
  sound: true,
  vibration: true,
  showPreview: true,
  silentHoursEnabled: false,
  silentFrom: 23,
  silentTo: 8,
};

async function load(): Promise<Partial<NotifSettings>> {
  try {
    if (Platform.OS === 'web') {
      const v = localStorage.getItem(STORAGE_KEY);
      return v ? JSON.parse(v) : {};
    }
    const SecureStore = await import('expo-secure-store');
    const v = await SecureStore.getItemAsync(STORAGE_KEY);
    return v ? JSON.parse(v) : {};
  } catch { return {}; }
}

async function save(settings: NotifSettings): Promise<void> {
  try {
    const str = JSON.stringify(settings);
    if (Platform.OS === 'web') {
      localStorage.setItem(STORAGE_KEY, str);
      return;
    }
    const SecureStore = await import('expo-secure-store');
    await SecureStore.setItemAsync(STORAGE_KEY, str);
  } catch {}
}

interface NotifState {
  settings: NotifSettings;
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  update: (patch: Partial<NotifSettings>) => Promise<void>;
  isSilentNow: () => boolean;
}

export const useNotifStore = create<NotifState>((set, get) => ({
  settings: DEFAULT,
  isLoaded: false,

  loadSettings: async () => {
    const saved = await load();
    set({ settings: { ...DEFAULT, ...saved }, isLoaded: true });
  },

  update: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    await save(next);
  },

  isSilentNow: () => {
    const { settings } = get();
    if (!settings.silentHoursEnabled) return false;
    const hour = new Date().getHours();
    const { silentFrom, silentTo } = settings;
    if (silentFrom <= silentTo) {
      return hour >= silentFrom && hour < silentTo;
    }
    // Перетекает через полночь
    return hour >= silentFrom || hour < silentTo;
  },
}));