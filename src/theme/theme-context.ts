import { createContext } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeContextValue {
  /** The user's choice: light, dark, or follow the system. */
  theme: ThemeMode;
  /** The theme that is currently applied to the page. */
  resolvedTheme: ResolvedTheme;
  setTheme: (mode: ThemeMode) => void;
  /** Flips between light and dark (leaves "system" behind). */
  toggleTheme: () => void;
}

export const THEME_STORAGE_KEY = 'ita-theme';

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
