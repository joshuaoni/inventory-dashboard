import { useEffect, useMemo } from 'react';
import { Box, Grid, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { useWorkstationStore } from '../store/workstationStore';
import { fetchAllProjects } from '../api/projects';
import { fetchTransfers } from '../api/transfers';
import type { ProjectsApiResponse } from '../api/projects';
import type { TransfersListResponse } from '../api/transfers';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { LoadingScreen } from '../components/LoadingScreen';

export const AdminDashboard = () => {
  const token = useAuthStore((s) => s.token);
  const { currentUserProfile } = useAuthStore();
  const {
    workstations,
    isLoadingWorkstations,
    workstationsError,
    fetchWorkstations,
  } = useWorkstationStore();

  // Fetch projects
  const {
    data: projectsData,
    isLoading: isLoadingProjects,
    error: projectsError,
  } = useQuery<ProjectsApiResponse>({
    queryKey: ['adminDashboardProjects', token],
    queryFn: () => fetchAllProjects(token ?? undefined),
    enabled: !!token && currentUserProfile?.role === 'ADMIN',
  });

  // Fetch transfers (for basic transfer stats)
  const {
    data: transfersData,
    isLoading: isLoadingTransfers,
    error: transfersError,
  } = useQuery<TransfersListResponse>({
    queryKey: ['adminDashboardTransfers', token],
    queryFn: () => fetchTransfers(undefined, token ?? undefined),
    enabled: !!token && currentUserProfile?.role === 'ADMIN',
  });

  // Ensure workstations are loaded
  useEffect(() => {
    if (currentUserProfile?.role === 'ADMIN' && token) {
      if (workstations.length === 0 && !isLoadingWorkstations) {
        void fetchWorkstations(token);
      }
    }
  }, [currentUserProfile, token, workstations.length, isLoadingWorkstations, fetchWorkstations]);

  const allProjects = useMemo(() => {
    if (!projectsData) return [];
    if (Array.isArray(projectsData)) return projectsData;
    if (projectsData.projects) return projectsData.projects;
    if (projectsData.data) return projectsData.data;
    return [];
  }, [projectsData]);

  const transfers = transfersData?.transfers ?? [];

  // Simple KPIs
  const totalProjects = allProjects.length;
  const activeProjects = allProjects.filter(
    (p) => (p.status ?? '').toUpperCase() === 'ACTIVE'
  ).length;
  const completedProjects = allProjects.filter(
    (p) => (p.status ?? '').toUpperCase() === 'COMPLETED'
  ).length;
  const pendingTransfers = transfers.filter(
    (t) => t.status === 'PENDING' || t.status === 'IN_TRANSIT' || t.status === 'PAUSED'
  ).length;

  // Projects by status chart data
  const projectsByStatusData = useMemo(() => {
    const counters: Record<string, number> = {};
    allProjects.forEach((p) => {
      const key = (p.status ?? 'Unknown').toString();
      counters[key] = (counters[key] ?? 0) + 1;
    });
    return Object.entries(counters).map(([name, value]) => ({
      name,
      value,
    }));
  }, [allProjects]);

  // Workstation throughput chart data
  const workstationChartData = useMemo(
    () =>
      workstations.map((ws) => ({
        name: ws.name,
        Incoming: ws.incoming ?? 0,
        'In Progress': (ws as any).inProgress ?? 0,
        Transferred: (ws as any).completed ?? 0,
      })),
    [workstations]
  );

  const isLoading =
    isLoadingProjects || isLoadingTransfers || (isLoadingWorkstations && workstations.length === 0);

  if (currentUserProfile?.role !== 'ADMIN') {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="18px" color="#4A5565">
          You do not have permission to view this dashboard.
        </Text>
      </Box>
    );
  }

  if (isLoading) {
    return <LoadingScreen message="Loading admin dashboard..." />;
  }

  if (projectsError || transfersError || workstationsError) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="18px" color="red.500" mb={2}>
          Failed to load dashboard data.
        </Text>
        {projectsError && (
          <Text fontSize="14px" color="#4A5565">
            Projects: {projectsError instanceof Error ? projectsError.message : String(projectsError)}
          </Text>
        )}
        {transfersError && (
          <Text fontSize="14px" color="#4A5565">
            Transfers: {transfersError instanceof Error ? transfersError.message : String(transfersError)}
          </Text>
        )}
        {workstationsError && (
          <Text fontSize="14px" color="#4A5565">
            Workstations: {workstationsError}
          </Text>
        )}
      </Box>
    );
  }

  return (
    <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
      <Text fontSize={{ base: '20px', md: '24px' }} fontWeight={600} color="#111723" mb={2}>
        Admin Dashboard
      </Text>
      <Text fontSize="14px" color="#4A5565" mb={6}>
        Overview of projects, workstations, and transfers across the system.
      </Text>

      {/* KPI cards */}
      <Grid
        templateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }}
        gap={4}
        mb={8}
      >
        <KpiCard label="Total projects" value={totalProjects} />
        <KpiCard label="Active projects" value={activeProjects} />
        <KpiCard label="Completed projects" value={completedProjects} />
        <KpiCard label="Pending transfers" value={pendingTransfers} />
      </Grid>

      {/* Charts row */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }}
        gap={6}
        mb={8}
      >
        <Box h="280px" borderWidth="1px" borderRadius="12px" p={4}>
          <Text fontSize="14px" fontWeight={500} color="#111723" mb={2}>
            Projects by status
          </Text>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={projectsByStatusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#3182CE" />
            </BarChart>
          </ResponsiveContainer>
        </Box>

        <Box h="280px" borderWidth="1px" borderRadius="12px" p={4}>
          <Text fontSize="14px" fontWeight={500} color="#111723" mb={2}>
            Workstation throughput
          </Text>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={workstationChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Incoming" stackId="status" fill="#3182CE" />
              <Bar dataKey="In Progress" stackId="status" fill="#38A169" />
              <Bar dataKey="Transferred" stackId="status" fill="#805AD5" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      </Grid>

      {/* Transfers over time (quick approximation by createdAt day) */}
      <Box borderWidth="1px" borderRadius="12px" p={4} mb={8}>
        <Text fontSize="14px" fontWeight={500} color="#111723" mb={2}>
          Transfers created over time
        </Text>
        <Box h="260px">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={buildTransfersOverTime(transfers)}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="count" stroke="#3182CE" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Box>
      </Box>

      {/* Quick actions */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(3, minmax(0, 1fr))' }}
        gap={4}
      >
        <QuickActionCard
          title="View workstations"
          description="See all workstations and their projects."
          href="/workstations"
        />
        <QuickActionCard
          title="View projects"
          description="Browse and manage all projects."
          href="/projects"
        />
        <QuickActionCard
          title="Pending transfers"
          description="Review and manage transfer orders."
          href="/transfer-orders"
        />
      </Grid>
    </Box>
  );
};

interface KpiCardProps {
  label: string;
  value: number;
}

const KpiCard = ({ label, value }: KpiCardProps) => (
  <Box
    borderWidth="1px"
    borderRadius="12px"
    p={4}
    bg="#F8F8F8"
    display="flex"
    flexDirection="column"
    justifyContent="space-between"
  >
    <Text fontSize="13px" color="#4A5565" mb={2}>
      {label}
    </Text>
    <Text fontSize={{ base: '20px', md: '24px' }} fontWeight={600} color="#111723">
      {value}
    </Text>
  </Box>
);

interface QuickActionCardProps {
  title: string;
  description: string;
  href: string;
}

const QuickActionCard = ({ title, description, href }: QuickActionCardProps) => {
  return (
    <Box
      borderWidth="1px"
      borderRadius="12px"
      p={4}
      cursor="pointer"
      onClick={() => {
        window.location.href = href;
      }}
      _hover={{ bg: '#F5F5F5' }}
    >
      <Text fontSize="15px" fontWeight={500} color="#111723" mb={1}>
        {title}
      </Text>
      <Text fontSize="13px" color="#4A5565">
        {description}
      </Text>
    </Box>
  );
};

function buildTransfersOverTime(transfers: TransfersListResponse['transfers']) {
  const counts: Record<string, number> = {};
  transfers.forEach((t) => {
    const day = t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 10) : 'Unknown';
    counts[day] = (counts[day] ?? 0) + 1;
  });
  return Object.entries(counts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));
}

