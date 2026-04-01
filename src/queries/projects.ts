/**
 * TanStack Query keys for project lists (aligned with `invalidateQueries` usage in the app).
 */
export const projectKeys = {
  root: ['projects'] as const,
  /** Same reference as `queryKey: ['projects-all']` in components */
  all: ['projects-all'] as const,
  /** Alias for call sites that expect a factory */
  list: () => ['projects-all'] as const,
  adminDashboard: (token: string | undefined) =>
    ['adminDashboardProjects', token] as const,
};
