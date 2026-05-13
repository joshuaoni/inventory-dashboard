import { useMemo, useState } from 'react';
import { Box, Grid, Text } from '@chakra-ui/react';
import { useAuthStore } from '../store/authStore';
import { BreadCrumb } from '../components/ui/Breadcrumb';
import { LoadingScreen } from '../components/LoadingScreen';
import {
  DashboardHeader,
  KpiStatsGrid,
  ProjectsOverviewSection,
  WorkDistributionChart,
  ApprovalSummaryPanel,
  NeedsAttentionPanel,
  RecentActivitiesSection,
  useDashboardData,
  type DateRange,
} from '../components/Dashboard';

function defaultDateRange(): DateRange {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  return { startDate: start, endDate: end, label: 'Last 30 days' };
}

export const AdminDashboard = () => {
  const { currentUserProfile } = useAuthStore();
  const isAdmin = currentUserProfile?.role === 'ADMIN';

  const [dateRange, setDateRange] = useState<DateRange>(defaultDateRange);

  const {
    stats,
    isLoadingStats,
    projects,
    isLoadingProjects,
    workstations,
    designReviews,
    transfers,
    isLoadingTransfers,
    logs,
    isLoadingLogs,
  } = useDashboardData();

  const designWorkstations = useMemo(() => {
    const filtered = workstations.filter(
      (ws) =>
        (ws.stationType ?? '').toUpperCase() === 'DESIGN' ||
        (ws.category ?? '').toUpperCase() === 'DESIGN',
    );
    return filtered.length > 0 ? filtered : workstations;
  }, [workstations]);

  if (!isAdmin) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="18px" color="#4A5565">
          You do not have permission to view this dashboard.
        </Text>
      </Box>
    );
  }

  const isInitialLoading =
    isLoadingStats && !stats && isLoadingProjects && projects.length === 0;

  if (isInitialLoading) {
    return <LoadingScreen message="Loading dashboard..." />;
  }

  return (
    <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
      <BreadCrumb segments={[{ label: 'Dashboard' }]} />

      <DashboardHeader
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
      />

      <KpiStatsGrid
        stats={stats}
        projects={projects}
        transfers={transfers}
        isLoadingStats={isLoadingStats}
        isLoadingProjects={isLoadingProjects}
        isLoadingTransfers={isLoadingTransfers}
      />

      <Box mt={8}>
        <ProjectsOverviewSection
          projects={projects}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
        />
      </Box>

      {/* Production chart + Approval summary */}
      <Grid
        templateColumns={{ base: '1fr', lg: '4fr 2fr' }}
        gap={5}
        mt={5}
        alignItems="stretch"
      >
        <WorkDistributionChart workstations={workstations} />
        <ApprovalSummaryPanel
          designReviews={designReviews}
          workstations={workstations}
        />
      </Grid>

      {/* Needs Attention + Design chart */}
      <Grid
        templateColumns={{ base: '1fr', lg: '2fr 4fr' }}
        gap={5}
        mt={5}
        alignItems="stretch"
      >
        <NeedsAttentionPanel
          projects={projects}
          designReviews={designReviews}
          transfers={transfers}
        />
        <WorkDistributionChart
          workstations={designWorkstations}
          title="Design Work Distribution"
        />
      </Grid>

      {/* Recent Activities */}
      <RecentActivitiesSection logs={logs} isLoading={isLoadingLogs} />
    </Box>
  );
};
