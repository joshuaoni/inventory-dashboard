import {
  fetchAllProjects,
  fetchProjectsByPersonnel,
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
  pauseRequests: () => ['projects-pause-requests'] as const,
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

/** Returns true if every station on a project is a design station (no production stations). */
function isDesignOnlyProject(project: ProjectApiResponse): boolean {
  const stations = project.stations;
  if (!stations?.length) return false;
  return stations.every((s) => {
    const st = typeof s.station === 'object' && s.station !== null
      ? (s.station as { stationType?: string }).stationType
      : undefined;
    // Fulfillment stations have no stationType or stationType !== 'design' — treat as non-design
    return st === 'design';
  });
}

/**
 * Shared list query (used by {@link useQuery} and the project zustand store).
 * For STAFF users: fetches all projects but hides design-only projects they are not assigned to.
 * Admins, managers, and team leads always see everything.
 */
export function projectsListQueryOptions(
  token: string | undefined,
  userRole?: string | null,
  userId?: string | null
) {
  return {
    queryKey: projectKeys.all,
    queryFn: async () => {
      const { mapApiProjectToProject } = await import('../store/projectStore');

      const isStaff = userRole === 'STAFF';

      if (isStaff && userId) {
        // Fetch all projects and assigned projects in parallel.
        const [allResponse, assignedResponse] = await Promise.all([
          fetchAllProjects(token),
          fetchProjectsByPersonnel(token),
        ]);

        const allProjects = extractProjectsArray(allResponse);
        const assignedIds = new Set(
          extractProjectsArray(assignedResponse).map((p) => p._id)
        );

        // Show production projects to everyone; design-only projects only if assigned.
        const filtered = allProjects.filter((p) =>
          !isDesignOnlyProject(p) || assignedIds.has(p._id)
        );

        const raw = sortProjectsNewestFirst(filtered);
        return raw.map(mapApiProjectToProject);
      }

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
