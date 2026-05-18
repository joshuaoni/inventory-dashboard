import { Grid } from '@chakra-ui/react';
import { KpiCard } from './KpiCard';
import type { DashboardStats } from '../../api/projects';

interface KpiStatsGridProps {
  stats: DashboardStats | undefined;
  isLoadingStats: boolean;
}

export const KpiStatsGrid = ({ stats, isLoadingStats }: KpiStatsGridProps) => {
  const transfers = stats?.transfers;

  return (
    <Grid
      templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
      gap={3}
    >
      {/* Row 1 – project stats */}
      <KpiCard
        label="Total Projects"
        value={stats?.totalProjects ?? 0}
        variant="blue"
        isLoading={isLoadingStats}
      />
      <KpiCard
        label="Overdue Projects"
        value={stats?.overdueProjects ?? 0}
        variant="red"
        isLoading={isLoadingStats}
      />
      <KpiCard
        label="Completed Projects"
        value={stats?.completedProjects ?? 0}
        variant="amber"
        isLoading={isLoadingStats}
      />
      <KpiCard
        label="Delivered Projects"
        value={stats?.deliveredProjects ?? 0}
        variant="green"
        isLoading={isLoadingStats}
      />

      {/* Row 2 – production approval stats */}
      <KpiCard
        label="Submitted Production Approvals"
        value={transfers?.submitted ?? 0}
        variant="blue"
        isLoading={isLoadingStats}
      />
      <KpiCard
        label="Rejected Production Approvals"
        value={transfers?.rejected ?? 0}
        variant="red"
        isLoading={isLoadingStats}
      />
      <KpiCard
        label="Pending Production Approvals"
        value={transfers?.pending ?? 0}
        variant="amber"
        isLoading={isLoadingStats}
      />
      <KpiCard
        label="Approved Production Approvals"
        value={transfers?.approved ?? 0}
        variant="green"
        isLoading={isLoadingStats}
      />
    </Grid>
  );
};
