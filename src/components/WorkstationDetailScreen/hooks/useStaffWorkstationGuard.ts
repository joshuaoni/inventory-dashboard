import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';

export function useStaffWorkstationGuard() {
  const { workstationId } = useParams<{ workstationId: string }>();
  const navigate = useNavigate();
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);

  useEffect(() => {
    if (currentUserProfile?.role !== 'STAFF' || !workstationId) return;
    const assignedStationIds = currentUserProfile.stations?.map((s) => s.id || s._id) ?? [];
    if (assignedStationIds.includes(workstationId)) return;
    if (assignedStationIds.length > 0) {
      navigate(`/workstation/${assignedStationIds[0]}`, { replace: true });
    } else {
      navigate('/staff/no-workstation', { replace: true });
    }
  }, [currentUserProfile, workstationId, navigate]);
}
