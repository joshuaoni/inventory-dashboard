import { useEffect } from 'react';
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

const getColumns = (): TableColumn<Personnel>[] => [
  {
    key: 'name',
    label: 'Name',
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

  return (
    <Box>
      <Text fontSize="22px" fontWeight={500} color="#111723" mb={2}>
        All Personnels
      </Text>
      <Text color="#4A5565" mb={5}>
        Search for personnel
      </Text>

      <Flex justifyContent="space-between" mb={7} gap={4}>
        <Meta4ERPInputField
          icon={searchIcon}
          type="text"
          placeholder="Search for personnel"
        />
      </Flex>

      <Box>
        <Meta4ERPTable
          data={personnels}
          columns={getColumns()}
          showCheckboxes={true}
          onSelectionChange={handleSelectionChange}
          actions={actions}
        />
      </Box>
    </Box>
  );
};
