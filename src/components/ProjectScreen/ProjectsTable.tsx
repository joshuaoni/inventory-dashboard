import { Box, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { Meta4ERPTable, type TableColumn } from '../ui/Meta4ERPTable';
import type { Project } from '../../store/projectStore';
import { formatDate } from '../../utils/dateFormat';

interface ProjectsTableProps {
  data: Project[];
}

const getColumns = (
  navigate: (path: string) => void
): TableColumn<Project>[] => [
  {
    key: 'name',
    label: 'Project Name',
    render: (item) => (
      <Text
        cursor="pointer"
        color="#111723"
        _hover={{ textDecoration: 'underline' }}
        onClick={() => navigate(`/projects/${item.id}`)}
      >
        {item.name}
      </Text>
    ),
  },
  { key: 'idTag', label: 'ID Tag' },
  { key: 'quantity', label: 'Quantity' },
  {
    key: 'dateStarted',
    label: 'Date Started',
    render: (item) => <Text>{formatDate(item.dateStarted)}</Text>,
  },
  {
    key: 'workstations',
    label: 'Workstations',
    render: (item) => (
      <Box
        display="grid"
        gridTemplateColumns={item.workstations.length > 2 ? '1fr 1fr' : '1fr'}
        gap={3}
        maxW="fit-content"
      >
        {item.workstations.map((ws) => (
          <Box
            key={ws.name}
            as="span"
            px={3}
            py={1.5}
            bg="#E9EEF9"
            color="#101828"
            fontSize="sm"
            fontWeight={500}
            textAlign="center"
            borderRadius="8px"
          >
            {ws.name} ({ws.quantity})
          </Box>
        ))}
      </Box>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    render: (item) => {
      const colors: Record<string, string> = {
        Active: '#1447E6',
        'In Progress': '#F59E0B',
        Completed: '#111723',
        'On Hold': '#EF4444',
      };
      return (
        <Box
          as="span"
          px={2}
          py={1}
          borderRadius="full"
          bg={`${colors[item.status]}20`}
          color={colors[item.status]}
          fontSize="sm"
        >
          {item.status}
        </Box>
      );
    },
  },
];

export const ProjectsTable = ({ data }: ProjectsTableProps) => {
  const navigate = useNavigate();
  const handleSelectionChange = (selectedIds: string[]) => {
    console.log('Selected:', selectedIds);
  };

  return (
    <Box>
      <Meta4ERPTable
        data={data}
        columns={getColumns(navigate)}
        showCheckboxes
        onSelectionChange={handleSelectionChange}
        onRowClick={(item) => navigate(`/projects/${item.id}`)}
      />
    </Box>
  );
};
