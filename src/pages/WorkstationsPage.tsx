import { Box } from '@chakra-ui/react';
import { WorkstationListScreen } from '../components/WorkstationListScreen';

export const WorkstationsPage = () => {
  return (
    <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
      <WorkstationListScreen />
    </Box>
  );
};
