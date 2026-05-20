/**
 * Centralised query key factory.
 * All useQuery / invalidateQueries calls should reference these instead of raw strings.
 */
export const queryKeys = {
  projects: {
    all: ['projects-all'] as const,
    byStationRoot: () => ['projectsByStation'] as const,
    byStation: (stationId: string, token?: string | null) =>
      ['projectsByStation', stationId, token] as const,
    pendingJobsRoot: () => ['projectsByStation-pendingJobs'] as const,
    pendingJobs: (stationId: string, token?: string | null) =>
      ['projectsByStation-pendingJobs', stationId, token] as const,
    detail: (id: string) => ['projects', 'detail', id] as const,
    designNotStarted: (token?: string) =>
      ['designProjectsNotStarted', token] as const,
  },
  workstations: {
    all: ['workstations-all'] as const,
    station: (stationId: string, token?: string | null) =>
      ['station', stationId, token] as const,
    dashboard: (stationId: string, token?: string | null) =>
      ['stationDashboard', stationId, token] as const,
    dashboardRoot: () => ['stationDashboard'] as const,
    designStatuses: (stationId: string, token?: string | null) =>
      ['stationDesignStatuses', stationId, token] as const,
    designStatusesRoot: () => ['stationDesignStatuses'] as const,
    pipelineProjects: (stationId: string, token?: string | null, page?: number) =>
      ['stationPipelineProjects', stationId, token, page] as const,
    pipelineProjectsRoot: () => ['stationPipelineProjects'] as const,
  },
  transfers: {
    all: () => ['transfers'] as const,
    allList: () => ['transfers-all'] as const,
    toStation: (stationId?: string, token?: string | null) =>
      stationId
        ? (['transfersToStation', stationId, token] as const)
        : (['transfersToStation'] as const),
    fromStation: (stationId?: string, token?: string | null) =>
      stationId
        ? (['transfersFromStation', stationId, token] as const)
        : (['transfersFromStation'] as const),
    byStation: (stationId: string, token?: string | null) =>
      ['transfersByStation', stationId, token] as const,
  },
} as const;
