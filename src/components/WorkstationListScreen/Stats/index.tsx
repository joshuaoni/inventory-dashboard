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

  const stats = [
    { icon: tickImage, label: "Completed Projects", value: completedCount },
    { icon: tickDouble, label: "Delivered Projects", value: deliveredCount },
    {
      icon: workstationIcon,
      label: "Active Workstations",
      value: workstations.length,
    },
  ];

  return (
    <Box my={7}>
      <Text my={4} fontSize="28px" color="#102A3C" fontWeight={600}>
        Workstations
      </Text>
      <Box display={{ base: "none", md: "block" }}>
        <BreadCrumb segments={[{ label: "Workstations" }]} />
      </Box>
      <Flex
        justifyContent="space-between"
        gap={{ base: 2, md: 6 }}
        color="#223E58">
        {stats.map(({ icon, label, value }) => (
          <Box
            key={label}
            flex="1"
            border="1px solid #D2D9E4"
            p={{ base: 2, md: 4 }}
            borderRadius="8px">
            <Flex
              alignItems={{ base: "flex-start", md: "center" }}
              gap={2}
              flexDirection={{ base: "column", md: "row" }}>
              <Box
                border="1px solid #D2D9E4"
                borderRadius="8px"
                w="32px"
                h="32px"
                mb={2}
                display="flex"
                alignItems="center"
                justifyContent="center">
                <Image src={icon} h="14px" />
              </Box>
              <Text fontSize={{ base: "12px", md: "16px" }}>{label}</Text>
            </Flex>
            <Text fontSize={{ base: "28px", md: "32px" }} fontWeight={600}>
              {value}
            </Text>
          </Box>
        ))}
      </Flex>
    </Box>
  );
}
