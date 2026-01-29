import { Box, Text, Flex, Spinner } from '@chakra-ui/react';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen = ({ message = 'Loading...' }: LoadingScreenProps) => {
  return (
    <Box
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      minH="100vh"
      bg="white"
    >
      <Spinner
        thickness="4px"
        speed="0.65s"
        emptyColor="gray.200"
        color="#111723"
        size="xl"
        mb={4}
      />
      <Text color="#4A5565" fontSize="16px">
        {message}
      </Text>
    </Box>
  );
};
