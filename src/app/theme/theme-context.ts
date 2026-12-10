import { createContext, useContext } from 'react';
import type { ThemePreference } from './theme-preference';

export const ThemeContext = createContext<{
  preference: ThemePreference;
  selectTheme: (preference: ThemePreference) => void;
} | null>(null);

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error('Theme controls require a theme provider.');
  }
  return theme;
}
