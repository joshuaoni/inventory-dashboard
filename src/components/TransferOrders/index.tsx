import { useEffect, useMemo, useRef, useState } from "react";
import { BreadCrumb } from "../ui/Breadcrumb";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchTransfers,
  isTransferAwaitingApproval,
  receiveTransfer,
  rejectTransfer,
  type TransferApiResponse,
} from "../../api/transfers";
import {
  approvePauseProject,
  markDesignProcessComplete,
  rejectPauseProject,
  type ProjectApiResponse,
} from "../../api/projects";
import {
  fetchDesignReviews,
  updateDesignReviewStatus,
  assignDesignReviewToUser,
  getDesignReviewRowId,
  type DesignReviewApiResponse,
} from "../../api/designReviews";
import { TransferOrdersTable } from "../TransferOrdersTable";
import { PausedProjectsTable } from "../PausedProjectsTable";
import { PendingDesignsTable } from "../PendingDesignsTable";
import { useAuthStore } from "../../store/authStore";
import { useWorkstationStore } from "../../store/workstationStore";
import { usePersonnelStore } from "../../store/personnelStore";
import { useProjectStore } from "../../store";
import { mapApiProjectToProject } from "../../store/projectStore";
import type { Project, StartJobActionMode } from "../../store/projectStore";
import { Box, Flex, Text, Portal } from "@chakra-ui/react";
import { useMediaQuery } from "@chakra-ui/react";
import { PendingOrdersMobile } from "../PendingOrdersMobile";
import { ReadyForProductionModal } from "../ProjectScreen/ProjectsTable";
import { pendingJobsQueryOptions, projectKeys } from "../../queries/projects";

const ThreeDotsIcon = () => (
  <Box
    as="span"
    display="inline-block"
    cursor="pointer"
    _hover={{ opacity: 0.7 }}>
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="5" r="2" fill="#4A5565" />
      <circle cx="12" cy="12" r="2" fill="#4A5565" />
      <circle cx="12" cy="19" r="2" fill="#4A5565" />
    </svg>
  </Box>
);

const DESKTOP_TABS = [
  "Pending design jobs",
  "Pending production jobs",
  "Pending transfers",
  "Paused projects",
  "Pending designs",
] as const;
type DesktopTab = (typeof DESKTOP_TABS)[number];

export interface PendingJobEntry {
  project: Project;
  station: { id: string; name: string };
  stationId: string;
  stationType?: string;
  incomingTransfers: TransferApiResponse[];
  assignedTo?: string[];
  assignedToIds?: string[];
  actionMode?: StartJobActionMode;
  canStartJob?: boolean;
}

export function TransferOrders() {
  const token = useAuthStore((s) => s.token);
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);
  const queryClient = useQueryClient();
  const { openSuccessPopup, openStartJobPopup } = useProjectStore();
  const isAdmin = currentUserProfile?.role === "ADMIN";
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);
  const [actingTransferId, setActingTransferId] = useState<string | null>(null);
  const [desktopTab, setDesktopTab] = useState<DesktopTab>("Pending transfers");
  const [actingPauseProjectId, setActingPauseProjectId] = useState<
    string | null
  >(null);
  const [actingDesignReviewId, setActingDesignReviewId] = useState<
    string | null
  >(null);
  const [actingMarkDesignCompleteProjectId, setActingMarkDesignCompleteProjectId] =
    useState<string | null>(null);
  const [readyForProductionTarget, setReadyForProductionTarget] =
    useState<Project | null>(null);
  const [pendingJobMenuKey, setPendingJobMenuKey] = useState<string | null>(
    null,
  );
  const [pendingJobMenuPos, setPendingJobMenuPos] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const pendingJobTriggerRefs = useRef<Record<string, HTMLDivElement | null>>(
    {},
  );
  const pendingJobMenuRef = useRef<HTMLDivElement | null>(null);
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { personnels, fetchPersonnels } = usePersonnelStore();

  const canSeePendingDesigns =
    currentUserProfile?.role === "MANAGER" ||
    currentUserProfile?.role === "ADMIN";

  useEffect(() => {
    if (token && workstations.length === 0) {
      void fetchWorkstations(token);
    }
  }, [token, workstations.length, fetchWorkstations]);

  useEffect(() => {
    if (token && canSeePendingDesigns && personnels.length === 0) {
      void fetchPersonnels(token);
    }
  }, [token, canSeePendingDesigns, personnels.length, fetchPersonnels]);

  useEffect(() => {
    if (!pendingJobMenuKey) return;
    const handleClick = (e: MouseEvent) => {
      if (
        pendingJobMenuRef.current &&
        !pendingJobMenuRef.current.contains(e.target as Node) &&
        pendingJobTriggerRefs.current[pendingJobMenuKey] &&
        !pendingJobTriggerRefs.current[pendingJobMenuKey]!.contains(
          e.target as Node,
        )
      ) {
        setPendingJobMenuKey(null);
        setPendingJobMenuPos(null);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [pendingJobMenuKey]);

  // ── Transfer orders query ──
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["transfers-pending", token],
    queryFn: () => fetchTransfers({ status: "PENDING" }, token ?? undefined),
    enabled: !!token,
  });

  const allOrders = useMemo(() => data?.transfers ?? [], [data?.transfers]);

  const pendingApprovalOrders = useMemo(() => {
    const isSelfTransfer = (t: TransferApiResponse): boolean => {
      const fromId =
        typeof t.fromStation === "string" ? t.fromStation : t.fromStation?._id;
      const toId =
        typeof t.toStation === "string" ? t.toStation : t.toStation?._id;
      return !!fromId && !!toId && fromId === toId;
    };

    return allOrders.filter((t) => {
      const awaitingApproval =
        isTransferAwaitingApproval(t) || t.status === "PENDING";
      return awaitingApproval && !isSelfTransfer(t);
    });
  }, [allOrders]);

  // ── Projects with pending pause requests — fetch only those with an open pause request ──
  const {
    data: projectsData,
    isLoading: isLoadingProjects,
    refetch: refetchProjects,
  } = useQuery<ProjectApiResponse[]>({
    queryKey: [...projectKeys.pauseRequests(), token],
    queryFn: async () => {
      const { fetchAllProjects } = await import("../../api/projects");
      const res = await fetchAllProjects(token ?? undefined, {
        hasPauseRequest: true,
      });
      if (Array.isArray(res)) return res;
      return res.projects ?? res.data ?? [];
    },
    enabled: !!token,
  });

  const pausedProjects = useMemo(() => projectsData ?? [], [projectsData]);

  // ── Pending design reviews (Manager/Admin only) ──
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
    () => designReviewsData?.reviews ?? [],
    [designReviewsData?.reviews],
  );

  // ── Pending jobs: aggregate endpoint (one request instead of per-station fan-out) ──
  const { data: pendingJobsData, isLoading: isLoadingPendingJobsQuery } =
    useQuery({
      ...pendingJobsQueryOptions(token ?? undefined),
      enabled: !!token,
    });

  const pendingStationJobs = useMemo(
    (): PendingJobEntry[] =>
      (pendingJobsData ?? []).map((entry) => {
        const project = mapApiProjectToProject(entry.project);
        return {
          project,
          station: entry.station,
          stationId: entry.stationId,
          stationType: project.workstations.find(
            (workstation) => workstation.id === entry.stationId,
          )?.stationType,
          incomingTransfers: entry.incomingTransfers ?? [],
          assignedTo:
            project.workstations.find(
              (workstation) => workstation.id === entry.stationId,
            )?.assignedTo ?? [],
          assignedToIds: project.workstations.find(
            (workstation) => workstation.id === entry.stationId,
          )?.assignedToIds,
          actionMode: "station",
          canStartJob: true,
        };
      }),
    [pendingJobsData],
  );

  // Design jobs: all stations with stationType === 'design' from the pending-jobs endpoint.
  // This covers the first station (initially assigned, not yet started) as well as subsequent
  // design stations that have an incoming transfer — so the whole sequential chain is visible.
  // For non-manager/admin users, only show jobs where they are explicitly assigned (or the
  // station has no explicit assignees). This hides jobs reassigned to someone else.
  const pendingDesignJobs = useMemo(() => {
    const allDesignJobs = pendingStationJobs.filter(
      (entry) => entry.stationType === "design",
    );
    if (canSeePendingDesigns) return allDesignJobs; // managers/admins see all
    const currentUserId = currentUserProfile?.id;
    if (!currentUserId) return allDesignJobs;
    return allDesignJobs.filter(
      (entry) =>
        !entry.assignedToIds?.length ||
        entry.assignedToIds.includes(currentUserId),
    );
  }, [pendingStationJobs, canSeePendingDesigns, currentUserProfile?.id]);
  // const designStationIds = useMemo(
  //   () =>
  //     new Set(
  //       workstations
  //         .filter((workstation) =>
  //           workstation.category?.toLowerCase().includes("design"),
  //         )
  //         .map((workstation) => workstation.id),
  //     ),
  //   [workstations],
  // );

  // Production station jobs: projects with incoming transfers at production stations
  // that still need a "Start job" action from the team lead.
  const pendingProductionStationJobs = useMemo(
    () => pendingStationJobs.filter((entry) => entry.stationType !== "design"),
    [pendingStationJobs],
  );

  const pendingJobsForTab = useMemo(() => {
    if (desktopTab === "Pending design jobs") return pendingDesignJobs;
    if (desktopTab === "Pending production jobs")
      return pendingProductionStationJobs;
    return [];
  }, [desktopTab, pendingDesignJobs, pendingProductionStationJobs]);

  const isLoadingPendingJobs = isLoadingPendingJobsQuery;

  // ── Transfer mutations ──
  const approveMutation = useMutation({
    mutationFn: async (order: TransferApiResponse) => {
      if (!token) throw new Error("Not authenticated");
      return receiveTransfer(order._id, token);
    },
    onMutate: (order) => setActingTransferId(order._id),
    onSuccess: () => {
      void refetch();
      void queryClient.invalidateQueries({
        queryKey: projectKeys.pendingJobsRoot,
        exact: true,
      });
      openSuccessPopup(
        "Transfer approved",
        "The transfer order has been approved successfully.",
      );
    },
    onSettled: () => setActingTransferId(null),
  });

  const rejectMutation = useMutation({
    mutationFn: async ({
      order,
      reason,
    }: {
      order: TransferApiResponse;
      reason?: string;
    }) => {
      if (!token) throw new Error("Not authenticated");
      return rejectTransfer(order._id, token, reason);
    },
    onMutate: ({ order }) => setActingTransferId(order._id),
    onSuccess: () => {
      void refetch();
      void queryClient.invalidateQueries({
        queryKey: projectKeys.pendingJobsRoot,
        exact: true,
      });
      openSuccessPopup(
        "Transfer rejected",
        "The transfer order has been rejected.",
      );
    },
    onSettled: () => setActingTransferId(null),
  });

  // ── Pause mutations ──
  const approvePauseMutation = useMutation({
    mutationFn: async (projectId: string) => {
      if (!token) throw new Error("Not authenticated");
      return approvePauseProject(projectId, token);
    },
    onMutate: (id) => setActingPauseProjectId(id),
    onSuccess: () => {
      void refetchProjects();
      openSuccessPopup(
        "Pause request approved",
        "The project pause request has been approved.",
      );
    },
    onSettled: () => setActingPauseProjectId(null),
  });

  const rejectPauseMutation = useMutation({
    mutationFn: async ({
      projectId,
      reason,
    }: {
      projectId: string;
      reason?: string;
    }) => {
      if (!token) throw new Error("Not authenticated");
      return rejectPauseProject(projectId, reason, token);
    },
    onMutate: ({ projectId }) => setActingPauseProjectId(projectId),
    onSuccess: () => {
      void refetchProjects();
      openSuccessPopup(
        "Pause request rejected",
        "The project pause request has been rejected.",
      );
    },
    onSettled: () => setActingPauseProjectId(null),
  });

  // ── Design review mutations ──
  const approveDesignMutation = useMutation({
    mutationFn: async ({
      review,
      toStationId,
      reassignToUserId,
    }: {
      review: DesignReviewApiResponse;
      toStationId?: string;
      reassignToUserId?: string;
    }) => {
      if (!token) throw new Error("Not authenticated");
      if (reassignToUserId) {
        // Pass toStationId so the backend updates the target station's assignedTo,
        // not the source station — the reassignee works at the destination.
        await assignDesignReviewToUser(
          getDesignReviewRowId(review),
          reassignToUserId,
          token,
          toStationId,
        );
      }
      return updateDesignReviewStatus(
        getDesignReviewRowId(review),
        { status: "ACCEPTED", ...(toStationId && { toStationId }) },
        token,
      );
    },
    onMutate: ({ review }) => setActingDesignReviewId(getDesignReviewRowId(review)),
    onSuccess: () => {
      void refetchDesignReviews();
      void queryClient.invalidateQueries({
        queryKey: projectKeys.pendingJobsRoot,
        exact: true,
      });
      openSuccessPopup(
        "Design approved",
        "The design has been approved and a transfer has been created.",
      );
    },
    onSettled: () => setActingDesignReviewId(null),
  });

  const rejectDesignMutation = useMutation({
    mutationFn: async ({
      review,
      reason,
      reassignToUserId,
    }: {
      review: DesignReviewApiResponse;
      reason?: string;
      reassignToUserId?: string;
    }) => {
      if (!token) throw new Error("Not authenticated");
      if (reassignToUserId) {
        await assignDesignReviewToUser(
          getDesignReviewRowId(review),
          reassignToUserId,
          token,
        );
      }
      return updateDesignReviewStatus(
        getDesignReviewRowId(review),
        { status: "REJECTED", reviewComment: reason },
        token,
      );
    },
    onMutate: ({ review }) => setActingDesignReviewId(getDesignReviewRowId(review)),
    onSuccess: () => {
      void refetchDesignReviews();
      openSuccessPopup(
        "Design rejected",
        "The design review has been rejected.",
      );
    },
    onSettled: () => setActingDesignReviewId(null),
  });

  const markDesignCompleteMutation = useMutation({
    mutationFn: async ({
      review,
    }: {
      review: DesignReviewApiResponse;
    }) => {
      if (!token) throw new Error("Not authenticated");
      const projectId =
        typeof review.project === "string"
          ? review.project
          : review.project?.id ?? review.project?._id;
      if (!projectId) throw new Error("Missing project id");
      return markDesignProcessComplete(projectId, token);
    },
    onMutate: ({ review }) => {
      const projectId =
        typeof review.project === "string"
          ? review.project
          : review.project?.id ?? review.project?._id;
      setActingMarkDesignCompleteProjectId(projectId ?? null);
    },
    onSuccess: () => {
      void refetchDesignReviews();
      void queryClient.invalidateQueries({
        queryKey: projectKeys.pendingJobsRoot,
        exact: true,
      });
      openSuccessPopup(
        "Design process complete",
        "The design phase has been marked complete for this project.",
      );
    },
    onError: (err: unknown) => {
      openSuccessPopup(
        "Could not complete design process",
        err instanceof Error ? err.message : "Request failed.",
      );
    },
    onSettled: () => setActingMarkDesignCompleteProjectId(null),
  });

  const stats = useMemo(() => {
    const totalOrders = pendingApprovalOrders.length;
    const totalQuantity = pendingApprovalOrders.reduce(
      (acc, o) => acc + o.quantity,
      0,
    );
    return { totalOrders, totalQuantity };
  }, [pendingApprovalOrders]);

  const pendingJobsForMobile = useMemo(
    () =>
      pendingStationJobs.map((entry) => ({
        project: {
          id: entry.project.id,
          name: entry.project.name,
          idTag: entry.project.idTag,
        },
        station: entry.station,
        stationId: entry.stationId,
        onStartJob: (e: React.MouseEvent) => {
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
      })),
    [pendingStationJobs, openStartJobPopup],
  );

  if (isMobile) {
    return (
      <PendingOrdersMobile
        orders={pendingApprovalOrders}
        isLoading={isLoading}
        onApprove={(order) => approveMutation.mutate(order)}
        onReject={(order, reason) => rejectMutation.mutate({ order, reason })}
        actingTransferId={actingTransferId}
        isApprovePending={approveMutation.isPending}
        isRejectPending={rejectMutation.isPending}
        pendingJobs={pendingJobsForMobile}
        isLoadingPendingJobs={isLoadingPendingJobs}
        pausedProjects={pausedProjects}
        isLoadingPaused={isLoadingProjects}
        onApprovePause={(id) => approvePauseMutation.mutate(id)}
        onRejectPause={(id, reason) =>
          rejectPauseMutation.mutate({ projectId: id, reason })
        }
        actingPauseProjectId={actingPauseProjectId}
        isPauseApprovePending={approvePauseMutation.isPending}
        isPauseRejectPending={rejectPauseMutation.isPending}
        pendingDesignReviews={pendingDesignReviews}
        isLoadingDesignReviews={isLoadingDesignReviews}
        onApproveDesign={(review) => approveDesignMutation.mutate({ review })}
        onRejectDesign={(review, reason) =>
          rejectDesignMutation.mutate({ review, reason })
        }
        actingDesignReviewId={actingDesignReviewId}
        showMarkDesignComplete={isAdmin}
        onMarkDesignComplete={(review) =>
          markDesignCompleteMutation.mutate({ review })
        }
        actingMarkDesignCompleteProjectId={actingMarkDesignCompleteProjectId}
      />
    );
  }

  return (
    <Box bg="white" minH="100vh" p={5}>
      <BreadCrumb segments={[{ label: "Pending Approvals" }]} />
      <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
        Pending approvals
      </Text>
      <Text fontSize="14px" color="#4A5565" mb={4}>
        Review and approve pending transfer requests and project pause requests.
      </Text>

      {/* Tabs */}
      <Flex borderBottom="1px solid #E2E8F0" mb={4}>
        {DESKTOP_TABS.map((tab) => {
          const isActive = tab === desktopTab;
          const count =
            tab === "Pending transfers"
              ? pendingApprovalOrders.length
              : tab === "Pending design jobs"
                ? pendingDesignJobs.length
                : tab === "Pending production jobs"
                  ? pendingProductionStationJobs.length
                  : tab === "Paused projects"
                    ? pausedProjects.length
                    : tab === "Pending designs"
                      ? pendingDesignReviews.length
                      : 0;
          return (
            <Box
              key={tab}
              py={2}
              px={4}
              cursor="pointer"
              borderBottom={
                isActive ? "2px solid #1447E6" : "2px solid transparent"
              }
              onClick={() => setDesktopTab(tab)}
              mr={2}>
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? "#111723" : "#4A5565"}>
                {tab} {count > 0 ? `(${count})` : ""}
              </Text>
            </Box>
          );
        })}
      </Flex>

      {desktopTab === "Pending transfers" && (
        <>
          <Text fontSize="13px" color="#4A5565" mb={3}>
            Currently {stats.totalOrders} pending with total quantity{" "}
            {stats.totalQuantity}.
          </Text>
          <TransferOrdersTable
            orders={pendingApprovalOrders}
            isLoading={
              isLoading || approveMutation.isPending || rejectMutation.isPending
            }
            onApprove={(order) => approveMutation.mutate(order)}
            onReject={(order, reason) =>
              rejectMutation.mutate({ order, reason })
            }
          />
        </>
      )}

      {(desktopTab === "Pending design jobs" ||
        desktopTab === "Pending production jobs") && (
        <>
          <Text fontSize="13px" color="#4A5565" mb={3}>
            {desktopTab === "Pending design jobs"
              ? "Projects that need design work to be started. Use the action menu (⋮) to start the design project."
              : "Production projects awaiting a start: either newly production-ready (from design) or stations with incoming transfers that need work begun."}
          </Text>
          {isLoadingPendingJobs ? (
            <Text fontSize="14px" color="#4A5565">
              Loading…
            </Text>
          ) : pendingJobsForTab.length === 0 ? (
            <Text fontSize="14px" color="#4A5565">
              {desktopTab === "Pending design jobs"
                ? "No pending design jobs."
                : "No pending production jobs."}
            </Text>
          ) : (
            <Box
              borderWidth="1px"
              borderRadius="8px"
              borderColor="#E2E8F0"
              overflow="hidden">
              <Flex
                bg="#F7F8FA"
                px={4}
                py={3}
                borderBottom="1px solid #E2E8F0"
                fontWeight={600}
                fontSize="13px"
                color="#4A5565">
                <Box flex="1">Project</Box>
                <Box flex="1">Station</Box>
                <Box flex="1">Assigned to</Box>
                <Box w="80px" textAlign="right">
                  Action
                </Box>
              </Flex>
              {pendingJobsForTab.map((entry) => {
                const rowKey = `${entry.project.id}-${entry.stationId}`;
                const menuOpen = pendingJobMenuKey === rowKey;
                const toggleMenu = (e: React.MouseEvent) => {
                  e.stopPropagation();
                  if (!menuOpen && pendingJobTriggerRefs.current[rowKey]) {
                    const rect =
                      pendingJobTriggerRefs.current[
                        rowKey
                      ]!.getBoundingClientRect();
                    setPendingJobMenuPos({
                      top: rect.bottom + 4,
                      left: rect.left,
                    });
                  }
                  setPendingJobMenuKey(menuOpen ? null : rowKey);
                };
                return (
                  <Flex
                    key={rowKey}
                    px={4}
                    py={3}
                    align="center"
                    borderBottom="1px solid #E2E8F0"
                    _last={{ borderBottom: "none" }}
                    _hover={{ bg: "#F8FAFF" }}>
                    <Box flex="1">
                      <Text fontSize="14px" color="#111723" fontWeight={500}>
                        {entry.project.name}
                      </Text>
                      <Text fontSize="12px" color="#4A5565">
                        {entry.project.idTag}
                      </Text>
                    </Box>
                    <Box flex="1">
                      <Text fontSize="14px" color="#111723">
                        {entry.station.name}
                      </Text>
                    </Box>
                    <Box flex="1">
                      <Text fontSize="14px" color="#4A5565">
                        {entry.assignedTo?.join(", ") ??
                          entry.project.workstations
                            .find((ws) => ws.id === entry.stationId)
                            ?.assignedTo?.join(", ") ??
                          "—"}
                      </Text>
                    </Box>
                    <Box
                      w="80px"
                      textAlign="right"
                      position="relative"
                      display="inline-block">
                      <Box
                        ref={(el: HTMLDivElement | null) => {
                          pendingJobTriggerRefs.current[rowKey] = el;
                        }}
                        onClick={toggleMenu}
                        display="inline-block"
                        cursor="pointer">
                        <ThreeDotsIcon />
                      </Box>
                      {menuOpen && pendingJobMenuPos && (
                        <Portal>
                          <Box
                            ref={pendingJobMenuRef}
                            position="fixed"
                            top={`${pendingJobMenuPos.top}px`}
                            left={`${pendingJobMenuPos.left}px`}
                            bg="white"
                            border="1px solid #E2E8F0"
                            borderRadius="8px"
                            boxShadow="0 4px 12px rgba(0,0,0,0.1)"
                            zIndex={9999}
                            minW="160px"
                            py={1}>
                            {entry.canStartJob === false ? (
                              <Box
                                px={3}
                                py={2}
                                cursor="pointer"
                                _hover={{ bg: "#F0F4FF" }}
                                onClick={(e: React.MouseEvent) => {
                                  e.stopPropagation();
                                  setPendingJobMenuKey(null);
                                  setPendingJobMenuPos(null);
                                  setReadyForProductionTarget(entry.project);
                                }}>
                                <Text fontSize="13px" color="#1447E6">
                                  Move to production
                                </Text>
                              </Box>
                            ) : (
                              <Box
                                px={3}
                                py={2}
                                cursor="pointer"
                                _hover={{ bg: "#F0F4FF" }}
                                onClick={(e: React.MouseEvent) => {
                                  e.stopPropagation();
                                  setPendingJobMenuKey(null);
                                  setPendingJobMenuPos(null);
                                  openStartJobPopup(
                                    entry.project,
                                    e,
                                    "Incoming",
                                    entry.incomingTransfers,
                                    entry.stationId,
                                    entry.actionMode,
                                  );
                                }}>
                                <Text fontSize="13px" color="#1447E6">
                                  {entry.incomingTransfers.length > 0
                                    ? "Receive"
                                    : "Start job"}
                                </Text>
                              </Box>
                            )}
                          </Box>
                        </Portal>
                      )}
                    </Box>
                  </Flex>
                );
              })}
            </Box>
          )}
        </>
      )}

      {desktopTab === "Paused projects" && (
        <PausedProjectsTable
          projects={pausedProjects}
          isLoading={
            isLoadingProjects ||
            approvePauseMutation.isPending ||
            rejectPauseMutation.isPending
          }
          onApprove={(id: string) => approvePauseMutation.mutate(id)}
          onReject={(id: string, reason?: string) =>
            rejectPauseMutation.mutate({ projectId: id, reason })
          }
          actingProjectId={actingPauseProjectId}
          workstations={workstations}
        />
      )}

      {desktopTab === "Pending designs" && (
        <PendingDesignsTable
          reviews={pendingDesignReviews}
          isLoading={isLoadingDesignReviews}
          onApprove={(review, toStationId, reassignToUserId) => {
            approveDesignMutation.mutate({
              review,
              toStationId,
              reassignToUserId,
            });
          }}
          onReject={(review, reason, reassignToUserId) =>
            rejectDesignMutation.mutate({ review, reason, reassignToUserId })
          }
          actingReviewId={actingDesignReviewId}
          workstations={workstations.map((ws) => ({
            id: ws.id,
            name: ws.name ?? ws.id,
            category: ws.category,
          }))}
          personnels={personnels.map((p) => ({
            id: p.id,
            name: p.name,
            workstationIds: p.workstationIds ?? [],
          }))}
          showMarkDesignComplete={isAdmin}
          onMarkDesignComplete={(review) =>
            markDesignCompleteMutation.mutate({ review })
          }
          actingMarkCompleteProjectId={actingMarkDesignCompleteProjectId}
        />
      )}

      {readyForProductionTarget && (
        <ReadyForProductionModal
          project={readyForProductionTarget}
          // designStationIds={designStationIds}
          onClose={() => setReadyForProductionTarget(null)}
          onSuccess={() => {
            void queryClient.invalidateQueries({
              queryKey: projectKeys.pendingProductionJobs(token ?? undefined),
              exact: true,
            });
            void queryClient.invalidateQueries({
              queryKey: projectKeys.list(),
              exact: true,
            });
            setReadyForProductionTarget(null);
          }}
        />
      )}
    </Box>
  );
}
