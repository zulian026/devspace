import { useLayoutEffect, useState, type ReactNode } from 'react';
import { ThemeContext } from './theme-context';
import {
  applyTheme,
  readTheme,
  themeStorageKey,
  type ThemePreference,
} from './theme-preference';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readTheme);

  useLayoutEffect(() => {
    applyTheme(preference);
  }, [preference]);

  function selectTheme(next: ThemePreference) {
    setPreference(next);
    try {
      if (next === 'system') {
        localStorage.removeItem(themeStorageKey);
      } else {
        localStorage.setItem(themeStorageKey, next);
      }
    } catch {
      // The in-memory choice is applied even when persistence is unavailable.
    }
  }

  return (
    <ThemeContext value={{ preference, selectTheme }}>{children}</ThemeContext>
  );
}
