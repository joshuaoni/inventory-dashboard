import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Box, Text } from '@chakra-ui/react';
import type { CurrentUserData } from '../api/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('STAFF' | 'MANAGER' | 'ADMIN')[];
  /** When true, STAFF are allowed only if they are a team lead (have leadingStations). Ignored for non-STAFF. */
  allowStaffOnlyIfTeamLead?: boolean;
  redirectTo?: string;
}

function isTeamLead(profile: CurrentUserData | null): boolean {
  return (profile?.leadingStations?.length ?? 0) > 0;
}

export const ProtectedRoute = ({
  children,
  allowedRoles,
  allowStaffOnlyIfTeamLead = false,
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
        return (
          <Navigate
            to={`/workstation/${assignedStations[0]._id}`}
            replace
          />
        );
      } else {
        return <Navigate to="/staff/no-workstation" replace />;
      }
    }
    if (allowedRoles.includes('STAFF')) {
      return <Navigate to={redirectTo || '/workstations'} replace />;
    }
    return <Navigate to={redirectTo || '/workstations'} replace />;
  }

  // STAFF allowed but only if team lead (e.g. pending transfers page)
  if (
    allowStaffOnlyIfTeamLead &&
    currentUserProfile.role === 'STAFF' &&
    !isTeamLead(currentUserProfile as CurrentUserData)
  ) {
    const assignedStations = currentUserProfile.stations || [];
    if (assignedStations.length > 0) {
      return (
        <Navigate
          to={`/workstation/${assignedStations[0]._id}`}
          replace
        />
      );
    }
    return <Navigate to="/staff/no-workstation" replace />;
  }

  return <>{children}</>;
};
