import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Text } from '@chakra-ui/react';
import { Workstations } from '../components/Workstations';
import { LoadingScreen } from '../components/LoadingScreen';
import { useWorkstationStore } from '../store/workstationStore';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';

export const WorkstationsPage = () => {
  const navigate = useNavigate();
  const { fetchWorkstations, isLoadingWorkstations, workstationsError } =
    useWorkstationStore();
  const { fetchProjects, projects } = useProjectStore();
  const { currentUserProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);

  // Redirect staff away from workstations overview page
  useEffect(() => {
    if (currentUserProfile?.role === 'STAFF') {
      const assignedStations = currentUserProfile.stations || [];
      if (assignedStations.length > 0) {
        navigate(`/workstation/${assignedStations[0]._id}`, { replace: true });
      } else {
        navigate('/staff/no-workstation', { replace: true });
      }
    }
  }, [currentUserProfile, navigate]);

  // Load projects then workstations (workstations fetch includes aggregated activity for stats)
  useEffect(() => {
    if (currentUserProfile?.role !== 'STAFF' && token) {
      const loadData = async () => {
        if (projects.length === 0) {
          await fetchProjects(token);
        }
        await fetchWorkstations(token);
      };
      loadData();
    }
  }, [fetchWorkstations, fetchProjects, currentUserProfile, token]);

  if (isLoadingWorkstations) {
    return <LoadingScreen message="Loading workstations..." />;
  }

  if (workstationsError) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text color="red.500">Error: {workstationsError}</Text>
      </Box>
    );
  }

  return (
    <Box p={5} bg="white" minH="100vh">
      <Workstations />
    </Box>
  );
};
