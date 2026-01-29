import { Box, Flex, Text } from '@chakra-ui/react';
import { useAuthStore } from '../store/authStore';
import { useParams } from 'react-router-dom';
import { useWorkstationStore } from '../store/workstationStore';

export const StaffNavbar = () => {
  const { currentUserProfile } = useAuthStore();
  const { workstationId } = useParams<{ workstationId: string }>();
  const { workstations } = useWorkstationStore();

  const workstation = workstations.find((ws) => ws.id === workstationId);

  const userName =
    currentUserProfile?.firstName && currentUserProfile?.lastName
      ? `${currentUserProfile.firstName} ${currentUserProfile.lastName}`
      : currentUserProfile?.email || 'User';

  return (
    <Box
      bg="white"
      borderBottom="1px solid #D1D5DC"
      px={6}
      py={4}
      w="100%"
    >
      <Flex justifyContent="space-between" alignItems="center">
        <Text fontSize="18px" fontWeight={500} color="#111723">
          {workstation?.name || 'Workstation'}
        </Text>
        <Text fontSize="14px" color="#4A5565">
          {userName}
        </Text>
      </Flex>
    </Box>
  );
};
