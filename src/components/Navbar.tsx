import { Box, Flex, Text, Image } from '@chakra-ui/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
// import { useAuthStore } from '../store/authStore';
import { useProjectStore } from '../store/projectStore';
import { useWorkstationStore } from '../store/workstationStore';
import { useSidebarStore } from '../store/sidebarStore';
import { ICON_RAIL_W, TOTAL_SIDEBAR_W } from './CollapsibleSideBar';
import bellIcon from '../assets/icons/bell.svg';
import chevronLeftIcon from '../assets/icons/chevron-left.svg';

interface Crumb {
  label: string;
  path: string;
}

function buildBreadcrumbs(pathname: string): Crumb[] {
  const rawSegments = pathname.split('/').filter(Boolean);
  if (rawSegments.length === 0) {
    return [{ label: 'Dashboard', path: '/dashboard' }];
  }

  // Special case: workstation detail should read "Workstations / {Station Name}"
  if (rawSegments[0] === 'workstation' && rawSegments.length >= 2) {
    const id = rawSegments[1];
    return [
      { label: 'Workstations', path: '/workstations' },
      { label: id, path: `/workstation/${id}` },
    ];
  }

  const segments: Crumb[] = [];
  let accumulated = '';

  rawSegments.forEach((seg, index) => {
    accumulated += `/${seg}`;
    let label = seg;

    // Simple mapping for key routes; you can refine later
    if (seg === 'dashboard') label = 'Dashboard';
    else if (seg === 'projects') label = 'Projects';
    else if (seg === 'project') label = 'Project';
    else if (seg === 'workstations') label = 'Workstations';
    else if (seg === 'workstation') label = 'Workstation';
    else if (seg === 'personnels') label = 'Personnels';
    else if (seg === 'pending-requests') label = 'Pending Requests';
    else if (seg === 'staff') label = 'Staff';
    else if (seg === 'no-workstation') label = 'No Workstation';
    else if (seg === 'flow') label = 'Flow';
    else if (seg === 'stats') label = 'Stats';
    else if (index === 0 && seg === '') label = 'Dashboard';

    // For IDs or unknown segments, just show as-is (or short form)
    segments.push({
      label,
      path: accumulated,
    });
  });

  return segments;
}

interface NavbarProps {
  /** Called when the hamburger icon is clicked (e.g. to open sidebar drawer). */
  onOpenSidebar?: () => void;
}

export const Navbar = ({ onOpenSidebar }: NavbarProps) => {
  // const { currentUserProfile } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const { getProjectById } = useProjectStore();
  const { isExpanded } = useSidebarStore();
  const navbarLeft = isExpanded ? TOTAL_SIDEBAR_W : ICON_RAIL_W;
  const { workstations } = useWorkstationStore();

  const rawBreadcrumbs = buildBreadcrumbs(location.pathname);

  const breadcrumbs = rawBreadcrumbs.map((crumb) => {
    // Show friendly names for specific detail routes
    if (crumb.path.startsWith('/projects/')) {
      const parts = crumb.path.split('/').filter(Boolean);
      const id = parts[1]; // projects, id, [flow]
      if (parts.length === 2 && id) {
        const project = getProjectById(id);
        if (project) {
          return { ...crumb, label: project.name || crumb.label };
        }
      }
    }

    if (crumb.path.startsWith('/workstation/')) {
      const parts = crumb.path.split('/');
      const id = parts[2];
      if (id) {
        const workstation = workstations.find((ws) => ws.id === id);
        if (workstation) {
          return { ...crumb, label: workstation.name || crumb.label };
        }
      }
    }

    return crumb;
  });

  return (
    <Box
      bg="white"
      borderBottom="1px solid #D1D5DC"
      px={6}
      py={4}
      w="100%"
      position="fixed"
      top={0}
      left={{ base: 0, md: navbarLeft }}
      style={{ transition: 'left 0.25s ease' }}
      right={0}
      zIndex={1000}
    >
      <Flex justifyContent="space-between" alignItems="center">
        <Box display="flex" alignItems="center" gap={4}>
          {/* Hamburger (mobile) + navigation buttons (desktop) */}
          <Flex alignItems="center" gap={2}>
            {/* Hamburger only on mobile */}
            <Box
              as="button"
              display={{ base: 'flex', md: 'none' }}
              flexDirection="column"
              justifyContent="center"
              alignItems="center"
              mr={2}
              onClick={onOpenSidebar}
              aria-label="Open menu"
              cursor="pointer"
            >
              <Box w="18px" h="2px" bg="#4A5565" mb="3px" />
              <Box w="18px" h="2px" bg="#4A5565" mb="3px" />
              <Box w="18px" h="2px" bg="#4A5565" />
            </Box>

            {/* Back/forward only on desktop */}
            <Image
              src={chevronLeftIcon}
              alt="Back"
              cursor="pointer"
              boxSize="24px"
              onClick={() => navigate(-1)}
              display={{ base: 'none', md: 'block' }}
            />
            <Image
              src={chevronLeftIcon}
              alt="Forward"
              cursor="pointer"
              boxSize="24px"
              transform="rotate(180deg)"
              onClick={() => navigate(1)}
              display={{ base: 'none', md: 'block' }}
            />
          </Flex>

          {/* Breadcrumbs - hide on mobile, show on desktop */}
          <Flex
            alignItems="center"
            gap={3}
            flexWrap="wrap"
            display={{ base: 'none', md: 'flex' }}
          >
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <Flex key={crumb.path} alignItems="center" gap={2}>
                  {!isLast ? (
                    <Link
                      to={crumb.path}
                      style={{ textDecoration: 'none' }}
                    >
                      <Text
                        as="span"
                        fontSize="16px"
                        color="#1447E6"
                        _hover={{ textDecoration: 'underline' }}
                      >
                        {crumb.label}
                      </Text>
                    </Link>
                  ) : (
                    <Text fontSize="16px" color="#4A5565">
                      {crumb.label}
                    </Text>
                  )}
                  {!isLast && (
                    <Text fontSize="16px" color="#A0AEC0">
                      /
                    </Text>
                  )}
                </Flex>
              );
            })}
          </Flex>
        </Box>
        <Image
          src={bellIcon}
          alt="Notifications"
          cursor="pointer"
          // boxSize="20px"
        />
      </Flex>
    </Box>
  );
};
