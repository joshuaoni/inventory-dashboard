import { useState, useMemo, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Flex, Text } from '@chakra-ui/react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWorkstationStore } from '../store/workstationStore';
import { useRecentItemsStore } from '../store/recentItemsStore';
import { mapApiProjectToProject } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { WorkstationProjectsTable } from '../components/Workstations/WorkstationProjectsTable';
import { LoadingScreen } from '../components/LoadingScreen';
import searchIcon from '../assets/icons/search.svg';
import { Meta4ERPInputField } from '../components/ui/Meta4ERPInputField';
import { SubmitDesign } from '../components/SubmitDesign';
import { fetchStationById } from '../api/workstations';
import { fetchProjectsByStation } from '../api/projects';
import { fetchTransfers, isTransferAwaitingApproval } from '../api/transfers';
import type { WorkstationData } from '../store/workstationStore';
import type { StationApiResponse } from '../api/workstations';
import { WorkstationMobileView } from './WorkstationMobileView';
import { useMediaQuery } from '@chakra-ui/react';

const tabs = ['All', 'Incoming', 'In Progress', 'Paused', 'Transferred'];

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
  const [activeTab, setActiveTab] = useState('All');
  const [submitDesignOpen, setSubmitDesignOpen] = useState(false);
  /** When set, open submit design for this project (from row action). When undefined, open without project (header) and show project dropdown. */
  const [submitDesignProjectId, setSubmitDesignProjectId] = useState<string | undefined>(undefined);

  const workstationFromStore = workstations.find(
    (ws) => ws.id === workstationId
  );

  // When not in store (e.g. after refresh), fetch station by ID
  const {
    data: stationResponse,
    isLoading: isLoadingStation,
    error: stationError,
  } = useQuery({
    queryKey: ['station', workstationId, token],
    queryFn: () => fetchStationById(workstationId!, token ?? undefined),
    enabled: !!workstationId && !workstationFromStore,
  });

  const fetchedWorkstation = stationResponse?.station
    ? mapStationToWorkstationData(stationResponse.station)
    : null;
  const workstation = workstationFromStore ?? fetchedWorkstation;

  const addRecentWorkstation = useRecentItemsStore(
    (s) => s.addRecentWorkstation
  );
  useEffect(() => {
    if (workstation?.id && workstation?.name) {
      addRecentWorkstation(workstation.id, workstation.name);
    }
  }, [workstation?.id, workstation?.name, addRecentWorkstation]);

  // Fetch projects for this station
  const {
    data: projectsByStationResponse,
    isLoading: isLoadingProjectsByStation,
  } = useQuery({
    queryKey: ['projectsByStation', workstationId, token],
    queryFn: () => fetchProjectsByStation(workstationId!, token ?? undefined),
    enabled: !!workstationId && !!token,
  });

  // Fetch transfers TO this station (incoming transfers)
  const {
    data: incomingTransfersResponse,
    isLoading: isLoadingIncomingTransfers,
  } = useQuery({
    queryKey: ['transfersToStation', workstationId, token],
    queryFn: () =>
      fetchTransfers({ toStation: workstationId! }, token ?? undefined),
    enabled: !!workstationId && !!token,
  });

  // Fetch transfers FROM this station (outgoing transfers) - needed to determine completed status
  const {
    data: outgoingTransfersResponse,
    isLoading: isLoadingOutgoingTransfers,
  } = useQuery({
    queryKey: ['transfersFromStation', workstationId, token],
    queryFn: () =>
      fetchTransfers({ fromStation: workstationId! }, token ?? undefined),
    enabled: !!workstationId && !!token,
  });

  // Temporary debug: inspect workstation and transfer payloads from backend
  useEffect(() => {
    if (!workstationId) return;

    console.log('[WorkstationPage] Debug backend data', {
      workstationId,
      workstation,
      incomingTransfers: incomingTransfersResponse?.transfers,
      outgoingTransfers: outgoingTransfersResponse?.transfers,
    });
  }, [
    workstationId,
    workstation,
    incomingTransfersResponse,
    outgoingTransfersResponse,
  ]);

  // Verify staff can only access their assigned workstations
  useEffect(() => {
    if (currentUserProfile?.role === 'STAFF' && workstationId) {
      const assignedStationIds =
        currentUserProfile.stations?.map((s) => s._id) || [];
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

  // Use projects directly from the backend - it now handles transfers and quantities correctly
  const allWorkstationProjects = useMemo(() => {
    if (!workstation || !projectsByStationResponse?.projects) return [];

    // Backend now returns projects with correct quantities calculated
    return projectsByStationResponse.projects.map((apiProject) =>
      mapApiProjectToProject(apiProject)
    );
  }, [workstation, projectsByStationResponse]);

  // Exclude "start at station" self-transfers (fromStation === toStation) - not real transfers out
  const isRealOutgoingTransfer = (t: {
    fromStation?: string | { _id?: string };
    toStation?: string | { _id?: string };
    project?: unknown;
  }) => {
    const fromId =
      typeof t.fromStation === 'string' ? t.fromStation : t.fromStation?._id;
    const toId =
      typeof t.toStation === 'string' ? t.toStation : t.toStation?._id;
    return !!fromId && !!toId && fromId !== toId;
  };

  // Project has at least one real outgoing transfer FROM this station (excludes start-at-station self-transfer)
  const projectIdsWithOutgoingTransfers = useMemo(() => {
    const ids = new Set<string>();
    (outgoingTransfersResponse?.transfers || []).forEach((t) => {
      if (!t.project || !isRealOutgoingTransfer(t)) return;
      const pid = typeof t.project === 'string' ? t.project : t.project._id;
      ids.add(pid);
    });
    return ids;
  }, [outgoingTransfersResponse?.transfers]);

  // Project has at least one outgoing transfer FROM this station (any transfer, including self "start job")
  const projectIdsWithAnyOutgoingFromThisStation = useMemo(() => {
    const ids = new Set<string>();
    (outgoingTransfersResponse?.transfers || []).forEach((t) => {
      if (!t.project) return;
      const pid = typeof t.project === 'string' ? t.project : t.project._id;
      ids.add(pid);
    });
    return ids;
  }, [outgoingTransfersResponse?.transfers]);

  // Determine project state for Incoming / In Progress (Transferred is separate: any project with outgoing transfer)
  // If a project has a real outgoing transfer from this station, show it only in Transferred (return null here).
  const getProjectState = useCallback(
    (projectId: string): 'Incoming' | 'In Progress' | null => {
      const project = allWorkstationProjects.find((p) => p.id === projectId);
      if (!project) return null;

      // Project has been transferred out from this station — show only in Transferred tab
      if (projectIdsWithOutgoingTransfers.has(projectId)) {
        return null;
      }

      const incomingTransfers =
        incomingTransfersResponse?.transfers?.filter((transfer) => {
          if (!transfer.project || transfer.status === 'REJECTED') return false;
          // Exclude transfers that are still awaiting approval;
          // they belong on the Pending Transfers page, not
          // yet in the "Incoming" tab at the workstation.
          if (isTransferAwaitingApproval(transfer)) return false;

          const transferProjectId =
            typeof transfer.project === 'string'
              ? transfer.project
              : transfer.project._id;
          return transferProjectId === projectId;
        }) || [];

      const quantityAtStation = project.quantity ?? 0;

      const hasIncoming = incomingTransfers.some(
        (t) =>
          t.status === 'PENDING' ||
          t.status === 'IN_TRANSIT' ||
          t.status === 'PAUSED'
      );
      const hasReceived = incomingTransfers.some(
        (t) => t.status === 'RECEIVED' || t.status === 'COMPLETED'
      );
      const hasAnyOutgoingFromThisStation =
        projectIdsWithAnyOutgoingFromThisStation.has(projectId);

      // If no relation and no quantity at this station, project is not here
      // Exception: projects returned by the API for this station with 0 quantity and no transfers
      // (e.g. design projects at a design workstation) should still show as In Progress
      const isAssignedToThisStation =
        project.workstations?.some((ws) => ws.id === workstation?.id) ?? false;
      if (
        !hasIncoming &&
        quantityAtStation === 0 &&
        !hasAnyOutgoingFromThisStation &&
        !hasReceived &&
        !isAssignedToThisStation
      ) {
        console.log('[WorkstationPage] getProjectState -> null', {
          projectId,
          workstationId: workstation?.id,
          state: null,
          quantityAtStation,
          hasAnyOutgoingFromThisStation,
          hasIncoming,
          hasReceived,
        });
        return null;
      }

      // 1) Incoming: has pending/in-transit/paused transfers to this station
      if (hasIncoming) {
        console.log(
          '[WorkstationPage] getProjectState -> Incoming (hasIncoming)',
          {
            projectId,
            workstationId: workstation?.id,
            quantityAtStation,
            hasAnyOutgoingFromThisStation,
            hasIncoming,
            hasReceived,
          }
        );
        return 'Incoming';
      }

      // 2) Incoming: newly created at this station (no transfers yet), quantity > 0
      //    - No incoming, not yet received, no outgoing from this station
      if (
        !hasReceived &&
        quantityAtStation > 0 &&
        !hasAnyOutgoingFromThisStation
      ) {
        console.log(
          '[WorkstationPage] getProjectState -> Incoming (new at station, !received, no outgoing)',
          {
            projectId,
            workstationId: workstation?.id,
            quantityAtStation,
            hasAnyOutgoingFromThisStation,
            hasIncoming,
            hasReceived,
          }
        );
        return 'Incoming';
      }

      // 2b) Design (or any) project assigned to this station with 0 quantity and no transfers — show as In Progress
      if (
        isAssignedToThisStation &&
        quantityAtStation === 0 &&
        !hasIncoming &&
        !hasAnyOutgoingFromThisStation &&
        !hasReceived
      ) {
        return 'In Progress';
      }

      // 3) In Progress: there is actual quantity at this station and no incoming (partial transfer leaves remainder in progress)
      if (quantityAtStation > 0) {
        console.log('[WorkstationPage] getProjectState -> In Progress', {
          projectId,
          workstationId: workstation?.id,
          quantityAtStation,
          hasAnyOutgoingFromThisStation,
          hasIncoming,
          hasReceived,
        });
        return 'In Progress';
      }

      console.log('[WorkstationPage] getProjectState -> null (fallback)', {
        projectId,
        workstationId: workstation?.id,
        quantityAtStation,
        hasAnyOutgoingFromThisStation,
        hasIncoming,
        hasReceived,
      });
      // Otherwise, no longer at this station (shows only in Transferred via outgoing transfers)
      return null;
    },
    [
      allWorkstationProjects,
      incomingTransfersResponse,
      projectIdsWithOutgoingTransfers,
      projectIdsWithAnyOutgoingFromThisStation,
      workstation?.id,
    ]
  );

  // Tab counts: Transferred = projects that have any real outgoing transfer (sent out, regardless of receipt).
  // Paused = projects with status On Hold that have presence at this station.
  const tabCounts = useMemo(() => {
    let incoming = 0;
    let inProgress = 0;
    let paused = 0;
    let transferred = 0;
    allWorkstationProjects.forEach((project) => {
      const state = getProjectState(project.id);
      const hasTransferred = projectIdsWithOutgoingTransfers.has(project.id);
      const isPaused = project.status === 'On Hold';
      if (state === 'Incoming' && !isPaused) incoming++;
      else if (state === 'In Progress' && !isPaused) inProgress++;
      if (hasTransferred && !isPaused) transferred++;
      if (isPaused && (state !== null || hasTransferred)) paused++;
    });
    const allVisible = allWorkstationProjects.filter((project) => {
      const state = getProjectState(project.id);
      const hasTransferred = projectIdsWithOutgoingTransfers.has(project.id);
      return state !== null || hasTransferred;
    }).length;
    return {
      All: allVisible,
      Incoming: incoming,
      'In Progress': inProgress,
      Paused: paused,
      Transferred: transferred,
    };
  }, [
    allWorkstationProjects,
    projectIdsWithOutgoingTransfers,
    getProjectState,
  ]);

  // Filter projects by active tab. Paused projects appear only in Paused tab.
  const workstationProjects = useMemo(() => {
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
    return [];
  }, [
    allWorkstationProjects,
    activeTab,
    projectIdsWithOutgoingTransfers,
    getProjectState,
  ]);

  const isLoadingProjects =
    isLoadingProjectsByStation ||
    isLoadingIncomingTransfers ||
    isLoadingOutgoingTransfers;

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
        <Text fontSize="22px" fontWeight={500} color="#111723">
          Workstation not found
        </Text>
      </Box>
    );
  }

  const isDesignWorkstation =
    (!!workstation.category && String(workstation.category).toLowerCase().includes('design')) ||
    (!!workstation.name && String(workstation.name).toLowerCase().includes('design'));

  if (isMobile) {
    // Derive the same groupings as desktop. Paused projects appear only in Paused tab.
    const incomingMobile = allWorkstationProjects.filter(
      (project) =>
        project.status !== 'On Hold' && getProjectState(project.id) === 'Incoming'
    );
    const inProgressMobile = allWorkstationProjects.filter(
      (project) =>
        project.status !== 'On Hold' &&
        getProjectState(project.id) === 'In Progress'
    );
    const pausedMobile = allWorkstationProjects.filter((project) => {
      if (project.status !== 'On Hold') return false;
      const state = getProjectState(project.id);
      const hasTransferred = projectIdsWithOutgoingTransfers.has(project.id);
      return state !== null || hasTransferred;
    });
    const transferredMobile = allWorkstationProjects.filter(
      (project) =>
        project.status !== 'On Hold' &&
        projectIdsWithOutgoingTransfers.has(project.id)
    );

    const incomingMobileTransfers = (
      incomingTransfersResponse?.transfers || []
    ).filter((t) => !isTransferAwaitingApproval(t));

    return (
      <Box bg="white" minH="100vh" p={4}>
        {isDesignWorkstation && (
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
        {isDesignWorkstation && currentUserProfile?.role === 'STAFF' && (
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
        />
        {submitDesignOpen && (
          <SubmitDesign
            stationId={workstationId!}
            projectId={submitDesignProjectId}
            projectOptions={workstationProjects
              .filter((p) => getProjectState(p.id) === 'In Progress')
              .map((p) => ({ id: p.id, name: p.name }))}
            onClose={() => {
              setSubmitDesignOpen(false);
              setSubmitDesignProjectId(undefined);
            }}
            onSuccess={() => {
              void queryClient.invalidateQueries({ queryKey: ['projectsByStation', workstationId] });
            }}
          />
        )}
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
              {workstation.name}
            </Text>
            {isDesignWorkstation && (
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
          {isDesignWorkstation && currentUserProfile?.role === 'STAFF' && (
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
                    {tabCounts[tab as keyof typeof tabCounts] || 0}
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
            Search {activeTab === 'All' ? 'all' : activeTab.toLowerCase()}{' '}
            projects
          </Text>
          <Meta4ERPInputField
            icon={searchIcon}
            type="text"
            width="340px"
            placeholder={getSearchPlaceholder()}
          />
        </Box>

        {isLoadingProjects ? (
          <LoadingScreen message="Loading projects..." />
        ) : workstationProjects.length > 0 ? (
          <WorkstationProjectsTable
            data={workstationProjects}
            incomingTransfers={(
              incomingTransfersResponse?.transfers || []
            ).filter((t) => !isTransferAwaitingApproval(t))}
            outgoingTransfers={outgoingTransfersResponse?.transfers || []}
            activeTab={activeTab}
            workstationId={workstationId}
            isDesignWorkstation={isDesignWorkstation}
            onOpenSubmitDesign={(projectId) => {
              setSubmitDesignProjectId(projectId);
              setSubmitDesignOpen(true);
            }}
          />
        ) : (
          <Box mt={8}>
            <Text color="#4A5565">
              No{' '}
              {activeTab === 'All'
                ? ''
                : activeTab === 'Paused'
                  ? 'paused'
                  : activeTab === 'Transferred'
                    ? 'transferred'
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
          projectOptions={workstationProjects
            .filter((p) => getProjectState(p.id) === 'In Progress')
            .map((p) => ({ id: p.id, name: p.name }))}
          onClose={() => {
            setSubmitDesignOpen(false);
            setSubmitDesignProjectId(undefined);
          }}
          onSuccess={() => {
            void queryClient.invalidateQueries({ queryKey: ['projectsByStation', workstationId] });
          }}
        />
      )}
    </Box>
  );
};