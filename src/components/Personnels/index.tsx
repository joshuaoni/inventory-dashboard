import { Box, Flex, Text } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import searchIcon from '../../assets/icons/search.svg';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import plusIcon from '../../assets/icons/plus.svg';
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from '../ui/Meta4ERPTable';
import { usePersonnelStore, type Personnel } from '../../store/personnelStore';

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
  const { personnels } = usePersonnelStore();

  const handleSelectionChange = (selectedIds: string[]) => {
    console.log('Selected personnel IDs:', selectedIds);
  };

  const actions: TableAction<Personnel>[] = [
    {
      icon: <ThreeDotsIcon />,
      onClick: (item) => {
        console.log('Action clicked for personnel:', item);
        // Add action handler here (e.g., edit, delete, etc.)
      },
      tooltip: 'Actions',
    },
  ];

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

        <Meta4ERPButton icon={plusIcon} bg="#D6EAF5" onClick={() => {}}>
          Create Personnel
        </Meta4ERPButton>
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
