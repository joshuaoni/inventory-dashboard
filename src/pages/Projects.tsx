import { Box } from '@chakra-ui/react';
import { ProjectScreen } from '../components/ProjectScreen';

export const Projects = () => {
  return (
    <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
      <ProjectScreen />
    </Box>
  );
};
