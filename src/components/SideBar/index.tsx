import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Box, Text, Image, Flex } from '@chakra-ui/react';
import meta4logo from '../../assets/4-logo.png';
import personnelIcon from '../../assets/icons/personnel.svg';
import logoutIcon from '../../assets/icons/logout.svg';
import workStationIcon from '../../assets/icons/workspaces.svg';
import projectsIcon from '../../assets/icons/projects.svg';
import { useAuthStore } from '../../store/authStore';

export const SideBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ projectId?: string; workstationId?: string }>();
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

  // Derive active workstation and projects from route params
  const activeWorkstationId = params.workstationId || null;
  const isProjectsActive =
    location.pathname === '/projects' || params.projectId != null;
  const isWorkstationsActive =
    location.pathname === '/workstations' || activeWorkstationId != null;

  const handleWorkstationClick = (workstationId: string) => {
    navigate(`/workstation/${workstationId}`);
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
          py={5}
          pr={3}
          spaceY={7}
          borderRight="1px solid #D1D5DC"
          h="100%"
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
        >
          <Box>
            <Image src={meta4logo} alt="Meta4 Logo" />
            {isAdminOrManager && (
              <Image
                src={personnelIcon}
                alt="Personnel Icon"
                cursor="pointer"
                onClick={() => navigate('/personnels')}
                _hover={{ opacity: 0.7 }}
                mt={7}
              />
            )}
          </Box>
          <Image
            src={logoutIcon}
            alt="Logout Icon"
            cursor="pointer"
            onClick={handleLogout}
            _hover={{ opacity: 0.7 }}
          />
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
              // Admin/Manager view: Show All projects + Workstations
              <>
                {/* All projects - only for admins/managers, not staff */}
                <Box>
                  <Flex
                    gap={3}
                    alignItems="center"
                    cursor="pointer"
                    onClick={() => navigate('/projects')}
                    _hover={{ opacity: 0.7 }}
                    bg={isProjectsActive ? '#F5F5F5' : 'white'}
                    py={2}
                    pr={2}
                    borderRadius={5}
                  >
                    <Image src={projectsIcon} alt="All projects" />
                    <Text
                      fontWeight={isProjectsActive ? 600 : 500}
                      color={isProjectsActive ? '#111723' : '#4A5565'}
                    >
                      All projects
                    </Text>
                  </Flex>
                </Box>

                {/* Workstations - single link like All projects */}
                <Box>
                  <Flex
                    gap={3}
                    alignItems="center"
                    cursor="pointer"
                    onClick={() => navigate('/workstations')}
                    _hover={{ opacity: 0.7 }}
                    bg={isWorkstationsActive ? '#F5F5F5' : 'white'}
                    py={2}
                    pr={2}
                    borderRadius={5}
                  >
                    <Image src={workStationIcon} alt="Workstations" />
                    <Text
                      fontWeight={isWorkstationsActive ? 600 : 500}
                      color={isWorkstationsActive ? '#111723' : '#4A5565'}
                    >
                      Workstations
                    </Text>
                  </Flex>
                </Box>
              </>
            )}
          </Box>
        </Box>
      </Flex>
    </Box>
  );
};
