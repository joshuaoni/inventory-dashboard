import { Box, Flex } from "@chakra-ui/react";
import { NavItem } from "./NavItem";
import projectsIcon from "../../assets/icons/projects-icon.svg";
import workstationIcon from "../../assets/icons/workstations-icon.svg";

interface StaffMenuSectionProps {
  assignedWorkstations: { id: string; name: string }[];
  isTeamLead: boolean;
}

export function StaffMenuSection({
  assignedWorkstations,
  isTeamLead,
}: StaffMenuSectionProps) {
  return (
    <Box>
      <Flex direction="column" gap={2} mb={6}>
        {assignedWorkstations.map((station) => (
          <NavItem
            key={station.id}
            label={station.name}
            to={`/workstation/${station.id}`}
            icon={workstationIcon}
          />
        ))}
      </Flex>

      {isTeamLead && (
        <Box>
          <NavItem
            label="Pending Requests"
            to="/pending-requests"
            icon={projectsIcon}
          />
        </Box>
      )}
    </Box>
  );
}
