import { Box, Text, Flex } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { routerLinkBlockStyle } from '../RouterLinkChakra';
import type { WorkstationData } from '../../store/workstationStore';

interface WorkstationProps {
  workstation: WorkstationData;
}

export const Workstation = ({ workstation }: WorkstationProps) => {
  // Use transfer-based counts: Incoming, In Progress, Paused (only projects in pipeline at this station)
  const projectCounts = {
    incoming: workstation.incoming ?? 0,
    notStarted: workstation.notStarted ?? 0,
    inProgress: workstation.inProgress ?? 0,
    paused: workstation.onHold ?? 0,
  };

  return (
    <Link
      to={`/workstation/${workstation.id}`}
      style={routerLinkBlockStyle}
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
      <Flex justifyContent="space-between">
        <Box>
          <Text fontSize="14px" color="#111723" mb={1}>
            Incoming
          </Text>
          <Text fontSize="14px" color="#111723" mb={1}>
            Not started
          </Text>
          <Text fontSize="14px" color="#111723" mb={1}>
            In Progress
          </Text>
          <Text fontSize="14px" color="#111723" mb={1}>
            Paused
          </Text>
        </Box>
        <Box color="#4A5565" fontSize="14px">
          <Text mb={1}>{projectCounts.incoming}</Text>
          <Text mb={1}>{projectCounts.notStarted}</Text>
          <Text mb={1}>{projectCounts.inProgress}</Text>
          <Text mb={1}>{projectCounts.paused}</Text>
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
