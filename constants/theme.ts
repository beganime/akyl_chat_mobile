// constants/theme.ts
// 4 темы: dark-orange | light-orange | dark-navy | light-navy

export type ThemeId = 'dark-orange' | 'light-orange' | 'dark-navy' | 'light-navy';

export interface ThemeColors {
  // Акценты
  primary: string;
  primaryDark: string;
  primaryLight: string;
  secondary: string;

  // Фоны
  bg: string;
  bgCard: string;
  bgInput: string;
  bgModal: string;
  bgElevated: string;

  // Текст
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  // Пузырьки сообщений
  bubbleOwn: string;
  bubbleOther: string;
  bubbleOwnText: string;
  bubbleOtherText: string;
  bubbleOwnTime: string;
  bubbleOtherTime: string;

  // Разделители
  border: string;
  separator: string;

  // Статусы
  success: string;
  error: string;
  warning: string;
  info: string;

  // Онлайн
  online: string;
  offline: string;

  // Навигация
  tabActive: string;
  tabInactive: string;
  tabBg: string;

  // Специфичные
  headerBg: string;
  headerTint: string;
  inputPlaceholder: string;
  statusBar: 'light' | 'dark';
  isDark: boolean;
}

const darkOrange: ThemeColors = {
  primary: '#FD7A22',
  primaryDark: '#E5681A',
  primaryLight: '#FF9A52',
  secondary: '#FF6B00',

  bg: '#0F0F0F',
  bgCard: '#1A1A1A',
  bgInput: '#242424',
  bgModal: '#1C1C1C',
  bgElevated: '#2A2A2A',

  textPrimary: '#FFFFFF',
  textSecondary: '#AAAAAA',
  textMuted: '#666666',
  textInverse: '#0F0F0F',

  bubbleOwn: '#FD7A22',
  bubbleOther: '#2A2A2A',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#FFFFFF',
  bubbleOwnTime: 'rgba(255,255,255,0.65)',
  bubbleOtherTime: '#666666',

  border: '#2A2A2A',
  separator: '#1E1E1E',

  success: '#2ECC71',
  error: '#E74C3C',
  warning: '#F39C12',
  info: '#3498DB',

  online: '#2ECC71',
  offline: '#666666',

  tabActive: '#FD7A22',
  tabInactive: '#555555',
  tabBg: '#141414',

  headerBg: '#141414',
  headerTint: '#FD7A22',
  inputPlaceholder: '#555555',
  statusBar: 'light',
  isDark: true,
};

const lightOrange: ThemeColors = {
  primary: '#FD7A22',
  primaryDark: '#E5681A',
  primaryLight: '#FF9A52',
  secondary: '#FF6B00',

  bg: '#F5F5F5',
  bgCard: '#FFFFFF',
  bgInput: '#F0F0F0',
  bgModal: '#FFFFFF',
  bgElevated: '#EBEBEB',

  textPrimary: '#111111',
  textSecondary: '#555555',
  textMuted: '#999999',
  textInverse: '#FFFFFF',

  bubbleOwn: '#FD7A22',
  bubbleOther: '#FFFFFF',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#111111',
  bubbleOwnTime: 'rgba(255,255,255,0.75)',
  bubbleOtherTime: '#999999',

  border: '#E5E5E5',
  separator: '#EEEEEE',

  success: '#27AE60',
  error: '#E74C3C',
  warning: '#F39C12',
  info: '#2980B9',

  online: '#27AE60',
  offline: '#AAAAAA',

  tabActive: '#FD7A22',
  tabInactive: '#AAAAAA',
  tabBg: '#FFFFFF',

  headerBg: '#FFFFFF',
  headerTint: '#FD7A22',
  inputPlaceholder: '#AAAAAA',
  statusBar: 'dark',
  isDark: false,
};

const darkNavy: ThemeColors = {
  primary: '#2E4BBD',
  primaryDark: '#1A2A6C',
  primaryLight: '#5B7FE8',
  secondary: '#C0392B',

  bg: '#06080F',
  bgCard: '#0E1221',
  bgInput: '#161C30',
  bgModal: '#111827',
  bgElevated: '#1E2640',

  textPrimary: '#F0F4FF',
  textSecondary: 'rgba(200,215,255,0.65)',
  textMuted: 'rgba(180,200,255,0.35)',
  textInverse: '#06080F',

  bubbleOwn: '#2E4BBD',
  bubbleOther: '#1E2640',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#F0F4FF',
  bubbleOwnTime: 'rgba(255,255,255,0.6)',
  bubbleOtherTime: 'rgba(180,200,255,0.4)',

  border: 'rgba(255,255,255,0.08)',
  separator: 'rgba(255,255,255,0.05)',

  success: '#2ECC71',
  error: '#C0392B',
  warning: '#F39C12',
  info: '#3498DB',

  online: '#2ECC71',
  offline: 'rgba(180,200,255,0.3)',

  tabActive: '#5B7FE8',
  tabInactive: 'rgba(180,200,255,0.3)',
  tabBg: 'rgba(6,8,15,0.95)',

  headerBg: '#0E1221',
  headerTint: '#5B7FE8',
  inputPlaceholder: 'rgba(180,200,255,0.3)',
  statusBar: 'light',
  isDark: true,
};

const lightNavy: ThemeColors = {
  primary: '#1A2A6C',
  primaryDark: '#0D1A4A',
  primaryLight: '#2E4BBD',
  secondary: '#C0392B',

  bg: '#BCC5D8',
  bgCard: 'rgba(175,188,218,0.75)',
  bgInput: 'rgba(255,255,255,0.8)',
  bgModal: 'rgba(185,198,225,0.95)',
  bgElevated: 'rgba(185,198,225,0.88)',

  textPrimary: '#08112A',
  textSecondary: 'rgba(15,28,85,0.72)',
  textMuted: 'rgba(15,28,85,0.42)',
  textInverse: '#FFFFFF',

  bubbleOwn: '#1A2A6C',
  bubbleOther: 'rgba(255,255,255,0.85)',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#0D1540',
  bubbleOwnTime: 'rgba(255,255,255,0.65)',
  bubbleOtherTime: 'rgba(15,28,85,0.45)',

  border: 'rgba(26,42,108,0.2)',
  separator: 'rgba(26,42,108,0.1)',

  success: '#27AE60',
  error: '#C0392B',
  warning: '#E67E22',
  info: '#2980B9',

  online: '#27AE60',
  offline: 'rgba(15,28,85,0.35)',

  tabActive: '#1A2A6C',
  tabInactive: 'rgba(15,28,85,0.3)',
  tabBg: 'rgba(175,185,212,0.97)',

  headerBg: 'rgba(175,188,218,0.95)',
  headerTint: '#1A2A6C',
  inputPlaceholder: 'rgba(15,28,85,0.38)',
  statusBar: 'dark',
  isDark: false,
};

export const THEMES: Record<ThemeId, ThemeColors> = {
  'dark-orange': darkOrange,
  'light-orange': lightOrange,
  'dark-navy': darkNavy,
  'light-navy': lightNavy,
};

export const THEME_META: Record<ThemeId, { label: string; emoji: string; preview: [string, string] }> = {
  'dark-orange': { label: 'Тёмная оранжевая', emoji: '🌑', preview: ['#0F0F0F', '#FD7A22'] },
  'light-orange': { label: 'Светлая оранжевая', emoji: '☀️', preview: ['#F5F5F5', '#FD7A22'] },
  'dark-navy': { label: 'Тёмная синяя', emoji: '🌌', preview: ['#06080F', '#2E4BBD'] },
  'light-navy': { label: 'Светлая синяя', emoji: '🌊', preview: ['#BCC5D8', '#1A2A6C'] },
};

// Дефолтные colors для обратной совместимости — переопределяется через useTheme
export let colors: ThemeColors = darkOrange;

export function applyTheme(themeId: ThemeId) {
  colors = THEMES[themeId];
}