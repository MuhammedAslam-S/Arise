import { createContext, useContext } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Theme {
  dark: boolean;
  bg: string;
  card: string;
  card2: string;
  sheet: string;
  text: string;
  sub: string;
  faint: string;
  line: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  danger: string;
  fire: string;
  medium: string;
  low: string;
  checkbox: string;
  backdrop: string;
  toast: string;
  toastAction: string;
  shadow: object;
}

export const lightTheme: Theme = {
  dark: false,
  bg: '#F6F5F2',
  card: '#FFFFFF',
  card2: '#EFEEEA',
  sheet: '#FFFFFF',
  text: '#1C1C24',
  sub: '#7E7D8A',
  faint: '#B5B4BE',
  line: '#E8E7E2',
  accent: '#5B5BF0',
  accentSoft: '#EBEBFE',
  onAccent: '#FFFFFF',
  danger: '#E5484D',
  fire: '#E8801C',
  medium: '#E09412',
  low: '#3A8DDE',
  checkbox: '#C9C8D2',
  backdrop: 'rgba(15,15,25,0.38)',
  toast: '#23232B',
  toastAction: '#A9A9FF',
  shadow: {
    shadowColor: '#14142B',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
};

export const darkTheme: Theme = {
  dark: true,
  bg: '#0F0F13',
  card: '#1B1B22',
  card2: '#26262F',
  sheet: '#1E1E26',
  text: '#F2F2F5',
  sub: '#8C8B99',
  faint: '#5A5966',
  line: '#2A2A33',
  accent: '#7B7BFF',
  accentSoft: '#26264C',
  onAccent: '#FFFFFF',
  danger: '#FF5C5A',
  fire: '#FF9F43',
  medium: '#F5A524',
  low: '#5AA9F0',
  checkbox: '#4A4955',
  backdrop: 'rgba(0,0,0,0.55)',
  toast: '#2E2E3A',
  toastAction: '#A9A9FF',
  shadow: {},
};

/** Colours a routine can be tagged with. Index 0 follows the theme accent. */
export const ROUTINE_COLORS = ['accent', '#22B59F', '#E8609A', '#E8901C', '#3A8DDE'] as const;

export function routineColor(theme: Theme, color: string) {
  return color === 'accent' ? theme.accent : color;
}

export const ThemeContext = createContext<Theme>(lightTheme);
export const useTheme = () => useContext(ThemeContext);

export const radius = { sm: 10, md: 14, lg: 18, xl: 24 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
