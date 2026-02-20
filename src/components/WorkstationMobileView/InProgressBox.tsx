import { Box, Button, Text } from '@chakra-ui/react';
import type { Project } from '../../store/projectStore';
import { useProjectStore } from '../../store';

interface InProgressBoxProps {
  project: Project;
}

export const InProgressBox = ({ project }: InProgressBoxProps) => {
  const { setProjectForTransfer, openTransferOrder } = useProjectStore();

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
          In progress at this workstation
        </Text>
        <Text color="#808080" fontSize="14px">
          Project ID: {project.idTag}
        </Text>
        <Text color="#091A23" fontSize="14px">
          Quantity: {project.quantity}
        </Text>
        <Button
          w="100%"
          bg="#111723"
          borderRadius="8px"
          onClick={() => {
            setProjectForTransfer(project);
            openTransferOrder();
          }}
        >
          Transfer
        </Button>
      </Box>
    </Box>
  );
};

