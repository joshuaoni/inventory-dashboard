import { Box, Flex, Grid, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Workstation } from './Workstation';
import { useWorkstationStore } from '../../store';
import type { WorkstationData } from '../../store/workstationStore';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { Meta4ERPTable, type TableColumn } from '../ui/Meta4ERPTable';
import searchIcon from '../../assets/icons/search.svg';

const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid' },
  { value: 'table', label: 'Table' },
];

const getColumns = (navigate: (path: string) => void): TableColumn<WorkstationData>[] => [
  {
    key: 'name',
    label: 'Station Name',
    render: (item) => (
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
    key: 'incoming',
    label: 'Incoming',
    render: (item) => item.incoming ?? 0,
  },
  {
    key: 'inProgress',
    label: 'In Progress',
    render: (item) => item.inProgress ?? 0,
  },
  {
    key: 'completed',
    label: 'Completed',
    render: (item) => item.completed ?? 0,
  },
  {
    key: 'adminRole',
    label: 'Admin Role',
    render: (item) => item.adminRole || 'Station',
  },
  {
    key: 'adminName',
    label: 'Admin Name',
    render: (item) => item.adminName || 'N/A',
  },
];

export const Workstations = () => {
  const { workstations } = useWorkstationStore();
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const navigate = useNavigate();

  return (
    <Box maxW="1400px">
      <Box mb={8}>
        <Flex flexWrap="wrap" alignItems="flex-end" gap={4} mb={4}>
          <Box>
            <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
              All Workstations
            </Text>
            <Text fontSize="14px" color="#4A5565">
              Search for workstation
            </Text>
          </Box>
      
        </Flex>

<Flex justifyContent="space-between" gap={4}>
          <Meta4ERPInputField
            icon={searchIcon}
            type="text"
            width="340px"
            placeholder="Search for workstation"
          />
          <Meta4ERPSelect
            options={VIEW_OPTIONS}
            value={view}
            onChange={(v) => setView((v as 'grid' | 'table') || 'grid')}
            placeholder="View"
            width="140px"
          /> 
          </Flex>
      </Box>

      {workstations.length === 0 ? (
        <Text color="#4A5565" mt={8}>No workstations found.</Text>
      ) : view === 'grid' ? (
        <Grid
          templateColumns="repeat(auto-fill, minmax(260px, 1fr))"
          gap={5}
          mt={6}
        >
          {workstations.map((ws) => (
            <Workstation key={ws.id} workstation={ws} />
          ))}
        </Grid>
      ) : (
        <Box mt={6}>
          <Meta4ERPTable
            data={workstations}
            columns={getColumns(navigate)}
            idKey="id"
          />
        </Box>
      )}
    </Box>
  );
};
