import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Box, Text, Image, Flex } from '@chakra-ui/react';
import meta4logo from '../../assets/4-logo.png';
import personnelIcon from '../../assets/icons/personnel.svg';
import logoutIcon from '../../assets/icons/logout.svg';
import plusIcon from '../../assets/icons/plus.svg';
import minusIcon from '../../assets/icons/minus.svg';
import workStationIcon from '../../assets/icons/workspaces.svg';
import projectsIcon from '../../assets/icons/projects.svg';
import { useRecentItemsStore } from '../../store/recentItemsStore';
import { useAuthStore } from '../../store/authStore';

export const SideBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ projectId?: string; workstationId?: string }>();
  const { recentWorkstations, recentProjects } = useRecentItemsStore();
  const { currentUserProfile, logout } = useAuthStore();

  // Check if user is staff
  const isStaff = currentUserProfile?.role === 'STAFF';
  const isAdminOrManager =
    currentUserProfile?.role === 'ADMIN' ||
    currentUserProfile?.role === 'MANAGER';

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

  // Submenu open when on that section or a child is active
  const isWorkstationsOpen =
    activeWorkstationId !== null || location.pathname === '/workstations';
  const isProjectsOpen =
    activeProjectId != null || location.pathname === '/projects';

  const handleProjectClick = (projectId: string) => {
    if (activeProjectId === projectId) {
      navigate('/projects');
    } else {
      navigate(`/projects/${projectId}`);
    }
  };

  const handleWorkstationClick = (workstationId: string) => {
    if (isStaff) {
      navigate(`/workstation/${workstationId}`);
    } else {
      if (activeWorkstationId === workstationId) {
        navigate('/workstations');
      } else {
        navigate(`/workstation/${workstationId}`);
      }
    }
  };

  const handleWorkstationsToggle = () => {
    if (isStaff) return;
    // Always take admin/manager to the workstations overview when clicking Workstations
    navigate('/workstations');
  };

  const handleProjectsToggle = () => {
    // Always take the user to the projects overview.
    // A second click while already on /projects should keep them on the same page.
    if (location.pathname !== '/projects') {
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
      maxW="450px"
      bg="white"
      minH="100vh"
      px={3}
      color="#111723"
      borderRight="1px solid #D1D5DC"
    >
      <Flex gap={5} h="100%">
        <Box
          py={3}
          pr={3}
          borderRight="1px solid #D1D5DC"
          h="100%"
          display="flex"
          flexDirection="column"
        >
          <Box>
            <Image src={meta4logo} alt="Meta4 Logo" />
          </Box>
          <Box mt="auto" mb="180px">
            <Image
              src={logoutIcon}
              alt="Logout Icon"
              cursor="pointer"
              onClick={handleLogout}
              _hover={{ opacity: 0.7 }}
            />
          </Box>
        </Box>

        <Box py={5}>
          <Text fontSize="22px" fontWeight={500}>
            ERP Management System
          </Text>

          <Box mt={5} spaceY={7} fontWeight={500}>
            {isStaff ? (
              // Staff view: Show only assigned workstations (no dropdown)
              <Box>
                {assignedWorkstations.length > 0 ? (
                  <Box spaceY={3}>
                    {assignedWorkstations.map((workstation) => {
                      const isActive = activeWorkstationId === workstation.id;
                      return (
                        <Box
                          key={workstation.id}
                          cursor="pointer"
                          onClick={() => handleWorkstationClick(workstation.id)}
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
              </Box>
            ) : (
              // Admin/Manager view: Workstations and All projects as expandable submenus
              <>
                {/* Workstations - expandable with workstation subitems */}
                <Box>
                  <Flex
                    gap={3}
                    alignItems="center"
                    cursor="pointer"
                    onClick={handleWorkstationsToggle}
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
                          activeWorkstationId ? 600 : 500
                        }
                        color="#4A5565"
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
                        const isActive =
                          activeWorkstationId === workstation.id;
                        return (
                          <Box
                            key={workstation.id}
                            cursor="pointer"
                            onClick={() =>
                              handleWorkstationClick(workstation.id)
                            }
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
                              <Image
                                src={isActive ? minusIcon : plusIcon}
                                alt={isActive ? 'Minus' : 'Plus'}
                                opacity={isActive ? 1 : 0.6}
                              />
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
                    gap={3}
                    alignItems="center"
                    cursor="pointer"
                    onClick={handleProjectsToggle}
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
                        fontWeight={activeProjectId ? 600 : 500}
                        color="#4A5565"
                      >
                        All projects
                      </Text>
                      <Image
                        src={
                          isProjectsOpen || activeProjectId
                            ? minusIcon
                            : plusIcon
                        }
                        alt={
                          isProjectsOpen || activeProjectId
                            ? 'Collapse'
                            : 'Expand'
                        }
                        opacity={
                          isProjectsOpen || activeProjectId ? 1 : 0.6
                        }
                        onClick={(e) => {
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
                        return (
                          <Box
                            key={project.id}
                            cursor="pointer"
                            onClick={() => handleProjectClick(project.id)}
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
                              <Image
                                src={isActive ? minusIcon : plusIcon}
                                alt={isActive ? 'Minus' : 'Plus'}
                                opacity={isActive ? 1 : 0.6}
                              />
                            </Flex>
                          </Box>
                        );
                      })}
                    </Box>
                  )}
                </Box>

                {/* Personnel menu item (for Admin/Manager) */}
                {isAdminOrManager && (
                  <Box mt={7}>
                    <Flex
                      gap={3}
                      alignItems="center"
                      cursor="pointer"
                      onClick={() => navigate('/personnels')}
                      _hover={{ opacity: 0.7 }}
                    >
                      <Image src={personnelIcon} alt="Personnel" />
                      <Text fontWeight={500} color="#4A5565">
                        Personnel
                      </Text>
                    </Flex>
                  </Box>
                )}
              </>
            )}
          </Box>
        </Box>
      </Flex>
    </Box>
  );
};
