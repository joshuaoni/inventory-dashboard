import { useMemo } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { useProjectStore } from "../../../store/projectStore";
import { useWorkstationStore } from "../../../store/workstationStore";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { SearchIcon } from "../../ui/icons/SearchIcon";
import { StatCard } from "./StatCard";
import { WorkstationMobileCard } from "./WorkstationMobileCard";
import type { WorkstationListItem } from "../useWorkstationListScreen";
import tickIcon from "../../../assets/icons/tick.svg";
import tickDoubleIcon from "../../../assets/icons/tick-double.svg";
import workstationsIcon from "../../../assets/icons/workstations-icon.svg";

interface WorkstationsMobileViewProps {
  workstations: WorkstationListItem[];
  search: string;
  onSearchChange: (v: string) => void;
  isLoading?: boolean;
}

export function WorkstationsMobileView({
  workstations,
  search,
  onSearchChange,
  isLoading = false,
}: WorkstationsMobileViewProps) {
  const { projects } = useProjectStore();
  const { workstations: allWorkstations } = useWorkstationStore();

  const completedCount = useMemo(
    () => projects.filter((p) => p.status === "Completed").length,
    [projects],
  );
  const deliveredCount = useMemo(
    () => projects.filter((p) => p.status === "Delivered").length,
    [projects],
  );

  return (
    <Box bg="#F7F9FC" minH="100vh" px={4} pt={7} pb={8}>
      <Text
        fontSize="28px"
        fontWeight={600}
        color="#102A3C"
        letterSpacing="-0.56px"
        mb={5}>
        Workstations
      </Text>

      <Flex gap={3} mb={5}>
        <StatCard
          icon={tickIcon}
          label="Completed Projects"
          value={completedCount}
        />
        <StatCard
          icon={tickDoubleIcon}
          label="Delivered Projects"
          value={deliveredCount}
        />
        <StatCard
          icon={workstationsIcon}
          label="Active Workstations"
          value={allWorkstations.length}
        />
      </Flex>

      <Box mb={5}>
        <Meta4ERPInputField
          icon={SearchIcon}
          type="text"
          placeholder="Search workstations…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          width="100%"
        />
      </Box>

      {isLoading ? (
        <Box py={8} textAlign="center">
          <Text fontSize="14px" color="#8C9BB0">
            Loading workstations…
          </Text>
        </Box>
      ) : workstations.length === 0 ? (
        <Box py={8} textAlign="center">
          <Text fontSize="14px" color="#8C9BB0">
            No workstations found.
          </Text>
        </Box>
      ) : (
        workstations.map((ws) => (
          <WorkstationMobileCard key={ws.id} workstation={ws} />
        ))
      )}
    </Box>
  );
}
