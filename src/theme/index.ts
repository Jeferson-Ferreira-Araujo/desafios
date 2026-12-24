/**
 * Design tokens — light-first, matching the MVP visual design.
 * A dark palette is kept so a theme toggle can be added later without refactor.
 */

const green = {
  50: '#E8F6EE',
  100: '#D3EFDF',
  400: '#43B571',
  500: '#2EA65A',
  600: '#268A4B',
  700: '#1E7A42',
};

export const lightTheme = {
  name: 'light' as const,
  colors: {
    bg: '#F3F5F7',
    surface: '#FFFFFF',
    surfaceAlt: '#F1F4F6',
    surfaceSunken: '#EDF0F3',
    border: '#EAEDF0',
    text: '#1B1F23',
    textMuted: '#8A9198',
    textFaint: '#AFB6BC',
    primary: green[500],
    primaryStrong: green[600],
    primarySoft: green[50],
    onPrimary: '#FFFFFF',
    streak: '#F5893B',
    collective: green[500],
    accentBlue: '#3B82F6',
    danger: '#F0524B',
    trackBg: '#E7EBEE',
    onGreenTrack: 'rgba(255,255,255,0.28)',
  },
  gradients: {
    // Kept subtle on purpose — a barely-there vertical sheen, not a two-tone wash.
    primary: ['#34AB5F', '#2A9F57'] as const,
    collective: ['#3BB56E', '#2A9E55'] as const,
    celebrate: ['#33A862', '#1F7C44'] as const,
  },
};

export const darkTheme = {
  name: 'dark' as const,
  colors: {
    bg: '#0E1116',
    surface: '#161B22',
    surfaceAlt: '#1F2630',
    surfaceSunken: '#12161C',
    border: '#2A333F',
    text: '#E6EBF1',
    textMuted: '#8B98A9',
    textFaint: '#5B6875',
    primary: green[400],
    primaryStrong: green[500],
    primarySoft: '#12281C',
    onPrimary: '#0E1116',
    streak: '#FB923C',
    collective: green[400],
    accentBlue: '#60A5FA',
    danger: '#F87171',
    trackBg: '#1F2630',
    onGreenTrack: 'rgba(255,255,255,0.25)',
  },
  gradients: {
    primary: ['#3CBE73', '#2FA65C'] as const,
    collective: ['#3CBE73', '#2FA65C'] as const,
    celebrate: ['#2FA65C', '#1C6E3E'] as const,
  },
};

type Gradient = readonly [string, string, ...string[]];

export type Theme = {
  name: 'light' | 'dark';
  colors: typeof lightTheme.colors;
  gradients: { primary: Gradient; collective: Gradient; celebrate: Gradient };
};

/** Category accent colors — keyed by Category.id (see src/data/seed.ts). */
export const CATEGORY_COLORS: Record<string, string> = {
  saude: '#2EA65A',
  aprendizado: '#3B82F6',
  familia: '#B052D6',
  financas: '#12B5A5',
  criatividade: '#7C5CFC',
  experiencias: '#2AA7E0',
  casa: '#F5893B',
  social: '#F0524B',
};

/** hex color + alpha byte, e.g. tint('#2EA65A', 0.14). */
export function tint(hex: string, alpha: number): string {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

export const spacing = (n: number) => n * 4;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 28,
  pill: 999,
};

export const typography = {
  display: { fontSize: 26, fontWeight: '800' as const, letterSpacing: -0.4 },
  title: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 16, fontWeight: '700' as const },
  body: { fontSize: 14, fontWeight: '500' as const },
  bodyStrong: { fontSize: 14, fontWeight: '700' as const },
  label: { fontSize: 13, fontWeight: '600' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
};

export const shadow = {
  card: {
    shadowColor: '#0B1F3A',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0B1F3A',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
};
