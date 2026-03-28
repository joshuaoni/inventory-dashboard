import { queryOptions } from '@tanstack/react-query';
import {
  fetchAllProjects,
  fetchProjectById,
  fetchProjectsByStation,
  type ProjectApiResponse,
  type ProjectsApiResponse,
} from '../api/projects';

function getAuthCacheKey(token?: string) {
  return token ?? 'anonymous';
}

export function normalizeProjectsResponse(
  response: ProjectsApiResponse | ProjectApiResponse[]
): ProjectApiResponse[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.projects)) return response.projects;
  if (Array.isArray(response.data)) return response.data;
  return [];
}

export function sortProjectsNewestFirst(projects: ProjectApiResponse[]) {
  return [...projects].sort((a, b) => {
    const dateA = new Date(a.createdAt ?? 0).getTime();
    const dateB = new Date(b.createdAt ?? 0).getTime();
    return dateB - dateA;
  });
}

export const projectKeys = {
  all: ['projects-all'] as const,
  lists: () => ['projects-all'] as const,
  list: (token?: string) => ['projects-all', getAuthCacheKey(token)] as const,
  details: () => ['project'] as const,
  detail: (projectId: string, token?: string) =>
    ['project', projectId, getAuthCacheKey(token)] as const,
  byStationRoot: () => ['projectsByStation'] as const,
  byStation: (stationId: string, token?: string) =>
    ['projectsByStation', stationId, getAuthCacheKey(token)] as const,
};

export function projectsListQueryOptions(token?: string) {
  return queryOptions({
    queryKey: projectKeys.list(token),
    queryFn: async () => normalizeProjectsResponse(await fetchAllProjects(token)),
  });
}

export function projectDetailQueryOptions(projectId: string, token?: string) {
  return queryOptions({
    queryKey: projectKeys.detail(projectId, token),
    queryFn: async () => {
      const response = await fetchProjectById(projectId, token);
      return response.project ?? null;
    },
  });
}

export function projectsByStationQueryOptions(
  stationId: string,
  token?: string
) {
  return queryOptions({
    queryKey: projectKeys.byStation(stationId, token),
    queryFn: () => fetchProjectsByStation(stationId, token),
  });
}
