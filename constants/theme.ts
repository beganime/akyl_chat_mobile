// constants/theme.ts
export type ThemeId = 'dark-orange' | 'light-orange' | 'dark-navy' | 'light-navy';

export interface ThemeColors {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  secondary: string;
  accent: string;

  bg: string;
  bgCard: string;
  bgCardSolid: string;
  bgInput: string;
  bgModal: string;
  bgElevated: string;
  bgGlass: string;
  bgGlassStrong: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  bubbleOwn: string;
  bubbleOther: string;
  bubbleOwnText: string;
  bubbleOtherText: string;
  bubbleOwnTime: string;
  bubbleOtherTime: string;

  border: string;
  borderStrong: string;
  separator: string;

  success: string;
  successSubtle: string;
  error: string;
  warning: string;
  info: string;

  online: string;
  offline: string;

  tabActive: string;
  tabInactive: string;
  tabBg: string;

  headerBg: string;
  headerTint: string;
  inputPlaceholder: string;
  primarySubtle: string;
  statusBar: 'light' | 'dark';
  isDark: boolean;

  glassBlur: number;
  shadowColor: string;
  shadowOpacity: number;
}

const darkOrange: ThemeColors = {
  primary: '#FD7A22',
  primaryDark: '#E5681A',
  primaryLight: '#FF9A52',
  secondary: '#FF6B00',
  accent: '#FF9A52',

  bg: '#0A0A0F',
  bgCard: 'rgba(255,255,255,0.06)',
  bgCardSolid: '#1A1A22',
  bgInput: 'rgba(255,255,255,0.08)',
  bgModal: 'rgba(15,15,20,0.95)',
  bgElevated: 'rgba(255,255,255,0.10)',
  bgGlass: 'rgba(255,255,255,0.07)',
  bgGlassStrong: 'rgba(255,255,255,0.12)',

  textPrimary: '#FFFFFF',
  textSecondary: '#B0B0C8',
  textMuted: '#606080',
  textInverse: '#0A0A0F',

  bubbleOwn: '#FD7A22',
  bubbleOther: 'rgba(255,255,255,0.09)',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#FFFFFF',
  bubbleOwnTime: 'rgba(255,255,255,0.65)',
  bubbleOtherTime: '#606080',

  border: 'rgba(255,255,255,0.09)',
  borderStrong: 'rgba(255,255,255,0.16)',
  separator: 'rgba(255,255,255,0.05)',

  success: '#2ECC71',
  successSubtle: 'rgba(46,204,113,0.12)',
  error: '#E74C3C',
  warning: '#F39C12',
  info: '#3498DB',

  online: '#2ECC71',
  offline: '#606080',

  tabActive: '#FD7A22',
  tabInactive: '#44445A',
  tabBg: 'rgba(10,10,15,0.96)',

  headerBg: 'rgba(10,10,15,0.88)',
  headerTint: '#FD7A22',
  inputPlaceholder: '#44445A',
  primarySubtle: 'rgba(253,122,34,0.12)',
  statusBar: 'light',
  isDark: true,

  glassBlur: 20,
  shadowColor: '#000',
  shadowOpacity: 0.4,
};

const lightOrange: ThemeColors = {
  primary: '#FD7A22',
  primaryDark: '#E5681A',
  primaryLight: '#FF9A52',
  secondary: '#FF6B00',
  accent: '#FF9A52',

  bg: '#F0EDE8',
  bgCard: 'rgba(255,255,255,0.72)',
  bgCardSolid: '#FFFFFF',
  bgInput: 'rgba(255,255,255,0.85)',
  bgModal: 'rgba(245,242,237,0.97)',
  bgElevated: 'rgba(255,255,255,0.90)',
  bgGlass: 'rgba(255,255,255,0.55)',
  bgGlassStrong: 'rgba(255,255,255,0.80)',

  textPrimary: '#1A1208',
  textSecondary: '#5A4A30',
  textMuted: '#A09070',
  textInverse: '#FFFFFF',

  bubbleOwn: '#FD7A22',
  bubbleOther: 'rgba(255,255,255,0.85)',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#1A1208',
  bubbleOwnTime: 'rgba(255,255,255,0.75)',
  bubbleOtherTime: '#A09070',

  border: 'rgba(100,70,30,0.12)',
  borderStrong: 'rgba(100,70,30,0.22)',
  separator: 'rgba(100,70,30,0.07)',

  success: '#27AE60',
  successSubtle: 'rgba(39,174,96,0.10)',
  error: '#E74C3C',
  warning: '#F39C12',
  info: '#2980B9',

  online: '#27AE60',
  offline: '#A09070',

  tabActive: '#FD7A22',
  tabInactive: '#B09878',
  tabBg: 'rgba(240,237,232,0.96)',

  headerBg: 'rgba(240,237,232,0.90)',
  headerTint: '#FD7A22',
  inputPlaceholder: '#B09878',
  primarySubtle: 'rgba(253,122,34,0.10)',
  statusBar: 'dark',
  isDark: false,

  glassBlur: 18,
  shadowColor: '#7A5020',
  shadowOpacity: 0.15,
};

const darkNavy: ThemeColors = {
  primary: '#3B5BDB',
  primaryDark: '#2C44B0',
  primaryLight: '#748FFC',
  secondary: '#E03131',
  accent: '#E03131',

  bg: '#060810',
  bgCard: 'rgba(255,255,255,0.055)',
  bgCardSolid: '#0F1526',
  bgInput: 'rgba(255,255,255,0.07)',
  bgModal: 'rgba(6,8,16,0.96)',
  bgElevated: 'rgba(255,255,255,0.09)',
  bgGlass: 'rgba(59,91,219,0.08)',
  bgGlassStrong: 'rgba(59,91,219,0.15)',

  textPrimary: '#E8ECFF',
  textSecondary: 'rgba(180,196,255,0.70)',
  textMuted: 'rgba(140,160,255,0.38)',
  textInverse: '#060810',

  bubbleOwn: '#3B5BDB',
  bubbleOther: 'rgba(255,255,255,0.07)',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#E8ECFF',
  bubbleOwnTime: 'rgba(255,255,255,0.60)',
  bubbleOtherTime: 'rgba(140,160,255,0.45)',

  border: 'rgba(100,130,255,0.10)',
  borderStrong: 'rgba(100,130,255,0.20)',
  separator: 'rgba(100,130,255,0.06)',

  success: '#2ECC71',
  successSubtle: 'rgba(46,204,113,0.10)',
  error: '#E03131',
  warning: '#F59F00',
  info: '#4DABF7',

  online: '#2ECC71',
  offline: 'rgba(140,160,255,0.32)',

  tabActive: '#748FFC',
  tabInactive: 'rgba(140,160,255,0.32)',
  tabBg: 'rgba(6,8,16,0.96)',

  headerBg: 'rgba(6,8,16,0.90)',
  headerTint: '#748FFC',
  inputPlaceholder: 'rgba(140,160,255,0.32)',
  primarySubtle: 'rgba(59,91,219,0.12)',
  statusBar: 'light',
  isDark: true,

  glassBlur: 22,
  shadowColor: '#000',
  shadowOpacity: 0.5,
};

const lightNavy: ThemeColors = {
  primary: '#3B5BDB',
  primaryDark: '#2C44B0',
  primaryLight: '#748FFC',
  secondary: '#E03131',
  accent: '#E03131',

  bg: '#E8ECF8',
  bgCard: 'rgba(255,255,255,0.68)',
  bgCardSolid: '#FFFFFF',
  bgInput: 'rgba(255,255,255,0.80)',
  bgModal: 'rgba(232,236,248,0.97)',
  bgElevated: 'rgba(255,255,255,0.88)',
  bgGlass: 'rgba(255,255,255,0.52)',
  bgGlassStrong: 'rgba(255,255,255,0.78)',

  textPrimary: '#0D1540',
  textSecondary: 'rgba(20,40,120,0.68)',
  textMuted: 'rgba(20,40,120,0.42)',
  textInverse: '#FFFFFF',

  bubbleOwn: '#3B5BDB',
  bubbleOther: 'rgba(255,255,255,0.88)',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#0D1540',
  bubbleOwnTime: 'rgba(255,255,255,0.68)',
  bubbleOtherTime: 'rgba(20,40,120,0.45)',

  border: 'rgba(30,60,160,0.12)',
  borderStrong: 'rgba(30,60,160,0.22)',
  separator: 'rgba(30,60,160,0.07)',

  success: '#2F9E44',
  successSubtle: 'rgba(47,158,68,0.10)',
  error: '#E03131',
  warning: '#E67700',
  info: '#1971C2',

  online: '#2F9E44',
  offline: 'rgba(20,40,120,0.35)',

  tabActive: '#3B5BDB',
  tabInactive: 'rgba(20,40,120,0.32)',
  tabBg: 'rgba(232,236,248,0.96)',

  headerBg: 'rgba(232,236,248,0.92)',
  headerTint: '#3B5BDB',
  inputPlaceholder: 'rgba(20,40,120,0.38)',
  primarySubtle: 'rgba(59,91,219,0.10)',
  statusBar: 'dark',
  isDark: false,

  glassBlur: 18,
  shadowColor: '#1A2080',
  shadowOpacity: 0.12,
};

export const THEMES: Record<ThemeId, ThemeColors> = {
  'dark-orange': darkOrange,
  'light-orange': lightOrange,
  'dark-navy': darkNavy,
  'light-navy': lightNavy,
};

export const THEME_META: Record<ThemeId, { label: string; emoji: string; preview: [string, string]; accent: string }> = {
  'dark-orange': { label: 'Тёмная оранжевая', emoji: '🌑', preview: ['#0A0A0F', '#FD7A22'], accent: '#FD7A22' },
  'light-orange': { label: 'Светлая оранжевая', emoji: '☀️', preview: ['#F0EDE8', '#FD7A22'], accent: '#FD7A22' },
  'dark-navy':    { label: 'Тёмная синяя',      emoji: '🌌', preview: ['#060810', '#3B5BDB'], accent: '#E03131' },
  'light-navy':   { label: 'Светлая синяя',     emoji: '🌊', preview: ['#E8ECF8', '#3B5BDB'], accent: '#E03131' },
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 32,
};

export let colors: ThemeColors = darkOrange;

export function applyTheme(themeId: ThemeId) {
  colors = THEMES[themeId];
}