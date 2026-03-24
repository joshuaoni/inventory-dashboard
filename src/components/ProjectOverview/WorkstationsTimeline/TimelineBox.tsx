import { Box, Text } from '@chakra-ui/react';

export interface TimelineBoxProps {
  workstationName: string;
  timeline: string;
  assignedTo: string;
}

export const TimelineBox = ({
  workstationName,
  timeline,
  assignedTo,
}: TimelineBoxProps) => {
  return (
    <Box
      minW={0}
      maxW="100%"
      w="100%"
      bg="white"
      borderRadius="8px"
      p={{ base: 4, md: 6 }}
      boxShadow="md"
      mb={{ base: 0, sm: 4 }}
    >
      <Text color="#111723" fontWeight={500} wordBreak="break-word">
        {workstationName}
      </Text>

      <Box mt={3}>
        <Text color="#4A5565" fontSize="14px">
          Timeline:
        </Text>
        <Text color="#111723" wordBreak="break-word">
          {timeline}
        </Text>
      </Box>

      <Box mt={3}>
        <Text color="#4A5565" fontSize="14px">
          Assigned To:
        </Text>
        <Text color="#111723" wordBreak="break-word">
          {assignedTo}
        </Text>
      </Box>
    </Box>
  );
};
