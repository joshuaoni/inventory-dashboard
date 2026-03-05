import { useEffect, useMemo, useState } from 'react';
import { Box, Grid, Flex, Text, Input } from '@chakra-ui/react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { useWorkstationStore } from '../store/workstationStore';
import { fetchAllProjects } from '../api/projects';
import { fetchTransfers, fetchWaitTimeStats } from '../api/transfers';
import { fetchAllUsers } from '../api/personnel';
import { fetchActivityLogs } from '../api/logs';
import type { ProjectsApiResponse, ProjectApiResponse } from '../api/projects';
import type {
  TransfersListResponse,
  TransferApiResponse,
  WaitTimeStatsResponse,
} from '../api/transfers';
import type { UsersApiResponse } from '../api/personnel';
import type { ActivityLogsResponse, ActivityLog } from '../api/logs';
import { friendlyLogParts } from '../api/logs';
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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { LoadingScreen } from '../components/LoadingScreen';
import { formatDateTimeShort } from '../utils/dateFormat';

const STATUS_COLORS: Record<string, string> = {
  Pending: '#E8A838',
  Approved: '#5CB882',
  Received: '#5BAFA6',
  Rejected: '#E07070',
  Paused: '#8B7EC8',
};

const TRANSFER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  COMPLETED: 'Approved',
  RECEIVED: 'Received',
  REJECTED: 'Rejected',
  PAUSED: 'Paused',
};

export const AdminDashboard = () => {
  const token = useAuthStore((s) => s.token);
  const { currentUserProfile } = useAuthStore();
  const {
    workstations,
    isLoadingWorkstations,
    workstationsError,
    fetchWorkstations,
  } = useWorkstationStore();

  const isAdmin = currentUserProfile?.role === 'ADMIN';

  const [waitTimeFrom, setWaitTimeFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [waitTimeTo, setWaitTimeTo] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [waitTimeProjectId, setWaitTimeProjectId] = useState<string>('');

  const {
    data: projectsData,
    isLoading: isLoadingProjects,
    error: projectsError,
  } = useQuery<ProjectsApiResponse>({
    queryKey: ['adminDashboardProjects', token],
    queryFn: () => fetchAllProjects(token ?? undefined),
    enabled: !!token && isAdmin,
  });

  const {
    data: transfersData,
    isLoading: isLoadingTransfers,
    error: transfersError,
  } = useQuery<TransfersListResponse>({
    queryKey: ['adminDashboardTransfers', token],
    queryFn: () => fetchTransfers(undefined, token ?? undefined),
    enabled: !!token && isAdmin,
  });

  const { data: usersData, isLoading: isLoadingUsers } =
    useQuery<UsersApiResponse>({
      queryKey: ['adminDashboardUsers', token],
      queryFn: () => fetchAllUsers(token ?? undefined),
      enabled: !!token && isAdmin,
    });

  const { data: logsData, isLoading: isLoadingLogs } =
    useQuery<ActivityLogsResponse>({
      queryKey: ['adminDashboardLogs', token],
      queryFn: () => fetchActivityLogs({ limit: 10 }, token ?? undefined),
      enabled: !!token && isAdmin,
    });

  const { data: waitTimeData, isLoading: isLoadingWaitTime } =
    useQuery<WaitTimeStatsResponse>({
      queryKey: [
        'waitTimeStats',
        token,
        waitTimeFrom,
        waitTimeTo,
        waitTimeProjectId,
      ],
      queryFn: () =>
        fetchWaitTimeStats(
          {
            from: waitTimeFrom,
            to: waitTimeTo,
            ...(waitTimeProjectId ? { projectId: waitTimeProjectId } : {}),
          },
          token ?? undefined
        ),
      enabled: !!token && isAdmin,
    });

  useEffect(() => {
    if (
      isAdmin &&
      token &&
      workstations.length === 0 &&
      !isLoadingWorkstations
    ) {
      void fetchWorkstations(token);
    }
  }, [
    isAdmin,
    token,
    workstations.length,
    isLoadingWorkstations,
    fetchWorkstations,
  ]);

  const allProjects = useMemo(() => {
    if (!projectsData) return [];
    if (Array.isArray(projectsData)) return projectsData;
    if (projectsData.projects) return projectsData.projects;
    if (projectsData.data) return projectsData.data;
    return [];
  }, [projectsData]);

  const transfers = transfersData?.transfers ?? [];
  const users = usersData?.data ?? [];
  const logs = logsData?.logs ?? [];

  // ── KPI values ──
  const totalProjects = allProjects.length;
  const completedProjects = allProjects.filter(
    (p) => (p.status ?? '').toUpperCase() === 'COMPLETED'
  ).length;
  const pausedProjects = allProjects.filter(
    (p) => (p.status ?? '').toUpperCase() === 'PAUSED'
  ).length;
  const pendingTransfers = transfers.filter((t) => {
    if (t.status !== 'PENDING') return false;
    const fromId =
      typeof t.fromStation === 'string' ? t.fromStation : t.fromStation?._id;
    const toId =
      typeof t.toStation === 'string' ? t.toStation : t.toStation?._id;
    if (fromId && toId && fromId === toId) return false;
    return true;
  }).length;
  const totalWorkstations = workstations.length;
  const totalPersonnel = users.length;

  const totalUnitsInPipeline = useMemo(() => {
    return allProjects
      .filter((p) => (p.status ?? '').toUpperCase() !== 'COMPLETED')
      .reduce((sum, p) => sum + (p.quantity ?? 0), 0);
  }, [allProjects]);

  const overdueProjects = useMemo(() => {
    const now = new Date();
    const done = ['COMPLETED', 'DELIVERED', 'ARCHIVED'];
    return allProjects.filter((p) => {
      const status = (p.status ?? '').toUpperCase();
      if (done.includes(status)) return false;
      const dl = p.deadline;
      if (!dl || typeof dl !== 'string') return false;
      const d = new Date(dl);
      return !isNaN(d.getTime()) && d < now;
    });
  }, [allProjects]);

  const overdueCount = overdueProjects.length;

  const transferApprovalRate = useMemo(() => {
    if (transfers.length === 0) return null;
    const approved = transfers.filter(
      (t) => t.status === 'COMPLETED' || t.status === 'RECEIVED'
    );
    return Math.round((approved.length / transfers.length) * 100);
  }, [transfers]);

  // ── Chart data ──
  const pipelineOverviewData = useMemo(() => {
    let totalIncoming = 0;
    let totalInProgress = 0;
    workstations.forEach((ws) => {
      totalIncoming += ws.incoming ?? 0;
      totalInProgress += (ws as any).inProgress ?? 0;
    });
    return [
      { name: 'Incoming', value: totalIncoming, fill: '#6B8DE3' },
      { name: 'In Progress', value: totalInProgress, fill: '#E8A838' },
      { name: 'Paused', value: pausedProjects, fill: '#E07070' },
    ];
  }, [workstations, pausedProjects]);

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

  const workstationUtilizationData = useMemo(() => {
    return workstations
      .map((ws) => ({
        name: ws.name,
        units:
          (ws.incoming ?? 0) +
          ((ws as any).inProgress ?? 0) +
          ((ws as any).completed ?? 0),
      }))
      .sort((a, b) => b.units - a.units);
  }, [workstations]);

  const transferStatusData = useMemo(() => {
    const counters: Record<string, number> = {};
    transfers.forEach((t) => {
      const status = t.status === 'IN_TRANSIT' ? 'PENDING' : t.status;
      const label = TRANSFER_STATUS_LABELS[status] ?? status;
      counters[label] = (counters[label] ?? 0) + 1;
    });
    return Object.entries(counters).map(([name, value]) => ({ name, value }));
  }, [transfers]);

  const projectsTrendData = useMemo(() => {
    return buildProjectsTrend(allProjects);
  }, [allProjects]);

  const recentProjects = useMemo(() => {
    return [...allProjects]
      .sort((a, b) => {
        const da = a.createdAt ?? a.startDate ?? '';
        const db = b.createdAt ?? b.startDate ?? '';
        return db.localeCompare(da);
      })
      .slice(0, 5);
  }, [allProjects]);

  const entityNames = useMemo(() => {
    const map: Record<string, string> = {};
    workstations.forEach((ws) => {
      map[ws.id] = ws.name;
    });
    allProjects.forEach((p) => {
      map[p._id] = p.projectName;
    });
    return map;
  }, [workstations, allProjects]);

  // ── Loading / error states ──
  const isLoading =
    isLoadingProjects ||
    isLoadingTransfers ||
    isLoadingUsers ||
    (isLoadingWorkstations && workstations.length === 0);

  if (!isAdmin) {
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
            Projects:{' '}
            {projectsError instanceof Error
              ? projectsError.message
              : String(projectsError)}
          </Text>
        )}
        {transfersError && (
          <Text fontSize="14px" color="#4A5565">
            Transfers:{' '}
            {transfersError instanceof Error
              ? transfersError.message
              : String(transfersError)}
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
      <Flex
        flexDirection={{ base: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ base: 'stretch', md: 'flex-end' }}
        gap={4}
        mb={6}
      >
        <Box>
          <Text
            fontSize={{ base: '20px', md: '24px' }}
            fontWeight={600}
            color="#111723"
            mb={1}
          >
            Dashboard
          </Text>
          <Text fontSize="14px" color="#4A5565">
            Overview of projects, workstations, and transfers across the system.
          </Text>
        </Box>
      </Flex>

      {/* ── KPI cards ── */}
      <Grid
        templateColumns={{
          base: 'repeat(2, minmax(0, 1fr))',
          md: 'repeat(4, minmax(0, 1fr))',
        }}
        gap={4}
        mb={8}
      >
        <KpiCard label="Total projects" value={totalProjects} />
        <KpiCard
          label="Overdue projects"
          value={overdueCount}
          color={overdueCount > 0 ? '#E53E3E' : undefined}
        />
        <KpiCard label="Completed projects" value={completedProjects} />
        <KpiCard label="Paused projects" value={pausedProjects} />
        <KpiCard label="Pending transfers" value={pendingTransfers} />
        <KpiCard label="Units in pipeline" value={totalUnitsInPipeline} />
        <KpiCard label="Workstations" value={totalWorkstations} />
        <KpiCard label="Personnel" value={totalPersonnel} />
        <KpiCard
          label="Transfers approved"
          value={
            transferApprovalRate !== null ? `${transferApprovalRate}%` : '—'
          }
        />
      </Grid>

      {/* ── Charts row 1: Pipeline overview + Transfer status breakdown ── */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }}
        gap={6}
        mb={6}
      >
        <ChartCard title="Pipeline overview">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pipelineOverviewData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {pipelineOverviewData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Transfer approval breakdown">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={transferStatusData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                dataKey="value"
                nameKey="name"
                label={({ name, percent }) =>
                  `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                labelLine={false}
                fontSize={11}
              >
                {transferStatusData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={STATUS_COLORS[entry.name] ?? '#CBD5E1'}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </Grid>

      {/* ── Charts row 2: Workstation throughput + Workstation utilization ── */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }}
        gap={6}
        mb={6}
      >
        <ChartCard title="Workstation throughput">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={workstationChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar
                dataKey="Incoming"
                stackId="status"
                fill="#6B8DE3"
                radius={[0, 0, 0, 0]}
              />
              <Bar dataKey="In Progress" stackId="status" fill="#E8A838" />
              <Bar
                dataKey="Transferred"
                stackId="status"
                fill="#5CB882"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Workstation utilization (total units)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={workstationUtilizationData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} fontSize={12} />
              <YAxis type="category" dataKey="name" fontSize={11} width={100} />
              <Tooltip />
              <Bar dataKey="units" fill="#6B8DE3" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </Grid>

      {/* ── Charts row 3: Transfers over time + Completion trend ── */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }}
        gap={6}
        mb={8}
      >
        <ChartCard title="Transfers created over time">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={buildTransfersOverTime(transfers)}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#6B8DE3"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Projects over time">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={projectsTrendData}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="Created"
                stroke="#6B8DE3"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="Completed"
                stroke="#5CB882"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </Grid>

      {/* ── Wait time by receiving station (date range + project filter) ── */}
      <Grid templateColumns={{ base: '1fr', md: '1fr' }} gap={6} mb={8}>
        <Box borderWidth="1px" borderRadius="12px" p={4}>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
            mb={1}
          >
            <Text fontSize="14px" fontWeight={500} color="#111723">
              Wait time by receiving station (hours)
            </Text>
            <Flex gap={3} alignItems="center" flexWrap="wrap">
              <Text fontSize="12px" color="#4A5565" whiteSpace="nowrap">
                Project
              </Text>
              <select
                value={waitTimeProjectId}
                onChange={(e) => setWaitTimeProjectId(e.target.value)}
                style={{
                  width: '200px',
                  height: '32px',
                  padding: '0 8px',
                  fontSize: '14px',
                  border: '1px solid #E2E8F0',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                }}
              >
                <option value="">All projects</option>
                {allProjects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.projectName ?? p.projectCode ?? p._id}
                  </option>
                ))}
              </select>
              <Text fontSize="12px" color="#4A5565" whiteSpace="nowrap">
                From
              </Text>
              <Input
                type="date"
                size="sm"
                width="140px"
                value={waitTimeFrom}
                onChange={(e) => setWaitTimeFrom(e.target.value)}
                borderColor="#E2E8F0"
              />
              <Text fontSize="12px" color="#4A5565" whiteSpace="nowrap">
                To
              </Text>
              <Input
                type="date"
                size="sm"
                width="140px"
                value={waitTimeTo}
                onChange={(e) => setWaitTimeTo(e.target.value)}
                borderColor="#E2E8F0"
              />
            </Flex>
          </Flex>
          <Text fontSize="12px" color="#4A5565" mb={2}>
            Each bar is a receiving station. Stations are sorted A–Z by name on
            the x-axis. Wait time = time from when the transfer was ready until
            the station started the job.
          </Text>
          <Box h="280px">
            {isLoadingWaitTime ? (
              <Flex h="100%" align="center" justify="center">
                <Text color="#4A5565">Loading...</Text>
              </Flex>
            ) : !waitTimeData?.byStation?.length ? (
              <Flex h="100%" align="center" justify="center">
                <Text color="#4A5565">
                  No wait time data for the selected filters (date range and
                  project).
                </Text>
              </Flex>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={waitTimeData.byStation.map((s) => ({
                    name: s.stationName,
                    hours: s.averageWaitTimeHours,
                    count: s.totalTransfers,
                  }))}
                  margin={{ top: 10, right: 20, left: 0, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    fontSize={11}
                    angle={-35}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis
                    fontSize={12}
                    label={{
                      value: 'Avg hours',
                      angle: -90,
                      position: 'insideLeft',
                    }}
                  />
                  <Tooltip
                    formatter={(value: number | undefined) => [
                      `${Number(value ?? 0).toFixed(2)} hrs`,
                      'Avg wait time',
                    ]}
                    labelFormatter={(label, payload) =>
                      payload?.[0]?.payload?.count != null
                        ? `${label} (${payload[0].payload.count} transfers)`
                        : label
                    }
                  />
                  <Bar
                    dataKey="hours"
                    fill="#5BAFA6"
                    radius={[4, 4, 0, 0]}
                    name="Avg wait (hrs)"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Box>
        </Box>
      </Grid>

      {/* ── Bottom panels: Recent activity + Recent projects + Quick actions ── */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(2, minmax(0, 1fr))' }}
        gap={6}
        mb={6}
      >
        {/* Recent activity */}
        <Box borderWidth="1px" borderRadius="12px" p={4}>
          <Text fontSize="14px" fontWeight={600} color="#111723" mb={3}>
            Recent activity
          </Text>
          {isLoadingLogs ? (
            <Text fontSize="13px" color="#4A5565">
              Loading...
            </Text>
          ) : logs.length === 0 ? (
            <Text fontSize="13px" color="#4A5565">
              No recent activity.
            </Text>
          ) : (
            <Flex flexDirection="column" gap={2}>
              {logs.map((log) => (
                <ActivityLogRow
                  key={log._id}
                  log={log}
                  entityNames={entityNames}
                />
              ))}
            </Flex>
          )}
        </Box>

        {/* Overdue projects */}
        <Box borderWidth="1px" borderRadius="12px" p={4}>
          <Text fontSize="14px" fontWeight={600} color="#111723" mb={3}>
            Overdue projects
          </Text>
          {overdueProjects.length === 0 ? (
            <Text fontSize="13px" color="#4A5565">
              No overdue projects.
            </Text>
          ) : (
            <Flex flexDirection="column" gap={2}>
              {overdueProjects.slice(0, 5).map((p) => (
                <OverdueProjectRow key={p._id} project={p} />
              ))}
              {overdueProjects.length > 5 && (
                <Text fontSize="12px" color="#718096" mt={1}>
                  <Link
                    to="/projects"
                    style={{ color: '#1447E6', fontWeight: 500 }}
                  >
                    View all projects →
                  </Link>
                </Text>
              )}
            </Flex>
          )}
        </Box>

        {/* Recently created projects */}
        <Box borderWidth="1px" borderRadius="12px" p={4}>
          <Text fontSize="14px" fontWeight={600} color="#111723" mb={3}>
            Recently created projects
          </Text>
          {recentProjects.length === 0 ? (
            <Text fontSize="13px" color="#4A5565">
              No projects yet.
            </Text>
          ) : (
            <Flex flexDirection="column" gap={2}>
              {recentProjects.map((p) => (
                <RecentProjectRow key={p._id} project={p} />
              ))}
            </Flex>
          )}
        </Box>
      </Grid>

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
          title="Pending requests"
          description="Review transfer orders and pause requests."
          href="/pending-requests"
        />
      </Grid>
    </Box>
  );
};

// ── Sub-components ──

interface KpiCardProps {
  label: string;
  value: number | string;
  color?: string;
}

const KpiCard = ({ label, value, color }: KpiCardProps) => (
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
    <Text
      fontSize={{ base: '20px', md: '24px' }}
      fontWeight={600}
      color={color ?? '#111723'}
    >
      {value}
    </Text>
  </Box>
);

const ChartCard = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <Box borderWidth="1px" borderRadius="12px" p={4}>
    <Text fontSize="14px" fontWeight={500} color="#111723" mb={2}>
      {title}
    </Text>
    <Box h="260px">{children}</Box>
  </Box>
);

interface QuickActionCardProps {
  title: string;
  description: string;
  href: string;
}

const QuickActionCard = ({
  title,
  description,
  href,
}: QuickActionCardProps) => (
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

const ActivityLogRow = ({
  log,
  entityNames,
}: {
  log: ActivityLog;
  entityNames?: Record<string, string>;
}) => {
  const parts = friendlyLogParts(log, entityNames);
  const timeAgo = formatTimeAgo(log.createdAt);

  return (
    <Flex
      justifyContent="space-between"
      alignItems="flex-start"
      py={2}
      borderBottomWidth="1px"
      borderColor="#F0F0F0"
      _last={{ borderBottomWidth: 0 }}
    >
      <Box flex={1} mr={2}>
        <Text fontSize="13px" color="#111723" lineClamp={2}>
          {parts.before}
          {parts.entity && (
            <Text as="span" fontWeight={600}>
              {' '}
              {parts.entity}
            </Text>
          )}
          {parts.after && <>{parts.after}</>}
        </Text>
      </Box>
      <Text fontSize="11px" color="#A0AEC0" whiteSpace="nowrap" mt="2px">
        {timeAgo}
      </Text>
    </Flex>
  );
};

const OverdueProjectRow = ({ project }: { project: ProjectApiResponse }) => {
  const navigate = useNavigate();
  const dueDisplay = project.deadline
    ? formatDateTimeShort(project.deadline)
    : '—';
  return (
    <Flex
      justifyContent="space-between"
      alignItems="center"
      py={2}
      borderBottomWidth="1px"
      borderColor="#F0F0F0"
      _last={{ borderBottomWidth: 0 }}
      _hover={{ bg: 'gray.50' }}
      cursor="pointer"
      onClick={() => navigate(`/projects/${project._id}`)}
    >
      <Box flex={1} mr={2}>
        <Text fontSize="13px" fontWeight={500} color="#111723" lineClamp={1}>
          {project.projectName}
        </Text>
        <Text fontSize="12px" color="#E53E3E">
          Due {dueDisplay}
        </Text>
      </Box>
      <Text fontSize="12px" color="#718096">
        View →
      </Text>
    </Flex>
  );
};

const RecentProjectRow = ({ project }: { project: ProjectApiResponse }) => {
  const status: string = project.status ?? 'Unknown';
  const statusColor =
    status === 'Active'
      ? '#6B8DE3'
      : status === 'In Progress' || status === 'PENDING'
        ? '#E8A838'
        : status === 'Completed' || status === 'COMPLETED'
          ? '#5CB882'
          : status === 'On Hold' || status === 'PAUSED'
            ? '#E07070'
            : '#94A3B8';

  return (
    <Flex
      justifyContent="space-between"
      alignItems="center"
      py={2}
      borderBottomWidth="1px"
      borderColor="#F0F0F0"
      _last={{ borderBottomWidth: 0 }}
    >
      <Box flex={1} mr={2}>
        <Text fontSize="13px" fontWeight={500} color="#111723" lineClamp={1}>
          {project.projectName}
        </Text>
        <Text fontSize="12px" color="#718096">
          {project.quantity ?? 0} units ·{' '}
          {project.projectCode ?? project._id.slice(-6)}
        </Text>
      </Box>
      <Box
        px={2}
        py={0.5}
        borderRadius="6px"
        bg={`${statusColor}15`}
        flexShrink={0}
      >
        <Text fontSize="11px" fontWeight={500} color={statusColor}>
          {status}
        </Text>
      </Box>
    </Flex>
  );
};

// ── Helpers ──

function buildTransfersOverTime(transfers: TransferApiResponse[]) {
  const counts: Record<string, number> = {};
  transfers.forEach((t) => {
    const day = t.createdAt
      ? new Date(t.createdAt).toISOString().slice(0, 10)
      : 'Unknown';
    counts[day] = (counts[day] ?? 0) + 1;
  });
  return Object.entries(counts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));
}

function buildProjectsTrend(projects: ProjectApiResponse[]) {
  const allDates = new Set<string>();
  const createdCounts: Record<string, number> = {};
  const completedCounts: Record<string, number> = {};

  projects.forEach((p) => {
    const createdDay =
      (p.createdAt ?? p.startDate)
        ? new Date((p.createdAt ?? p.startDate)!).toISOString().slice(0, 10)
        : null;
    if (createdDay) {
      createdCounts[createdDay] = (createdCounts[createdDay] ?? 0) + 1;
      allDates.add(createdDay);
    }

    if ((p.status ?? '').toUpperCase() === 'COMPLETED') {
      const completedDay =
        (p.updatedAt ?? p.createdAt)
          ? new Date((p.updatedAt ?? p.createdAt)!).toISOString().slice(0, 10)
          : null;
      if (completedDay) {
        completedCounts[completedDay] =
          (completedCounts[completedDay] ?? 0) + 1;
        allDates.add(completedDay);
      }
    }
  });

  return [...allDates].sort().map((date) => ({
    date,
    Created: createdCounts[date] ?? 0,
    Completed: completedCounts[date] ?? 0,
  }));
}

function formatTimeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}
