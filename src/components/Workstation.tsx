import {
  useState,
  useMemo,
  useEffect,
  useLayoutEffect,
  useCallback,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Flex, Text } from '@chakra-ui/react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWorkstationStore } from '../store/workstationStore';
import { useRecentItemsStore } from '../store/recentItemsStore';
import { mapApiProjectToProject, type Project } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { WorkstationProjectsTable } from '../components/Workstations/WorkstationProjectsTable';
import { DeliverProjectModal } from '../components/Workstations/DeliverProjectModal';
import { useProjectStore } from '../store';
import { LoadingScreen } from '../components/LoadingScreen';
import { SearchIcon } from './ui/icons/SearchIcon';
import { BreadCrumb } from './ui/Breadcrumb';
import { Meta4ERPInputField } from '../components/ui/Meta4ERPInputField';
import { SubmitDesign } from '../components/SubmitDesign';
import { fetchStationById, fetchStationDashboard } from '../api/workstations';
import { isTransferAwaitingApproval } from '../api/transfers';
import type { TransferApiResponse } from '../api/transfers';
import type { WorkstationData } from '../store/workstationStore';
import type { StationApiResponse, StationDashboardTransfer } from '../api/workstations';
import { WorkstationMobileView } from './WorkstationMobileView';
import { useMediaQuery } from '@chakra-ui/react';
import { queryKeys } from '../queries/queryKeys';
import {
  DESIGN_WORKSTATION_TABS,
  mergeStationDashboardProjectRows,
  getDesignStatusAtStation,
  designWorkstationBucketLabel,
  isIncomingDesignStatus,
  tabLabelToDesignStatus,
} from '../utils/designWorkstationStatus';

const STANDARD_TABS = [
  'All',
  'Incoming',
  'In Progress',
  'Paused',
  'Transferred',
] as const;

const FULFILLMENT_TABS = ['Pending Delivery', 'Delivered'] as const;

const OMOLE_FINISHED_STORE_TABS = ['In Progress'] as const;

function isFulfillmentWorkstationName(name: string | undefined): boolean {
  return name?.trim().toLowerCase() === 'fulfillment';
}

function isOmoleFinishedStoreName(name: string | undefined): boolean {
  return name?.trim().toLowerCase() === 'omole-finished-store';
}

function dashboardTransferToApiTransfer(t: StationDashboardTransfer): TransferApiResponse {
  return {
    _id: t.id,
    project: t.project ?? '',
    fromStation: t.fromStation ? ({ _id: t.fromStation.id, name: t.fromStation.name }) as any : undefined,
    toStation: t.toStation ? ({ _id: t.toStation.id, name: t.toStation.name }) as any : '',
    quantity: t.quantity,
    status: t.status as TransferApiResponse['status'],
    createdAt: t.createdAt,
    updatedAt: t.createdAt,
    pendingApproval: t.pendingApproval,
  };
}

function mapStationToWorkstationData(api: StationApiResponse): WorkstationData {
  return {
    id: api._id,
    name: api.name,
    status: 'Active',
    activeProjects: 0,
    pausedProjects: 0,
    adminName: '',
    adminRole: '',
    notStarted: 0,
    active: 0,
    inProgress: 0,
    completed: 0,
    onHold: 0,
    incoming: 0,
    location: api.location,
    description: api.description,
    category: api.category,
  };
}

export const Workstation = () => {
  const { workstationId } = useParams<{ workstationId: string }>();
  const queryClient = useQueryClient();
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const navigate = useNavigate();
  const { workstations } = useWorkstationStore();
  const { currentUserProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);
  const openSuccessPopup = useProjectStore((s) => s.openSuccessPopup);
  const canDeliverCompleted =
    currentUserProfile?.role === 'ADMIN' ||
    currentUserProfile?.role === 'MANAGER';
  const [activeTab, setActiveTab] = useState<string>('All');
  const [submitDesignOpen, setSubmitDesignOpen] = useState(false);
  /** When set, open submit design for this project (from row action). When undefined, open without project (header) and show project dropdown. */
  const [submitDesignProjectId, setSubmitDesignProjectId] = useState<string | undefined>(undefined);
  const [deliverTarget, setDeliverTarget] = useState<Project | null>(null);

  const workstationFromStore = workstations.find(
    (ws) => ws.id === workstationId
  );

  // When not in store (e.g. after refresh), fetch station by ID
  const {
    data: stationResponse,
    isLoading: isLoadingStation,
    error: stationError,
  } = useQuery({
    queryKey: queryKeys.workstations.station(workstationId!, token),
    queryFn: () => fetchStationById(workstationId!, token ?? undefined),
    enabled: !!workstationId && !workstationFromStore,
  });

  const fetchedWorkstation = stationResponse?.station
    ? mapStationToWorkstationData(stationResponse.station)
    : null;
  const workstation = workstationFromStore ?? fetchedWorkstation;

  const isFulfillmentWorkstation = isFulfillmentWorkstationName(workstation?.name);
  const isOmoleFinishedStore = isOmoleFinishedStoreName(workstation?.name);

  const isDesignWorkstationRoute = useMemo(() => {
    if (!workstation) return false;
    if ((workstation as any).stationType === 'design') return true;
    const cat = workstation.category && String(workstation.category).toLowerCase().includes('design');
    const name = workstation.name && String(workstation.name).toLowerCase().includes('design');
    return Boolean(cat || name);
  }, [workstation]);
  const tabs = isFulfillmentWorkstation
    ? [...FULFILLMENT_TABS]
    : isOmoleFinishedStore
      ? [...OMOLE_FINISHED_STORE_TABS]
      : isDesignWorkstationRoute
        ? [...DESIGN_WORKSTATION_TABS]
        : [...STANDARD_TABS];

  useLayoutEffect(() => {
    if (!workstation?.name) return;
    if (isFulfillmentWorkstationName(workstation.name)) setActiveTab('Completed');
    else if (isOmoleFinishedStoreName(workstation.name)) setActiveTab('In Progress');
    else setActiveTab('All');
  }, [workstationId, workstation?.name]);

  // Switching workstation types (e.g. production → design) leaves an invalid activeTab — reset.
  useEffect(() => {
    const valid =
      isFulfillmentWorkstation
        ? (FULFILLMENT_TABS as readonly string[]).includes(activeTab)
        : isOmoleFinishedStore
          ? (OMOLE_FINISHED_STORE_TABS as readonly string[]).includes(activeTab)
          : isDesignWorkstationRoute
            ? (DESIGN_WORKSTATION_TABS as readonly string[]).includes(activeTab)
            : (STANDARD_TABS as readonly string[]).includes(activeTab);
    if (valid) return;
    if (isFulfillmentWorkstation) setActiveTab('Pending Delivery');
    else if (isOmoleFinishedStore) setActiveTab('In Progress');
    else setActiveTab('All');
  }, [
    workstationId,
    activeTab,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
  ]);

  const addRecentWorkstation = useRecentItemsStore((s) => s.addRecentWorkstation);
  useEffect(() => {
    if (workstation?.id && workstation?.name) {
      addRecentWorkstation(workstation.id, workstation.name);
    }
  }, [workstation?.id, workstation?.name, addRecentWorkstation]);

  const { data: dashboard } = useQuery({
    queryKey: queryKeys.workstations.dashboard(workstationId!, token),
    queryFn: () => fetchStationDashboard(workstationId!, token ?? undefined),
    enabled: !!workstationId && !!token,
  });


  // Verify staff can only access their assigned workstations
  useEffect(() => {
    if (currentUserProfile?.role === 'STAFF' && workstationId) {
      const assignedStationIds = currentUserProfile.stations?.map((s) => s.id || s._id) || [];
      if (!assignedStationIds.includes(workstationId)) {
        // Staff trying to access a workstation they're not assigned to
        // Redirect to their first assigned workstation or empty state
        if (assignedStationIds.length > 0) {
          navigate(`/workstation/${assignedStationIds[0]}`, { replace: true });
        } else {
          navigate('/staff/no-workstation', { replace: true });
        }
      }
    }
  }, [currentUserProfile, workstationId, navigate]);

  const sortNewestFirst = (projects: ReturnType<typeof mapApiProjectToProject>[]) =>
    [...projects].sort((a, b) => (b.rawCreatedAt ?? '').localeCompare(a.rawCreatedAt ?? ''));

  // For STAFF on design workstations: only show projects where the current user is in
  // the per-station assignedToIds. Uses live project data (not a stale profile snapshot)
  // so reassignment immediately removes the project from the original assignee's view.
  const filterForStaff = (projects: Project[]): Project[] => {
    if (currentUserProfile?.role !== 'STAFF') return projects;
    if (!isDesignWorkstationRoute || !workstationId) return projects;
    const userId = currentUserProfile.id;
    return projects.filter((p) => {
      const ws = p.workstations.find((w) => w.id === workstationId);
      if (!ws) return false; // station not in project's stations — hide from staff
      const ids = ws.assignedToIds;
      if (!ids?.length) return false; // no explicit assignment — hide from staff
      return ids.includes(userId);
    });
  };

  // Map bucketed API projects to Project objects, sorted newest-first by when they entered Incoming
  const incomingProjects = useMemo(() => {
    const rawProjects = dashboard?.projects.incoming ?? [];
    const projects = rawProjects.map(mapApiProjectToProject);

    // Map projectId → most recent incoming transfer date (ISO string, comparable lexicographically)
    const latestTransferDate = new Map<string, string>();
    for (const t of (dashboard?.transfers.incoming ?? [])) {
      const pid = (t as any).projectId ?? null;
      if (!pid) continue;
      const existing = latestTransferDate.get(pid);
      if (!existing || (t as any).createdAt > existing) {
        latestTransferDate.set(pid, (t as any).createdAt);
      }
    }
    // Fallback: use the project's own createdAt for initially-assigned projects with no transfer
    const projectCreatedAt = new Map<string, string>();
    for (const p of rawProjects) {
      if ((p as any)._id && (p as any).createdAt) {
        projectCreatedAt.set((p as any)._id.toString(), (p as any).createdAt);
      }
    }

    const sorted = [...projects].sort((a, b) => {
      const da = latestTransferDate.get(a.id) ?? projectCreatedAt.get(a.id) ?? '';
      const db = latestTransferDate.get(b.id) ?? projectCreatedAt.get(b.id) ?? '';
      return db.localeCompare(da); // newest first
    });
    return filterForStaff(sorted);
  }, [dashboard, isDesignWorkstationRoute, workstationId, currentUserProfile]);

  const inProgressProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.inProgress ?? []).map(mapApiProjectToProject))),
    [dashboard, isDesignWorkstationRoute, workstationId, currentUserProfile]
  );
  const pausedProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.paused ?? []).map(mapApiProjectToProject))),
    [dashboard, isDesignWorkstationRoute, workstationId, currentUserProfile]
  );
  const transferredProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.transferred ?? []).map(mapApiProjectToProject))),
    [dashboard, isDesignWorkstationRoute, workstationId, currentUserProfile]
  );
  const completedProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.completed ?? []).map(mapApiProjectToProject))),
    [dashboard, isDesignWorkstationRoute, workstationId, currentUserProfile]
  );
  const rejectedProjects = useMemo(
    () =>
      filterForStaff(
        sortNewestFirst((dashboard?.projects.rejected ?? []).map(mapApiProjectToProject))
      ),
    [dashboard, isDesignWorkstationRoute, workstationId, currentUserProfile]
  );

  /** Design workstation: union of dashboard buckets; tab membership uses `designStatus` on this station (StationDesignStatus). */
  const designProjectsPool = useMemo(() => {
    if (!isDesignWorkstationRoute || !dashboard || !workstationId) return [];
    const merged = mergeStationDashboardProjectRows(dashboard.projects);
    return filterForStaff(sortNewestFirst(merged.map(mapApiProjectToProject)));
  }, [dashboard, isDesignWorkstationRoute, workstationId, currentUserProfile]);

  // Shape transfer lists for WorkstationProjectsTable
  const incomingTransfers = useMemo(
    () => (dashboard?.transfers.incoming ?? [])
      .filter((t) => !isTransferAwaitingApproval(dashboardTransferToApiTransfer(t)))
      .map(dashboardTransferToApiTransfer),
    [dashboard]
  );
  const outgoingTransfers = useMemo(
    () => (dashboard?.transfers.outgoing ?? []).map(dashboardTransferToApiTransfer),
    [dashboard]
  );

  const allWorkstationProjects = useMemo(
    () => [...incomingProjects, ...inProgressProjects, ...pausedProjects, ...transferredProjects],
    [incomingProjects, inProgressProjects, pausedProjects, transferredProjects]
  );

  const projectStateMap = useMemo(() => {
    const map = new Map<string, string>();
    incomingProjects.forEach((p) => map.set(p.id, 'Incoming'));
    inProgressProjects.forEach((p) => map.set(p.id, 'In Progress'));
    pausedProjects.forEach((p) => map.set(p.id, 'Paused'));
    transferredProjects.forEach((p) => map.set(p.id, 'Transferred'));
    return map;
  }, [incomingProjects, inProgressProjects, pausedProjects, transferredProjects]);

  const getProjectState = useCallback(
    (id: string): string | null => projectStateMap.get(id) ?? null,
    [projectStateMap]
  );

  const projectIdsWithOutgoingTransfers = useMemo(() => {
    const ids = new Set<string>();
    (dashboard?.transfers.outgoing ?? []).forEach((t: any) => {
      const pid = t.projectId ?? null;
      if (pid) ids.add(pid);
    });
    return ids;
  }, [dashboard]);

  const tabCounts = useMemo(() => {
    if (isFulfillmentWorkstation) {
      return {
        Completed: completedProjects.filter((p) => p.status === 'Completed').length,
        Delivered: completedProjects.filter((p) => p.status === 'Delivered').length,
      };
    }

    if (isOmoleFinishedStore) {
      let inProgress = 0;
      let completed = 0;
      allWorkstationProjects.forEach((project) => {
        if (project.status === 'Completed') {
          completed++;
          return;
        }
        if (project.status === 'On Hold') return;
        const state = getProjectState(project.id);
        if (state === 'In Progress') inProgress++;
      });
      return {
        // Backend places Omole projects in the "transferred" bucket (no Incoming state).
        'In Progress': transferredProjects.length,
        Completed: completedProjects.length,
      };
    }
    if (isDesignWorkstationRoute && workstationId) {
      const counts: Record<string, number> = {};
      for (const t of DESIGN_WORKSTATION_TABS) {
        counts[t] = 0;
      }
      for (const p of designProjectsPool) {
        const st = getDesignStatusAtStation(p, workstationId);
        if (st !== 'ACCEPTED') counts.All += 1;
        counts[designWorkstationBucketLabel(st)] += 1;
      }
      return counts;
    }
    return {
      All: incomingProjects.length + inProgressProjects.length + pausedProjects.length + transferredProjects.length,
      Incoming: incomingProjects.length,
      'In Progress': inProgressProjects.length,
      Paused: pausedProjects.length,
      Transferred: transferredProjects.length,
    };
  }, [
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
    workstationId,
    designProjectsPool,
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    rejectedProjects,
    completedProjects,
  ]);

  const workstationProjects = useMemo(() => {
    if (isFulfillmentWorkstation) {
      if (activeTab === 'Completed') return completedProjects.filter((p) => p.status === 'Completed');
      if (activeTab === 'Delivered') return completedProjects.filter((p) => p.status === 'Delivered');
      return [];
    }

    if (isOmoleFinishedStore) {
      if (activeTab === 'Completed') return completedProjects;
      // Backend places Omole active projects in the "transferred" bucket (skips Incoming).
      if (activeTab === 'In Progress') return transferredProjects;
      return [];
    }

    const isPaused = (p: { status?: string }) => p.status === 'On Hold';

    if (activeTab === 'All') {
      return allWorkstationProjects.filter((project) => {
        const state = getProjectState(project.id);
        const hasTransferred = projectIdsWithOutgoingTransfers.has(project.id);
        return state !== null || hasTransferred;
      });
    }
    if (activeTab === 'Transferred') {
      return allWorkstationProjects.filter(
        (project) =>
          projectIdsWithOutgoingTransfers.has(project.id) && !isPaused(project)
      );
    }
    if (activeTab === 'Paused') {
      return allWorkstationProjects.filter((project) => {
        if (!isPaused(project)) return false;
        const state = getProjectState(project.id);
        const hasTransferred = projectIdsWithOutgoingTransfers.has(project.id);
        return state !== null || hasTransferred;
      });
    }
    if (activeTab === 'Incoming' || activeTab === 'In Progress') {
      return allWorkstationProjects.filter((project) => {
        if (isPaused(project)) return false;
        const projectState = getProjectState(project.id);
        return projectState === activeTab;
      });
    }
    if (isDesignWorkstationRoute && workstationId) {
      if (activeTab === 'All') {
        return designProjectsPool.filter(
          (p) => getDesignStatusAtStation(p, workstationId) !== 'ACCEPTED'
        );
      }
      const status = tabLabelToDesignStatus(activeTab);
      if (!status) return [];
      if (status === 'INCOMING') {
        return designProjectsPool.filter((p) =>
          isIncomingDesignStatus(getDesignStatusAtStation(p, workstationId))
        );
      }
      return designProjectsPool.filter(
        (p) => getDesignStatusAtStation(p, workstationId) === status
      );
    }
    if (activeTab === 'All') return [...incomingProjects, ...inProgressProjects, ...pausedProjects, ...transferredProjects];
    if (activeTab === 'Incoming') return incomingProjects;
    if (activeTab === 'In Progress') return inProgressProjects;
    if (activeTab === 'Paused') return pausedProjects;
    if (activeTab === 'Transferred') return transferredProjects;
    return [];
  }, [
    activeTab,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
    workstationId,
    designProjectsPool,
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    rejectedProjects,
    completedProjects,
  ]);

  const fulfillmentPipelineProjects = useMemo(() => {
    if (!isFulfillmentWorkstation) return [];
    return [...incomingProjects, ...inProgressProjects, ...pausedProjects, ...transferredProjects];
  }, [isFulfillmentWorkstation, incomingProjects, inProgressProjects, pausedProjects, transferredProjects]);

  // Map project id → bucket label so WorkstationProjectsTable doesn't re-derive status.
  // completedProjects are not shown in the All tab, so exclude them to avoid overwriting active buckets.
  const projectBucketMap = useMemo(() => {
    const map = new Map<string, string>();
    if (isDesignWorkstationRoute && workstationId) {
      designProjectsPool.forEach((p) => {
        const st = getDesignStatusAtStation(p, workstationId);
        map.set(p.id, designWorkstationBucketLabel(st));
      });
      return map;
    }
    incomingProjects.forEach((p) => map.set(p.id, 'Incoming'));
    inProgressProjects.forEach((p) => map.set(p.id, 'In Progress'));
    pausedProjects.forEach((p) => map.set(p.id, 'Paused'));
    transferredProjects.forEach((p) => map.set(p.id, 'Transferred'));
    return map;
  }, [
    isDesignWorkstationRoute,
    workstationId,
    designProjectsPool,
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    rejectedProjects,
    completedProjects,
  ]);

  const submitDesignInProgressOptions = useMemo(() => {
    if (isDesignWorkstationRoute && workstationId) {
      return designProjectsPool
        .filter((p) => {
          const s = getDesignStatusAtStation(p, workstationId);
          return s === 'IN_PROGRESS' || s === 'REJECTED';
        })
        .map((p) => ({ id: p.id, name: p.name }));
    }
    return inProgressProjects.map((p) => ({ id: p.id, name: p.name }));
  }, [isDesignWorkstationRoute, workstationId, designProjectsPool, inProgressProjects]);

  const getSearchPlaceholder = () => {
    const tabText = activeTab === 'All' ? 'all' : activeTab.toLowerCase();
    return `Search ${tabText} projects`;
  };

  if (isLoadingStation && !workstation) {
    return <LoadingScreen message="Loading workstation..." />;
  }

  if (stationError && !workstation) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="22px" fontWeight={500} color="red.500">
          {stationError instanceof Error
            ? stationError.message
            : 'Failed to load workstation'}
        </Text>
      </Box>
    );
  }

  if (!workstation) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="22px" fontWeight={500} color={stationError ? 'red.500' : '#111723'}>
          {stationError instanceof Error
            ? stationError.message
            : stationError
              ? 'Failed to load workstation'
              : 'Workstation not found'}
        </Text>
      </Box>
    );
  }

  const deliverModalEl =
    deliverTarget != null ? (
      <DeliverProjectModal
        key={deliverTarget.id}
        project={deliverTarget}
        onClose={() => setDeliverTarget(null)}
        onSuccess={() => {
          openSuccessPopup('Project marked as delivered.');
          void queryClient.invalidateQueries({
            queryKey: queryKeys.projects.byStation(workstationId!, token),
          });
          void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
        }}
      />
    ) : null;

  if (isMobile) {
    const incomingMobileTransfers = incomingTransfers;

    const inFulfillmentPipeline = (p: (typeof allWorkstationProjects)[0]) =>
      p.status !== 'Completed' &&
      p.status !== 'Delivered' &&
      p.status !== 'Archived';

    let incomingMobile: typeof allWorkstationProjects;
    let inProgressMobile: typeof allWorkstationProjects;
    let pausedMobile: typeof allWorkstationProjects;
    let transferredMobile: typeof allWorkstationProjects;
    let completedMobileFulfillment: typeof allWorkstationProjects;
    let deliveredMobileFulfillment: typeof allWorkstationProjects;

    if (isFulfillmentWorkstation) {
      incomingMobile = allWorkstationProjects.filter(
        (project) =>
          inFulfillmentPipeline(project) &&
          project.status !== 'On Hold' &&
          getProjectState(project.id) === 'Incoming'
      );
      inProgressMobile = allWorkstationProjects.filter(
        (project) =>
          inFulfillmentPipeline(project) &&
          project.status !== 'On Hold' &&
          getProjectState(project.id) === 'In Progress'
      );
      pausedMobile = allWorkstationProjects.filter((project) => {
        if (project.status !== 'On Hold') return false;
        if (!inFulfillmentPipeline(project)) return false;
        const state = getProjectState(project.id);
        const hasTransferred = projectIdsWithOutgoingTransfers.has(project.id);
        return state !== null || hasTransferred;
      });
      transferredMobile = allWorkstationProjects.filter(
        (project) =>
          inFulfillmentPipeline(project) &&
          project.status !== 'On Hold' &&
          projectIdsWithOutgoingTransfers.has(project.id)
      );
      completedMobileFulfillment = allWorkstationProjects.filter(
        (p) => p.status === 'Completed'
      );
      deliveredMobileFulfillment = allWorkstationProjects.filter(
        (p) => p.status === 'Delivered'
      );
    } else if (isOmoleFinishedStore) {
      incomingMobile = [];
      inProgressMobile = allWorkstationProjects.filter(
        (project) =>
          project.status !== 'Completed' &&
          project.status !== 'On Hold' &&
          getProjectState(project.id) === 'In Progress'
      );
      pausedMobile = [];
      transferredMobile = [];
      completedMobileFulfillment = [];
      deliveredMobileFulfillment = [];
    } else {
      incomingMobile = allWorkstationProjects.filter(
        (project) =>
          project.status !== 'On Hold' &&
          getProjectState(project.id) === 'Incoming'
      );
      inProgressMobile = allWorkstationProjects.filter(
        (project) =>
          project.status !== 'On Hold' &&
          getProjectState(project.id) === 'In Progress'
      );
      pausedMobile = allWorkstationProjects.filter((project) => {
        if (project.status !== 'On Hold') return false;
        const state = getProjectState(project.id);
        const hasTransferred = projectIdsWithOutgoingTransfers.has(project.id);
        return state !== null || hasTransferred;
      });
      transferredMobile = allWorkstationProjects.filter(
        (project) =>
          project.status !== 'On Hold' &&
          projectIdsWithOutgoingTransfers.has(project.id)
      );
      completedMobileFulfillment = [];
      deliveredMobileFulfillment = [];
    }


    return (
      <Box bg="white" minH="100vh" p={4}>
        {isDesignWorkstationRoute && (
          <Flex mb={3} alignItems="center" gap={2}>
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="xs"
              fontWeight={600}
              borderRadius="full"
              bg="#E9EEF9"
              color="#4A5565"
            >
              Design
            </Box>
          </Flex>
        )}
        {isDesignWorkstationRoute && currentUserProfile?.role === 'STAFF' && (
          <Text fontSize="13px" color="#4A5565" mb={3}>
            Projects assigned to you at this station (or unassigned)
          </Text>
        )}
        <WorkstationMobileView
          incomingProjects={incomingMobile}
          inProgressProjects={inProgressMobile}
          pausedProjects={pausedMobile}
          transferredProjects={transferredMobile}
          workstationId={workstationId}
          incomingTransfers={incomingMobileTransfers}
          fulfillmentStation={isFulfillmentWorkstation}
          fulfillmentCompletedProjects={completedMobileFulfillment}
          fulfillmentDeliveredProjects={deliveredMobileFulfillment}
          fulfillmentCanDeliverCompleted={canDeliverCompleted}
          onDeliverCompletedProject={(p) => setDeliverTarget(p)}
          omoleFinishedStore={isOmoleFinishedStore}
          designWorkstation={isDesignWorkstationRoute}
          designProjectsPool={isDesignWorkstationRoute ? designProjectsPool : undefined}
          onOpenSubmitDesign={
            isDesignWorkstationRoute
              ? (projectId) => {
                  setSubmitDesignProjectId(projectId);
                  setSubmitDesignOpen(true);
                }
              : undefined
          }
        />
        {submitDesignOpen && (
          <SubmitDesign
            stationId={workstationId!}
            projectId={submitDesignProjectId}
            projectOptions={submitDesignInProgressOptions}
            onClose={() => {
              setSubmitDesignOpen(false);
              setSubmitDesignProjectId(undefined);
            }}
            onSuccess={() => {
              void queryClient.invalidateQueries({ queryKey: queryKeys.projects.byStation(workstationId!, token) });
            }}
          />
        )}
        {deliverModalEl}
      </Box>
    );
  }

  return (
    <Box bg="white" minH="100vh">
      <BreadCrumb
        segments={[
          { label: "Workstations", href: "/workstations" },
          { label: workstation.name },
        ]}
      />
      <Flex
        px={{ base: 4, md: 5 }}
        pt={4}
        pb={3}
        borderLeft="1px solid #D1D5DC"
        borderRight="1px solid #D1D5DC"
        borderTop="1px solid #D1D5DC"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={3}
      >
        <Box>
          <Flex alignItems="center" gap={2}>
            <Text fontSize="18px" fontWeight={600} color="#111723">
              {workstation.name}
            </Text>
            {isDesignWorkstationRoute && (
              <Box
                as="span"
                px={2}
                py={0.5}
                fontSize="xs"
                fontWeight={600}
                borderRadius="full"
                bg="#E9EEF9"
                color="#4A5565"
              >
                Design
              </Box>
            )}
          </Flex>
          {isDesignWorkstationRoute && currentUserProfile?.role === 'STAFF' && (
            <Text fontSize="13px" color="#4A5565" mt={1}>
              Projects assigned to you at this station (or unassigned)
            </Text>
          )}
        </Box>
      </Flex>
      <Box>
        <Flex
          bg="#F8F8F8"
          w="100%"
          color="#111723"
          borderTop="1px solid #D1D5DC"
          borderLeft="1px solid #D1D5DC"
          borderRight="1px solid #D1D5DC"
        >
          {tabs.map((tab, index) => (
            <Box
              key={tab}
              py={3}
              px={8}
              borderRight={
                index < tabs.length - 1 ? '1px solid #D1D5DC' : 'none'
              }
              borderBottom={activeTab === tab ? 'none' : '1px solid #D1D5DC'}
              bg={activeTab === tab ? 'white' : '#F8F8F8'}
              cursor="pointer"
              onClick={() => setActiveTab(tab)}
              _hover={{ bg: activeTab === tab ? 'white' : '#F0F0F0' }}
            >
              <Flex alignItems="center" gap={2}>
                <Text fontWeight={400}>{tab}</Text>
                {tab !== 'All' && (
                  <Text
                    fontSize="12px"
                    color="#4A5565"
                    bg="#E4E7EC"
                    px={2}
                    py={0.5}
                    borderRadius="4px"
                  >
                    {(tabCounts as unknown as Record<string, number>)[tab] ??
                      0}
                  </Text>
                )}
              </Flex>
            </Box>
          ))}
        </Flex>
      </Box>

      <Box
        bg="white"
        w="100%"
        borderRight="1px solid #D1D5DC"
        borderLeft="1px solid #D1D5DC"
        borderBottom="1px solid #D1D5DC"
        p={{ base: 4, md: 5 }}
      >
        {isFulfillmentWorkstation && (
          <Box mb={8}>
            <Text color="#4A5565" mb={2} fontWeight={500}>
              Work at this station
            </Text>
            {fulfillmentPipelineProjects.length > 0 ? (
              <WorkstationProjectsTable
                data={fulfillmentPipelineProjects}
                incomingTransfers={incomingTransfers}
                outgoingTransfers={outgoingTransfers}
                activeTab="All"
                workstationId={workstationId}
                projectBucketMap={projectBucketMap}
                isDesignWorkstation={isDesignWorkstationRoute}
                onOpenSubmitDesign={(projectId) => {
                  setSubmitDesignProjectId(projectId);
                  setSubmitDesignOpen(true);
                }}
              />
            ) : (
              <Text color="#4A5565" fontSize="14px">No active projects at this station.</Text>
            )}
          </Box>
        )}

        <Box mb={6}>
          <Text color="#4A5565" mb={2}>
            Search {activeTab === 'All' ? 'all' : activeTab.toLowerCase()} projects
          </Text>
          <Meta4ERPInputField
            icon={SearchIcon}
            type="text"
            width="340px"
            placeholder={getSearchPlaceholder()}
          />
        </Box>

        {workstationProjects.length > 0 ? (
          <WorkstationProjectsTable
            data={workstationProjects}
            incomingTransfers={incomingTransfers}
            outgoingTransfers={outgoingTransfers}
            activeTab={activeTab}
            workstationId={workstationId}
            projectBucketMap={projectBucketMap}
            isDesignWorkstation={isDesignWorkstationRoute}
            onOpenSubmitDesign={(projectId) => {
              setSubmitDesignProjectId(projectId);
              setSubmitDesignOpen(true);
            }}
            onRequestDeliver={
              canDeliverCompleted && !isOmoleFinishedStore
                ? (p) => setDeliverTarget(p)
                : undefined
            }
          />
        ) : (
          <Box mt={8}>
            <Text color="#4A5565">
              No{' '}
              {activeTab === 'All'
                ? ''
                : activeTab.toLowerCase()}{' '}
              projects found for this workstation.
            </Text>
          </Box>
        )}
      </Box>
      {submitDesignOpen && (
        <SubmitDesign
          stationId={workstationId!}
          projectId={submitDesignProjectId}
          projectOptions={submitDesignInProgressOptions}
          onClose={() => {
            setSubmitDesignOpen(false);
            setSubmitDesignProjectId(undefined);
          }}
          onSuccess={() => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.projects.byStation(workstationId!, token) });
          }}
        />
      )}
      {deliverModalEl}
    </Box>
  );
};