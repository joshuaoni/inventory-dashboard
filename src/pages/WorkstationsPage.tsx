import { Box } from '@chakra-ui/react';
import { WorkstationListScreen } from '../components/WorkstationListScreen';

export const WorkstationsPage = () => {
  return (
    <Box p={5} bg="white" minH="100vh">
      <WorkstationListScreen />
    </Box>
  );
};
