import { Box, Skeleton } from '@chakra-ui/react';

export function WorkstationCardSkeleton() {
  return (
    <Box
      border="1px solid #E4E7EC"
      borderRadius="xl"
      bg="white"
      px={5}
      py={4}
      w="100%"
      h="100%"
      display="flex"
      flexDirection="column"
      gap={3}>
      <Skeleton height="16px" width="60%" borderRadius="6px" mb={1} />
      <Box>
        <Skeleton height="14px" width="80%" borderRadius="4px" mb={2} />
        <Skeleton height="14px" width="70%" borderRadius="4px" mb={2} />
      </Box>
      <Box mt="auto" pt={3} borderTop="1px solid #E5E5E5">
        <Skeleton height="14px" width="40%" borderRadius="4px" mb={2} />
        <Skeleton height="14px" width="55%" borderRadius="4px" />
      </Box>
    </Box>
  );
}
