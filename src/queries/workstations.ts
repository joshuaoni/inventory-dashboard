import { queryOptions } from '@tanstack/react-query';
import {
  fetchWorkstationsSummary,
  type StationApiResponse,
  type StationSummaryApiResponse,
} from '../api/workstations';

function getAuthCacheKey(token?: string) {
  return token ?? 'anonymous';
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
  apiStation: StationApiResponse | StationSummaryApiResponse
): WorkstationData {
  const rawId = (apiStation as { _id?: string; id?: string })._id ?? (apiStation as { id?: string }).id;
  const stationId = String(rawId);
  const stationSummary = 'summary' in apiStation ? apiStation.summary : undefined;
  const stationCounts = 'counts' in apiStation ? apiStation.counts : undefined;
  const teamLead =
    typeof apiStation.teamLead === 'object' && apiStation.teamLead
      ? apiStation.teamLead
      : null;

  return {
    id: stationId,
    name: apiStation.name,
    status: 'Active',
    activeProjects: stationSummary?.activeProjects ?? 0,
    pausedProjects: stationSummary?.pausedProjects ?? 0,
    adminName: '',
    adminRole: '',
    active: stationSummary?.activeProjects ?? 0,
    inProgress: stationCounts?.inProgress ?? 0,
    completed: stationCounts?.completed ?? 0,
    onHold: stationCounts?.paused ?? stationSummary?.pausedProjects ?? 0,
    incoming: stationCounts?.incoming ?? 0,
    location: apiStation.location,
    description: apiStation.description,
    category: apiStation.category,
    teamLeadId: teamLead?._id ?? (typeof apiStation.teamLead === 'string' ? apiStation.teamLead : undefined),
    teamLeadName: teamLead
      ? `${teamLead.firstName ?? ''} ${teamLead.lastName ?? ''}`.trim() || undefined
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
  const response = await fetchWorkstationsSummary(token);
  return response.stations.map((station) => mapApiStationToWorkstation(station));
}

export function workstationsListQueryOptions(token?: string) {
  return queryOptions({
    queryKey: workstationKeys.list(token),
    queryFn: () => fetchWorkstationListData(token),
  });
}
