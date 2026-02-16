import { useEffect, useState } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import searchIcon from '../../assets/icons/search.svg';
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from '../ui/Meta4ERPTable';
import { LoadingScreen } from '../LoadingScreen';
import { usePersonnelStore, type Personnel } from '../../store/personnelStore';
import { useAuthStore } from '../../store/authStore';
import { PersonnelActionsMenu } from './PersonnelActionsMenu';

// 3-dots menu icon component
const ThreeDotsIcon = () => (
  <Box
    as="svg"
    width="20px"
    height="20px"
    // viewBox="0 0 24 24"
    fill="none"
    cursor="pointer"
    display="flex"
    alignItems="center"
    justifyContent="center"
    _hover={{ opacity: 0.7 }}
  >
    <circle cx="12" cy="5" r="2" fill="#4A5565" />
    <circle cx="12" cy="12" r="2" fill="#4A5565" />
    <circle cx="12" cy="19" r="2" fill="#4A5565" />
  </Box>
);

const getColumns = (currentUserId?: string): TableColumn<Personnel>[] => [
  {
    key: 'name',
    label: 'Name',
    render: (item) => {
      const isYou = !!currentUserId && item.id === currentUserId;
      const isAdmin = item.role === 'ADMIN';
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
  const [search, setSearch] = useState('');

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
      <Text fontSize="22px" fontWeight={500} color="#111723" mb={2}>
        All Personnels
      </Text>
      <Text color="#4A5565" mb={5}>
        Search for personnel
      </Text>

      <Flex
        justifyContent="space-between"
        mb={7}
        gap={4}
        flexDirection={{ base: 'column', md: 'row' }}
      >
        <Meta4ERPInputField
          icon={searchIcon}
          type="text"
          placeholder="Search for personnel"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Flex>

      <Box>
        <Meta4ERPTable
          data={displayPersonnels}
          columns={getColumns(currentUserId)}
          showCheckboxes={true}
          onSelectionChange={handleSelectionChange}
          actions={actions}
          pageSize={25}
          onRowClick={(item) => {
            // No detail page yet; keep rows selectable but non-navigating
            // You can later change this to navigate to a personnel detail page
            console.log('Row clicked:', item);
          }}
        />
      </Box>
    </Box>
  );
};
