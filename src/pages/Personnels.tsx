import { Box } from '@chakra-ui/react';
import { Personnels } from '../components/Personnels';

export const PersonnelsPage = () => {
  return (
    <Box p={5} bg="white" minH="100vh">
      <Personnels />
    </Box>
  );
};
