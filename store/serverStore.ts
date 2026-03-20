import { create } from 'zustand';
import { Platform } from 'react-native';

export interface ServerConfig {
  id: string;
  name: string;
  label: string;
  apiBase: string;
  wsBase: string;
  priority: number;
  isCustom?: boolean;
}

const STORAGE_KEY = 'akyl_active_server';
const CUSTOM_SERVERS_KEY = 'akyl_custom_servers';

async function getStorage() {
  if (Platform.OS === 'web') {
    return {
      get: (key: string) => Promise.resolve(localStorage.getItem(key)),
      set: (key: string, val: string) => {
        localStorage.setItem(key, val);
        return Promise.resolve();
      },
    };
  }
  const SecureStore = await import('expo-secure-store');
  return {
    get: (key: string) => SecureStore.getItemAsync(key),
    set: (key: string, val: string) => SecureStore.setItemAsync(key, val),
  };
}

export const DEFAULT_SERVERS: ServerConfig[] = [
  {
    id: 'tkm',
    name: 'TKM',
    label: 'Туркменистан',
    apiBase: 'https://akyl-cheshmesi.online/api/v1',
    wsBase: 'wss://akyl-cheshmesi.online/api/v1',
    priority: 1,
  },
  {
    id: 'ru',
    name: 'RU',
    label: 'Россия',
    apiBase: 'https://akyl-cheshmesi.ru/api/v1',
    wsBase: 'wss://akyl-cheshmesi.ru/api/v1',
    priority: 2,
  },
];

interface ServerStore {
  servers: ServerConfig[];
  activeServerId: string;
  isLoading: boolean;
  loadFromStorage: () => Promise<void>;
  setActiveServer: (id: string) => Promise<void>;
  addCustomServer: (config: Omit<ServerConfig, 'id' | 'priority' | 'isCustom'>) => Promise<void>;
  removeCustomServer: (id: string) => Promise<void>;
  getActiveServer: () => ServerConfig;
  checkServerHealth: (server: ServerConfig) => Promise<boolean>;
}

export const useServerStore = create<ServerStore>((set, get) => ({
  servers: DEFAULT_SERVERS,
  activeServerId: 'tkm',
  isLoading: true,

  loadFromStorage: async () => {
    try {
      const storage = await getStorage();
      const [savedId, customJson] = await Promise.all([
        storage.get(STORAGE_KEY),
        storage.get(CUSTOM_SERVERS_KEY),
      ]);
      let customServers: ServerConfig[] = [];
      if (customJson) {
        try { customServers = JSON.parse(customJson); } catch {}
      }
      set({
        servers: [...DEFAULT_SERVERS, ...customServers],
        activeServerId: savedId ?? 'tkm',
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  setActiveServer: async (id: string) => {
    const server = get().servers.find(s => s.id === id);
    if (!server) return;

    try {
      const storage = await getStorage();
      await storage.set(STORAGE_KEY, id);
    } catch {}

    set({ activeServerId: id });

    // Re-point API client immediately
    try {
      const { applyServerConfig } = await import('../services/api/client');
      applyServerConfig(server.apiBase, server.wsBase);
    } catch (e) {
      console.warn('[ServerStore] applyServerConfig failed:', e);
    }
  },

  addCustomServer: async (config) => {
    const id = `custom_${Date.now()}`;
    const newServer: ServerConfig = { ...config, id, priority: 99, isCustom: true };
    const customServers = [...get().servers.filter(s => s.isCustom), newServer];
    try {
      const storage = await getStorage();
      await storage.set(CUSTOM_SERVERS_KEY, JSON.stringify(customServers));
    } catch {}
    set(s => ({ servers: [...s.servers, newServer] }));
  },

  removeCustomServer: async (id: string) => {
    const state = get();
    const remaining = state.servers.filter(s => s.id !== id);
    try {
      const storage = await getStorage();
      await storage.set(CUSTOM_SERVERS_KEY, JSON.stringify(remaining.filter(s => s.isCustom)));
    } catch {}
    set({ servers: remaining });
    if (state.activeServerId === id) await get().setActiveServer('tkm');
  },

  getActiveServer: () => {
    const { servers, activeServerId } = get();
    return servers.find(s => s.id === activeServerId) ?? DEFAULT_SERVERS[0];
  },

  checkServerHealth: async (server: ServerConfig): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(server.apiBase.replace('/api/v1', '') + '/health', {
        signal: controller.signal,
      });
      clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  },
}));