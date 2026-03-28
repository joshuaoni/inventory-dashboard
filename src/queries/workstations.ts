import { queryOptions } from '@tanstack/react-query';
import {
  fetchAllWorkstations,
  fetchStationsActivityAggregated,
  fetchStationsActivityByTransfers,
  type StationActivityByTransfersItem,
  type StationActivityData,
  type StationActivityItem,
  type StationApiResponse,
} from '../api/workstations';

function getAuthCacheKey(token?: string) {
  return token ?? 'anonymous';
}

function activityItemToData(item: StationActivityItem): StationActivityData {
  const rawId = (item.station as { _id?: string; id?: string })._id ?? item.station.id;
  const stationId = String(rawId);
  const summary = item.summary;
  const aggregates = item.aggregates;

  return {
    stationId,
    stationName: item.station.name,
    active: summary.activeProjects ?? aggregates.ACTIVE?.count ?? 0,
    inProgress: summary.pendingProjects ?? aggregates.PENDING?.count ?? 0,
    onHold: summary.pausedProjects ?? aggregates.PAUSED?.count ?? 0,
    completed: summary.completedProjects ?? aggregates.COMPLETED?.count ?? 0,
    activeProjects: summary.activeProjects ?? 0,
    pausedProjects: summary.pausedProjects ?? 0,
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
  active?: number;
  inProgress?: number;
  completed?: number;
  onHold?: number;
  incoming?: number;
  location?: string;
  description?: string;
  category?: string;
  teamLeadId?: string;
  teamLeadName?: string;
}

function mapApiStationToWorkstation(
  apiStation: StationApiResponse,
  activityData?: StationActivityData
): WorkstationData {
  const rawId = (apiStation as { _id?: string; id?: string })._id ?? (apiStation as { id?: string }).id;
  const stationId = String(rawId);

  return {
    id: stationId,
    name: apiStation.name,
    status: 'Active',
    activeProjects: activityData?.activeProjects ?? activityData?.active ?? 0,
    pausedProjects: activityData?.pausedProjects ?? activityData?.onHold ?? 0,
    adminName: '',
    adminRole: '',
    active: activityData?.active || 0,
    inProgress: activityData?.inProgress || 0,
    completed: activityData?.completed || 0,
    onHold: activityData?.onHold || 0,
    location: apiStation.location,
    description: apiStation.description,
    category: apiStation.category,
    teamLeadId:
      typeof apiStation.teamLead === 'object' && apiStation.teamLead
        ? apiStation.teamLead._id
        : typeof apiStation.teamLead === 'string'
          ? apiStation.teamLead
          : undefined,
    teamLeadName:
      typeof apiStation.teamLead === 'object' && apiStation.teamLead
        ? `${apiStation.teamLead.firstName ?? ''} ${apiStation.teamLead.lastName ?? ''}`.trim() ||
          undefined
        : undefined,
  };
}

export const workstationKeys = {
  all: ['workstations'] as const,
  lists: () => ['workstations', 'list'] as const,
  list: (token?: string) =>
    ['workstations', 'list', getAuthCacheKey(token)] as const,
};

export async function fetchWorkstationListData(
  token?: string
): Promise<WorkstationData[]> {
  const [workstationsResponse, activityResponse, transfersActivityResponse] =
    await Promise.all([
      fetchAllWorkstations(token),
      fetchStationsActivityAggregated(token).catch(() => null),
      fetchStationsActivityByTransfers(token).catch(() => null),
    ]);

  const activityMap = new Map<string, StationActivityData>();
  if (Array.isArray(activityResponse?.stationsActivity)) {
    for (const item of activityResponse.stationsActivity) {
      const data = activityItemToData(item);
      activityMap.set(data.stationId, data);
    }
  }

  const transfersActivityMap = new Map<string, StationActivityByTransfersItem>();
  if (Array.isArray(transfersActivityResponse?.stationsActivity)) {
    for (const item of transfersActivityResponse.stationsActivity) {
      const rawId = (item.station as { _id?: string; id?: string })._id ?? item.station.id;
      const stationId = String(rawId);
      transfersActivityMap.set(stationId, item);
    }
  }

  return workstationsResponse.stations.map((station) => {
    const rawId = (station as { _id?: string; id?: string })._id ?? (station as { id?: string }).id;
    const stationId = String(rawId);
    const activityData = activityMap.get(stationId);
    const transfersActivity = transfersActivityMap.get(stationId);
    const workstation = mapApiStationToWorkstation(station, activityData);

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
}

export function workstationsListQueryOptions(token?: string) {
  return queryOptions({
    queryKey: workstationKeys.list(token),
    queryFn: () => fetchWorkstationListData(token),
  });
}
