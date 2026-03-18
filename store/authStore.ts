import { create } from 'zustand';
import { Platform } from 'react-native';
import { User } from '../types';

// Веб-заглушка для SecureStore
const webStorage = {
  getItemAsync: async (key: string) => localStorage.getItem(key),
  setItemAsync: async (key: string, value: string) => {
    localStorage.setItem(key, value);
  },
  deleteItemAsync: async (key: string) => {
    localStorage.removeItem(key);
  },
};

async function getSecureStore() {
  if (Platform.OS === 'web') return webStorage;
  const SecureStore = await import('expo-secure-store');
  return SecureStore;
}

export const SECURE_TOKEN_KEY = 'akyl_access_token';

interface AuthState {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setToken: (token: string) => Promise<void>;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
  loadTokenFromStorage: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoading: true,
  isAuthenticated: false,

  setToken: async (token: string) => {
    const store = await getSecureStore();
    await store.setItemAsync(SECURE_TOKEN_KEY, token);
    set({ token, isAuthenticated: true });
  },

  setUser: (user: User) => set({ user }),

  logout: async () => {
    const store = await getSecureStore();
    await store.deleteItemAsync(SECURE_TOKEN_KEY);
    set({ token: null, user: null, isAuthenticated: false });
  },

  loadTokenFromStorage: async () => {
    try {
      const store = await getSecureStore();
      const token = await store.getItemAsync(SECURE_TOKEN_KEY);
      if (token) set({ token, isAuthenticated: true });
    } catch (e) {
      console.error('Failed to load token:', e);
    } finally {
      set({ isLoading: false });
    }
  },
}));