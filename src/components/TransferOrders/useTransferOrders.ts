import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { MouseEvent } from "react";
import type { TransferApiResponse } from "../../api/transfers";
import { useAuthStore } from "../../store/authStore";
import { useWorkstationStore } from "../../store/workstationStore";
import { usePersonnelStore } from "../../store/personnelStore";
import { useProjectStore } from "../../store";
import type { Project } from "../../store/projectStore";
import { projectKeys } from "../../queries/projects";
import { useTransferOrdersData } from "./useTransferOrdersData";
import { useTransferOrdersMutations } from "./useTransferOrdersMutations";

export const DESKTOP_TABS = [
  "Design Queue",
  "Design Approval",
  "Production Queue",
  "Production Transfers",
  "Paused Requests",
] as const;
export type DesktopTab = (typeof DESKTOP_TABS)[number];

export function useTransferOrders() {
  const token = useAuthStore((s) => s.token);
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);
  const queryClient = useQueryClient();
  const { openSuccessPopup, openErrorPopup, openStartJobPopup } = useProjectStore();

  const isAdmin = currentUserProfile?.role === "ADMIN";
  const canSeePendingDesigns =
    currentUserProfile?.role === "MANAGER" || currentUserProfile?.role === "ADMIN";

  const [desktopTab, setDesktopTab] = useState<DesktopTab>("Design Queue");
  const [readyForProductionTarget, setReadyForProductionTarget] = useState<Project | null>(null);

  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { personnels, fetchPersonnels } = usePersonnelStore();

  useEffect(() => {
    if (token && workstations.length === 0) void fetchWorkstations(token);
  }, [token, workstations.length, fetchWorkstations]);

  useEffect(() => {
    if (token && canSeePendingDesigns && personnels.length === 0) void fetchPersonnels(token);
  }, [token, canSeePendingDesigns, personnels.length, fetchPersonnels]);

  const dataHook = useTransferOrdersData({
    token,
    canSeePendingDesigns,
    currentUserId: currentUserProfile?.id,
  });

  const mutations = useTransferOrdersMutations({
    token,
    openSuccessPopup,
    openErrorPopup,
    refetch: dataHook.refetch,
    refetchProjects: dataHook.refetchProjects,
    refetchDesignReviews: dataHook.refetchDesignReviews,
  });

  const pendingJobsForTab = useMemo(() => {
    if (desktopTab === "Design Queue") return dataHook.pendingDesignJobs;
    if (desktopTab === "Production Queue") return dataHook.pendingProductionStationJobs;
    return [];
  }, [desktopTab, dataHook.pendingDesignJobs, dataHook.pendingProductionStationJobs]);

  const workstationsMapped = useMemo(
    () => workstations.map((ws) => ({ id: ws.id, name: ws.name ?? ws.id, category: ws.category })),
    [workstations],
  );

  const personnelsMapped = useMemo(
    () => personnels.map((p) => ({ id: p.id, name: p.name, workstationIds: p.workstationIds ?? [] })),
    [personnels],
  );

  const handleStartJobFromTransfer = useCallback(
    (order: TransferApiResponse, e: MouseEvent) => {
      const projectId =
        typeof order.project === "string" ? order.project : (order.project._id ?? order.project.id ?? "");
      const projectDisplayName =
        typeof order.project === "object"
          ? order.project.projectName || order.project.projectCode || ""
          : "";
      const projectCode =
        typeof order.project === "object" ? order.project.projectCode || "" : "";
      const stationId =
        typeof order.toStation === "string" ? order.toStation : (order.toStation?._id ?? "");
      const minimalProject: Project = {
        id: projectId,
        name: projectDisplayName,
        idTag: projectCode,
        quantity: order.quantity,
        dateStarted: order.createdAt,
        workstations: [],
        status: "In Progress",
      };
      openStartJobPopup(minimalProject, e, "Incoming", [order], stationId, "station");
    },
    [openStartJobPopup],
  );

  const handleProductionModalSuccess = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: projectKeys.pendingProductionJobs(token ?? undefined),
      exact: true,
    });
    void queryClient.invalidateQueries({ queryKey: projectKeys.list(), exact: true });
    setReadyForProductionTarget(null);
  }, [queryClient, token]);

  const makeMobileJobs = useCallback(
    (entries: typeof dataHook.pendingDesignJobs) =>
      entries.map((entry) => ({
        project: { id: entry.project.id, name: entry.project.name, idTag: entry.project.idTag },
        station: entry.station,
        stationId: entry.stationId,
        onStartJob: (e: MouseEvent) => {
          if (entry.canStartJob === false) return;
          openStartJobPopup(
            entry.project,
            e,
            "Incoming",
            entry.incomingTransfers,
            entry.stationId,
            entry.actionMode,
          );
        },
        onApproveRequest: (toStationId: string, reassignToUserId?: string) => {
          console.log("Approve request:", entry, toStationId, reassignToUserId);
        },
        onRejectRequest: (reason?: string) => {
          console.log("Reject request:", entry, reason);
        },
      })),
    // openStartJobPopup is stable from zustand
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const pendingDesignJobsForMobile = useMemo(
    () => makeMobileJobs(dataHook.pendingDesignJobs),
    [dataHook.pendingDesignJobs, makeMobileJobs],
  );

  const pendingProductionJobsForMobile = useMemo(
    () => makeMobileJobs(dataHook.pendingProductionStationJobs),
    [dataHook.pendingProductionStationJobs, makeMobileJobs],
  );

  return {
    // data
    ...dataHook,
    pendingJobsForTab,
    pendingDesignJobsForMobile,
    pendingProductionJobsForMobile,
    workstations,
    workstationsMapped,
    personnelsMapped,
    // ui state
    desktopTab,
    setDesktopTab,
    readyForProductionTarget,
    setReadyForProductionTarget,
    // flags
    isAdmin,
    // mutations
    ...mutations,
    // bound handlers
    handleStartJobFromTransfer,
    handleProductionModalSuccess,
    openStartJobPopup,
  };
}
