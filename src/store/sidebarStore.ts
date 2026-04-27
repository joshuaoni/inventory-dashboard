import { create } from 'zustand';

interface SidebarStore {
  isExpanded: boolean;
  toggle: () => void;
}

export const useSidebarStore = create<SidebarStore>((set) => ({
  isExpanded: true,
  toggle: () => set((s) => ({ isExpanded: !s.isExpanded })),
}));
