import { useEffect, useMemo, useState } from 'react';
import { Box, Flex, Text, useMediaQuery } from '@chakra-ui/react';
import { BreadCrumb } from '../ui/Breadcrumb';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { SearchIcon } from '../ui/icons/SearchIcon';
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from '../ui/Meta4ERPTable';
import { LoadingScreen } from '../LoadingScreen';
import { usePersonnelStore, type Personnel } from '../../store/personnelStore';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';
import { PersonnelActionsMenu } from './PersonnelActionsMenu';

// 3-dots menu icon component
const ThreeDotsIcon = () => (
  <svg
    width="20px"
    height="20px"
    viewBox="0 0 24 24"
    fill="none"
    style={{ cursor: 'pointer', display: 'block' }}
  >
    <circle cx="12" cy="5" r="2" fill="#4A5565" />
    <circle cx="12" cy="12" r="2" fill="#4A5565" />
    <circle cx="12" cy="19" r="2" fill="#4A5565" />
  </svg>
);

const TeamLeadBadge = () => (
  <Box
    as="span"
    px={2}
    py={0.5}
    borderRadius="999px"
    bg="#FEF3C7"
    color="#92400E"
    fontSize="12px"
    fontWeight={600}
  >
    Team Lead
  </Box>
);

const getColumns = (currentUserId?: string, teamLeadIds?: Set<string>): TableColumn<Personnel>[] => [
  {
    key: 'name',
    label: 'Name',
    render: (item) => {
      const isYou = !!currentUserId && item.id === currentUserId;
      const isAdmin = item.role === 'ADMIN';
      const isTeamLead = teamLeadIds?.has(item.id) ?? false;
      return (
        <Flex alignItems="center" gap={2} flexWrap="wrap">
          <Text>{item.name}</Text>
          {isAdmin && (
            <Box
              as="span"
              px={2}
              py={0.5}
              borderRadius="999px"
              bg="#EEF2FF"
              color="#3730A3"
              fontSize="12px"
              fontWeight={600}
              textTransform="uppercase"
            >
              Admin
            </Box>
          )}
          {isTeamLead && <TeamLeadBadge />}
          {isYou && (
            <Box
              as="span"
              px={2}
              py={0.5}
              borderRadius="999px"
              bg="#ECFDF3"
              color="#027A48"
              fontSize="12px"
              fontWeight={600}
            >
              You
            </Box>
          )}
        </Flex>
      );
    },
  },
  {
    key: 'email',
    label: 'Email',
  },
  {
    key: 'workstations',
    label: 'Workstations',
    render: (item) => (
      <Flex gap={2} flexWrap="wrap">
        {item.workstations.map((ws) => (
          <Box
            key={ws}
            as="span"
            px={2}
            py={1}
            borderRadius="8px"
            bg="#E9EEF9"
            color="#101828"
            fontSize="sm"
            fontWeight={500}
          >
            {ws}
          </Box>
        ))}
      </Flex>
    ),
  },
];

export const Personnels = () => {
  const { personnels, fetchPersonnels, isLoadingPersonnels, personnelsError } =
    usePersonnelStore();
  const token = useAuthStore((s) => s.token);
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);
  const currentUserId = currentUserProfile?._id;
  const { workstations } = useWorkstationStore();
  const [search, setSearch] = useState('');
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);

  const teamLeadIds = useMemo(() => {
    const ids = new Set<string>();
    workstations.forEach((ws) => {
      if (ws.teamLeadId) ids.add(ws.teamLeadId);
    });
    return ids;
  }, [workstations]);

  useEffect(() => {
    if (token) fetchPersonnels(token);
  }, [fetchPersonnels, token]);

  const handleSelectionChange = (selectedIds: string[]) => {
    console.log('Selected personnel IDs:', selectedIds);
  };

  const actions: TableAction<Personnel>[] = [
    {
      icon: null, // Will be rendered by the table with popover
      onClick: () => {}, // No-op, handled by popover
      tooltip: 'Actions',
      render: (item) => (
        <PersonnelActionsMenu personnel={item} trigger={<ThreeDotsIcon />} />
      ),
    },
  ];

  if (isLoadingPersonnels) {
    return <LoadingScreen message="Loading personnels..." />;
  }

  if (personnelsError) {
    return (
      <Box>
        <Text color="red.500" mb={4}>
          Error: {personnelsError}
        </Text>
      </Box>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filteredPersonnels =
    normalizedSearch.length === 0
      ? personnels
      : personnels.filter((p) => {
          const name = p.name?.toLowerCase() ?? '';
          const email = p.email?.toLowerCase() ?? '';
          const role = p.role?.toLowerCase() ?? '';
          const workstationsText = p.workstations.join(' ').toLowerCase();
          return (
            name.includes(normalizedSearch) ||
            email.includes(normalizedSearch) ||
            role.includes(normalizedSearch) ||
            workstationsText.includes(normalizedSearch)
          );
        });

  const displayPersonnels = [...filteredPersonnels].sort((a, b) => {
    if (!currentUserId) return 0;
    const aIsYou = a.id === currentUserId;
    const bIsYou = b.id === currentUserId;
    if (aIsYou === bIsYou) return 0;
    return aIsYou ? -1 : 1;
  });

  return (
    <Box>
      <BreadCrumb segments={[{ label: "Personnels" }]} />
      <Text fontSize={{ base: '20px', md: '22px' }} fontWeight={500} color="#111723" mb={2}>
        All Personnels
      </Text>
      <Text color="#4A5565" fontSize={{ base: '13px', md: '14px' }} mb={5}>
        Search for personnel
      </Text>

      <Flex
        justifyContent="space-between"
        mb={{ base: 5, md: 7 }}
        gap={4}
        flexDirection="column"
      >
        <Meta4ERPInputField
          icon={SearchIcon}
          type="text"
          placeholder="Search for personnel"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          width={isMobile ? '100%' : undefined}
        />
      </Flex>

      <Box overflowX={isMobile ? undefined : 'auto'}>
        {isMobile ? (
          <Flex flexDirection="column" gap={3}>
            {displayPersonnels.map((item) => {
              const isYou = !!currentUserId && item.id === currentUserId;
              const isAdmin = item.role === 'ADMIN';
              const isTeamLead = teamLeadIds.has(item.id);
              return (
                <Box
                  key={item.id}
                  border="1px solid #E4E7EC"
                  borderRadius="xl"
                  p={4}
                  bg="white"
                  boxShadow="sm"
                >
                  <Flex justifyContent="space-between" alignItems="flex-start" gap={2}>
                    <Box flex={1} minW={0}>
                      <Flex alignItems="center" gap={2} flexWrap="wrap" mb={1}>
                        <Text fontSize="16px" fontWeight={600} color="#111723">
                          {item.name}
                        </Text>
                        {isAdmin && (
                          <Box
                            as="span"
                            px={2}
                            py={0.5}
                            borderRadius="999px"
                            bg="#EEF2FF"
                            color="#3730A3"
                            fontSize="11px"
                            fontWeight={600}
                            textTransform="uppercase"
                          >
                            Admin
                          </Box>
                        )}
                        {isTeamLead && (
                          <Box
                            as="span"
                            px={2}
                            py={0.5}
                            borderRadius="999px"
                            bg="#FEF3C7"
                            color="#92400E"
                            fontSize="11px"
                            fontWeight={600}
                          >
                            Team Lead
                          </Box>
                        )}
                        {isYou && (
                          <Box
                            as="span"
                            px={2}
                            py={0.5}
                            borderRadius="999px"
                            bg="#ECFDF3"
                            color="#027A48"
                            fontSize="11px"
                            fontWeight={600}
                          >
                            You
                          </Box>
                        )}
                      </Flex>
                      <Text fontSize="14px" color="#4A5565" mb={2} lineClamp={1} title={item.email}>
                        {item.email}
                      </Text>
                      <Flex flexWrap="wrap" gap={2}>
                        {item.workstations.map((ws) => (
                          <Box
                            key={ws}
                            as="span"
                            px={2}
                            py={1}
                            borderRadius="8px"
                            bg="#E9EEF9"
                            color="#101828"
                            fontSize="xs"
                            fontWeight={500}
                          >
                            {ws}
                          </Box>
                        ))}
                      </Flex>
                    </Box>
                    <PersonnelActionsMenu personnel={item} trigger={<ThreeDotsIcon />} />
                  </Flex>
                </Box>
              );
            })}
          </Flex>
        ) : (
          <Meta4ERPTable
            data={displayPersonnels}
            columns={getColumns(currentUserId, teamLeadIds)}
            showCheckboxes={true}
            onSelectionChange={handleSelectionChange}
            actions={actions}
            pageSize={10}
            onRowClick={() => {}}
          />
        )}
      </Box>
    </Box>
  );
};
