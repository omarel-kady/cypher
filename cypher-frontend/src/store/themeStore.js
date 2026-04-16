import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useThemeStore = create(
    persist(
        (set, get) => ({
            // 'dark' | 'light' | 'system'
            theme: 'dark',

            setTheme: (theme) => set({ theme }),

            // Resolved theme respecting system preference
            resolvedTheme: () => {
                const { theme } = get();
                if (theme === 'system') {
                    return window.matchMedia('(prefers-color-scheme: light)').matches
                        ? 'light'
                        : 'dark';
                }
                return theme;
            },
        }),
        {
            name: 'cypher-theme',
            partialize: (state) => ({ theme: state.theme }),
        }
    )
);
