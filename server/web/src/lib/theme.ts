import { useEffect, useState } from 'react';

/** "system" = follow the OS; "light" / "dark" = pinned override. */
export type ThemeChoice = 'system' | 'light' | 'dark';

const KEY = 'color-scheme';
const meta = () => document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

function apply(choice: ThemeChoice) {
  const m = meta();
  if (m) m.content = choice === 'system' ? 'light dark' : choice;
}

/** Theme preference, persisted in localStorage and synced across tabs. */
export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(read);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY) return;
      const next = read();
      apply(next);
      setChoice(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const set = (next: ThemeChoice) => {
    apply(next); // apply first so the theme changes even if storage is blocked
    try {
      if (next === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable: theme still applies for this page view */
    }
    setChoice(next);
  };

  return [choice, set] as const;
}
