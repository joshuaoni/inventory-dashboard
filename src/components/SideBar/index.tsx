import { useNavigate, useParams, useLocation } from "react-router-dom";
import { LinkBox, LinkFlex } from "../RouterLinkChakra";
import { useState, type MouseEvent } from "react";
import { Box, Text, Image, Flex } from "@chakra-ui/react";
// import meta4logo from '../../assets/4-logo.png';
import personnelIcon from "../../assets/icons/personnel.svg";
import { LogOut } from "lucide-react";
import plusIcon from "../../assets/icons/plus.svg";
import minusIcon from "../../assets/icons/minus.svg";
import dashboardIcon from "../../assets/icons/dashboard-icon.svg";
import projectsIcon from "../../assets/icons/projects-icon.svg";
import workstationIcon from "../../assets/icons/workstations-icon.svg";
// import pendingApprovalsIcon from "../../assets/icons/pending-approval.svg";
import { useRecentItemsStore } from "../../store/recentItemsStore";
import { useAuthStore } from "../../store/authStore";
import meta4Logo from "../../assets/meta4.png";

/** Plain left-click only: keep SPA toggle/expand; modifier/middle-click uses real navigation. */
function sameTabOnly(e: MouseEvent<Element>, action: () => void) {
  if (e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  action();
}

interface SideBarProps {
  /** When true, rendered inside a mobile drawer overlay instead of fixed desktop rail. */
  isMobile?: boolean;
}

interface NavItemProps {
  icon: string;
  label: string;
  to: string;
  type?: string;
  dropdown?: boolean;
  dropdownFunc?: () => void;
}

export const SideBar = ({ isMobile = false }: SideBarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ projectId?: string; workstationId?: string }>();
  const { recentWorkstations, recentProjects } = useRecentItemsStore();
  const { currentUserProfile, logout } = useAuthStore();

  // Check roles and team-lead (STAFF with leadingStations from backend)
  const isStaff = currentUserProfile?.role === "STAFF";
  const isAdmin = currentUserProfile?.role === "ADMIN";
  const isTeamLead = (currentUserProfile?.leadingStations?.length ?? 0) > 0;

  // Get assigned workstations for staff
  const assignedWorkstations = isStaff
    ? (currentUserProfile?.stations || []).map((station) => ({
        id: station.id,
        name: station.name,
      }))
    : [];

  // Derive active project and workstation from route params
  const activeProjectId = params.projectId || null;
  const activeWorkstationId = params.workstationId || null;

  // Local submenu open/closed state (plus/minus toggles)
  const [isWorkstationsOpen, setIsWorkstationsOpen] = useState(true);
  const [isProjectsOpen, setIsProjectsOpen] = useState(true);

  const handleWorkstationsToggle = () => {
    if (isStaff) return;
    const next = !isWorkstationsOpen;
    setIsWorkstationsOpen(next);
    // When expanding, take admin/manager to the workstations overview
    if (next && location.pathname !== "/workstations") {
      navigate("/workstations");
    }
  };

  const handleProjectsToggle = () => {
    const next = !isProjectsOpen;
    setIsProjectsOpen(next);
    // When expanding, take the user to the projects overview.
    if (next && location.pathname !== "/projects") {
      navigate("/projects");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
    navigate("/login");
  };

  const NavItem = ({
    icon,
    label,
    to,
    dropdown,
    dropdownFunc,
    type,
  }: NavItemProps) => {
    const location = useLocation();
    const isActive = location.pathname.startsWith(to);
    const isWorkstationType = type === "workstations";

    const isDropdownOpen = isWorkstationType
      ? isWorkstationsOpen || activeWorkstationId
      : isProjectsOpen || activeProjectId;

    const dropdownIcon = isDropdownOpen ? minusIcon : plusIcon;
    const dropdownAlt = isDropdownOpen ? "Collapse" : "Expand";
    const dropdownOpacity = isDropdownOpen ? 1 : 0.6;
    return (
      <Box>
        <LinkFlex
          to={to}
          gap={2}
          alignItems="center"
          cursor="pointer"
          _hover={{ opacity: 0.7 }}
          bg={isActive ? "#111723" : undefined}
          onClick={(e) => {
            if (type === "all_projects") {
              sameTabOnly(e, handleProjectsToggle);
            }
          }}
          py={2}
          px={2}
          borderRadius={5}
        >
          <Image
            src={icon}
            alt={label}
            filter={isActive ? "brightness(0) invert(1)" : "none"}
          />
          <Text color={isActive ? "#fff" : "#4A5565"}>{label}</Text>
          {dropdown && (
            <Image
              src={dropdownIcon}
              alt={dropdownAlt}
              opacity={dropdownOpacity}
              filter={isActive ? "brightness(0) invert(1)" : "none"}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                dropdownFunc?.();
              }}
              cursor="pointer"
            />
          )}
        </LinkFlex>
      </Box>
    );
  };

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
      flexDirection="column"
    >
      <Box
        px={2}
        py={5}
        flex={1}
        display="flex"
        flexDirection="column"
        overflow="hidden"
      >
        {/* Logo / title */}
        <Flex borderBottom="1px solid #D1D5DC" pb={2}>
          <Image
            src={meta4Logo}
            alt="Meta4 Logo"
            h="24px"
            objectFit="contain"
          />
        </Flex>
        {/* <Text mb={5} fontSize="22px" fontWeight={500}>
          ERP Management System
        </Text> */}

        {/* Menus (scrollable if long) */}
        <Box mt={8}>
          <Text
            fontSize="14px"
            color="#8C9BB0"
            fontWeight={600}
            mb="8px"
            textTransform="uppercase"
            letterSpacing="0.06em"
          >
            General
          </Text>
          <Box spaceY={3} pl={3} fontWeight={500} flex={1} overflow="auto">
            {isStaff ? (
              // Staff view: assigned workstations + Pending transfers only for team leads
              <Box>
                {assignedWorkstations.length > 0 ? (
                  <Box spaceY={3}>
                    {assignedWorkstations.map((workstation) => {
                      const isActive = activeWorkstationId === workstation.id;
                      return (
                        <LinkBox
                          key={workstation.id}
                          to={`/workstation/${workstation.id}`}
                          cursor="pointer"
                        >
                          <Flex
                            alignItems="center"
                            bg={isActive ? "#111723" : "white"}
                            py={2}
                            pr={2}
                            borderRadius={5}
                          >
                            <Text
                              fontWeight={isActive ? 500 : 400}
                              color={isActive ? "#111723" : "#4A5565"}
                            >
                              {workstation.name}
                            </Text>
                          </Flex>
                        </LinkBox>
                      );
                    })}
                  </Box>
                ) : null}

                {isTeamLead && (
                  <NavItem
                    label="Pending requests"
                    to="/pending-requests"
                    icon={projectsIcon}
                  />
                )}
              </Box>
            ) : (
              // Admin/Manager view: Workstations and All projects as expandable submenus
              <>
                {/* Dashboard (ADMIN only) */}
                {isAdmin && (
                  <NavItem
                    label="Dashboard"
                    to="/dashboard"
                    icon={dashboardIcon}
                  />
                )}

                {/* Workstations - expandable with workstation subitems */}
                <NavItem
                  label="Workstations"
                  to="/workstations"
                  icon={workstationIcon}
                  dropdown={true}
                  dropdownFunc={handleWorkstationsToggle}
                />
                <Box>
                  {(isWorkstationsOpen || activeWorkstationId) && (
                    <Box spaceY={3} mt={4}>
                      {recentWorkstations.map((workstation) => {
                        const isActive = activeWorkstationId === workstation.id;
                        const wsTo = isActive
                          ? "/workstations"
                          : `/workstation/${workstation.id}`;
                        return (
                          <LinkBox
                            key={workstation.id}
                            to={wsTo}
                            cursor="pointer"
                          >
                            <Flex
                              justifyContent="space-between"
                              alignItems="center"
                              bg={isActive ? "#111723" : "white"}
                              py={2}
                              pr={2}
                              borderRadius={5}
                            >
                              <Text
                                fontWeight={isActive ? 500 : 400}
                                color={isActive ? "#111723" : "#4A5565"}
                                pl={9}
                              >
                                {workstation.name}
                              </Text>
                            </Flex>
                          </LinkBox>
                        );
                      })}
                    </Box>
                  )}
                </Box>

                {/* All projects - expandable with project subitems */}
                <NavItem
                  label="All projects"
                  to="/projects"
                  icon={projectsIcon}
                  dropdown={true}
                  dropdownFunc={handleProjectsToggle}
                  type="all_projects"
                />
                <Box>
                  {(isProjectsOpen || activeProjectId) && (
                    <Box spaceY={3} mt={4}>
                      {recentProjects.map((project) => {
                        const isActive = activeProjectId === project.id;
                        const projectTo = isActive
                          ? "/projects"
                          : `/projects/${project.id}`;
                        return (
                          <LinkBox
                            key={project.id}
                            to={projectTo}
                            cursor="pointer"
                          >
                            <Flex
                              justifyContent="space-between"
                              alignItems="center"
                              bg={isActive ? "#111723" : "white"}
                              py={2}
                              pr={2}
                              borderRadius={5}
                            >
                              <Text
                                fontWeight={isActive ? 500 : 400}
                                color={isActive ? "#111723" : "#4A5565"}
                                pl={9}
                              >
                                {project.name}
                              </Text>
                            </Flex>
                          </LinkBox>
                        );
                      })}
                    </Box>
                  )}
                </Box>

                {/* Pending requests for admins/managers */}

                <NavItem
                  label="Pending requests"
                  to="/pending-requests"
                  icon={projectsIcon}
                />
              </>
            )}
          </Box>
        </Box>
        {/* Personnel & Activity Logs (ADMIN only) */}
        {isAdmin && (
          <Box mt={8}>
            <Text
              fontSize="14px"
              color="#8C9BB0"
              fontWeight={600}
              mb="8px"
              textTransform="uppercase"
              letterSpacing="0.06em"
            >
              Management
            </Text>
            <Box spaceY={3} pl={3} fontWeight={500} flex={1} overflow="auto">
              <>
                <>
                  <NavItem
                    label="Personnel"
                    to="/personnels"
                    icon={personnelIcon}
                  />
                  <NavItem
                    label="Activity logs"
                    to="/activity-logs"
                    icon={projectsIcon}
                  />
                </>
              </>
            </Box>
          </Box>
        )}

        {/* Logout pinned at bottom */}
          <Box
            as="button"
            w="100%"
            px={4}
            py={3}
            position="fixed" bottom={10} width="full"
            display="flex"
            alignItems="center"
            gap={3}
            cursor="pointer"
            _hover={{ bg: "#FFF5F5" }}
            onClick={handleLogout}
          >
            <LogOut size={16} color="#E53E3E" />
            <Text fontSize="14px" color="#E53E3E" fontWeight={500}>
              Logout
            </Text>
          </Box>
      </Box>
    </Box>
  );
};
