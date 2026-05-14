import { create } from 'zustand';
import { queryClient } from '../queryClient';
import { fetchStationsOverview } from '../api/workstations';

export interface WorkstationData {
  id: string;
  name: string;
  status: 'Active' | 'Paused';
  activeProjects: number;
  pausedProjects: number;
  adminName: string;
  adminRole: string;
  notStarted: number;
  active: number;
  inProgress: number;
  completed: number;
  onHold: number;
  incoming: number;
  location?: string;
  description?: string;
  category?: string;
  stationType?: string;
  teamLeadId?: string;
  teamLeadName?: string;
  teamLeadIds?: string[];
}

export function toWorkstationData(
  ws: Partial<WorkstationData> & Pick<WorkstationData, 'id' | 'name'>
): WorkstationData {
  return {
    id: ws.id,
    name: ws.name,
    status: ws.status ?? 'Active',
    activeProjects: ws.activeProjects ?? 0,
    pausedProjects: ws.pausedProjects ?? 0,
    adminName: ws.adminName ?? '',
    adminRole: ws.adminRole ?? '',
    notStarted: ws.notStarted ?? 0,
    active: ws.active ?? 0,
    inProgress: ws.inProgress ?? 0,
    completed: ws.completed ?? 0,
    onHold: ws.onHold ?? 0,
    incoming: ws.incoming ?? 0,
    location: ws.location,
    description: ws.description,
    category: ws.category,
    stationType: ws.stationType,
    teamLeadId: ws.teamLeadId,
    teamLeadName: ws.teamLeadName,
    teamLeadIds: ws.teamLeadIds ?? (ws.teamLeadId ? [ws.teamLeadId] : []),
  };
}

export const workstationKeys = {
  all: ['workstations-all'] as const,
};

export function workstationsListQueryOptions(token?: string) {
  return {
    queryKey: token ? [...workstationKeys.all, token] as const : workstationKeys.all,
    queryFn: async (): Promise<WorkstationData[]> => {
      const res = await fetchStationsOverview(token);
      return res.stations.map((s) => {
        const leadIds = (s.teamLeads ?? []).map((lead) => lead.id).filter(Boolean);
        const normalizedLeadIds = leadIds.length > 0 ? leadIds : s.teamLead?.id ? [s.teamLead.id] : [];

        return {
          id: s.id,
          name: s.name,
          status: 'Active' as const,
          activeProjects: s.counts.inProgress,
          pausedProjects: s.counts.paused,
          adminName: '',
          adminRole: '',
          notStarted: 0,
          active: s.counts.inProgress,
          inProgress: s.counts.inProgress,
          completed: s.counts.transferred,
          onHold: s.counts.paused,
          incoming: s.counts.incoming,
          location: s.location ?? undefined,
          description: undefined,
          category: s.category ?? undefined,
          stationType: s.stationType ?? undefined,
          teamLeadId: normalizedLeadIds[0],
          teamLeadName: s.teamLead?.name ?? undefined,
          teamLeadIds: normalizedLeadIds,
        };
      });
    },
  };
}

interface WorkstationStore {
  workstations: WorkstationData[];
  isLoadingWorkstations: boolean;
  hasFetchedWorkstations: boolean;
  workstationsError: string | null;
  fetchWorkstations: (token?: string, forceRefresh?: boolean) => Promise<void>;
}

export const useWorkstationStore = create<WorkstationStore>((set) => ({
  workstations: [],
  isLoadingWorkstations: false,
  hasFetchedWorkstations: false,
  workstationsError: null,

  fetchWorkstations: async (token?: string, forceRefresh = false) => {
    set({ isLoadingWorkstations: true, workstationsError: null });
    const queryOptions = workstationsListQueryOptions(token);
    const cachedWorkstations = queryClient.getQueryData<WorkstationData[]>(
      queryOptions.queryKey
    );

    if (!forceRefresh && cachedWorkstations?.length) {
      set({ workstations: cachedWorkstations, isLoadingWorkstations: false, hasFetchedWorkstations: true });
      // Refetch in background and update Zustand when done so the page shows fresh counts.
      void queryClient.fetchQuery({ ...queryOptions, staleTime: 1000 * 60 * 5 }).then((fresh) => {
        set({ workstations: fresh });
      });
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
      set({ workstations, isLoadingWorkstations: false, hasFetchedWorkstations: true });
    } catch (error) {
      console.error('Error fetching workstations:', error);
      set({
        workstationsError:
          error instanceof Error ? error.message : 'Failed to fetch workstations',
        isLoadingWorkstations: false,
        hasFetchedWorkstations: true,
      });
    }
  },
}));
