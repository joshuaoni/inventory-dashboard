import { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, Flex, Text } from '@chakra-ui/react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWorkstationStore } from '../store/workstationStore';
import { mapApiProjectToProject } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { useAppSelector } from '../store/hooks';
import { WorkstationProjectsTable } from '../components/Workstations/WorkstationProjectsTable';
import { LoadingScreen } from '../components/LoadingScreen';
import searchIcon from '../assets/icons/search.svg';
import { Meta4ERPInputField } from '../components/ui/Meta4ERPInputField';
import { fetchStationById } from '../api/workstations';
import { fetchProjectsByStation } from '../api/projects';
import { fetchTransfers, type TransferApiResponse } from '../api/transfers';
import type { WorkstationData } from '../store/workstationStore';
import type { StationApiResponse } from '../api/workstations';
import type { Project } from '../store/projectStore';

const tabs = ['All', 'Incoming', 'In Progress', 'Completed'];

function mapStationToWorkstationData(api: StationApiResponse): WorkstationData {
  return {
    id: api._id,
    name: api.name,
    status: 'Active',
    activeProjects: 0,
    pausedProjects: 0,
    adminName: '',
    adminRole: '',
    location: api.location,
    description: api.description,
    category: api.category,
  };
}

export const WorkstationPage = () => {
  const { workstationId } = useParams<{ workstationId: string }>();
  const navigate = useNavigate();
  const { workstations } = useWorkstationStore();
  const { currentUserProfile } = useAuthStore();
  const { token } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState('All');

  const workstationFromStore = workstations.find((ws) => ws.id === workstationId);

  // When not in store (e.g. after refresh), fetch station by ID
  const { data: stationResponse, isLoading: isLoadingStation, error: stationError } = useQuery({
    queryKey: ['station', workstationId, token],
    queryFn: () => fetchStationById(workstationId!, token ?? undefined),
    enabled: !!workstationId && !workstationFromStore,
  });

  const fetchedWorkstation = stationResponse?.station
    ? mapStationToWorkstationData(stationResponse.station)
    : null;
  const workstation = workstationFromStore ?? fetchedWorkstation;

  // Fetch projects for this station
  const {
    data: projectsByStationResponse,
    isLoading: isLoadingProjectsByStation,
    refetch: refetchProjectsByStation,
  } = useQuery({
    queryKey: ['projectsByStation', workstationId, token],
    queryFn: () => fetchProjectsByStation(workstationId!, token ?? undefined),
    enabled: !!workstationId && !!token,
  });


  // Fetch transfers TO this station (incoming transfers)
  const {
    data: incomingTransfersResponse,
    isLoading: isLoadingIncomingTransfers,
    refetch: refetchIncomingTransfers,
  } = useQuery({
    queryKey: ['transfersToStation', workstationId, token],
    queryFn: () => fetchTransfers({ toStation: workstationId! }, token ?? undefined),
    enabled: !!workstationId && !!token,
  });

  // Fetch transfers FROM this station (outgoing transfers) - needed to determine completed status
  const {
    data: outgoingTransfersResponse,
    isLoading: isLoadingOutgoingTransfers,
  } = useQuery({
    queryKey: ['transfersFromStation', workstationId, token],
    queryFn: () => fetchTransfers({ fromStation: workstationId! }, token ?? undefined),
    enabled: !!workstationId && !!token,
  });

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
  }, [workstation, projectsByStationResponse, mapApiProjectToProject]);

  // Determine project state based on transfers and quantity (Option 2: Quantity-Based Completion)
  // Returns the state for tab filtering
  const getProjectState = (projectId: string): 'Incoming' | 'In Progress' | 'Completed' | null => {
    // Get the project to check its quantity at this station
    const project = allWorkstationProjects.find((p) => p.id === projectId);
    if (!project) return null;

    // Get all transfers TO this station for this project (excluding REJECTED)
    const incomingTransfers = incomingTransfersResponse?.transfers?.filter((transfer) => {
      if (!transfer.project || transfer.status === 'REJECTED') return false;
      const transferProjectId =
        typeof transfer.project === 'string' ? transfer.project : transfer.project._id;
      return transferProjectId === projectId;
    }) || [];

    // Check if project is initially assigned to this station
    const isInitiallyAssigned = project.workstations.some((ws) => ws.id === workstation?.id) || false;

    // If no transfers and not initially assigned, don't show in specific tabs
    if (incomingTransfers.length === 0 && !isInitiallyAssigned) {
      return null;
    }

    // PRIORITY 1: COMPLETED - All work done (quantity at station = 0)
    // Option 2: Quantity-based completion - work is done when all items are transferred out
    if (project.quantity === 0) {
      return 'Completed';
    }

    // PRIORITY 2: INCOMING - Items coming to this station (not yet received)
    // Check for incoming transfers FIRST (before checking if initially assigned)
    // This ensures transferred items show as "Incoming" even if project is initially assigned
    const hasIncoming = incomingTransfers.some(
      (t) => t.status === 'PENDING' || t.status === 'IN_TRANSIT' || t.status === 'PAUSED'
    );
    if (hasIncoming) return 'Incoming';

    // PRIORITY 3: IN PROGRESS - Items at this station, work is happening
    // - Has RECEIVED transfers (items received, work in progress)
    // - OR: Initially assigned to station AND no incoming transfers (work can be done)
    // - OR: Items are at station (quantity > 0) AND no incoming transfers
    const hasReceived = incomingTransfers.some((t) => t.status === 'RECEIVED');
    if (hasReceived || (isInitiallyAssigned && !hasIncoming) || (project.quantity > 0 && !hasIncoming)) {
      return 'In Progress';
    }

    return null;
  };

  // Calculate counts for each tab based on actual project states
  const tabCounts = useMemo(() => {
    const counts = {
      'All': allWorkstationProjects.length,
      'Incoming': 0,
      'In Progress': 0,
      'Completed': 0,
    };

    allWorkstationProjects.forEach((project) => {
      const state = getProjectState(project.id);
      if (state) {
        counts[state as keyof typeof counts]++;
      }
    });

    return counts;
  }, [allWorkstationProjects, incomingTransfersResponse, outgoingTransfersResponse, workstation]);

  // Filter projects by active tab
  const workstationProjects = useMemo(() => {
    if (activeTab === 'All') {
      return allWorkstationProjects;
    }

    return allWorkstationProjects.filter((project) => {
      const projectState = getProjectState(project.id);
      return projectState === activeTab;
    });
  }, [allWorkstationProjects, activeTab, incomingTransfersResponse, outgoingTransfersResponse, workstation]);

  const isLoadingProjects = isLoadingProjectsByStation || isLoadingIncomingTransfers || isLoadingOutgoingTransfers;

  const getSearchPlaceholder = () => {
    const tabText = activeTab === 'All' ? 'all' : activeTab.toLowerCase();
    return `Search ${tabText} projects`;
  };

  if (isLoadingStation && !workstation) {
    return <LoadingScreen message="Loading workstation..." />;
  }

  if (stationError && !workstation) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text fontSize="22px" fontWeight={500} color="red.500">
          {stationError instanceof Error ? stationError.message : 'Failed to load workstation'}
        </Text>
      </Box>
    );
  }

  if (!workstation) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text fontSize="22px" fontWeight={500} color="#111723">
          Workstation not found
        </Text>
      </Box>
    );
  }

  return (
    <Box bg="white" minH="100vh">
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
        p={5}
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
            incomingTransfers={incomingTransfersResponse?.transfers || []}
            activeTab={activeTab}
            workstationId={workstationId}
          />
        ) : (
          <Box mt={8}>
            <Text color="#4A5565">
              No {activeTab === 'All' ? '' : activeTab.toLowerCase()} projects
              found for this workstation.
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
};
