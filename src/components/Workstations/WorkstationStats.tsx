import { Box, Flex, Text } from "@chakra-ui/react";

export const WorkstationStats = () => {
  return (
    <Box my={7} h="104px">
      <Flex justifyContent={"space-between"} gap={6} color="#223E58">
        <Box flex="1" border="1px solid #D2D9E4" p={4} borderRadius="8px">
          <Text>Completed Projects</Text>
          <Text fontSize="32px" fontWeight={600}>
            45
          </Text>
        </Box>
        <Box flex="1" border="1px solid #D2D9E4" p={4} borderRadius={"8px"}>
          <Text>Delivered Projects</Text>
          <Text fontSize="32px" fontWeight={600}>
            24
          </Text>
        </Box>
        <Box flex="1" border="1px solid #D2D9E4" p={4} borderRadius={"8px"}>
          <Text>Active Workstations</Text>
          <Text fontSize="32px" fontWeight={600}>
            8
          </Text>
        </Box>
      </Flex>
    </Box>
  );
};
