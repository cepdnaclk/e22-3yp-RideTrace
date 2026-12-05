export const Colors = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E6EBF2',
  borderStrong: '#CBD5E1',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',

  primary: '#1D63ED',
  primarySoft: '#EFF6FF',
  primaryBorder: '#BFDBFE',

  emerald: '#10B981',
  emeraldSoft: '#ECFDF5',
  emeraldBorder: '#A7F3D0',

  amber: '#F59E0B',
  amberSoft: '#FFFBEB',
  amberBorder: '#FDE68A',

  coral: '#EF4444',
  coralSoft: '#FEF2F2',
  coralBorder: '#FECACA',
} as const;

export const Radii = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
} as const;

export const CardShadow = {
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.05,
  shadowRadius: 12,
  elevation: 2,
} as const;
