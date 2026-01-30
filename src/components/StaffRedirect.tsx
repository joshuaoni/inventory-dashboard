import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export const StaffRedirect = () => {
  const { currentUserProfile, isLoadingProfile } = useAuthStore();

  if (isLoadingProfile) {
    return null;
  }

  if (!currentUserProfile) {
    return <Navigate to="/login" replace />;
  }

  // If staff, redirect to their workstation or empty state
  if (currentUserProfile.role === 'STAFF') {
    const assignedStations = currentUserProfile.stations || [];
    if (assignedStations.length > 0) {
      return (
        <Navigate to={`/workstation/${assignedStations[0]._id}`} replace />
      );
    } else {
      return <Navigate to="/staff/no-workstation" replace />;
    }
  }

  // For admin/manager, redirect to workstations overview
  return <Navigate to="/workstations" replace />;
};
