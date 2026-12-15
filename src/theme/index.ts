/**
 * Design tokens. Change the brand here and the whole app follows.
 * Palette: deep green (trust, home) + warm yellow accent, on clean white,
 * inspired by Cameroon's colours without copying any other app's brand.
 */
export const colors = {
  brand: '#0B6E4F',
  brandDark: '#08513A',
  brandSoft: '#E6F2EC',
  accent: '#F5B700',
  accentSoft: '#FFF5D6',
  danger: '#D92D20',
  dangerSoft: '#FDECEA',
  success: '#12B76A',

  text: '#111111',
  textMuted: '#5E6470',
  textSubtle: '#8A909C',
  textInverse: '#FFFFFF',

  background: '#FFFFFF',
  surface: '#F4F5F7',
  surfaceStrong: '#E9EBEF',
  border: '#E3E5E9',
  overlay: 'rgba(0,0,0,0.45)',
  skeleton: '#ECEEF1',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const font = {
  /** Display: screen titles, big prices. */
  title: { fontSize: 26, lineHeight: 32, fontWeight: '800' as const },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' as const },
  subheading: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' as const },
  small: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  smallStrong: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
  caption: { fontSize: 11, lineHeight: 14, fontWeight: '600' as const },
} as const;

export type FontVariant = keyof typeof font;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  floating: {
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
} as const;

export const theme = { colors, spacing, radius, font, shadow };
export type Theme = typeof theme;
