import { useMemo, useState } from 'react';
import { Box, Text, Flex } from '@chakra-ui/react';
import { useAuthStore } from '../store/authStore';
import { BreadCrumb } from '../components/ui/Breadcrumb';
import { usePageLoading } from '../hooks/usePageLoading';
import { Meta4Loader } from '../components/ui/Meta4Loader';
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
} from '../components/Dashboard/v2';

function defaultDateRange(): DateRange {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  return { startDate: start, endDate: end, label: 'Last 30 days' };
}

export const AdminDashboardV2 = () => {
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

  const entityNames = useMemo(() => {
    const map: Record<string, string> = {};
    workstations.forEach((ws) => { map[ws.id] = ws.name; });
    projects.forEach((p) => {
      const id = (p as { _id?: string; id?: string })._id ?? (p as { _id?: string; id?: string }).id ?? '';
      if (id) map[id] = (p as { projectName?: string; projectCode?: string }).projectName ?? (p as { projectName?: string; projectCode?: string }).projectCode ?? '';
    });
    transfers.forEach((t) => {
      const tid = t._id ?? t.id;
      if (!tid) return;
      const proj = t.project;
      let name: string | undefined;
      if (typeof proj === 'object' && proj !== null) {
        name = (proj as { projectName?: string; projectCode?: string }).projectName
          ?? (proj as { projectName?: string; projectCode?: string }).projectCode;
      } else if (typeof proj === 'string') {
        name = map[proj]; // project ID — already in map from projects.forEach above
      }
      if (name) map[tid] = name;
    });
    return map;
  }, [workstations, projects, transfers]);

  const designWorkstations = useMemo(() => {
    const filtered = workstations.filter(
      (ws) =>
        (ws.stationType ?? '').toUpperCase() === 'DESIGN' ||
        (ws.category ?? '').toUpperCase() === 'DESIGN',
    );
    return filtered.length > 0 ? filtered : workstations;
  }, [workstations]);

  const isInitialLoading = isLoadingStats || isLoadingProjects;

  usePageLoading(isInitialLoading);

  if (!isAdmin) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="18px" color="#4A5565">
          You do not have permission to view this dashboard.
        </Text>
      </Box>
    );
  }
  if (isInitialLoading) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Meta4Loader size={80} />
      </Flex>
    );
  }

  return (
    <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
      <BreadCrumb segments={[{ label: 'Dashboard' }]} />
      <DashboardHeader
        firstName={currentUserProfile?.firstName ?? ''}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
      />
      <Box
        display="grid"
        gridTemplateColumns={{ base: '1fr', lg: 'repeat(6, 1fr)' }}
        gap={5}
      >
        {/* 1. KPI stats */}
        <Box gridColumn={{ base: '1', lg: '1 / -1' }} order={{ base: 1, lg: 1 }} minW="0">
          <KpiStatsGrid
            stats={stats}
            projects={projects}
            transfers={transfers}
            isLoadingStats={isLoadingStats}
            isLoadingProjects={isLoadingProjects}
            isLoadingTransfers={isLoadingTransfers}
          />
        </Box>

        {/* 2. Projects Overview (Pipeline) */}
        <Box gridColumn={{ base: '1', lg: '1 / -1' }} order={{ base: 2, lg: 2 }} minW="0">
          <ProjectsOverviewSection
            projects={projects}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
          />
        </Box>

        {/* 3 desktop / 4 mobile — Production Work Distribution */}
        <Box gridColumn={{ base: '1', lg: '1 / 5' }} order={{ base: 4, lg: 3 }} display="flex" flexDirection="column" minW="0">
          <WorkDistributionChart workstations={workstations} />
        </Box>

        {/* 4 desktop / 6 mobile — Approval Summary */}
        <Box gridColumn={{ base: '1', lg: '5 / -1' }} order={{ base: 6, lg: 4 }} display="flex" flexDirection="column" minW="0">
          <ApprovalSummaryPanel
            designReviews={designReviews}
            workstations={workstations}
          />
        </Box>

        {/* 5 desktop / 3 mobile — Needs Attention */}
        <Box gridColumn={{ base: '1', lg: '1 / 3' }} order={{ base: 3, lg: 5 }} display="flex" flexDirection="column" minW="0">
          <NeedsAttentionPanel
            projects={projects}
            designReviews={designReviews}
            transfers={transfers}
          />
        </Box>

        {/* 6 desktop / 5 mobile — Design Work Distribution */}
        <Box gridColumn={{ base: '1', lg: '3 / -1' }} order={{ base: 5, lg: 6 }} display="flex" flexDirection="column" minW="0">
          <WorkDistributionChart
            workstations={designWorkstations}
            title="Design Work Distribution"
          />
        </Box>

        {/* 7. Recent Activities */}
        <Box gridColumn={{ base: '1', lg: '1 / -1' }} order={{ base: 7, lg: 7 }} minW="0">
          <RecentActivitiesSection logs={logs} isLoading={isLoadingLogs} entityNames={entityNames} />
        </Box>
      </Box>
    </Box>
  );
};
