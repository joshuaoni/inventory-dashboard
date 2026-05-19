import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { fetchDashboardStats, fetchAllProjects, fetchPeriodReport, type PeriodReportResponse } from '../../api/projects';
import { workstationsListQueryOptions } from '../../store/workstationStore';
import { fetchDesignReviews } from '../../api/designReviews';
import { fetchTransfers } from '../../api/transfers';
import { fetchActivityLogs } from '../../api/logs';
import type { ActivityLog } from '../../api/logs';
import type { ProjectApiResponse, DashboardStats } from '../../api/projects';
import type { WorkstationData } from '../../store/workstationStore';
import type { DesignReviewApiResponse } from '../../api/designReviews';
import type { TransferApiResponse } from '../../api/transfers';
import type { DateRange } from './dashboardTypes';

export interface DashboardData {
  stats: DashboardStats | undefined;
  isLoadingStats: boolean;

  projects: ProjectApiResponse[];
  isLoadingProjects: boolean;

  workstations: WorkstationData[];
  designReviews: DesignReviewApiResponse[];

  transfers: TransferApiResponse[];
  isLoadingTransfers: boolean;

  logs: ActivityLog[];
  isLoadingLogs: boolean;

  periodReport: PeriodReportResponse['report'] | undefined;
  isLoadingPeriodReport: boolean;
}

export function useDashboardData(dateRange?: DateRange): DashboardData {
  const token = useAuthStore((s) => s.token);
  const isAdmin = useAuthStore((s) => s.currentUserProfile?.role === 'ADMIN');
  const enabled = !!token && isAdmin;

  const {
    data: stats,
    isLoading: isLoadingStats,
  } = useQuery({
    queryKey: ['dashboardStats', token],
    queryFn: () => fetchDashboardStats(token ?? undefined),
    enabled,
  });

  const {
    data: projectsResponse,
    isLoading: isLoadingProjects,
  } = useQuery({
    queryKey: ['dashboardProjects', token],
    queryFn: () => fetchAllProjects(token ?? undefined),
    enabled,
    select: (res) => {
      if (Array.isArray(res)) return res;
      return res.projects ?? res.data ?? [];
    },
  });

  const {
    data: workstations = [] as WorkstationData[],
  } = useQuery<WorkstationData[]>({
    ...workstationsListQueryOptions(token ?? undefined),
    enabled,
  });

  const {
    data: reviewsResponse,
  } = useQuery({
    queryKey: ['dashboardDesignReviews', token],
    queryFn: () => fetchDesignReviews({}, token ?? ''),
    enabled,
  });

  const {
    data: transfersResponse,
    isLoading: isLoadingTransfers,
  } = useQuery({
    queryKey: ['dashboardTransfers', token],
    queryFn: () => fetchTransfers(undefined, token ?? undefined),
    enabled,
  });

  const {
    data: logsResponse,
    isLoading: isLoadingLogs,
  } = useQuery({
    queryKey: ['dashboardLogs', token],
    queryFn: () => fetchActivityLogs({ limit: 50 }, token ?? undefined),
    enabled,
    refetchOnWindowFocus: false,
  });

  const periodReportFilters = dateRange
    ? { startDate: dateRange.startDate.toISOString(), endDate: dateRange.endDate.toISOString() }
    : undefined;

  const {
    data: periodReport,
    isLoading: isLoadingPeriodReport,
  } = useQuery({
    queryKey: ['periodReport', token, dateRange?.startDate, dateRange?.endDate],
    queryFn: () => fetchPeriodReport(token ?? undefined, periodReportFilters),
    enabled,
    select: (res: PeriodReportResponse) => res.report,
  });

  return {
    stats,
    isLoadingStats,
    projects: projectsResponse ?? [],
    isLoadingProjects,
    workstations,
    designReviews: reviewsResponse?.reviews ?? [],
    transfers: transfersResponse?.transfers ?? [],
    isLoadingTransfers,
    logs: logsResponse?.logs ?? [],
    isLoadingLogs,
    periodReport,
    isLoadingPeriodReport,
  };
}
