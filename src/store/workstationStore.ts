import { create } from 'zustand';
import { queryClient } from '../lib/queryClient';
import {
  type WorkstationData,
  workstationsListQueryOptions,
} from '../queries/workstations';

export type { WorkstationData } from '../queries/workstations';

interface WorkstationStore {
  // State
  workstations: WorkstationData[];
  isLoadingWorkstations: boolean;
  workstationsError: string | null;

  // Actions
  fetchWorkstations: (token?: string, forceRefresh?: boolean) => Promise<void>;
}

export const useWorkstationStore = create<WorkstationStore>((set) => ({
  // Initial state
  workstations: [], // Start with empty array, show loading instead of hardcoded data
  isLoadingWorkstations: false,
  workstationsError: null,

  // Actions
  fetchWorkstations: async (token?: string, forceRefresh = false) => {
    set({ isLoadingWorkstations: true, workstationsError: null });
    const queryOptions = workstationsListQueryOptions(token);
    const cachedWorkstations = queryClient.getQueryData<WorkstationData[]>(
      queryOptions.queryKey
    );

    if (!forceRefresh && cachedWorkstations?.length) {
      set({
        workstations: cachedWorkstations,
        isLoadingWorkstations: false,
      });
      void queryClient.prefetchQuery(queryOptions);
      return;
    }

    try {
      if (forceRefresh) {
        await queryClient.invalidateQueries({
          queryKey: queryOptions.queryKey,
          exact: true,
        });
      }

      const workstations = await queryClient.fetchQuery(queryOptions);

      set({
        workstations,
        isLoadingWorkstations: false,
      });
    } catch (error) {
      console.error('Error fetching workstations:', error);
      set({
        workstationsError:
          error instanceof Error
            ? error.message
            : 'Failed to fetch workstations',
        isLoadingWorkstations: false,
      });
      // Keep initial data on error
    }
  },
}));
