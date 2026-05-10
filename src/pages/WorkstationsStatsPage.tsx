import { useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { BreadCrumb } from '../components/ui/Breadcrumb';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { useWorkstationStore } from '../store/workstationStore';
import { useAuthStore } from '../store/authStore';
import { LoadingScreen } from '../components/LoadingScreen';

export const WorkstationsStatsPage = () => {
  const { workstations, fetchWorkstations, isLoadingWorkstations, workstationsError } =
    useWorkstationStore();
  const token = useAuthStore((s) => s.token);
  const { currentUserProfile } = useAuthStore();

  useEffect(() => {
    if (currentUserProfile?.role !== 'STAFF' && token) {
      if (workstations.length === 0) {
        void fetchWorkstations(token);
      }
    }
  }, [currentUserProfile, token, workstations.length, fetchWorkstations]);

  if (isLoadingWorkstations && workstations.length === 0) {
    return <LoadingScreen message="Loading workstation statistics..." />;
  }

  if (workstationsError) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text color="red.500">Error: {workstationsError}</Text>
      </Box>
    );
  }

  const chartData = workstations.map((ws) => ({
    name: ws.name,
    Incoming: ws.incoming,
    'Not started': ws.notStarted,
    'In Progress': ws.inProgress,
    Transferred: ws.completed,
  }));

  return (
    <Box p={5} bg="white" minH="100vh">
      <BreadCrumb
        segments={[
          { label: "Workstations", href: "/workstations" },
          { label: "Statistics" },
        ]}
      />
      <Text fontSize="22px" fontWeight={600} color="#111723" mb={4}>
        Workstation Statistics
      </Text>
      <Text fontSize="14px" color="#4A5565" mb={6}>
        Overview of incoming, not-started (by project status), in-progress, and transferred quantities for each workstation.
      </Text>

      <Box h="360px" mb={8}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} height={60} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="Incoming" stackId="status" fill="#3182CE" />
            <Bar dataKey="Not started" stackId="status" fill="#94A3B8" />
            <Bar dataKey="In Progress" stackId="status" fill="#38A169" />
            <Bar dataKey="Transferred" stackId="status" fill="#805AD5" />
          </BarChart>
        </ResponsiveContainer>
      </Box>

      <Flex direction="column" gap={2}>
        {workstations.map((ws) => {
          const name = ws.name?.trim().toLowerCase();
          const isSpecial = name === 'omole-finished-store' || name === 'fulfillment';

          return (
            <Flex
              key={ws.id}
              justifyContent="space-between"
              alignItems="center"
              borderWidth="1px"
              borderRadius="8px"
              px={4}
              py={3}
            >
              <Box>
                <Text fontWeight={600} color="#111723">{ws.name}</Text>
                <Text fontSize="12px" color="#4A5565">
                  {ws.location || 'No location specified'}
                </Text>
              </Box>
              {isSpecial ? (
                <Text fontSize="13px" color="#4A5565" fontStyle="italic">
                  View station for accurate stats
                </Text>
              ) : (
                <Flex gap={6} fontSize="13px">
                  <Box>
                    <Text color="#4A5565">Incoming</Text>
                    <Text fontWeight={600}>{ws.incoming}</Text>
                  </Box>
                  <Box>
                    <Text color="#4A5565">Not started</Text>
                    <Text fontWeight={600}>{ws.notStarted}</Text>
                  </Box>
                  <Box>
                    <Text color="#4A5565">In Progress</Text>
                    <Text fontWeight={600}>{ws.inProgress}</Text>
                  </Box>
                  <Box>
                    <Text color="#4A5565">Transferred</Text>
                    <Text fontWeight={600}>{ws.completed}</Text>
                  </Box>
                </Flex>
              )}
            </Flex>
          );
        })}
      </Flex>
    </Box>
  );
};

