import { Box, Text, Spinner } from '@chakra-ui/react';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen = ({
  message = 'Loading...',
}: LoadingScreenProps) => {
  return (
    <Box
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      minH="100vh"
      bg="white"
    >
      <Box mb={4}>
        <Spinner color="#111723" size="xl" />
      </Box>
      <Text color="#4A5565" fontSize="16px">
        {message}
      </Text>
    </Box>
  );
};
