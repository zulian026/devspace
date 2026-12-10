import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './theme-context';

const themes = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const;

export function ThemeControl() {
  const { preference, selectTheme } = useTheme();
  const Icon =
    themes.find((theme) => theme.value === preference)?.icon ?? Monitor;

  return (
    <label className="ds-theme-control">
      <Icon aria-hidden="true" className="ds-theme-icon" />
      <span className="sr-only">Theme</span>
      <select
        className="ds-theme-select"
        value={preference}
        onChange={(event) => {
          const choice = themes.find(
            (theme) => theme.value === event.target.value,
          );
          if (choice) selectTheme(choice.value);
        }}
      >
        {themes.map((theme) => (
          <option key={theme.value} value={theme.value}>
            {theme.label}
          </option>
        ))}
      </select>
    </label>
  );
}
