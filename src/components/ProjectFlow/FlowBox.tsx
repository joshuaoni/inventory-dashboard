import { Box, Text, Flex } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

export interface FlowStep {
  stationId: string;
  stationName: string;
  isCurrent?: boolean;
  // Project-specific data at this station
  quantity?: number; // Quantity transferred
  arrivedAt?: string; // When the project arrived at this station
  status?: string; // Status of the transfer (e.g., RECEIVED, IN_PROGRESS, COMPLETED)
  transferredBy?: string; // Name of person who performed the transfer
}

interface FlowBoxProps {
  step: FlowStep;
}

const statusColors: Record<string, string> = {
  PENDING: '#F59E0B',
  IN_TRANSIT: '#3B82F6',
  RECEIVED: '#10B981',
  IN_PROGRESS: '#F59E0B',
  COMPLETED: '#111723',
  PAUSED: '#EF4444',
  REJECTED: '#EF4444',
};

const statusLabels: Record<string, string> = {
  PENDING: 'Pending',
  IN_TRANSIT: 'In Transit',
  RECEIVED: 'Received',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  PAUSED: 'Paused',
  REJECTED: 'Rejected',
};

export const FlowBox = ({ step }: FlowBoxProps) => {
  const navigate = useNavigate();

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <Box
      border={step.isCurrent ? '3px solid #1447E6' : '3px solid #E4E7EC'}
      borderRadius="2xl"
      px={6}
      py={4}
      minW="220px"
      maxW="250px"
      bg={step.isCurrent ? '#F0F7FF' : 'white'}
      cursor="pointer"
      onClick={() => navigate(`/workstation/${step.stationId}`)}
      _hover={{ borderColor: '#1447E6', transform: 'translateY(-2px)' }}
      transition="all 0.2s"
    >
      <Text
        fontSize="14px"
        fontWeight={600}
        mb={2}
        color={step.isCurrent ? '#1447E6' : '#111723'}
        pb={2}
        borderBottom="0.903px solid rgba(214, 234, 245, 0.50)"
      >
        {step.stationName}
        {step.isCurrent && (
          <Text as="span" ml={2} fontSize="12px" fontWeight={400} color="#1447E6">
            (Current)
          </Text>
        )}
      </Text>

      <Flex justifyContent="space-between">
        <Box>
          <Text fontSize="14px" color="#111723" mb={1}>
            Quantity
          </Text>
          <Text fontSize="14px" color="#111723" mb={1}>
            Arrived
          </Text>
          <Text fontSize="14px" color="#111723" mb={1}>
            Status
          </Text>
        </Box>
        <Box color="#4A5565" fontSize="14px" textAlign="right">
          <Text mb={1} fontWeight={500}>{step.quantity ?? 0}</Text>
          <Text mb={1}>{formatDate(step.arrivedAt)}</Text>
          <Text 
            mb={1} 
            color={statusColors[step.status || ''] || '#4A5565'}
            fontWeight={500}
          >
            {statusLabels[step.status || ''] || step.status || 'Started'}
          </Text>
        </Box>
      </Flex>

      {step.transferredBy && (
        <Box mt={3} pt={3} borderTop="1px solid #E5E5E5">
          <Text fontSize="12px" color="#4A5565" mb={1}>
            Transferred by
          </Text>
          <Text color="#111723" fontSize="14px" fontWeight={500}>
            {step.transferredBy}
          </Text>
        </Box>
      )}
    </Box>
  );
};
