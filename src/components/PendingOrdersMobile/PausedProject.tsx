import { Box, Text, Flex, Button } from '@chakra-ui/react';

interface PausedProjectProps {
  projectName: string;
  requestedBy: string;
  requestedAt: string;
  isApproving: boolean;
  isRejecting: boolean;
  onApprove: () => void;
  onReject: () => void;
  reason: string;
}

export const PausedProject = ({
  projectName,
  requestedBy,
  requestedAt,
  reason,
  isApproving,
  isRejecting,
  onApprove,
  onReject,
}: PausedProjectProps) => {
  return (
    <Box>
      <Box
        bg="#F8F8F8"
        border="1px solid #E5E5E5"
        borderRadius="xl"
        p={4}
        mb={4}
        boxShadow="md"
      >
        <Text fontSize="18px" fontWeight={400} color="#111723" mb={2}>
          {projectName}
        </Text>
        <Text fontSize="14px" color="#4A5565">
          Requested by: {requestedBy}
        </Text>
        <Text fontSize="14px" color="#4A5565">
          Date: {requestedAt}
        </Text>
        <Text fontSize="14px" color="#4A5565" mt={1}>
          Reason: {reason}
        </Text>

        <Flex gap={5} mt={4}>
          <Button
            w="50%"
            px={5}
            py={3}
            bg="#111723"
            color="white"
            borderRadius="8px"
            disabled={isRejecting}
            onClick={onApprove}
            _hover={{ bg: '#2d3748' }}
            loading={isApproving}
          >
            <Text fontSize="14px" textAlign="center">
              Approve pause
            </Text>
          </Button>

          <Button
            w="50%"
            px={5}
            py={3}
            bg="white"
            color="#111723"
            border="1px solid #111723"
            borderRadius="8px"
            disabled={isApproving}
            onClick={onReject}
            _hover={{ bg: 'gray.50' }}
            loading={isRejecting}
          >
            <Text fontSize="14px" textAlign="center">
              Reject pause
            </Text>
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
