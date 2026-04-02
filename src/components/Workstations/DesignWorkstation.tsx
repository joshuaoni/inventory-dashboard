import { Box, Text, Flex } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { routerLinkBlockStyle } from '../RouterLinkChakra';
import type { WorkstationData } from '../../store/workstationStore';

interface DesignWorkstationProps {
  workstation: WorkstationData;
}

export const DesignWorkstation = ({ workstation }: DesignWorkstationProps) => {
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
        minH="200px"
        cursor="pointer"
        _hover={{ borderColor: '#1447E6', boxShadow: 'md', transform: 'translateY(-2px)' }}
        transition="all 0.2s"
      >
      <Flex alignItems="center" gap={2} mb={2} pb={2} borderBottom="0.903px solid rgba(214, 234, 245, 0.50)">
        <Text fontSize="14px" fontWeight={600} color="#111723">
          {workstation.name}
        </Text>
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
