import { create } from 'zustand';

export interface RecentWorkstation {
  id: string;
  name: string;
}

export interface RecentProject {
  id: string;
  name: string;
}

const MAX_RECENT = 5;

interface RecentItemsState {
  recentWorkstations: RecentWorkstation[];
  recentProjects: RecentProject[];
  addRecentWorkstation: (id: string, name: string) => void;
  addRecentProject: (id: string, name: string) => void;
  removeRecentWorkstation: (id: string) => void;
  removeRecentProject: (id: string) => void;
}

export const useRecentItemsStore = create<RecentItemsState>((set) => ({
  recentWorkstations: [],
  recentProjects: [],

  addRecentWorkstation: (id: string, name: string) => {
    set((state) => {
      const filtered = state.recentWorkstations.filter((w) => w.id !== id);
      const updated = [{ id, name }, ...filtered].slice(0, MAX_RECENT);
      return { recentWorkstations: updated };
    });
  },

  addRecentProject: (id: string, name: string) => {
    set((state) => {
      const filtered = state.recentProjects.filter((p) => p.id !== id);
      const updated = [{ id, name }, ...filtered].slice(0, MAX_RECENT);
      return { recentProjects: updated };
    });
  },

  removeRecentWorkstation: (id: string) => {
    set((state) => ({
      recentWorkstations: state.recentWorkstations.filter((w) => w.id !== id),
    }));
  },

  removeRecentProject: (id: string) => {
    set((state) => ({
      recentProjects: state.recentProjects.filter((p) => p.id !== id),
    }));
  },
}));
