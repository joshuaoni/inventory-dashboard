import { Box, Text, Flex } from '@chakra-ui/react';

export const StaffNoWorkstation = () => {
  return (
    <Box
      bg="white"
      minH="100vh"
      display="flex"
      justifyContent="center"
      alignItems="center"
    >
      <Flex direction="column" alignItems="center" gap={4} textAlign="center">
        <Text fontSize="24px" fontWeight={500} color="#111723">
          No Workstation Assigned
        </Text>
        <Text color="#4A5565" fontSize="16px" maxW="400px">
          You haven't been assigned to any workstation yet. Please contact your
          administrator to get assigned to a workstation.
        </Text>
      </Flex>
    </Box>
  );
};
