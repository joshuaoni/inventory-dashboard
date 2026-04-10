import {
  fetchAllProjects,
  type ProjectApiResponse,
  type ProjectsApiResponse,
} from '../api/projects';

/**
 * TanStack Query keys for projects (aligned with `invalidateQueries` across the app).
 */
export const projectKeys = {
  root: ['projects'] as const,
  /** Zustand + list views: mapped projects */
  all: ['projects-all'] as const,
  list: () => ['projects-all'] as const,
  /** Some call sites use plural property */
  lists: ['projects-all'] as const,
  detail: (id: string) => [...projectKeys.root, 'detail', id] as const,
  /** Prefix for per-station pending job queries */
  pendingJobsRoot: ['projectsByStation-pendingJobs'] as const,
  pendingJobs: (stationId: string, token?: string | null) =>
    ['projectsByStation-pendingJobs', stationId, token] as const,
  adminDashboard: (token: string | undefined) =>
    ['adminDashboardProjects', token] as const,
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
