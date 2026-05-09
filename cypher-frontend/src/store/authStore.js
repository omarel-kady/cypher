import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useAuthStore = create(
    persist(
        (set, get) => ({
            user: null,
            token: null,

            setUser: (user) => set({ user }),
            setToken: (token) => set({ token }),
            setAuth: (user, token) => set({ user, token }),

            clearAuth: () => set({ user: null, token: null }),

            isAuthenticated: () => get().token !== null,
            userType: () => get().user?.user_type ?? null,
        }),
        {
            name: 'cypher-auth',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({ user: state.user, token: state.token }),
        }
    )
);
