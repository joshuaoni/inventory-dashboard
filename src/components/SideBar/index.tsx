import { Box, Text, Image, Flex } from "@chakra-ui/react";
import { NavItem } from "./NavItem";
import { StaffMenuSection } from "./StaffMenuSection";
import { AdminMenuSection } from "./AdminMenuSection";
import { useAuthStore } from "../../store/authStore";
import personnelIcon from "../../assets/icons/personnel.svg";
import projectsIcon from "../../assets/icons/projects-icon.svg";
import cautionIcon from "../../assets/icons/alert-02.png";
import meta4Logo from "../../assets/meta4.png";

interface SideBarProps {
  isMobile?: boolean;
}

export const SideBar = ({ isMobile = false }: SideBarProps) => {
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);

  const isStaff = currentUserProfile?.role === "STAFF";
  const isAdmin = currentUserProfile?.role === "ADMIN";
  const isTeamLead = (currentUserProfile?.leadingStations?.length ?? 0) > 0;

  const assignedWorkstations = isStaff
    ? (currentUserProfile?.stations ?? []).map((s) => ({ id: s.id, name: s.name }))
    : [];

  return (
    <Box
      position={isMobile ? "relative" : "fixed"}
      top={isMobile ? undefined : 0}
      left={isMobile ? undefined : 0}
      h="100vh"
      w="280px"
      bg="white"
      px={3}
      color="#111723"
      borderRight="1px solid #D1D5DC"
      display="flex"
      flexDirection="column">
      <Box
        px={2}
        py={5}
        flex={1}
        display="flex"
        flexDirection="column"
        overflow="hidden">
        <Flex borderBottom="1px solid #D1D5DC" pb={2}>
          <Image src={meta4Logo} alt="Meta4 Logo" h="24px" objectFit="contain" />
        </Flex>

        <Box mt={8}>
          <Text
            fontSize="14px"
            color="#8C9BB0"
            fontWeight={600}
            mb="8px"
            textTransform="uppercase"
            letterSpacing="0.06em">
            General
          </Text>
          <Box spaceY={3} pl={3} fontWeight={500} flex={1} overflow="auto">
            {isStaff ? (
              <NavItem label="Support Desk" to="/support-desk" icon={cautionIcon} />
            ) : (
              <AdminMenuSection isAdmin={isAdmin} />
            )}
          </Box>
        </Box>

        {isStaff && assignedWorkstations.length > 0 && (
          <Box mt={8}>
            <Text
              fontSize="14px"
              color="#8C9BB0"
              fontWeight={600}
              mb="8px"
              textTransform="uppercase"
              letterSpacing="0.06em">
              Workstation
            </Text>
            <Box spaceY={3} pl={3} fontWeight={500} flex={1} overflow="auto">
              <StaffMenuSection
                assignedWorkstations={assignedWorkstations}
                isTeamLead={isTeamLead}
              />
            </Box>
          </Box>
        )}

        {isAdmin && (
          <Box mt={8}>
            <Text
              fontSize="14px"
              color="#8C9BB0"
              fontWeight={600}
              mb="8px"
              textTransform="uppercase"
              letterSpacing="0.06em">
              Management
            </Text>
            <Box spaceY={3} pl={3} fontWeight={500} flex={1} overflow="auto">
              <NavItem label="Personnel Overview" to="/personnels" icon={personnelIcon} />
              <NavItem label="Activity Logs" to="/activity-logs" icon={projectsIcon} />
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};
