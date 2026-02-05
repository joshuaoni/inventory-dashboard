import { Box, Text } from '@chakra-ui/react';
import { WorkstationsZigzagDemo } from '../components/Workstations/ZigzagDemo';

export const WorkstationsZigzagDemoPage = () => {
  return (
    <Box p={5} bg="white" minH="100vh">
      <Text fontSize="22px" fontWeight={600} color="#111723" mb={4}>
        Workstations Zigzag Demo
      </Text>
      <Text fontSize="14px" color="#4A5565" mb={6}>
        Hard-coded example layout showing the desired zigzag arrows between boxes.
      </Text>
      <WorkstationsZigzagDemo />
    </Box>
  );
};

