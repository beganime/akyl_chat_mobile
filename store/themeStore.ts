// store/themeStore.ts
import { create } from 'zustand';
import { Platform } from 'react-native';
import { ThemeId, THEMES, ThemeColors, applyTheme } from '../constants/theme';

const THEME_STORAGE_KEY = 'akyl_theme';

async function saveTheme(id: ThemeId) {
  if (Platform.OS === 'web') {
    localStorage.setItem(THEME_STORAGE_KEY, id);
    return;
  }
  try {
    const SecureStore = await import('expo-secure-store');
    await SecureStore.setItemAsync(THEME_STORAGE_KEY, id);
  } catch {}
}

async function loadTheme(): Promise<ThemeId | null> {
  if (Platform.OS === 'web') {
    return (localStorage.getItem(THEME_STORAGE_KEY) as ThemeId) || null;
  }
  try {
    const SecureStore = await import('expo-secure-store');
    const val = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
    return (val as ThemeId) || null;
  } catch {
    return null;
  }
}

interface ThemeState {
  themeId: ThemeId;
  colors: ThemeColors;
  setTheme: (id: ThemeId) => Promise<void>;
  loadSavedTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  themeId: 'dark-orange',
  colors: THEMES['dark-orange'],

  setTheme: async (id: ThemeId) => {
    applyTheme(id);
    await saveTheme(id);
    set({ themeId: id, colors: THEMES[id] });
  },

  loadSavedTheme: async () => {
    const saved = await loadTheme();
    const id: ThemeId = saved ?? 'dark-orange';
    applyTheme(id);
    set({ themeId: id, colors: THEMES[id] });
  },
}));

// Хук для удобного доступа к цветам
export function useColors(): ThemeColors {
  return useThemeStore((s) => s.colors);
}