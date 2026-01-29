import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Box, Text, Flex } from '@chakra-ui/react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('STAFF' | 'MANAGER' | 'ADMIN')[];
  redirectTo?: string;
}

export const ProtectedRoute = ({
  children,
  allowedRoles,
  redirectTo,
}: ProtectedRouteProps) => {
  const { currentUserProfile, isLoadingProfile } = useAuthStore();
  const location = useLocation();

  // Show loading state while fetching user profile
  if (isLoadingProfile) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minH="100vh"
      >
        <Text color="#4A5565">Loading...</Text>
      </Box>
    );
  }

  // If no user profile, redirect to login
  if (!currentUserProfile) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If allowedRoles is specified, check if user has required role
  if (allowedRoles && !allowedRoles.includes(currentUserProfile.role)) {
    // Staff should be redirected to their workstation or empty state
    if (currentUserProfile.role === 'STAFF') {
      const assignedStations = currentUserProfile.stations || [];
      if (assignedStations.length > 0) {
        // Redirect to first assigned workstation
        return (
          <Navigate
            to={`/workstation/${assignedStations[0]._id}`}
            replace
          />
        );
      } else {
        // Redirect to empty state
        return <Navigate to="/staff/no-workstation" replace />;
      }
    }
    // For other roles trying to access staff-only routes, redirect to projects
    if (allowedRoles.includes('STAFF') && currentUserProfile.role !== 'STAFF') {
      return <Navigate to={redirectTo || '/projects'} replace />;
    }
    // For other roles, redirect to default or specified redirect
    return <Navigate to={redirectTo || '/projects'} replace />;
  }

  return <>{children}</>;
};
