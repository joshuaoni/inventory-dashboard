import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { fetchDashboardStats, fetchAllProjects } from '../../api/projects';
import { workstationsListQueryOptions } from '../../store/workstationStore';
import { fetchDesignReviews } from '../../api/designReviews';
import { fetchTransfers } from '../../api/transfers';
import { fetchActivityLogs } from '../../api/logs';
import type { ActivityLog } from '../../api/logs';
import type { ProjectApiResponse, DashboardStats } from '../../api/projects';
import type { WorkstationData } from '../../store/workstationStore';
import type { DesignReviewApiResponse } from '../../api/designReviews';
import type { TransferApiResponse } from '../../api/transfers';

export interface DashboardData {
  stats: DashboardStats | undefined;
  isLoadingStats: boolean;

  projects: ProjectApiResponse[];
  isLoadingProjects: boolean;

  workstations: WorkstationData[];
  isLoadingWorkstations: boolean;

  designReviews: DesignReviewApiResponse[];
  isLoadingReviews: boolean;

  transfers: TransferApiResponse[];
  isLoadingTransfers: boolean;

  logs: ActivityLog[];
  isLoadingLogs: boolean;

  isSyncing: boolean;
  handleSync: () => Promise<void>;
}

export function useDashboardData(): DashboardData {
  const token = useAuthStore((s) => s.token);
  const isAdmin = useAuthStore((s) => s.currentUserProfile?.role === 'ADMIN');
  const enabled = !!token && isAdmin;

  const [isSyncing, setIsSyncing] = useState(false);

  const {
    data: stats,
    isLoading: isLoadingStats,
    refetch: refetchStats,
  } = useQuery({
    queryKey: ['dashboardStats', token],
    queryFn: () => fetchDashboardStats(token ?? undefined),
    enabled,
  });

  const {
    data: projectsResponse,
    isLoading: isLoadingProjects,
    refetch: refetchProjects,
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
    isLoading: isLoadingWorkstations,
    refetch: refetchWorkstations,
  } = useQuery<WorkstationData[]>({
    ...workstationsListQueryOptions(token ?? undefined),
    enabled,
  });

  const {
    data: reviewsResponse,
    isLoading: isLoadingReviews,
    refetch: refetchReviews,
  } = useQuery({
    queryKey: ['dashboardDesignReviews', token],
    queryFn: () => fetchDesignReviews({}, token!),
    enabled,
  });

  const {
    data: transfersResponse,
    isLoading: isLoadingTransfers,
    refetch: refetchTransfers,
  } = useQuery({
    queryKey: ['dashboardTransfers', token],
    queryFn: () => fetchTransfers(undefined, token ?? undefined),
    enabled,
  });

  const {
    data: logsResponse,
    isLoading: isLoadingLogs,
    refetch: refetchLogs,
  } = useQuery({
    queryKey: ['dashboardLogs', token],
    queryFn: () => fetchActivityLogs({ limit: 50 }, token ?? undefined),
    enabled,
    refetchOnWindowFocus: false,
  });

  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await Promise.all([
        refetchStats(),
        refetchProjects(),
        refetchWorkstations(),
        refetchReviews(),
        refetchTransfers(),
        refetchLogs(),
      ]);
    } finally {
      setIsSyncing(false);
    }
  };

  return {
    stats,
    isLoadingStats,
    projects: projectsResponse ?? [],
    isLoadingProjects,
    workstations,
    isLoadingWorkstations,
    designReviews: reviewsResponse?.reviews ?? [],
    isLoadingReviews,
    transfers: transfersResponse?.transfers ?? [],
    isLoadingTransfers,
    logs: logsResponse?.logs ?? [],
    isLoadingLogs,
    isSyncing,
    handleSync,
  };
}
