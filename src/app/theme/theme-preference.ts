export const themeStorageKey = 'devspace.theme';

export type ThemePreference = 'light' | 'dark' | 'system';

export function readTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem(themeStorageKey);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Restricted storage still allows a theme choice for the current session.
  }
  return 'system';
}

export function applyTheme(preference: ThemePreference) {
  if (preference === 'system') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = preference;
  }
}
