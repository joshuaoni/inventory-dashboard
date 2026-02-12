import { Box } from '@chakra-ui/react';
import { Personnels } from '../components/Personnels';

export const PersonnelsPage = () => {
  return (
    <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
      <Personnels />
    </Box>
  );
};
