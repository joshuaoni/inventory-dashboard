import { Box, Flex, Text } from '@chakra-ui/react';
import { useAuthStore } from '../store/authStore';

export const Navbar = () => {
  const { currentUserProfile } = useAuthStore();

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
          ERP Management System
        </Text>
        <Text fontSize="14px" color="#4A5565">
          {userName}
        </Text>
      </Flex>
    </Box>
  );
};
