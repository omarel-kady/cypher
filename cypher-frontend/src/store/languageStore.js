import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useLanguageStore = create(
    persist(
        (set) => ({
            // 'en' | 'ar' | 'fr' | 'de'
            language: 'en',

            setLanguage: (language) => set({ language }),
        }),
        {
            name: 'cypher-language',
            partialize: (state) => ({ language: state.language }),
        }
    )
);
