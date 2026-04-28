import { Box, Text, Flex } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { routerLinkBlockStyle } from "../RouterLinkChakra";
import type { WorkstationData } from "../../store/workstationStore";
import radialIcon from "../../assets/icons/radial.svg";
import chartIcon from "../../assets/icons/chart.svg";
import checkIcon from "../../assets/icons/tick.svg";

interface WorkstationProps {
  workstation: WorkstationData;
}

export const Workstation = ({ workstation }: WorkstationProps) => {
  const name = workstation.name?.trim().toLowerCase();
  const isOmole = name === "omole-finished-store";
  const isFulfillment = name === "fulfillment";

  let statRows: { icon?: string; label: string; value: number }[];
  if (isOmole) {
    statRows = [{ label: "In Progress", value: workstation.completed ?? 0 }];
  } else if (isFulfillment) {
    statRows = [
      { label: "Pending Delivery", value: workstation.inProgress ?? 0 },
      { label: "Delivered", value: workstation.completed ?? 0 },
    ];
  } else {
    statRows = [
      {
        icon: chartIcon,
        label: "Incoming Job Orders",
        value: workstation.incoming ?? 0,
      },
      {
        icon: radialIcon,
        label: "Active Job Orders",
        value: workstation.inProgress ?? 0,
      },
      {
        icon: checkIcon,
        label: "Completed Job Orders",
        value: workstation.completed ?? 0,
      },
    ];
  }

  return (
    <Link
      to={`/workstation/${workstation.id}`}
      style={{ ...routerLinkBlockStyle, height: "100%" }}>
      <Box
        border="1px solid #D2D9E4"
        borderRadius="xl"
        overflow="hidden"
        bg="white"
        w="100%"
        minW={0}
        h="100%"
        cursor="pointer"
        display="flex"
        flexDirection="column"
        _hover={{
          borderColor: "#1447E6",
          boxShadow: "md",
          transform: "translateY(-2px)",
        }}
        transition="all 0.2s">
        <Box bg="#F7F9FC" px={4} py={3}>
          <Flex alignItems="center" gap={2} mb={2}>
            <Text
              fontSize="16px"
              fontWeight={600}
              color="#223E58"
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap">
              {workstation.name}
            </Text>
            <Box
              as="span"
              px={2}
              py={0.5}
              fontWeight={600}
              borderRadius="full"
              bg="#084278"
              fontSize="10px"
              color="white">
              PRD
            </Box>
          </Flex>
        </Box>
        <Box px={4} pt={2} pb={4}>
          <Box mb={2}>
            {statRows.map((r, i) => (
              <Flex
                key={r.label}
                justifyContent="space-between"
                alignItems="center"
                borderBottom={
                  i < statRows.length - 1 ? "1px solid #E7EBF0" : "none"
                }
                py={3}>
                <Flex alignItems="center" gap={2}>
                  {r.icon && (
                    <Box w="16px" h="16px">
                      <img src={r.icon} alt="" width="16" height="16" />
                    </Box>
                  )}
                  <Text fontSize="14px" color="#111723">
                    {r.label}
                  </Text>
                </Flex>
                <Text fontSize="14px" color="#4A5565">
                  {r.value}
                </Text>
              </Flex>
            ))}
          </Box>

          <Box mt={3} px={2} py={3} bg="#F7F9FC" borderRadius={"6px"}>
            <Text fontSize="14px" color="#5E7490" mb={1}>
              <Box as="span" color="#244455" fontSize={"12px"}>
                Team Lead:
              </Box>{" "}
              {workstation.teamLeadName || "—"}
            </Text>
          </Box>
        </Box>
      </Box>
    </Link>
  );
};
