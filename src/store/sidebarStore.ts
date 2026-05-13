import { create } from 'zustand';

const STORAGE_KEY = 'sidebar-expanded';

interface SidebarStore {
  isExpanded: boolean;
  toggle: () => void;
  expand: () => void;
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
  expand: () => {
    localStorage.setItem(STORAGE_KEY, 'true');
    set({ isExpanded: true });
  },
  collapse: () => {
    localStorage.setItem(STORAGE_KEY, 'false');
    set({ isExpanded: false });
  },
}));
