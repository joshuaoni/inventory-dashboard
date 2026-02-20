import { Box, Text, Flex } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import type { WorkstationData } from '../../store/workstationStore';

interface WorkstationProps {
  workstation: WorkstationData;
}

export const Workstation = ({ workstation }: WorkstationProps) => {
  const navigate = useNavigate();

  // Use transfer-based counts (incoming, inProgress, completed)
  const projectCounts = {
    incoming: workstation.incoming ?? 0,
    inProgress: workstation.inProgress ?? 0,
    transferred: workstation.completed ?? 0,
  };

  return (
    <Box
      border="1px solid #E4E7EC"
      borderRadius="xl"
      boxShadow="sm"
      bg="white"
      px={5}
      py={4}
      maxW={{ base: '100%', md: '260px' }}
      minW={{ base: '0', md: '220px' }}
      w={{ base: '100%', md: 'auto' }}
      cursor="pointer"
      onClick={() => navigate(`/workstation/${workstation.id}`)}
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
            In Progress
          </Text>
          <Text fontSize="14px" color="#111723" mb={1}>
            Transferred
          </Text>
        </Box>
        <Box color="#4A5565" fontSize="14px">
          <Text mb={1}>{projectCounts.incoming}</Text>
          <Text mb={1}>{projectCounts.inProgress}</Text>
          <Text mb={1}>{projectCounts.transferred}</Text>
        </Box>
      </Flex>

      <Box mt={3} pt={3} borderTop="1px solid #E5E5E5">
        <Text fontSize="14px" color="#111723" mb={1}>
          {workstation.adminRole || 'Station'}
        </Text>
        <Text color="#4A5565" fontSize="14px" fontWeight={500}>
          {workstation.adminName || 'N/A'}
        </Text>
      </Box>
    </Box>
  );
};
