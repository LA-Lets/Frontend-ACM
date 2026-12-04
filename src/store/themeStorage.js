import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const applyThemeClass = (theme) => {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', theme);
  }
};

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: 'light',

      toggleTheme: () => {
        const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
        applyThemeClass(nextTheme);
        set({ theme: nextTheme });
      },

      setTheme: (newTheme) => {
        applyThemeClass(newTheme);
        set({ theme: newTheme });
      },
    }),
    {
      name: 'theme-storage',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        applyThemeClass(state?.theme || 'light');
      },
    },
  ),
);

if (typeof window !== 'undefined') {
  try {
    const stored = JSON.parse(localStorage.getItem('theme-storage') || '{}');
    const initialTheme = stored?.state?.theme || 'light';
    applyThemeClass(initialTheme);
  } catch {
    applyThemeClass('light');
  }
}

export default useThemeStore;
