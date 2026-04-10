import {
  fetchAllProjects,
  fetchProjectById,
  fetchProjectsByStation,
  fetchPendingJobs,
  fetchDesignProjectsNotStarted,
  fetchPendingProductionJobs,
  type ProjectApiResponse,
  type ProjectsApiResponse,
  type PendingJobApiResponse,
} from '../api/projects';

/**
 * TanStack Query keys for projects (aligned with `invalidateQueries` across the app).
 */
export const projectKeys = {
  root: ['projects'] as const,
  /** Zustand + list views: mapped projects */
  all: ['projects-all'] as const,
  list: () => ['projects-all'] as const,
  lists: () => ['projects-all'] as const,
  /** Prefix for all detail queries – used by queryPersistence to persist the cache. */
  details: () => [...['projects'], 'detail'] as const,
  detail: (id: string, _token?: string) => [...['projects'], 'detail', id] as const,
  pendingJobsRoot: ['projectsByStation-pendingJobs'] as const,
  pendingJobs: (stationId: string, token?: string | null) =>
    ['projectsByStation-pendingJobs', stationId, token] as const,
  adminDashboard: (token: string | undefined) =>
    ['adminDashboardProjects', token] as const,
  byStationRoot: () => ['projectsByStation'] as const,
  byStation: (stationId: string, token?: string) =>
    ['projectsByStation', stationId, token] as const,
  designNotStarted: (token?: string) =>
    ['designProjectsNotStarted', token] as const,
  pendingProductionJobs: (token?: string) =>
    ['pendingProductionJobs', token] as const,
};

export function sortProjectsNewestFirst<T extends { createdAt?: string }>(
  items: T[]
): T[] {
  return [...items].sort((a, b) => {
    const dateA = new Date(a.createdAt ?? 0).getTime();
    const dateB = new Date(b.createdAt ?? 0).getTime();
    return dateB - dateA;
  });
}

function extractProjectsArray(
  response: ProjectsApiResponse | ProjectApiResponse[]
): ProjectApiResponse[] {
  if (Array.isArray(response)) return response;
  if (response.projects && Array.isArray(response.projects)) {
    return response.projects;
  }
  if (response.data && Array.isArray(response.data)) return response.data;
  return [];
}

/**
 * Shared list query (used by {@link useQuery} and the project zustand store).
 * Uses dynamic import of the mapper to avoid a static import cycle with `projectStore`.
 */
export function projectsListQueryOptions(token: string | undefined) {
  return {
    queryKey: projectKeys.all,
    queryFn: async () => {
      const { mapApiProjectToProject } = await import('../store/projectStore');
      const response = await fetchAllProjects(token);
      const raw = sortProjectsNewestFirst(extractProjectsArray(response));
      return raw.map(mapApiProjectToProject);
    },
  };
}

export function projectDetailQueryOptions(projectId: string, token?: string) {
  return {
    queryKey: projectKeys.detail(projectId),
    queryFn: () => fetchProjectById(projectId, token).then((r) => r.project ?? null),
  };
}

export function projectsByStationQueryOptions(stationId: string, token?: string) {
  return {
    queryKey: projectKeys.byStation(stationId, token),
    queryFn: () => fetchProjectsByStation(stationId, token),
  };
}

export function pendingJobsQueryOptions(token?: string) {
  return {
    queryKey: ['pendingJobs', token] as const,
    queryFn: async (): Promise<PendingJobApiResponse[]> => {
      const response = await fetchPendingJobs(token);
      return response.pendingJobs ?? [];
    },
  };
}

export function designProjectsNotStartedQueryOptions(token?: string) {
  return {
    queryKey: projectKeys.designNotStarted(token),
    queryFn: async (): Promise<ProjectApiResponse[]> => {
      const response = await fetchDesignProjectsNotStarted(token);
      return response.projects ?? [];
    },
  };
}

export function pendingProductionJobsQueryOptions(token?: string) {
  return {
    queryKey: projectKeys.pendingProductionJobs(token),
    queryFn: async (): Promise<ProjectApiResponse[]> => {
      const response = await fetchPendingProductionJobs(token);
      return response.projects ?? [];
    },
  };
}
