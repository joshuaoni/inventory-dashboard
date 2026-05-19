import { useMemo, useState } from 'react';
import { Box, Text } from '@chakra-ui/react';
import { useAuthStore } from '../store/authStore';
import { BreadCrumb } from '../components/ui/Breadcrumb';
import { usePageLoading } from '../hooks/usePageLoading';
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
import type { TransferApiResponse } from '../api/transfers';
import type { WorkstationData } from '../store/workstationStore';

function defaultDateRange(): DateRange {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  return { startDate: start, endDate: end, label: 'Last 30 days' };
}

function isWithinRange(dateStr: string | undefined | null, range: DateRange): boolean {
  if (!dateStr) return true;
  const d = new Date(dateStr);
  return d >= range.startDate && d <= range.endDate;
}

function getStationId(station: string | { _id?: string; id?: string; name?: string } | undefined | null): string | null {
  if (!station) return null;
  if (typeof station === 'string') return station;
  return station._id ?? station.id ?? null;
}

function computeWorkstationActivity(
  workstations: WorkstationData[],
  transfers: TransferApiResponse[],
): WorkstationData[] {
  const inc: Record<string, number> = {};
  const cmp: Record<string, number> = {};
  workstations.forEach((ws) => { inc[ws.id] = 0; cmp[ws.id] = 0; });

  for (const t of transfers) {
    const toId = getStationId(t.toStation);
    const fromId = getStationId(t.fromStation);
    const status = (t.status ?? '').toUpperCase();

    if (toId && toId in inc) inc[toId] += 1;
    if (fromId && fromId in cmp && (status === 'COMPLETED' || status === 'RECEIVED')) {
      cmp[fromId] += 1;
    }
  }

  return workstations.map((ws) => ({
    ...ws,
    incoming: inc[ws.id] ?? 0,
    inProgress: Math.max(0, (inc[ws.id] ?? 0) - (cmp[ws.id] ?? 0)),
    completed: cmp[ws.id] ?? 0,
  }));
}

export const AdminDashboard = () => {
  const { currentUserProfile } = useAuthStore();
  const isAdmin = currentUserProfile?.role === 'ADMIN';

  const [dateRange, setDateRange] = useState<DateRange>(defaultDateRange);

  const {
    stats,
    isLoadingStats,
    projects: allProjects,
    workstations,
    designReviews: allDesignReviews,
    transfers: allTransfers,
    logs,
    isLoadingLogs,
    periodReport,
    isLoadingPeriodReport,
  } = useDashboardData(dateRange);

  const filteredProjects = useMemo(
    () => allProjects.filter((p) => isWithinRange(p.createdAt, dateRange)),
    [allProjects, dateRange],
  );

  const filteredDesignReviews = useMemo(
    () => allDesignReviews.filter((r) => isWithinRange(r.submittedAt, dateRange)),
    [allDesignReviews, dateRange],
  );

  const filteredTransfers = useMemo(
    () => allTransfers.filter((t) => isWithinRange(t.createdAt, dateRange)),
    [allTransfers, dateRange],
  );

  const filteredLogs = useMemo(
    () => logs.filter((l) => isWithinRange(l.createdAt, dateRange)),
    [logs, dateRange],
  );

  const filteredProductionWorkstations = useMemo(
    () => computeWorkstationActivity(workstations, filteredTransfers),
    [workstations, filteredTransfers],
  );

  const filteredDesignWorkstations = useMemo(() => {
    const designWS = workstations.filter(
      (ws) =>
        (ws.stationType ?? '').toUpperCase() === 'DESIGN' ||
        (ws.category ?? '').toUpperCase() === 'DESIGN',
    );
    return computeWorkstationActivity(
      designWS.length > 0 ? designWS : workstations,
      filteredTransfers,
    );
  }, [workstations, filteredTransfers]);

  const entityNames = useMemo(() => {
    const map: Record<string, string> = {};
    workstations.forEach((ws) => { map[ws.id] = ws.name; });
    allProjects.forEach((p) => {
      const id = p._id ?? '';
      if (id) map[id] = p.projectName ?? p.projectCode ?? '';
    });
    allTransfers.forEach((t) => {
      const tid = t._id ?? t.id;
      if (!tid) return;
      const proj = t.project;
      let name: string | undefined;
      if (typeof proj === 'object' && proj !== null) {
        name = (proj as { projectName?: string; projectCode?: string }).projectName
          ?? (proj as { projectName?: string; projectCode?: string }).projectCode;
      } else if (typeof proj === 'string') {
        name = map[proj];
      }
      if (name) map[tid] = name;
    });
    return map;
  }, [workstations, allProjects, allTransfers]);

  usePageLoading(isLoadingStats);
  if (!isAdmin) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="18px" color="#4A5565">
          You do not have permission to view this dashboard.
        </Text>
      </Box>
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
            isLoadingStats={isLoadingStats}
          />
        </Box>

        {/* 2. Projects Overview (Pipeline) */}
        <Box gridColumn={{ base: '1', lg: '1 / -1' }} order={{ base: 2, lg: 2 }} minW="0">
          <ProjectsOverviewSection
            projects={filteredProjects}
            dateRange={dateRange}
          />
        </Box>

        {/* 3 desktop / 4 mobile — Production Work Distribution */}
        <Box gridColumn={{ base: '1', lg: '1 / 5' }} order={{ base: 4, lg: 3 }} display="flex" flexDirection="column" minW="0">
          <WorkDistributionChart workstations={filteredProductionWorkstations} />
        </Box>

        {/* 4 desktop / 6 mobile — Approval Summary */}
        <Box gridColumn={{ base: '1', lg: '5 / -1' }} order={{ base: 6, lg: 4 }} display="flex" flexDirection="column" minW="0">
          <ApprovalSummaryPanel
            designReviews={filteredDesignReviews}
            workstations={filteredProductionWorkstations}
          />
        </Box>

        {/* 5 desktop / 3 mobile — Needs Attention */}
        <Box gridColumn={{ base: '1', lg: '1 / 3' }} order={{ base: 3, lg: 5 }} display="flex" flexDirection="column" minW="0">
          <NeedsAttentionPanel
            report={periodReport}
            isLoading={isLoadingPeriodReport}
          />
        </Box>

        {/* 6 desktop / 5 mobile — Design Work Distribution */}
        <Box gridColumn={{ base: '1', lg: '3 / -1' }} order={{ base: 5, lg: 6 }} display="flex" flexDirection="column" minW="0">
          <WorkDistributionChart
            workstations={filteredDesignWorkstations}
            title="Design Work Distribution"
          />
        </Box>

        {/* 7. Recent Activities */}
        <Box gridColumn={{ base: '1', lg: '1 / -1' }} order={{ base: 7, lg: 7 }} minW="0">
          <RecentActivitiesSection logs={filteredLogs} isLoading={isLoadingLogs} entityNames={entityNames} />
        </Box>
      </Box>
    </Box>
  );
};
