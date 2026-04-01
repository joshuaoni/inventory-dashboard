import { create } from 'zustand';
import {
  fetchAllWorkstations,
  fetchStationsActivityAggregated,
  fetchStationsActivityByTransfers,
  type StationApiResponse,
  type StationActivityData,
  type StationActivityItem,
  type StationActivityByTransfersItem,
} from '../api/workstations';

function activityItemToData(item: StationActivityItem): StationActivityData {
  // Normalise station id for activity items - some backends use _id, others id
  const rawId = (item.station as any)._id ?? (item.station as any).id;
  const stationId = String(rawId);
  const s = item.summary;
  const a = item.aggregates;
  return {
    stationId,
    stationName: item.station.name,
    notStarted: s.notStartedProjects ?? a.NOT_STARTED?.count ?? 0,
    active: s.activeProjects ?? a.ACTIVE?.count ?? 0,
    inProgress: s.pendingProjects ?? a.PENDING?.count ?? 0,
    onHold: s.pausedProjects ?? a.PAUSED?.count ?? 0,
    completed: s.completedProjects ?? a.COMPLETED?.count ?? 0,
    activeProjects: s.activeProjects ?? 0,
    pausedProjects: s.pausedProjects ?? 0,
  };
}

export interface WorkstationData {
  id: string;
  name: string;
  status: 'Active' | 'Paused';
  activeProjects: number;
  pausedProjects: number;
  adminName: string;
  adminRole: string;
  /** Aggregated activity: NOT_STARTED project count at this station. */
  notStarted: number;
  /** Aggregated activity: ACTIVE count (when used). */
  active: number;
  inProgress: number;
  completed: number;
  onHold: number;
  /** Transfer-based activity: incoming to this station. */
  incoming: number;
  location?: string;
  description?: string;
  category?: string;
  teamLeadId?: string;
  teamLeadName?: string;
}

/**
 * Normalizes partial station rows (e.g. from React Query) to full {@link WorkstationData}.
 */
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
    teamLeadId: ws.teamLeadId,
    teamLeadName: ws.teamLeadName,
  };
}

// Map API response to WorkstationData format
const mapApiStationToWorkstation = (
  apiStation: StationApiResponse,
  activityData?: StationActivityData
): WorkstationData => {
  // Normalise station id for base station objects
  const rawId = (apiStation as any)._id ?? (apiStation as any).id;
  const stationId = String(rawId);
  return {
    id: stationId,
    name: apiStation.name,
    status: 'Active', // Default to Active, can be updated based on API data if available
    activeProjects: activityData?.activeProjects ?? activityData?.active ?? 0,
    pausedProjects: activityData?.pausedProjects ?? activityData?.onHold ?? 0,
    adminName: '', // Default, can be fetched separately if available
    adminRole: '', // Default, can be fetched separately if available
    // Project counts from aggregated activity
    notStarted: activityData?.notStarted ?? 0,
    active: activityData?.active ?? 0,
    inProgress: activityData?.inProgress ?? 0,
    completed: activityData?.completed ?? 0,
    onHold: activityData?.onHold ?? 0,
    incoming: 0,
    location: apiStation.location,
    description: apiStation.description,
    category: apiStation.category,
    teamLeadId: typeof apiStation.teamLead === 'object' && apiStation.teamLead
      ? apiStation.teamLead._id
      : typeof apiStation.teamLead === 'string'
        ? apiStation.teamLead
        : undefined,
    teamLeadName: typeof apiStation.teamLead === 'object' && apiStation.teamLead
      ? `${apiStation.teamLead.firstName ?? ''} ${apiStation.teamLead.lastName ?? ''}`.trim() || undefined
      : undefined,
  };
};

interface WorkstationStore {
  // State
  workstations: WorkstationData[];
  isLoadingWorkstations: boolean;
  workstationsError: string | null;

  // Actions
  fetchWorkstations: (token?: string) => Promise<void>;
}

export const useWorkstationStore = create<WorkstationStore>((set) => ({
  // Initial state
  workstations: [], // Start with empty array, show loading instead of hardcoded data
  isLoadingWorkstations: false,
  workstationsError: null,

  // Actions
  fetchWorkstations: async (token?: string) => {
    set({ isLoadingWorkstations: true, workstationsError: null });
    try {
      // Fetch workstations, old aggregated activity, and new transfer-based activity in parallel
      const [workstationsResponse, activityResponse, transfersActivityResponse] =
        await Promise.all([
          fetchAllWorkstations(token),
          fetchStationsActivityAggregated(token).catch((err) => {
            console.error('Failed to fetch activity data:', err);
            return null;
          }), // Don't fail if activity endpoint fails
          fetchStationsActivityByTransfers(token).catch((err) => {
            console.error('Failed to fetch transfer-based activity data:', err);
            return null;
          }), // Don't fail if transfer activity endpoint fails
        ]);

      // Build activity map from old aggregated activity (for backward compatibility)
      const activityMap = new Map<string, StationActivityData>();
      if (
        activityResponse?.stationsActivity &&
        Array.isArray(activityResponse.stationsActivity)
      ) {
        for (const item of activityResponse.stationsActivity) {
          const data = activityItemToData(item);
          activityMap.set(data.stationId, data);
        }
      }

      // Build transfer-based activity map (new - preferred)
      const transfersActivityMap = new Map<string, StationActivityByTransfersItem>();
      if (
        transfersActivityResponse?.stationsActivity &&
        Array.isArray(transfersActivityResponse.stationsActivity)
      ) {
        for (const item of transfersActivityResponse.stationsActivity) {
          const rawId = (item.station as any)._id ?? (item.station as any).id;
          const stationId = String(rawId);
          transfersActivityMap.set(stationId, item);
        }
        console.log('Transfer-based activity data:', transfersActivityResponse.stationsActivity);
      } else {
        console.warn('No transfer-based activity data received:', transfersActivityResponse);
      }

      const mappedWorkstations = workstationsResponse.stations.map((station) => {
        const rawId = (station as any)._id ?? (station as any).id;
        const stationId = String(rawId);
        const activityData = activityMap.get(stationId);
        const transfersActivity = transfersActivityMap.get(stationId);
        const workstation = mapApiStationToWorkstation(station, activityData);

        // Prefer transfer-based counts (matches workstation detail page: Incoming / In Progress / Paused).
        // Paused = projects with status PAUSED that have presence at this station (not from aggregated).
        if (transfersActivity) {
          workstation.incoming = transfersActivity.counts.incoming ?? 0;
          workstation.inProgress = transfersActivity.counts.inProgress ?? 0;
          workstation.completed = transfersActivity.counts.completed ?? 0;
          workstation.onHold = transfersActivity.counts.paused ?? 0;
        } else {
          workstation.incoming = 0;
          workstation.inProgress = workstation.inProgress ?? 0;
          workstation.completed = workstation.completed ?? 0;
          workstation.onHold = 0;
        }

        return workstation;
      });

      set({
        workstations: mappedWorkstations,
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
