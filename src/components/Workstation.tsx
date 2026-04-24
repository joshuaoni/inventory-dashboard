import {
  useState,
  useMemo,
  useEffect,
  useLayoutEffect,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Flex, Text } from '@chakra-ui/react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRecentItemsStore } from '../store/recentItemsStore';
import { mapApiProjectToProject, type Project } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { WorkstationProjectsTable } from '../components/Workstations/WorkstationProjectsTable';
import { DeliverProjectModal } from '../components/Workstations/DeliverProjectModal';
import { useProjectStore } from '../store';
import { LoadingScreen } from '../components/LoadingScreen';
import searchIcon from '../assets/icons/search.svg';
import { Meta4ERPInputField } from '../components/ui/Meta4ERPInputField';
import { SubmitDesign } from '../components/SubmitDesign';
import { fetchStationDashboard } from '../api/workstations';
import { isTransferAwaitingApproval } from '../api/transfers';
import type { TransferApiResponse } from '../api/transfers';
import { WorkstationMobileView } from './WorkstationMobileView';
import { useMediaQuery } from '@chakra-ui/react';
import { projectKeys } from '../queries/projects';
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

/** Convert dashboard transfer shape to TransferApiResponse shape expected by WorkstationProjectsTable */
function dashboardTransferToApiTransfer(t: any): TransferApiResponse {
  return t as TransferApiResponse;
}

export const Workstation = () => {
  const { workstationId } = useParams<{ workstationId: string }>();
  const queryClient = useQueryClient();
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const navigate = useNavigate();
  const { currentUserProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);
  const openSuccessPopup = useProjectStore((s) => s.openSuccessPopup);
  const canDeliverCompleted =
    currentUserProfile?.role === 'ADMIN' ||
    currentUserProfile?.role === 'MANAGER';
  const [activeTab, setActiveTab] = useState<string>('All');
  const [submitDesignOpen, setSubmitDesignOpen] = useState(false);
  const [submitDesignProjectId, setSubmitDesignProjectId] = useState<string | undefined>(undefined);
  const [deliverTarget, setDeliverTarget] = useState<Project | null>(null);

  // Single query — replaces 3 separate queries (projectsByStation, transfersTo, transfersFrom)
  const {
    data: dashboard,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['stationDashboard', workstationId, token],
    queryFn: () => fetchStationDashboard(workstationId!, token ?? undefined),
    enabled: !!workstationId && !!token,
  });

  const station = dashboard?.station;
  const isFulfillmentWorkstation = isFulfillmentWorkstationName(station?.name);
  const isOmoleFinishedStore = isOmoleFinishedStoreName(station?.name);

  const isDesignWorkstationRoute = useMemo(() => {
    if (!station) return false;
    if (station.stationType === 'design') return true;
    if (dashboard?.dashboardKind === 'design') return true;
    const cat =
      station.category && String(station.category).toLowerCase().includes('design');
    const name = station.name && String(station.name).toLowerCase().includes('design');
    return Boolean(cat || name);
  }, [station, dashboard?.dashboardKind]);

  const tabs = isFulfillmentWorkstation
    ? [...FULFILLMENT_TABS]
    : isOmoleFinishedStore
      ? [...OMOLE_FINISHED_STORE_TABS]
      : isDesignWorkstationRoute
        ? [...DESIGN_WORKSTATION_TABS]
        : [...STANDARD_TABS];

  useLayoutEffect(() => {
    if (!station?.name) return;
    if (isFulfillmentWorkstationName(station.name)) setActiveTab('Pending Delivery');
    else if (isOmoleFinishedStoreName(station.name)) setActiveTab('In Progress');
    else setActiveTab('All');
  }, [workstationId, station?.name]);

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
    if (station?.id && station?.name) {
      addRecentWorkstation(station.id, station.name);
    }
  }, [station?.id, station?.name, addRecentWorkstation]);

  // Verify staff can only access their assigned workstations
  useEffect(() => {
    if (currentUserProfile?.role === 'STAFF' && workstationId) {
      const assignedStationIds = currentUserProfile.stations?.map((s) => s.id) || [];
      if (!assignedStationIds.includes(workstationId)) {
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

  const fulfillmentPipelineProjects = useMemo(() => {
    if (!isFulfillmentWorkstation) return [];
    return [...incomingProjects, ...inProgressProjects, ...pausedProjects, ...transferredProjects];
  }, [isFulfillmentWorkstation, incomingProjects, inProgressProjects, pausedProjects, transferredProjects]);

  const tabCounts = useMemo(() => {
    if (isFulfillmentWorkstation) {
      const fulfilledNotDelivered = completedProjects.filter((p) => p.status === 'Completed');
      const completedIds = new Set(fulfilledNotDelivered.map((p) => p.id));
      return {
        'Pending Delivery': fulfillmentPipelineProjects.filter((p) => p.status !== 'Delivered' && !completedIds.has(p.id)).length + fulfilledNotDelivered.length,
        Delivered: completedProjects.filter((p) => p.status === 'Delivered').length,
      };
    }
    if (isOmoleFinishedStore) {
      return {
        'In Progress': transferredProjects.length,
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
    fulfillmentPipelineProjects,
  ]);

  const workstationProjects = useMemo(() => {
    if (isFulfillmentWorkstation) {
      if (activeTab === 'Pending Delivery') {
        const completedNotDelivered = completedProjects.filter((p) => p.status === 'Completed');
        const completedIds = new Set(completedNotDelivered.map((p) => p.id));
        const pipeline = fulfillmentPipelineProjects.filter((p) => p.status !== 'Delivered' && !completedIds.has(p.id));
        return [...pipeline, ...completedNotDelivered];
      }
      if (activeTab === 'Delivered') return completedProjects.filter((p) => p.status === 'Delivered');
      return [];
    }
    if (isOmoleFinishedStore) {
      return transferredProjects;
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
    fulfillmentPipelineProjects,
  ]);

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
    completedProjects.filter((p) => p.status === 'Completed').forEach((p) => map.set(p.id, 'Completed'));
    completedProjects.filter((p) => p.status === 'Delivered').forEach((p) => map.set(p.id, 'Delivered'));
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

  if (isLoading) {
    return <LoadingScreen message="Loading workstation..." />;
  }

  if (error || !dashboard) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="22px" fontWeight={500} color="red.500">
          {error instanceof Error ? error.message : 'Failed to load workstation'}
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
          void queryClient.invalidateQueries({ queryKey: ['stationDashboard', workstationId] });
          void queryClient.invalidateQueries({ queryKey: ['projects-all'] });
        }}
      />
    ) : null;

  if (isMobile) {
    return (
      <Box bg="white" minH="100vh" p={4}>
        {isDesignWorkstationRoute && (
          <Flex mb={3} alignItems="center" gap={2}>
            <Box as="span" px={2} py={0.5} fontSize="xs" fontWeight={600} borderRadius="full" bg="#E9EEF9" color="#4A5565">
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
          incomingProjects={incomingProjects}
          inProgressProjects={inProgressProjects}
          pausedProjects={pausedProjects}
          transferredProjects={transferredProjects}
          workstationId={workstationId}
          incomingTransfers={incomingTransfers}
          fulfillmentStation={isFulfillmentWorkstation}
          fulfillmentCompletedProjects={completedProjects.filter((p) => p.status === 'Completed')}
          fulfillmentDeliveredProjects={completedProjects.filter((p) => p.status === 'Delivered')}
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
            onClose={() => { setSubmitDesignOpen(false); setSubmitDesignProjectId(undefined); }}
            onSuccess={() => {
              void queryClient.invalidateQueries({ queryKey: ['stationDashboard', workstationId] });
            }}
          />
        )}
        {deliverModalEl}
      </Box>
    );
  }

  return (
    <Box bg="white" minH="100vh">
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
              {station?.name}
            </Text>
            {isDesignWorkstationRoute && (
              <Box as="span" px={2} py={0.5} fontSize="xs" fontWeight={600} borderRadius="full" bg="#E9EEF9" color="#4A5565">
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
              borderRight={index < tabs.length - 1 ? '1px solid #D1D5DC' : 'none'}
              borderBottom={activeTab === tab ? 'none' : '1px solid #D1D5DC'}
              bg={activeTab === tab ? 'white' : '#F8F8F8'}
              cursor="pointer"
              onClick={() => setActiveTab(tab)}
              _hover={{ bg: activeTab === tab ? 'white' : '#F0F0F0' }}
            >
              <Flex alignItems="center" gap={2}>
                <Text fontWeight={400}>{tab}</Text>
                {tab !== 'All' && (
                  <Text fontSize="12px" color="#4A5565" bg="#E4E7EC" px={2} py={0.5} borderRadius="4px">
                    {(tabCounts as unknown as Record<string, number>)[tab] ?? 0}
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
        <Box mb={6}>
          <Text color="#4A5565" mb={2}>
            Search {activeTab === 'All' ? 'all' : activeTab.toLowerCase()} projects
          </Text>
          <Meta4ERPInputField
            icon={searchIcon}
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
          onClose={() => { setSubmitDesignOpen(false); setSubmitDesignProjectId(undefined); }}
          onSuccess={() => {
            void queryClient.invalidateQueries({
              queryKey: projectKeys.byStation(workstationId!, token ?? undefined),
            });
            void queryClient.invalidateQueries({ queryKey: ['stationDashboard', workstationId] });
          }}
        />
      )}
      {deliverModalEl}
    </Box>
  );
};
