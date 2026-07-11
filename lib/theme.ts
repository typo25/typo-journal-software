export const colors = {
  background: '#12130F',
  surface: '#1B1C16',
  surfaceElevated: '#232419',
  border: '#2C2D24',
  hairline: '#25261E',

  textPrimary: '#F1EFE4',
  textSecondary: '#ACAB9A',
  textMuted: '#726F60',

  avoid: '#B5493A',
  avoidBg: '#2A1913',
  caution: '#CC9A45',
  cautionBg: '#2A2314',
  good: '#4F7A57',
  goodBg: '#182319',

  accent: '#9C5B6B',
  accentMuted: '#4A3339',

  tagFyi: '#7A7968',
  tagFyiBg: '#201F18',
  tagClean: '#4F7A57',
  tagWatch: '#CC9A45',
  tagAvoid: '#B5493A',

  white: '#FFFFFF',
  black: '#000000',
} as const;

export const fonts = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_600SemiBold_Italic',
  displayBold: 'Fraunces_700Bold',
  body: 'IBMPlexSans_400Regular',
  bodyMedium: 'IBMPlexSans_500Medium',
  bodySemiBold: 'IBMPlexSans_600SemiBold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export type Verdict = 'avoid' | 'caution' | 'good';

export function verdictColor(verdict: Verdict): string {
  if (verdict === 'avoid') return colors.avoid;
  if (verdict === 'caution') return colors.caution;
  return colors.good;
}

export function verdictBg(verdict: Verdict): string {
  if (verdict === 'avoid') return colors.avoidBg;
  if (verdict === 'caution') return colors.cautionBg;
  return colors.goodBg;
}

export function verdictLabel(verdict: Verdict): string {
  if (verdict === 'avoid') return 'Avoid';
  if (verdict === 'caution') return 'Caution';
  return 'Good';
}
