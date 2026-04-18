import { create } from 'zustand';

export const useUIStore = create((set) => ({
    sidebarOpen: true,
    mobileSidebarOpen: false,
    activeModal: null,
    globalLoading: false,

    toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    toggleMobileSidebar: () => set((s) => ({ mobileSidebarOpen: !s.mobileSidebarOpen })),
    closeMobileSidebar: () => set({ mobileSidebarOpen: false }),
    openModal: (name) => set({ activeModal: name }),
    closeModal: () => set({ activeModal: null }),
    setGlobalLoading: (loading) => set({ globalLoading: loading }),
}));
