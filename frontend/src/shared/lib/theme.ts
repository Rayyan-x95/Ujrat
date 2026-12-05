export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'ujrat-theme';

export function getStoredTheme(): ThemeMode | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

export function systemTheme(): ThemeMode {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function applyTheme(mode: ThemeMode): void {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Storage unavailable (private mode); class still applies for the session.
  }
}

/** Apply stored preference, falling back to the OS color scheme. Called before first render. */
export function initTheme(): void {
  const mode = getStoredTheme() ?? systemTheme();
  document.documentElement.classList.toggle('dark', mode === 'dark');
}
