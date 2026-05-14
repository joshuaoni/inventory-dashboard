import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { useMemo } from "react";
import tickImage from "../../../assets/icons/tick.svg";
import tickDouble from "../../../assets/icons/tick-double.svg";
import workstationIcon from "../../../assets/icons/workstations-icon.svg";
import { useProjectStore } from "../../../store/projectStore";
import { useWorkstationStore } from "../../../store/workstationStore";
import { BreadCrumb } from "../../ui/Breadcrumb";

export function WorkstationStats() {
  const { projects } = useProjectStore();
  const { workstations } = useWorkstationStore();

  const completedCount = useMemo(
    () => projects.filter((p) => p.status === "Completed").length,
    [projects],
  );
  const deliveredCount = useMemo(
    () => projects.filter((p) => p.status === "Delivered").length,
    [projects],
  );

  return (
    <Box my={7}>
      <BreadCrumb segments={[{ label: "Workstations" }]} />
      <Flex justifyContent="space-between" gap={6} color="#223E58">
        <Box flex="1" border="1px solid #D2D9E4" p={4} borderRadius="8px">
          <Flex alignItems="center" gap={2}>
            <Box
              border="1px solid #D2D9E4"
              borderRadius="8px"
              w="32px"
              h="32px"
              mb={2}
              display="flex"
              alignItems="center"
              justifyContent="center">
              <Image src={tickImage} />
            </Box>
            <Text>Completed Projects</Text>
          </Flex>
          <Text fontSize="32px" fontWeight={600}>
            {completedCount}
          </Text>
        </Box>
        <Box flex="1" border="1px solid #D2D9E4" p={4} borderRadius="8px">
          <Flex alignItems="center" gap={2}>
            <Box
              border="1px solid #D2D9E4"
              borderRadius="8px"
              w="32px"
              h="32px"
              mb={2}
              display="flex"
              alignItems="center"
              justifyContent="center">
              <Image src={tickDouble} />
            </Box>
            <Text>Delivered Projects</Text>
          </Flex>
          <Text fontSize="32px" fontWeight={600}>
            {deliveredCount}
          </Text>
        </Box>
        <Box flex="1" border="1px solid #D2D9E4" p={4} borderRadius="8px">
          <Flex alignItems="center" gap={2}>
            <Box
              border="1px solid #D2D9E4"
              borderRadius="8px"
              w="32px"
              h="32px"
              mb={2}
              display="flex"
              alignItems="center"
              justifyContent="center">
              <Image h="14px" src={workstationIcon} />
            </Box>
            <Text>Active Workstations</Text>
          </Flex>
          <Text fontSize="32px" fontWeight={600}>
            {workstations.length}
          </Text>
        </Box>
      </Flex>
    </Box>
  );
}
