import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggle: () => void;
}

export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      setTheme: (t) => {
        set({ theme: t });
        applyTheme(t);
      },
      toggle: () => {
        const next: Theme = get().theme === 'dark' ? 'light' : 'dark';
        set({ theme: next });
        applyTheme(next);
      },
    }),
    {
      name: 'ai-image-studio:theme',
      onRehydrateStorage: () => (state) => {
        applyTheme(state?.theme ?? 'light');
      },
    },
  ),
);

function applyTheme(t: Theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (t === 'dark') root.classList.add('dark');
  else root.classList.remove('dark');
}

// Initial application before React renders, in case persisted state restores synchronously
if (typeof document !== 'undefined') {
  try {
    const raw = localStorage.getItem('ai-image-studio:theme');
    if (raw) {
      const parsed = JSON.parse(raw);
      const t: Theme | undefined = parsed?.state?.theme;
      if (t === 'dark') document.documentElement.classList.add('dark');
    } else if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      // Respect system preference on first load
      document.documentElement.classList.add('dark');
      useTheme.setState({ theme: 'dark' });
    }
  } catch {
    /* ignore */
  }
}
