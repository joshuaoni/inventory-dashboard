import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fetchTransfers,
  isTransferAwaitingApproval,
  type TransferApiResponse,
} from "../../api/transfers";
import { type ProjectApiResponse } from "../../api/projects";
import {
  fetchDesignReviews,
  type DesignReviewApiResponse,
} from "../../api/designReviews";
import { mapApiProjectToProject } from "../../store/projectStore";
import { pendingJobsQueryOptions, projectKeys } from "../../queries/projects";
import type { PendingJobEntry } from "../PendingJobsTable";

interface UseTransferOrdersDataOptions {
  token: string | null;
  canSeePendingDesigns: boolean;
  currentUserId?: string;
}

export function useTransferOrdersData({
  token,
  canSeePendingDesigns,
  currentUserId,
}: UseTransferOrdersDataOptions) {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["transfers-pending", token],
    queryFn: () => fetchTransfers({ status: "PENDING" }, token ?? undefined),
    enabled: !!token,
  });

  const allOrders = useMemo(() => data?.transfers ?? [], [data?.transfers]);

  const pendingApprovalOrders = useMemo(() => {
    const isSelfTransfer = (t: TransferApiResponse): boolean => {
      const fromId = typeof t.fromStation === "string" ? t.fromStation : t.fromStation?._id;
      const toId = typeof t.toStation === "string" ? t.toStation : t.toStation?._id;
      return !!fromId && !!toId && fromId === toId;
    };
    return allOrders.filter((t) => {
      const awaitingApproval = isTransferAwaitingApproval(t) || t.status === "PENDING";
      return awaitingApproval && !isSelfTransfer(t);
    });
  }, [allOrders]);

  const {
    data: projectsData,
    isLoading: isLoadingProjects,
    refetch: refetchProjects,
  } = useQuery<ProjectApiResponse[]>({
    queryKey: [...projectKeys.pauseRequests(), token],
    queryFn: async () => {
      const { fetchAllProjects } = await import("../../api/projects");
      const res = await fetchAllProjects(token ?? undefined, { hasPauseRequest: true });
      if (Array.isArray(res)) return res;
      return res.projects ?? res.data ?? [];
    },
    enabled: !!token,
  });

  const pausedProjects = useMemo(() => projectsData ?? [], [projectsData]);

  const {
    data: designReviewsData,
    isLoading: isLoadingDesignReviews,
    refetch: refetchDesignReviews,
  } = useQuery({
    queryKey: ["design-reviews-pending", token],
    queryFn: () => fetchDesignReviews({ status: "IN_REVIEW" }, token!),
    enabled: !!token && canSeePendingDesigns,
  });

  const pendingDesignReviews = useMemo(
    () => (designReviewsData?.reviews ?? []) as DesignReviewApiResponse[],
    [designReviewsData?.reviews],
  );

  const { data: pendingJobsData, isLoading: isLoadingPendingJobs } = useQuery({
    ...pendingJobsQueryOptions(token ?? undefined),
    enabled: !!token,
  });

  const pendingStationJobs = useMemo(
    (): PendingJobEntry[] =>
      (pendingJobsData ?? []).map((entry) => {
        const project = mapApiProjectToProject(entry.project);
        const ws = (id: string) => project.workstations.find((w) => w.id === id);
        return {
          project,
          station: entry.station,
          stationId: entry.stationId,
          stationType: ws(entry.stationId)?.stationType,
          incomingTransfers: entry.incomingTransfers ?? [],
          assignedTo: ws(entry.stationId)?.assignedTo ?? [],
          assignedToIds: ws(entry.stationId)?.assignedToIds,
          actionMode: "station",
          canStartJob: true,
        };
      }),
    [pendingJobsData],
  );

  const pendingDesignJobs = useMemo(() => {
    const all = pendingStationJobs.filter((e) => e.stationType === "design");

    const firstNotStarted = all.filter((e) => {
      const firstWs = e.project.workstations[0];
      if (!firstWs) return true;
      const status = firstWs.designStatus?.toUpperCase();
      return !status || status === 'NOT_SUBMITTED' || status === 'INCOMING';
    });

    if (canSeePendingDesigns) return firstNotStarted;
    if (!currentUserId) return firstNotStarted;
    return firstNotStarted.filter((e) => !e.assignedToIds?.length || e.assignedToIds.includes(currentUserId));
  }, [pendingStationJobs, canSeePendingDesigns, currentUserId]);

  const pendingProductionStationJobs = useMemo(
    () => pendingStationJobs.filter((e) => e.stationType !== "design"),
    [pendingStationJobs],
  );

  const stats = useMemo(
    () => ({
      totalOrders: pendingApprovalOrders.length,
      totalQuantity: pendingApprovalOrders.reduce((acc, o) => acc + o.quantity, 0),
    }),
    [pendingApprovalOrders],
  );

  return {
    pendingApprovalOrders,
    pausedProjects,
    pendingDesignReviews,
    pendingDesignJobs,
    pendingProductionStationJobs,
    stats,
    isLoading,
    isLoadingProjects,
    isLoadingDesignReviews,
    isLoadingPendingJobs,
    refetch,
    refetchProjects,
    refetchDesignReviews,
  };
}
