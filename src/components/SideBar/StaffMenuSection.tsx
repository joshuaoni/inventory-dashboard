import { useParams } from "react-router-dom";
import { LinkBox } from "../RouterLinkChakra";
import { Box, Flex, Text } from "@chakra-ui/react";
import { NavItem } from "./NavItem";
import projectsIcon from "../../assets/icons/projects-icon.svg";

interface StaffMenuSectionProps {
  assignedWorkstations: { id: string; name: string }[];
  isTeamLead: boolean;
}

export function StaffMenuSection({ assignedWorkstations, isTeamLead }: StaffMenuSectionProps) {
  const params = useParams<{ workstationId?: string }>();
  const activeWorkstationId = params.workstationId ?? null;

  return (
    <Box>
      {assignedWorkstations.length > 0 && (
        <Box spaceY={3}>
          {assignedWorkstations.map((workstation) => {
            const isActive = activeWorkstationId === workstation.id;
            return (
              <LinkBox
                key={workstation.id}
                to={`/workstation/${workstation.id}`}
                cursor="pointer">
                <Flex
                  alignItems="center"
                  bg={isActive ? "#111723" : "white"}
                  py={2}
                  pr={2}
                  borderRadius={5}>
                  <Text
                    fontWeight={isActive ? 500 : 400}
                    color={isActive ? "#111723" : "#4A5565"}>
                    {workstation.name}
                  </Text>
                </Flex>
              </LinkBox>
            );
          })}
        </Box>
      )}
      {isTeamLead && (
        <NavItem label="Pending Requests" to="/pending-requests" icon={projectsIcon} />
      )}
    </Box>
  );
}
