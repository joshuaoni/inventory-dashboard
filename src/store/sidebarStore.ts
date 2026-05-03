import { create } from 'zustand';

const STORAGE_KEY = 'sidebar-expanded';

interface SidebarStore {
  isExpanded: boolean;
  toggle: () => void;
  collapse: () => void;
}

export const useSidebarStore = create<SidebarStore>((set) => ({
  isExpanded: localStorage.getItem(STORAGE_KEY) !== 'false',
  toggle: () =>
    set((s) => {
      const next = !s.isExpanded;
      localStorage.setItem(STORAGE_KEY, String(next));
      return { isExpanded: next };
    }),
  collapse: () => {
    localStorage.setItem(STORAGE_KEY, 'false');
    set({ isExpanded: false });
  },
}));
