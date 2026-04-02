import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { useState, type MouseEvent } from 'react';
import { Box, Text, Image, Flex } from '@chakra-ui/react';
// import meta4logo from '../../assets/4-logo.png';
import personnelIcon from '../../assets/icons/personnel.svg';
import logoutIcon from '../../assets/icons/logout.svg';
import plusIcon from '../../assets/icons/plus.svg';
import minusIcon from '../../assets/icons/minus.svg';
import workStationIcon from '../../assets/icons/workspaces.svg';
import projectsIcon from '../../assets/icons/projects.svg';
import { useRecentItemsStore } from '../../store/recentItemsStore';
import { useAuthStore } from '../../store/authStore';

/** Plain left-click only: keep SPA toggle/expand; modifier/middle-click uses real navigation. */
function sameTabOnly(
  e: MouseEvent<HTMLAnchorElement>,
  action: () => void
) {
  if (e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  action();
}

interface SideBarProps {
  /** When true, rendered inside a mobile drawer overlay instead of fixed desktop rail. */
  isMobile?: boolean;
}

export const SideBar = ({ isMobile = false }: SideBarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ projectId?: string; workstationId?: string }>();
  const { recentWorkstations, recentProjects } = useRecentItemsStore();
  const { currentUserProfile, logout } = useAuthStore();

  // Check roles and team-lead (STAFF with leadingStations from backend)
  const isStaff = currentUserProfile?.role === 'STAFF';
  const isAdmin = currentUserProfile?.role === 'ADMIN';
  const isTeamLead = (currentUserProfile?.leadingStations?.length ?? 0) > 0;

  // Get assigned workstations for staff
  const assignedWorkstations = isStaff
    ? (currentUserProfile?.stations || []).map((station) => ({
        id: station._id,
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
    if (next && location.pathname !== '/workstations') {
      navigate('/workstations');
    }
  };

  const handleProjectsToggle = () => {
    const next = !isProjectsOpen;
    setIsProjectsOpen(next);
    // When expanding, take the user to the projects overview.
    if (next && location.pathname !== '/projects') {
      navigate('/projects');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    navigate('/login');
  };

  return (
    <Box
      position={isMobile ? 'relative' : 'fixed'}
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
        p={5}
        flex={1}
        display="flex"
        flexDirection="column"
        overflow="hidden"
      >
        {/* Logo / title */}
        <Text mb={5} fontSize="22px" fontWeight={500}>
          ERP Management System
        </Text>

        {/* Menus (scrollable if long) */}
        <Box mt={1} spaceY={7} fontWeight={500} flex={1} overflow="auto">
          {isStaff ? (
            // Staff view: assigned workstations + Pending transfers only for team leads
            <Box>
              {assignedWorkstations.length > 0 ? (
                <Box spaceY={3}>
                  {assignedWorkstations.map((workstation) => {
                    const isActive = activeWorkstationId === workstation.id;
                    return (
                      <Box
                        key={workstation.id}
                        as={Link}
                        to={`/workstation/${workstation.id}`}
                        display="block"
                        textDecoration="none"
                        color="inherit"
                        cursor="pointer"
                      >
                        <Flex
                          alignItems="center"
                          bg={isActive ? '#F5F5F5' : 'white'}
                          py={2}
                          pr={2}
                          borderRadius={5}
                        >
                          <Text
                            fontWeight={isActive ? 500 : 400}
                            color={isActive ? '#111723' : '#4A5565'}
                          >
                            {workstation.name}
                          </Text>
                        </Flex>
                      </Box>
                    );
                  })}
                </Box>
              ) : null}

              {isTeamLead && (
                <Box mt={6}>
                  <Flex
                    as={Link}
                    to="/pending-requests"
                    gap={3}
                    alignItems="center"
                    cursor="pointer"
                    textDecoration="none"
                    color="inherit"
                    _hover={{ opacity: 0.7 }}
                    bg={
                      location.pathname === '/pending-requests'
                        ? '#F5F5F5'
                        : undefined
                    }
                    py={2}
                    px={2}
                    borderRadius={5}
                  >
                    <Image src={projectsIcon} alt="Pending requests" />
                    <Text
                      fontWeight={
                        location.pathname === '/pending-requests' ? 600 : 500
                      }
                      color={
                        location.pathname === '/pending-requests'
                          ? '#111723'
                          : '#4A5565'
                      }
                    >
                      Pending requests
                    </Text>
                  </Flex>
                </Box>
              )}
            </Box>
          ) : (
            // Admin/Manager view: Workstations and All projects as expandable submenus
            <>
              {/* Dashboard (ADMIN only) */}
              {isAdmin && (
                <Box mb={5}>
                  <Flex
                    as={Link}
                    to="/dashboard"
                    gap={3}
                    alignItems="center"
                    cursor="pointer"
                    textDecoration="none"
                    color="inherit"
                    _hover={{ opacity: 0.7 }}
                    bg={
                      location.pathname === '/dashboard' ? '#F5F5F5' : undefined
                    }
                    py={2}
                    px={2}
                    borderRadius={5}
                  >
                    <Image src={projectsIcon} alt="Dashboard" />
                    <Text
                      fontWeight={
                        location.pathname === '/dashboard' ? 600 : 500
                      }
                      color={
                        location.pathname === '/dashboard'
                          ? '#111723'
                          : '#4A5565'
                      }
                    >
                      Dashboard
                    </Text>
                  </Flex>
                </Box>
              )}

              {/* Workstations - expandable with workstation subitems */}
              <Box>
                <Flex
                  as={Link}
                  to="/workstations"
                  gap={3}
                  alignItems="center"
                  cursor="pointer"
                  textDecoration="none"
                  color="inherit"
                  onClick={(e) => sameTabOnly(e, handleWorkstationsToggle)}
                  _hover={{ opacity: 0.7 }}
                >
                  <Image src={workStationIcon} alt="Workstations" />
                  <Flex
                    flex={1}
                    justifyContent="space-between"
                    alignItems="center"
                    pr={2}
                  >
                    <Text
                      fontWeight={
                        activeWorkstationId ||
                        location.pathname === '/workstations'
                          ? 600
                          : 500
                      }
                      color={
                        activeWorkstationId ||
                        location.pathname === '/workstations'
                          ? '#111723'
                          : '#4A5565'
                      }
                    >
                      Workstations
                    </Text>
                    <Image
                      src={
                        isWorkstationsOpen || activeWorkstationId
                          ? minusIcon
                          : plusIcon
                      }
                      alt={
                        isWorkstationsOpen || activeWorkstationId
                          ? 'Collapse'
                          : 'Expand'
                      }
                      opacity={
                        isWorkstationsOpen || activeWorkstationId ? 1 : 0.6
                      }
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleWorkstationsToggle();
                      }}
                      cursor="pointer"
                    />
                  </Flex>
                </Flex>

                {(isWorkstationsOpen || activeWorkstationId) && (
                  <Box spaceY={3} mt={4}>
                    {recentWorkstations.map((workstation) => {
                      const isActive = activeWorkstationId === workstation.id;
                      const wsTo = isActive
                        ? '/workstations'
                        : `/workstation/${workstation.id}`;
                      return (
                        <Box
                          key={workstation.id}
                          as={Link}
                          to={wsTo}
                          display="block"
                          textDecoration="none"
                          color="inherit"
                          cursor="pointer"
                        >
                          <Flex
                            justifyContent="space-between"
                            alignItems="center"
                            bg={isActive ? '#F5F5F5' : 'white'}
                            py={2}
                            pr={2}
                            borderRadius={5}
                          >
                            <Text
                              fontWeight={isActive ? 500 : 400}
                              color={isActive ? '#111723' : '#4A5565'}
                              pl={9}
                            >
                              {workstation.name}
                            </Text>
                          </Flex>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Box>

              {/* All projects - expandable with project subitems */}
              <Box>
                <Flex
                  as={Link}
                  to="/projects"
                  gap={3}
                  alignItems="center"
                  cursor="pointer"
                  textDecoration="none"
                  color="inherit"
                  onClick={(e) => sameTabOnly(e, handleProjectsToggle)}
                  _hover={{ opacity: 0.7 }}
                >
                  <Image src={projectsIcon} alt="All projects" />
                  <Flex
                    flex={1}
                    justifyContent="space-between"
                    alignItems="center"
                    pr={2}
                  >
                    <Text
                      fontWeight={
                        activeProjectId || location.pathname === '/projects'
                          ? 600
                          : 500
                      }
                      color={
                        activeProjectId || location.pathname === '/projects'
                          ? '#111723'
                          : '#4A5565'
                      }
                    >
                      All projects
                    </Text>
                    <Image
                      src={
                        isProjectsOpen || activeProjectId ? minusIcon : plusIcon
                      }
                      alt={
                        isProjectsOpen || activeProjectId
                          ? 'Collapse'
                          : 'Expand'
                      }
                      opacity={isProjectsOpen || activeProjectId ? 1 : 0.6}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleProjectsToggle();
                      }}
                      cursor="pointer"
                    />
                  </Flex>
                </Flex>

                {(isProjectsOpen || activeProjectId) && (
                  <Box spaceY={3} mt={4}>
                    {recentProjects.map((project) => {
                      const isActive = activeProjectId === project.id;
                      const projectTo = isActive
                        ? '/projects'
                        : `/projects/${project.id}`;
                      return (
                        <Box
                          key={project.id}
                          as={Link}
                          to={projectTo}
                          display="block"
                          textDecoration="none"
                          color="inherit"
                          cursor="pointer"
                        >
                          <Flex
                            justifyContent="space-between"
                            alignItems="center"
                            bg={isActive ? '#F5F5F5' : 'white'}
                            py={2}
                            pr={2}
                            borderRadius={5}
                          >
                            <Text
                              fontWeight={isActive ? 500 : 400}
                              color={isActive ? '#111723' : '#4A5565'}
                              pl={9}
                            >
                              {project.name}
                            </Text>
                          </Flex>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Box>

              {/* Pending requests for admins/managers */}
              <Box mt={7}>
                <Flex
                  as={Link}
                  to="/pending-requests"
                  gap={3}
                  alignItems="center"
                  cursor="pointer"
                  textDecoration="none"
                  color="inherit"
                  _hover={{ opacity: 0.7 }}
                  bg={
                    location.pathname === '/pending-requests'
                      ? '#F5F5F5'
                      : undefined
                  }
                  py={2}
                  px={2}
                  borderRadius={5}
                >
                  <Image src={projectsIcon} alt="Pending requests" />
                  <Text
                    fontWeight={
                      location.pathname === '/pending-requests' ? 600 : 500
                    }
                    color={
                      location.pathname === '/pending-requests'
                        ? '#111723'
                        : '#4A5565'
                    }
                  >
                    Pending requests
                  </Text>
                </Flex>
              </Box>

              {/* Personnel & Activity Logs (ADMIN only) */}
              {isAdmin && (
                <>
                  <Box mt={7}>
                    <Flex
                      as={Link}
                      to="/personnels"
                      gap={3}
                      alignItems="center"
                      cursor="pointer"
                      textDecoration="none"
                      color="inherit"
                      _hover={{ opacity: 0.7 }}
                      bg={
                        location.pathname === '/personnels'
                          ? '#F5F5F5'
                          : undefined
                      }
                      py={2}
                      px={2}
                      borderRadius={5}
                    >
                      <Image src={personnelIcon} alt="Personnel" />
                      <Text
                        fontWeight={
                          location.pathname === '/personnels' ? 600 : 500
                        }
                        color={
                          location.pathname === '/personnels'
                            ? '#111723'
                            : '#4A5565'
                        }
                      >
                        Personnel
                      </Text>
                    </Flex>
                  </Box>

                  <Box mt={5}>
                    <Flex
                      as={Link}
                      to="/activity-logs"
                      gap={3}
                      alignItems="center"
                      cursor="pointer"
                      textDecoration="none"
                      color="inherit"
                      _hover={{ opacity: 0.7 }}
                      bg={
                        location.pathname === '/activity-logs'
                          ? '#F5F5F5'
                          : undefined
                      }
                      py={2}
                      px={2}
                      borderRadius={5}
                    >
                      <Image src={projectsIcon} alt="Activity Logs" />
                      <Text
                        fontWeight={
                          location.pathname === '/activity-logs' ? 600 : 500
                        }
                        color={
                          location.pathname === '/activity-logs'
                            ? '#111723'
                            : '#4A5565'
                        }
                      >
                        Activity logs
                      </Text>
                    </Flex>
                  </Box>
                </>
              )}
            </>
          )}
        </Box>

        {/* Logout pinned at bottom */}
        <Box pt={4} borderTop="1px solid #D1D5DC" mt={4}>
          <Image
            src={logoutIcon}
            alt="Logout Icon"
            cursor="pointer"
            onClick={handleLogout}
            _hover={{ opacity: 0.7 }}
          />
        </Box>
      </Box>
    </Box>
  );
};
