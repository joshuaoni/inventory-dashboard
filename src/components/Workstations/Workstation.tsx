import { Box, Text, Flex } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { routerLinkBlockStyle } from '../RouterLinkChakra';
import type { WorkstationData } from '../../store/workstationStore';

interface WorkstationProps {
  workstation: WorkstationData;
}

export const Workstation = ({ workstation }: WorkstationProps) => {
  const name = workstation.name?.trim().toLowerCase();
  const isOmole = name === 'omole-finished-store';
  const isFulfillment = name === 'fulfillment';

  let statRows: { label: string; value: number }[];
  if (isOmole) {
    statRows = [
      { label: 'In Progress', value: workstation.completed ?? 0 },
    ];
  } else if (isFulfillment) {
    statRows = [
      { label: 'Pending Delivery', value: workstation.inProgress ?? 0 },
      { label: 'Delivered', value: workstation.completed ?? 0 },
    ];
  } else {
    statRows = [
      { label: 'Incoming', value: workstation.incoming ?? 0 },
      { label: 'In Progress', value: workstation.inProgress ?? 0 },
    ];
  }

  return (
    <Link
      to={`/workstation/${workstation.id}`}
      style={{ ...routerLinkBlockStyle, height: '100%' }}
    >
      <Box
        border="1px solid #E4E7EC"
        borderRadius="xl"
        boxShadow="sm"
        bg="white"
        px={5}
        py={4}
        maxW="100%"
        minW={0}
        w="100%"
        h="100%"
        cursor="pointer"
        display="flex"
        flexDirection="column"
        _hover={{ borderColor: '#1447E6', boxShadow: 'md', transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
        <Text
          fontSize="14px"
          fontWeight={600}
          mb={2}
          color="#111723"
          pb={2}
          borderBottom="0.903px solid rgba(214, 234, 245, 0.50)"
        >
          {workstation.name}
        </Text>
        <Flex justifyContent="space-between" flex={1}>
          <Box>
            {statRows.map((r) => (
              <Text key={r.label} fontSize="14px" color="#111723" mb={1}>{r.label}</Text>
            ))}
          </Box>
          <Box color="#4A5565" fontSize="14px">
            {statRows.map((r) => (
              <Text key={r.label} mb={1}>{r.value}</Text>
            ))}
          </Box>
        </Flex>

        <Box mt={3} pt={3} borderTop="1px solid #E5E5E5">
          <Text fontSize="14px" color="#111723" mb={1}>
            Team Lead
          </Text>
          <Text color="#4A5565" fontSize="14px" fontWeight={500}>
            {workstation.teamLeadName || '—'}
          </Text>
        </Box>
      </Box>
    </Link>
  );
};
