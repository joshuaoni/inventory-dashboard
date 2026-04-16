import { Box, Flex, Grid, Text, useMediaQuery, Skeleton } from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Workstation } from './Workstation';
import { DesignWorkstation } from './DesignWorkstation';
import { useWorkstationStore, useProjectStore, useAuthStore } from '../../store';
import {
  type WorkstationData,
  toWorkstationData,
} from '../../store/workstationStore';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { Meta4ERPTable, type TableColumn } from '../ui/Meta4ERPTable';
import { routerLinkBlockStyle } from '../RouterLinkChakra';
import searchIcon from '../../assets/icons/search.svg';

const WorkstationCardSkeleton = () => (
  <Box
    border="1px solid #E4E7EC"
    borderRadius="xl"
    bg="white"
    px={5}
    py={4}
    w="100%"
    h="100%"
    display="flex"
    flexDirection="column"
    gap={3}
  >
    <Skeleton height="16px" width="60%" borderRadius="6px" mb={1} />
    <Box>
      <Skeleton height="14px" width="80%" borderRadius="4px" mb={2} />
      <Skeleton height="14px" width="70%" borderRadius="4px" mb={2} />
    </Box>
    <Box mt="auto" pt={3} borderTop="1px solid #E5E5E5">
      <Skeleton height="14px" width="40%" borderRadius="4px" mb={2} />
      <Skeleton height="14px" width="55%" borderRadius="4px" />
    </Box>
  </Box>
);

type DesignWorkstationListItem = WorkstationData & { isDesign: true };

const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid' },
  { value: 'table', label: 'Table' },
];

type WorkstationListItem = WorkstationData | DesignWorkstationListItem;

const getColumns = (): TableColumn<WorkstationListItem>[] => [
  {
    key: 'name',
    label: 'Station Name',
    render: (item) =>
      'isDesign' in item && item.isDesign ? (
        <Link
          to={`/workstation/${item.id}`}
          style={{ textDecoration: 'none' }}
          onClick={(e) => e.stopPropagation()}
        >
          <Text
            as="span"
            color="#1447E6"
            fontWeight={500}
            _hover={{ textDecoration: 'underline' }}
          >
            <Flex alignItems="center" gap={2} as="span">
              {item.name}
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
          </Text>
        </Link>
      ) : (
        <Link
          to={`/workstation/${item.id}`}
          style={{ textDecoration: 'none' }}
          onClick={(e) => e.stopPropagation()}
        >
          <Text
            as="span"
            color="#1447E6"
            fontWeight={500}
            _hover={{ textDecoration: 'underline' }}
          >
            {item.name}
          </Text>
        </Link>
      ),
  },
  {
    key: 'incoming' as keyof WorkstationListItem,
    label: 'Incoming',
    render: (item) => (item as WorkstationData).incoming,
  },
  {
    key: 'inProgress' as keyof WorkstationListItem,
    label: 'In Progress',
    render: (item) => (item as WorkstationData).inProgress,
  },
  {
    key: 'onHold' as keyof WorkstationListItem,
    label: 'Paused',
    render: (item) => (item as WorkstationData).onHold,
  },
  {
    key: 'teamLeadName' as keyof WorkstationListItem,
    label: 'Team Lead',
    render: (item) => (item as WorkstationData).teamLeadName || '—',
  },
];

export const Workstations = () => {
  const {
    workstations: workstationsRaw,
    fetchWorkstations,
    isLoadingWorkstations,
    workstationsError,
  } = useWorkstationStore();

  const workstations = useMemo(
    () => workstationsRaw.map((ws) => toWorkstationData(ws)),
    [workstationsRaw]
  );
  const { fetchProjects, projects } = useProjectStore();
  const { currentUserProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const [isAtLeastSm] = useMediaQuery(['(min-width: 480px)']);
  const [isAtLeastLg] = useMediaQuery(['(min-width: 992px)']);
  /** 4 columns only when viewport is wider than 1440px; 1440px and below stays at 3. */
  const [isWiderThan1440] = useMediaQuery(['(min-width: 1441px)']);

  const workstationGridTemplateColumns = useMemo(() => {
    if (!isAtLeastSm) return 'minmax(0, 1fr)';
    if (!isAtLeastLg) return 'repeat(2, minmax(0, 1fr))';
    if (!isWiderThan1440) return 'repeat(3, minmax(0, 1fr))';
    return 'repeat(4, minmax(0, 1fr))';
  }, [isAtLeastSm, isAtLeastLg, isWiderThan1440]);

  // Redirect staff away from workstations overview page
  useEffect(() => {
    if (currentUserProfile?.role === 'STAFF') {
      const assignedStations = currentUserProfile.stations || [];
      if (assignedStations.length > 0) {
        navigate(`/workstation/${assignedStations[0]._id}`, { replace: true });
      } else {
        navigate('/staff/no-workstation', { replace: true });
      }
    }
  }, [currentUserProfile, navigate]);

  // Load projects then workstations (workstations fetch includes aggregated activity for stats)
  useEffect(() => {
    if (currentUserProfile?.role !== 'STAFF' && token) {
      const loadData = async () => {
        if (projects.length === 0) {
          await fetchProjects(token);
        }
        await fetchWorkstations(token);
      };
      loadData();
    }
  }, [fetchWorkstations, fetchProjects, currentUserProfile, token, projects.length]);

  if (workstationsError) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text color="red.500">Error: {workstationsError}</Text>
      </Box>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();

  const isDesignCategory = (category?: string) =>
    !!category && category.toLowerCase().includes('design');

  const designStations = workstations.filter((ws) => isDesignCategory(ws.category));
  const productionStations = workstations.filter((ws) => !isDesignCategory(ws.category));

  const applySearch = (list: WorkstationData[]): WorkstationData[] =>
    normalizedSearch.length === 0
      ? list
      : list.filter((ws) => {
          const name = ws.name?.toLowerCase() ?? '';
          const adminName = ws.adminName?.toLowerCase() ?? '';
          const adminRole = ws.adminRole?.toLowerCase() ?? '';
          return (
            name.includes(normalizedSearch) ||
            adminName.includes(normalizedSearch) ||
            adminRole.includes(normalizedSearch)
          );
        });

  const filteredDesignStations = applySearch(designStations);
  const filteredProductionStations = applySearch(productionStations);

  const designWorkstations: (WorkstationData & { isDesign: true })[] = filteredDesignStations.map(
    (ws) => ({
      ...ws,
      isDesign: true as const,
    })
  );

  const allWorkstations: WorkstationListItem[] = [
    ...designWorkstations,
    ...filteredProductionStations,
  ];

  return (
    <Box maxW={{ base: '100%', xl: '1400px' }} w="100%">
      <Box mb={8}>
        <Flex
          flexDirection={isMobile ? 'column' : 'row'}
          justifyContent="space-between"
          alignItems={isMobile ? 'stretch' : 'flex-end'}
          gap={4}
          mb={4}
        >
          <Box>
            <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
              All Workstations
            </Text>
            <Text fontSize="14px" color="#4A5565">
              Search for workstation
            </Text>
          </Box>
          <Link
            to="/workstations/stats"
            style={{
              ...routerLinkBlockStyle,
              width: isMobile ? '100%' : 'auto',
            }}
          >
            <Box
              as="span"
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              borderRadius="8px"
              w={isMobile ? '100%' : 'contain'}
              bg="#111723"
              color="white"
              py="12px"
              px={4}
              fontWeight={500}
              fontSize="sm"
              cursor="pointer"
            >
              View stats
            </Box>
          </Link>
        </Flex>

        <Flex
          flexDirection={isMobile ? 'column' : 'row'}
          justifyContent="space-between"
          gap={4}
        >
          <Meta4ERPInputField
            icon={searchIcon}
            type="text"
            width={isMobile ? '100%' : '340px'}
            placeholder="Search for workstation"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Meta4ERPSelect
            options={VIEW_OPTIONS}
            value={view}
            onChange={(v) => setView((v as 'grid' | 'table') || 'grid')}
            placeholder="View"
            width={isMobile ? '100%' : '140px'}
          />
        </Flex>
      </Box>

      {isLoadingWorkstations && workstations.length === 0 ? (
        <Grid
          mt={6}
          w="100%"
          templateColumns={workstationGridTemplateColumns}
          gap={{ base: 4, md: 5 }}
          alignItems="stretch"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <Box key={i} minW={0} h="100%">
              <WorkstationCardSkeleton />
            </Box>
          ))}
        </Grid>
      ) : allWorkstations.length === 0 ? (
        <Text color="#4A5565" mt={8}>No workstations found.</Text>
      ) : view === 'grid' ? (
        <Grid
          mt={6}
          w="100%"
          templateColumns={workstationGridTemplateColumns}
          gap={{ base: 4, md: 5 }}
          alignItems="stretch"
        >
          {allWorkstations.map((ws) => (
            <Box key={ws.id} minW={0} h="100%">
              {'isDesign' in ws && ws.isDesign ? (
                <DesignWorkstation workstation={ws as WorkstationData & { isDesign: true }} />
              ) : (
                <Workstation workstation={ws as WorkstationData} />
              )}
            </Box>
          ))}
        </Grid>
      ) : (
        <Box mt={6} overflowX="auto">
          <Meta4ERPTable
            data={allWorkstations}
            columns={getColumns()}
            idKey="id"
            pageSize={10}
            onRowClick={(item) => {
              navigate(`/workstation/${item.id}`);
            }}
          />
        </Box>
      )}
    </Box>
  );
};
