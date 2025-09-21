import { DefaultTheme, Theme } from '@react-navigation/native';

// Centralized design tokens for a cohesive brand footprint
export const colors = {
  // Brand
  primary: '#1E88E5',
  primaryDark: '#1565C0',
  accent: '#00BFA5',

  // Base
  background: '#F5F7FA',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  border: '#E5E7EB',

  // Content
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  iconDefault: '#6B7280',

  // Badges / highlights
  badge: '#E53935',

  // Status
  status: {
    pending: '#F59E0B',
    accepted: '#0EA5E9',
    completed: '#16A34A',
    rejected: '#EF4444',
    cancelled: '#9CA3AF',
  },

  // Feedback
  success: '#16A34A',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#0284C7',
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
  pill: 999,
} as const;

export const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.card,
    text: colors.textPrimary,
    border: colors.border,
    notification: colors.badge,
  },
};

export type ThemeColors = typeof colors;
export type Spacing = typeof spacing;
export type Radii = typeof radii;
