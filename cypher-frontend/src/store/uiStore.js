import { create } from 'zustand';

export const useUIStore = create((set) => ({
    sidebarOpen: true,
    activeModal: null,
    globalLoading: false,

    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    openModal: (name) => set({ activeModal: name }),
    closeModal: () => set({ activeModal: null }),
    setGlobalLoading: (loading) => set({ globalLoading: loading }),
}));
