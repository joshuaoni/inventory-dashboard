import { Box, Flex, Text } from '@chakra-ui/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useProjectStore } from '../store/projectStore';
import { useWorkstationStore } from '../store/workstationStore';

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
    else if (seg === 'transfer-orders') label = 'Transfer Orders';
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

export const Navbar = () => {
  const { currentUserProfile } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const { getProjectById } = useProjectStore();
  const { workstations } = useWorkstationStore();

  const userName =
    currentUserProfile?.firstName && currentUserProfile?.lastName
      ? `${currentUserProfile.firstName} ${currentUserProfile.lastName}`
      : currentUserProfile?.email || 'User';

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
    >
      <Flex justifyContent="space-between" alignItems="center">
        <Box>
          <Text fontSize="18px" fontWeight={500} color="#111723">
            ERP Management System
          </Text>
          <Flex mt={1} alignItems="center" gap={2} flexWrap="wrap">
            {breadcrumbs.length >= 2 && (
              <>
                <Text
                  as="button"
                  onClick={() => navigate(breadcrumbs[breadcrumbs.length - 2].path)}
                  fontSize="13px"
                  color="#1447E6"
                  _hover={{ textDecoration: 'underline' }}
                  aria-label="Go back"
                >
                  &lt;
                </Text>
                <Text fontSize="13px" color="#A0AEC0">
                  /
                </Text>
              </>
            )}
            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <Flex key={crumb.path} alignItems="center" gap={2}>
                  {!isLast ? (
                    <Text
                      as="button"
                      onClick={() => navigate(crumb.path)}
                      fontSize="13px"
                      color="#1447E6"
                      _hover={{ textDecoration: 'underline' }}
                    >
                      {crumb.label}
                    </Text>
                  ) : (
                    <Text fontSize="13px" color="#4A5565">
                      {crumb.label}
                    </Text>
                  )}
                  {!isLast && (
                    <Text fontSize="13px" color="#A0AEC0">
                      /
                    </Text>
                  )}
                </Flex>
              );
            })}
          </Flex>
        </Box>
        <Text fontSize="14px" color="#4A5565">
          {userName}
        </Text>
      </Flex>
    </Box>
  );
};
