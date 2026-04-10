import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  fetchTransfers,
  isTransferAwaitingApproval,
  receiveTransfer,
  rejectTransfer,
  type TransferApiResponse,
} from '../../api/transfers';
import {
  fetchAllProjects,
  fetchProjectsByStation,
  approvePauseProject,
  rejectPauseProject,
  type ProjectApiResponse,
} from '../../api/projects';
import {
  fetchDesignReviews,
  updateDesignReviewStatus,
  assignDesignReviewToUser,
  type DesignReviewApiResponse,
} from '../../api/designReviews';
import { TransferOrdersTable } from '../TransferOrdersTable';
import { PausedProjectsTable } from '../PausedProjectsTable';
import { PendingDesignsTable } from '../PendingDesignsTable';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';
import { usePersonnelStore } from '../../store/personnelStore';
import { useProjectStore } from '../../store';
import { mapApiProjectToProject } from '../../store/projectStore';
import type { Project } from '../../store/projectStore';
import { Box, Flex, Text, Portal } from '@chakra-ui/react';
import { useQueries } from '@tanstack/react-query';
import { useMediaQuery } from '@chakra-ui/react';
import { PendingOrdersMobile } from '../PendingOrdersMobile';

const ThreeDotsIcon = () => (
  <Box as="span" display="inline-block" cursor="pointer" _hover={{ opacity: 0.7 }}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="5" r="2" fill="#4A5565" />
      <circle cx="12" cy="12" r="2" fill="#4A5565" />
      <circle cx="12" cy="19" r="2" fill="#4A5565" />
    </svg>
  </Box>
);

const DESKTOP_TABS = [
  'Pending design jobs',
  'Pending production jobs',
  'Pending transfers',
  'Paused projects',
  'Pending designs',
] as const;
type DesktopTab = (typeof DESKTOP_TABS)[number];

export interface PendingJobEntry {
  project: Project;
  station: { id: string; name: string };
  stationId: string;
  incomingTransfers: TransferApiResponse[];
}

export function TransferOrders() {
  const token = useAuthStore((s) => s.token);
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);
  const { openSuccessPopup, openStartJobPopup } = useProjectStore();
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const [actingTransferId, setActingTransferId] = useState<string | null>(null);
  const [desktopTab, setDesktopTab] = useState<DesktopTab>('Pending production jobs');
  const [actingPauseProjectId, setActingPauseProjectId] = useState<
    string | null
  >(null);
  const [actingDesignReviewId, setActingDesignReviewId] = useState<string | null>(null);
  const [pendingJobMenuKey, setPendingJobMenuKey] = useState<string | null>(null);
  const [pendingJobMenuPos, setPendingJobMenuPos] = useState<{ top: number; left: number } | null>(null);
  const pendingJobTriggerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pendingJobMenuRef = useRef<HTMLDivElement | null>(null);
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { personnels, fetchPersonnels } = usePersonnelStore();

  const canSeePendingDesigns =
    currentUserProfile?.role === 'MANAGER' || currentUserProfile?.role === 'ADMIN';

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
        !pendingJobTriggerRefs.current[pendingJobMenuKey]!.contains(e.target as Node)
      ) {
        setPendingJobMenuKey(null);
        setPendingJobMenuPos(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [pendingJobMenuKey]);

  // ── Transfer orders query ──
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['transfers-pending', token],
    queryFn: () => fetchTransfers({ status: 'PENDING' }, token ?? undefined),
    enabled: !!token,
  });

  const allOrders = useMemo(() => data?.transfers ?? [], [data?.transfers]);

  const pendingApprovalOrders = useMemo(() => {
    const isSelfTransfer = (t: TransferApiResponse): boolean => {
      const fromId =
        typeof t.fromStation === 'string' ? t.fromStation : t.fromStation?._id;
      const toId =
        typeof t.toStation === 'string' ? t.toStation : t.toStation?._id;
      return !!fromId && !!toId && fromId === toId;
    };

    return allOrders.filter((t) => {
      const awaitingApproval =
        isTransferAwaitingApproval(t) || t.status === 'PENDING';
      return awaitingApproval && !isSelfTransfer(t);
    });
  }, [allOrders]);

  // ── Projects with pending pause requests ──
  const {
    data: projectsData,
    isLoading: isLoadingProjects,
    refetch: refetchProjects,
  } = useQuery({
    queryKey: ['projects-all', token],
    queryFn: () => fetchAllProjects(token ?? undefined),
    enabled: !!token,
  });

  const pausedProjects = useMemo(() => {
    const list: ProjectApiResponse[] = [];
    const raw = projectsData;
    if (!raw) return list;
    const arr = Array.isArray(raw) ? raw : (raw.projects ?? raw.data ?? []);
    return arr.filter(
      (p: ProjectApiResponse) => p.pauseRequest && p.pauseRequest.requestedBy
    );
  }, [projectsData]);

  // ── Pending design reviews (Manager/Admin only) ──
  const {
    data: designReviewsData,
    isLoading: isLoadingDesignReviews,
    refetch: refetchDesignReviews,
  } = useQuery({
    queryKey: ['design-reviews-pending', token],
    queryFn: () => fetchDesignReviews({ status: 'IN_REVIEW' }, token!),
    enabled: !!token && canSeePendingDesigns,
  });

  const pendingDesignReviews = useMemo(
    () => designReviewsData?.reviews ?? [],
    [designReviewsData?.reviews]
  );

  // ── All transfers (for Pending jobs: determine Incoming at each station) ──
  const { data: allTransfersData } = useQuery({
    queryKey: ['transfers-all', token],
    queryFn: () => fetchTransfers(undefined, token ?? undefined),
    enabled: !!token && workstations.length > 0,
  });
  const allTransfers = useMemo(() => allTransfersData?.transfers ?? [], [allTransfersData?.transfers]);

  // ── Projects by station (for Pending jobs) ──
  const stationProjectsQueries = useQueries({
    queries: workstations.map((ws) => ({
      queryKey: ['projectsByStation-pendingJobs', ws.id, token],
      queryFn: () => fetchProjectsByStation(ws.id, token ?? undefined),
      enabled: !!token && workstations.length > 0,
    })),
  });

  // ── Pending jobs: projects that are Incoming at any station (need Start Job) ──
  const pendingJobs = useMemo((): PendingJobEntry[] => {
    const list: PendingJobEntry[] = [];
    const toStationId = (t: TransferApiResponse) =>
      typeof t.toStation === 'string' ? t.toStation : t.toStation?._id;
    const fromStationId = (t: TransferApiResponse) =>
      typeof t.fromStation === 'string' ? t.fromStation : t.fromStation?._id;
    const projectIdFrom = (t: TransferApiResponse) =>
      t.project && (typeof t.project === 'string' ? t.project : t.project._id);

    workstations.forEach((ws, idx) => {
      const res = stationProjectsQueries[idx]?.data;
      if (!res?.projects) return;
      const stationId = ws.id;
      const stationName = ws.name ?? ws.id;
      const incomingForStation = allTransfers.filter(
        (t) =>
          toStationId(t) === stationId &&
          !isTransferAwaitingApproval(t) &&
          (t.status === 'PENDING' || t.status === 'IN_TRANSIT' || t.status === 'PAUSED')
      );
      const outgoingFromStation = allTransfers.filter(
        (t) => {
          const from = fromStationId(t);
          const to = toStationId(t);
          return from === stationId && to !== stationId;
        }
      );
      const projectIdsWithOutgoing = new Set(
        outgoingFromStation.map((t) => projectIdFrom(t)).filter(Boolean) as string[]
      );

      res.projects.forEach((apiProject) => {
        const project = mapApiProjectToProject(apiProject);
        const projectId = project.id;
        if (projectIdsWithOutgoing.has(projectId)) return;

        // Exclude if job was already started at this station (COMPLETED self-transfer exists)
        const alreadyStartedAtStation = allTransfers.some(
          (t) =>
            projectIdFrom(t) === projectId &&
            fromStationId(t) === stationId &&
            toStationId(t) === stationId &&
            t.status === 'COMPLETED'
        );
        if (alreadyStartedAtStation) return;

        const projectIncoming = incomingForStation.filter(
          (t) => projectIdFrom(t) === projectId
        );
        const hasIncoming = projectIncoming.some(
          (t) =>
            t.status === 'PENDING' || t.status === 'IN_TRANSIT' || t.status === 'PAUSED'
        );
        const hasReceived = projectIncoming.some(
          (t) => t.status === 'RECEIVED' || t.status === 'COMPLETED'
        );
        const quantityAtStation = project.quantity ?? 0;
        const hasOutgoing = projectIdsWithOutgoing.has(projectId);

        const isIncoming =
          hasIncoming ||
          (!hasReceived && quantityAtStation > 0 && !hasOutgoing);

        if (isIncoming) {
          list.push({
            project,
            station: { id: stationId, name: stationName },
            stationId,
            incomingTransfers: incomingForStation.filter((t) => projectIdFrom(t) === projectId),
          });
        }
      });
    });
    return list;
  }, [workstations, stationProjectsQueries, allTransfers]);

  const designStationIds = useMemo(
    () => new Set(workstations.filter((ws) => ws.category?.toLowerCase().includes('design')).map((ws) => ws.id)),
    [workstations]
  );

  const pendingDesignJobs = useMemo(
    () => pendingJobs.filter((e) => designStationIds.has(e.stationId)),
    [pendingJobs, designStationIds]
  );
  const pendingProductionJobs = useMemo(
    () => pendingJobs.filter((e) => !designStationIds.has(e.stationId)),
    [pendingJobs, designStationIds]
  );

  const pendingJobsForTab = useMemo(() => {
    if (desktopTab === 'Pending design jobs') return pendingDesignJobs;
    if (desktopTab === 'Pending production jobs') return pendingProductionJobs;
    return [];
  }, [desktopTab, pendingDesignJobs, pendingProductionJobs]);

  const isLoadingPendingJobs =
    stationProjectsQueries.some((q) => q.isLoading) ||
    (workstations.length > 0 && !allTransfersData);

  // ── Transfer mutations ──
  const approveMutation = useMutation({
    mutationFn: async (order: TransferApiResponse) => {
      if (!token) throw new Error('Not authenticated');
      return receiveTransfer(order._id, token);
    },
    onMutate: (order) => setActingTransferId(order._id),
    onSuccess: () => {
      void refetch();
      openSuccessPopup(
        'Transfer approved',
        'The transfer order has been approved successfully.'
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
      if (!token) throw new Error('Not authenticated');
      return rejectTransfer(order._id, token, reason);
    },
    onMutate: ({ order }) => setActingTransferId(order._id),
    onSuccess: () => {
      void refetch();
      openSuccessPopup(
        'Transfer rejected',
        'The transfer order has been rejected.'
      );
    },
    onSettled: () => setActingTransferId(null),
  });

  // ── Pause mutations ──
  const approvePauseMutation = useMutation({
    mutationFn: async (projectId: string) => {
      if (!token) throw new Error('Not authenticated');
      return approvePauseProject(projectId, token);
    },
    onMutate: (id) => setActingPauseProjectId(id),
    onSuccess: () => {
      void refetchProjects();
      openSuccessPopup(
        'Pause request approved',
        'The project pause request has been approved.'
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
      if (!token) throw new Error('Not authenticated');
      return rejectPauseProject(projectId, reason, token);
    },
    onMutate: ({ projectId }) => setActingPauseProjectId(projectId),
    onSuccess: () => {
      void refetchProjects();
      openSuccessPopup(
        'Pause request rejected',
        'The project pause request has been rejected.'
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
      if (!token) throw new Error('Not authenticated');
      if (reassignToUserId) {
        await assignDesignReviewToUser(review._id, reassignToUserId, token);
      }
      return updateDesignReviewStatus(
        review._id,
        { status: 'ACCEPTED', ...(toStationId && { toStationId }) },
        token
      );
    },
    onMutate: ({ review }) => setActingDesignReviewId(review._id),
    onSuccess: () => {
      void refetchDesignReviews();
      openSuccessPopup(
        'Design approved',
        'The design has been approved and a transfer has been created.'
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
      if (!token) throw new Error('Not authenticated');
      if (reassignToUserId) {
        await assignDesignReviewToUser(review._id, reassignToUserId, token);
      }
      return updateDesignReviewStatus(
        review._id,
        { status: 'REJECTED', reviewComment: reason },
        token
      );
    },
    onMutate: ({ review }) => setActingDesignReviewId(review._id),
    onSuccess: () => {
      void refetchDesignReviews();
      openSuccessPopup(
        'Design rejected',
        'The design review has been rejected.'
      );
    },
    onSettled: () => setActingDesignReviewId(null),
  });

  const stats = useMemo(() => {
    const totalOrders = pendingApprovalOrders.length;
    const totalQuantity = pendingApprovalOrders.reduce(
      (acc, o) => acc + o.quantity,
      0
    );
    return { totalOrders, totalQuantity };
  }, [pendingApprovalOrders]);

  const pendingJobsForMobile = useMemo(
    () =>
      pendingJobs.map((entry) => ({
        project: { id: entry.project.id, name: entry.project.name, idTag: entry.project.idTag },
        station: entry.station,
        stationId: entry.stationId,
        onStartJob: (e: React.MouseEvent) => {
          openStartJobPopup(
            entry.project,
            e,
            'Incoming',
            entry.incomingTransfers,
            entry.stationId
          );
        },
      })),
    [pendingJobs, openStartJobPopup]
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
      />
    );
  }

  return (
    <Box bg="white" minH="100vh" p={5}>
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
            tab === 'Pending transfers'
              ? pendingApprovalOrders.length
              : tab === 'Pending design jobs'
                ? pendingDesignJobs.length
                : tab === 'Pending production jobs'
                  ? pendingProductionJobs.length
                  : tab === 'Paused projects'
                    ? pausedProjects.length
                    : tab === 'Pending designs'
                      ? pendingDesignReviews.length
                      : 0;
          return (
            <Box
              key={tab}
              py={2}
              px={4}
              cursor="pointer"
              borderBottom={
                isActive ? '2px solid #1447E6' : '2px solid transparent'
              }
              onClick={() => setDesktopTab(tab)}
              mr={2}
            >
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? '#111723' : '#4A5565'}
              >
                {tab} {count > 0 ? `(${count})` : ''}
              </Text>
            </Box>
          );
        })}
      </Flex>

      {desktopTab === 'Pending transfers' && (
        <>
          <Text fontSize="13px" color="#4A5565" mb={3}>
            Currently {stats.totalOrders} pending with total quantity{' '}
            {stats.totalQuantity}.
          </Text>
          <TransferOrdersTable
            orders={pendingApprovalOrders}
            isLoading={
              isLoading || approveMutation.isPending || rejectMutation.isPending
            }
            onApprove={(order) => approveMutation.mutate(order)}
            onReject={(order, reason) => rejectMutation.mutate({ order, reason })}
          />
        </>
      )}

      {(desktopTab === 'Pending design jobs' || desktopTab === 'Pending production jobs') && (
        <>
          <Text fontSize="13px" color="#4A5565" mb={3}>
            Projects that need to be started at a station. Use the action menu (⋮) to start or receive the job at that station.
          </Text>
          {isLoadingPendingJobs ? (
            <Text fontSize="14px" color="#4A5565">Loading…</Text>
          ) : pendingJobsForTab.length === 0 ? (
            <Text fontSize="14px" color="#4A5565">
              {desktopTab === 'Pending design jobs'
                ? 'No pending design jobs.'
                : 'No pending production jobs.'}
            </Text>
          ) : (
            <Box borderWidth="1px" borderRadius="8px" borderColor="#E2E8F0" overflow="hidden">
              <Flex
                bg="#F7F8FA"
                px={4}
                py={3}
                borderBottom="1px solid #E2E8F0"
                fontWeight={600}
                fontSize="13px"
                color="#4A5565"
              >
                <Box flex="1">Project</Box>
                <Box flex="1">Station</Box>
                <Box flex="1">Assigned to</Box>
                <Box w="80px" textAlign="right">Action</Box>
              </Flex>
              {pendingJobsForTab.map((entry) => {
                const rowKey = `${entry.project.id}-${entry.stationId}`;
                const menuOpen = pendingJobMenuKey === rowKey;
                const toggleMenu = (e: React.MouseEvent) => {
                  e.stopPropagation();
                  if (!menuOpen && pendingJobTriggerRefs.current[rowKey]) {
                    const rect = pendingJobTriggerRefs.current[rowKey]!.getBoundingClientRect();
                    setPendingJobMenuPos({ top: rect.bottom + 4, left: rect.left });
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
                    _last={{ borderBottom: 'none' }}
                    _hover={{ bg: '#F8FAFF' }}
                  >
                    <Box flex="1">
                      <Text fontSize="14px" color="#111723" fontWeight={500}>
                        {entry.project.name}
                      </Text>
                      <Text fontSize="12px" color="#4A5565">{entry.project.idTag}</Text>
                    </Box>
                    <Box flex="1">
                      <Text fontSize="14px" color="#111723">{entry.station.name}</Text>
                    </Box>
                    <Box flex="1">
                      <Text fontSize="14px" color="#4A5565">
                        {entry.project.workstations.find((ws) => ws.id === entry.stationId)?.assignedTo?.join(', ') ?? '—'}
                      </Text>
                    </Box>
                    <Box w="80px" textAlign="right" position="relative" display="inline-block">
                      <Box
                        ref={(el: HTMLDivElement | null) => { pendingJobTriggerRefs.current[rowKey] = el; }}
                        onClick={toggleMenu}
                        display="inline-block"
                        cursor="pointer"
                      >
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
                            minW="140px"
                            py={1}
                          >
                            <Box
                              px={3}
                              py={2}
                              cursor="pointer"
                              _hover={{ bg: '#F0F4FF' }}
                              onClick={(e: React.MouseEvent) => {
                                e.stopPropagation();
                                setPendingJobMenuKey(null);
                                setPendingJobMenuPos(null);
                                openStartJobPopup(
                                  entry.project,
                                  e,
                                  'Incoming',
                                  entry.incomingTransfers,
                                  entry.stationId
                                );
                              }}
                            >
                              <Text fontSize="13px" color="#1447E6">Start job</Text>
                            </Box>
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

      {desktopTab === 'Paused projects' && (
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

      {desktopTab === 'Pending designs' && (
        <PendingDesignsTable
          reviews={pendingDesignReviews}
          isLoading={isLoadingDesignReviews}
          onApprove={(review, toStationId, reassignToUserId) => {
            approveDesignMutation.mutate({ review, toStationId, reassignToUserId });
          }}
          onReject={(review, reason, reassignToUserId) =>
            rejectDesignMutation.mutate({ review, reason, reassignToUserId })
          }
          actingReviewId={actingDesignReviewId}
          workstations={workstations.map((ws) => ({ id: ws.id, name: ws.name ?? ws.id }))}
          personnels={personnels.map((p) => ({ id: p.id, name: p.name, workstationIds: p.workstationIds ?? [] }))}
        />
      )}
    </Box>
  );
}
