import { Box, Text } from '@chakra-ui/react';
import type { Project } from '../../store/projectStore';

interface TransferredBoxProps {
  project: Project;
}

export const TransferredBox = ({ project }: TransferredBoxProps) => {
  return (
    <Box
      bg="#F8F8F8"
      border="1px solid #E5E5E5"
      borderRadius="xl"
      overflow="hidden"
      p={0}
      mb={4}
      boxShadow="md"
    >
      <Box p={4}>
        <Text fontSize="18px" fontWeight={400} color="#111723">
          {project.name}
        </Text>
      </Box>
      <Box bg="white" p={4} spaceY={3}>
        <Text fontSize="14px" color="#0F2A39">
          Transferred from this workstation
        </Text>
        <Text color="#808080" fontSize="14px">
          Project ID: {project.idTag}
        </Text>
        <Text color="#091A23" fontSize="14px">
          Quantity: {project.quantity}
        </Text>
        <Box
          color="#111723"
          bg="#C1F5F0"
          fontSize="14px"
          borderRadius="8px"
          w="fit-content"
          p={2}
        >
          Transferred
        </Box>
      </Box>
    </Box>
  );
};
