import { Box, Flex, Text, useMediaQuery } from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import searchIcon from '../../assets/icons/search.svg';
import { LoadingScreen } from '../LoadingScreen';

type DesignWorkstationListItem = WorkstationData & { isDesign: true };

const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid' },
  { value: 'table', label: 'Table' },
];

type WorkstationListItem = WorkstationData | DesignWorkstationListItem;

const getColumns = (navigate: (path: string) => void): TableColumn<WorkstationListItem>[] => [
  {
    key: 'name',
    label: 'Station Name',
    render: (item) =>
      'isDesign' in item && item.isDesign ? (
        <Text
          as="button"
          color="#1447E6"
          fontWeight={500}
          _hover={{ textDecoration: 'underline' }}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/workstation/${item.id}`);
          }}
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
      ) : (
        <Text
          as="button"
          color="#1447E6"
          fontWeight={500}
          _hover={{ textDecoration: 'underline' }}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/workstation/${item.id}`);
          }}
        >
          {item.name}
        </Text>
      ),
  },
  {
    key: 'incoming' as keyof WorkstationListItem,
    label: 'Incoming',
    render: (item) => (item as WorkstationData).incoming,
  },
  {
    key: 'notStarted' as keyof WorkstationListItem,
    label: 'Not started',
    render: (item) => (item as WorkstationData).notStarted,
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
  /** Four columns only at 2xl+ (≥1536px). 1440×990 and similar use three per row. */
  const [is2xlUp] = useMediaQuery(['(min-width: 1536px)']);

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

  if (isLoadingWorkstations) {
    return <LoadingScreen message="Loading workstations..." />;
  }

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

  // Desktop zigzag: 3 per row below 2xl, 4 per row at 2xl+. Mobile: single column (no rows).
  const rowSize = is2xlUp ? 4 : 3;
  const rows: (typeof allWorkstations)[] = [];
  if (!isMobile) {
    for (let i = 0; i < allWorkstations.length; i += rowSize) {
      rows.push(allWorkstations.slice(i, i + rowSize));
    }
  }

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
          <Meta4ERPButton
            width={isMobile ? '100%' : 'auto'}
            onClick={() => navigate('/workstations/stats')}
          >
            View stats
          </Meta4ERPButton>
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

      {allWorkstations.length === 0 ? (
        <Text color="#4A5565" mt={8}>No workstations found.</Text>
      ) : view === 'grid' && isMobile ? (
        <Box mt={6} display="flex" flexDirection="column" alignItems="center">
          {allWorkstations.map((ws, index) => (
            <Box key={ws.id} width="100%" display="flex" flexDirection="column" alignItems="center">
              {'isDesign' in ws && ws.isDesign ? (
                <DesignWorkstation workstation={ws as WorkstationData & { isDesign: true }} />
              ) : (
                <Workstation workstation={ws as WorkstationData} />
              )}
              {index < allWorkstations.length - 1 && (
                <Text fontSize="24px" color="#A0AEC0" my={3}>
                  ↓
                </Text>
              )}
            </Box>
          ))}
        </Box>
      ) : view === 'grid' ? (
        <Box maxW="100%" w="100%" ml={0} mt={6}>
          {rows.map((row, rowIndex) => {
            const isEvenRow = rowIndex % 2 === 0;
            const orderedRow = isEvenRow ? row : [...row].reverse();
            const horizontalArrow = isEvenRow ? '→' : '←';

            return (
              <Box key={rowIndex} mb={5}>
                <Flex justifyContent="space-between" alignItems="center">
                  {orderedRow.map((ws, idx) => (
                    <Flex key={ws.id} alignItems="center">
                      {'isDesign' in ws && ws.isDesign ? (
                        <DesignWorkstation workstation={ws as WorkstationData & { isDesign: true }} />
                      ) : (
                        <Workstation workstation={ws as WorkstationData} />
                      )}
                      {idx < orderedRow.length - 1 && (
                        <Flex alignItems="center" justifyContent="center" mx={6} minW="48px">
                          <Text fontSize="24px" color="#A0AEC0">
                            {horizontalArrow}
                          </Text>
                        </Flex>
                      )}
                    </Flex>
                  ))}
                </Flex>

                {rowIndex < rows.length - 1 && (
                  <Flex
                    justifyContent={isEvenRow ? 'flex-end' : 'flex-start'}
                    mt={3}
                    mb={2}
                    pr={isEvenRow ? 6 : 0}
                    pl={!isEvenRow ? 6 : 0}
                  >
                    <Text fontSize="24px" color="#A0AEC0">
                      ↓
                    </Text>
                  </Flex>
                )}
              </Box>
            );
          })}
        </Box>
      ) : (
        <Box mt={6} overflowX="auto">
          <Meta4ERPTable
            data={allWorkstations}
            columns={getColumns(navigate)}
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
