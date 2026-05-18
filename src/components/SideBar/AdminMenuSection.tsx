import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { LinkBox } from "../RouterLinkChakra";
import { Box, Flex, Text } from "@chakra-ui/react";
import { NavItem } from "./NavItem";
import projectsIcon from "../../assets/icons/projects-icon.svg";
import workstationIcon from "../../assets/icons/workstations-icon.svg";
import dashboardIcon from "../../assets/icons/dashboard-icon.svg";
import cautionIcon from "../../assets/icons/alert-02.png";
import { useRecentItemsStore } from "../../store/recentItemsStore";

interface AdminMenuSectionProps {
  isAdmin: boolean;
}

export function AdminMenuSection({ isAdmin }: AdminMenuSectionProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { recentWorkstations, recentProjects } = useRecentItemsStore();

  const workstationMatch = location.pathname.match(/^\/workstation\/([^/]+)/);
  const activeWorkstationId = workstationMatch ? workstationMatch[1] : null;

  const projectMatch = location.pathname.match(/^\/projects\/([^/]+)/);
  const activeProjectId = projectMatch ? projectMatch[1] : null;

  const [isWorkstationsOpen, setIsWorkstationsOpen] = useState(true);
  const [isProjectsOpen, setIsProjectsOpen] = useState(true);

  const handleWorkstationsToggle = () => {
    const next = !isWorkstationsOpen;
    setIsWorkstationsOpen(next);
    if (next && location.pathname !== "/workstations") navigate("/workstations");
  };

  const handleProjectsToggle = () => {
    const next = !isProjectsOpen;
    setIsProjectsOpen(next);
    if (next && location.pathname !== "/projects") navigate("/projects");
  };

  return (
    <>
      {isAdmin && (
        <NavItem label="Dashboard" to="/dashboard" icon={dashboardIcon} />
      )}

      <NavItem
        label="Workstations"
        to="/workstations"
        icon={workstationIcon}
        dropdown
        dropdownFunc={handleWorkstationsToggle}
        isDropdownOpen={!!(isWorkstationsOpen || activeWorkstationId)}
      />
      {(isWorkstationsOpen || activeWorkstationId) && (
        <Box spaceY={3} mt={4}>
          {recentWorkstations.map((workstation) => {
            const isActive = activeWorkstationId === workstation.id;
            const wsTo = isActive ? "/workstations" : `/workstation/${workstation.id}`;
            return (
              <LinkBox key={workstation.id} to={wsTo} cursor="pointer">
                <Flex
                  justifyContent="space-between"
                  alignItems="center"
                  bg={isActive ? "#111723" : "white"}
                  py={2}
                  pr={2}
                  borderRadius={5}>
                  <Text
                    fontWeight={isActive ? 500 : 400}
                    color={isActive ? "#111723" : "#4A5565"}
                    pl={9}>
                    {workstation.name}
                  </Text>
                </Flex>
              </LinkBox>
            );
          })}
        </Box>
      )}

      <NavItem
        label="All Projects"
        to="/projects"
        icon={projectsIcon}
        dropdown
        dropdownFunc={handleProjectsToggle}
        isDropdownOpen={!!(isProjectsOpen || activeProjectId)}
        type="all_projects"
        onLinkClick={() => handleProjectsToggle()}
      />
      {(isProjectsOpen || activeProjectId) && (
        <Box spaceY={3} mt={4}>
          {recentProjects.map((project) => {
            const isActive = activeProjectId === project.id;
            const projectTo = isActive ? "/projects" : `/projects/${project.id}`;
            return (
              <LinkBox key={project.id} to={projectTo} cursor="pointer">
                <Flex
                  justifyContent="space-between"
                  alignItems="center"
                  bg={isActive ? "#111723" : "white"}
                  py={2}
                  pr={2}
                  borderRadius={5}>
                  <Text
                    fontWeight={isActive ? 500 : 400}
                    color={isActive ? "#111723" : "#4A5565"}
                    pl={9}>
                    {project.name}
                  </Text>
                </Flex>
              </LinkBox>
            );
          })}
        </Box>
      )}

      <NavItem label="Pending Requests" to="/pending-requests" icon={projectsIcon} />
      <NavItem label="Support Desk" to="/support-desk" icon={cautionIcon} />
    </>
  );
}
