import { Grid } from '@chakra-ui/react';
import { useMemo } from 'react';
import { KpiCard } from './KpiCard';
import type { DashboardStats } from '../../../api/projects';
import type { ProjectApiResponse } from '../../../api/projects';
import type { TransferApiResponse } from '../../../api/transfers';

interface KpiStatsGridProps {
  stats: DashboardStats | undefined;
  projects: ProjectApiResponse[];
  transfers: TransferApiResponse[];
  isLoadingStats: boolean;
  isLoadingProjects: boolean;
  isLoadingTransfers: boolean;
}

export const KpiStatsGrid = ({
  stats,
  projects,
  transfers,
  isLoadingStats,
  isLoadingProjects,
  isLoadingTransfers,
}: KpiStatsGridProps) => {
  const deliveredCount = useMemo(
    () => projects.filter((p) => (p.status ?? '').toUpperCase() === 'DELIVERED').length,
    [projects],
  );

  const approvalCounts = useMemo(() => {
    let submitted = 0;
    let rejected = 0;
    let pending = 0;
    let approved = 0;
    transfers.forEach((t) => {
      submitted++;
      const s = (t.status ?? '').toUpperCase();
      if (s === 'REJECTED') rejected++;
      else if (s === 'PENDING' || s === 'IN_TRANSIT') pending++;
      else if (s === 'COMPLETED' || s === 'RECEIVED') approved++;
    });
    return { submitted, rejected, pending, approved };
  }, [transfers]);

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
        value={deliveredCount}
        variant="green"
        isLoading={isLoadingProjects}
      />

      {/* Row 2 – production approval stats */}
      <KpiCard
        label="Submitted Production Approvals"
        value={approvalCounts.submitted}
        variant="blue"
        isLoading={isLoadingTransfers}
      />
      <KpiCard
        label="Rejected Production Approvals"
        value={approvalCounts.rejected}
        variant="red"
        isLoading={isLoadingTransfers}
      />
      <KpiCard
        label="Pending Production Approvals"
        value={approvalCounts.pending}
        variant="amber"
        isLoading={isLoadingTransfers}
      />
      <KpiCard
        label="Approved Production Approvals"
        value={approvalCounts.approved}
        variant="green"
        isLoading={isLoadingTransfers}
      />
    </Grid>
  );
};
