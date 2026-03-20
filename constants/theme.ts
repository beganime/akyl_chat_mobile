export const colors = {
  // ── Core Brand ──────────────────────────────
  primary: '#FD7A22',
  primaryDark: '#E5681A',
  primaryLight: '#FF9A52',
  primaryGlow: 'rgba(253, 122, 34, 0.25)',
  primarySubtle: 'rgba(253, 122, 34, 0.1)',

  // ── Backgrounds ─────────────────────────────
  bg: '#0A0A0F',
  bgDeep: '#050508',
  bgCard: 'rgba(255,255,255,0.05)',
  bgCardSolid: '#141420',
  bgInput: 'rgba(255,255,255,0.07)',
  bgInputSolid: '#1A1A28',
  bgModal: 'rgba(10,10,20,0.95)',
  bgGlass: 'rgba(255,255,255,0.06)',
  bgGlassStrong: 'rgba(255,255,255,0.10)',

  // ── Text ────────────────────────────────────
  textPrimary: '#F0F0FF',
  textSecondary: '#A0A0C0',
  textMuted: '#58587A',
  textAccent: '#FD7A22',

  // ── Message Bubbles ──────────────────────────
  bubbleOwn: '#FD7A22',
  bubbleOwnGrad1: '#FF9A52',
  bubbleOwnGrad2: '#E5681A',
  bubbleOther: 'rgba(255,255,255,0.08)',
  bubbleOtherSolid: '#1E1E2E',
  bubbleOwnText: '#FFFFFF',
  bubbleOtherText: '#F0F0FF',

  // ── Borders ──────────────────────────────────
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.14)',
  borderAccent: 'rgba(253, 122, 34, 0.35)',
  separator: 'rgba(255,255,255,0.05)',

  // ── Status ───────────────────────────────────
  success: '#34D97B',
  successSubtle: 'rgba(52, 217, 123, 0.15)',
  error: '#FF5E6B',
  errorSubtle: 'rgba(255, 94, 107, 0.15)',
  warning: '#FFB347',
  warningSubtle: 'rgba(255, 179, 71, 0.15)',
  info: '#5B9CF6',
  infoSubtle: 'rgba(91, 156, 246, 0.15)',

  // ── Online Indicator ─────────────────────────
  online: '#34D97B',
  offline: '#58587A',

  // ── Overlay ──────────────────────────────────
  overlay: 'rgba(5, 5, 15, 0.85)',
  overlayLight: 'rgba(5, 5, 15, 0.6)',
};

export const gradients = {
  primary: ['#FF9A52', '#FD7A22', '#E5681A'],
  bg: ['#0A0A0F', '#0D0D1A', '#0A0A0F'],
  card: ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.03)'],
  glow: ['rgba(253,122,34,0.3)', 'rgba(253,122,34,0)'],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const typography = {
  h1: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 20, fontWeight: '700' as const },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  bodyMedium: { fontSize: 16, fontWeight: '500' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
  label: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.8 },
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  glow: {
    shadowColor: '#FD7A22',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  subtle: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
};