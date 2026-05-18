import { useState, useMemo, useEffect } from 'react';
import { Box, Flex, Text, Input } from '@chakra-ui/react';
import { Meta4Loader } from '../ui/Meta4Loader';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';
import { fetchAllProjects, type ProjectsApiResponse } from '../../api/projects';
import {
  activityTableActivityParts,
  fetchActivityLogs,
  formatLogUserName,
  type ActivityLog,
  type ActivityLogsQuery,
} from '../../api/logs';
import { Meta4ERPTable, type TableColumn } from '../ui/Meta4ERPTable';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';

const ACTION_FILTER_OPTIONS = [
  { value: 'LOGIN', label: 'Logged in' },
  { value: 'LOGOUT', label: 'Logged out' },
  { value: 'CREATE', label: 'Created' },
  { value: 'UPDATE', label: 'Updated' },
  { value: 'DELETE', label: 'Deleted' },
  { value: 'VIEW', label: 'Viewed' },
  { value: 'START_PROJECT', label: 'Started project' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'APPROVE', label: 'Approved' },
  { value: 'RECEIVE', label: 'Received' },
  { value: 'ASSIGN', label: 'Assigned' },
  { value: 'UNASSIGN', label: 'Unassigned' },
];

const RESOURCE_FILTER_OPTIONS = [
  { value: 'project', label: 'Projects' },
  { value: 'station', label: 'Workstations' },
  { value: 'user', label: 'Users' },
  { value: 'transfer', label: 'Transfers' },
  { value: 'auth', label: 'Authentication' },
  { value: 'category', label: 'Categories' },
  { value: 'department', label: 'Departments' },
];

export const ActivityLogs = () => {
  const token = useAuthStore((s) => s.token);
  const { workstations, isLoadingWorkstations, fetchWorkstations } = useWorkstationStore();
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (token && workstations.length === 0 && !isLoadingWorkstations) {
      void fetchWorkstations(token);
    }
  }, [token, workstations.length, isLoadingWorkstations, fetchWorkstations]);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const limit = 25;

  const queryParams: ActivityLogsQuery = {
    page,
    limit,
    ...(search.trim() && { search: search.trim() }),
    ...(actionFilter && { action: actionFilter }),
    ...(resourceFilter && { resource: resourceFilter }),
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ['activity-logs', token, queryParams],
    queryFn: () => fetchActivityLogs(queryParams, token ?? undefined),
    enabled: !!token,
  });

  const { data: projectsData } = useQuery<ProjectsApiResponse>({
    queryKey: ['logsPageProjects', token],
    queryFn: () => fetchAllProjects(token ?? undefined),
    enabled: !!token,
  });

  const entityNames = useMemo(() => {
    const map: Record<string, string> = {};
    workstations.forEach((ws) => { map[ws.id] = ws.name; });
    const projects = projectsData
      ? (Array.isArray(projectsData) ? projectsData : projectsData.projects ?? projectsData.data ?? [])
      : [];
    projects.forEach((p: any) => { if (p._id && p.projectName) map[p._id] = p.projectName; });
    return map;
  }, [workstations, projectsData]);

  const logs = data?.logs ?? [];
  const pagination = data?.pagination;

  const columns: TableColumn<ActivityLog>[] = [
    {
      key: 'user',
      label: 'User',
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {formatLogUserName(item)}
        </Text>
      ),
    },
    {
      key: 'action',
      label: 'Activity',
      width: '360px',
      render: (item) => {
        const activity = activityTableActivityParts(item, entityNames);
        const segments = activity.segments ?? [{ id: 'activity-text', text: activity.text }];
        return (
          <Text fontSize="14px" color="#4A5565">
            {segments.map((segment) => (
              <Text
                as="span"
                key={`${item._id ?? item.id}-table-activity-${segment.id ?? segment.text}`}
                fontWeight={segment.bold ? 600 : 400}>
                {segment.text}
              </Text>
            ))}
          </Text>
        );
      },
    },
    {
      key: 'createdAt',
      label: 'Date',
      render: (item) => (
        <Flex flexDirection="column">
          <Text fontSize="14px" color="#111723">
            {item.createdAt
              ? new Date(item.createdAt).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : '—'}
          </Text>
          <Text fontSize="12px" color="#718096">
            {item.createdAt
              ? new Date(item.createdAt).toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : ''}
          </Text>
        </Flex>
      ),
    },
  ];

  return (
    <Box bg="white" minH="100vh" p={{ base: 4, md: 5 }}>
      <Text fontSize={{ base: '20px', md: '22px' }} fontWeight={600} color="#111723" mb={1}>
        Activity Logs
      </Text>
      <Text fontSize="14px" color="#4A5565" mb={5}>
        See who did what across the platform.
      </Text>

      <Flex gap={3} mb={4} wrap="wrap" alignItems="center">
        <Input
          placeholder="Search..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          maxW={{ base: '100%', md: '240px' }}
          size="sm"
        />
        <Box width={{ base: '100%', md: '160px' }}>
          <Meta4ERPSelect
            placeholder="All actions"
            options={ACTION_FILTER_OPTIONS}
            value={actionFilter}
            onChange={(v) => {
              setActionFilter((v as string) ?? '');
              setPage(1);
            }}
          />
        </Box>
        <Box width={{ base: '100%', md: '160px' }}>
          <Meta4ERPSelect
            placeholder="All areas"
            options={RESOURCE_FILTER_OPTIONS}
            value={resourceFilter}
            onChange={(v) => {
              setResourceFilter((v as string) ?? '');
              setPage(1);
            }}
          />
        </Box>
      </Flex>

      {isLoading && (
        <Flex alignItems="center" gap={2} mb={3}>
          <Meta4Loader size={40} />
          <Text fontSize="14px" color="#4A5565">
            Loading activity...
          </Text>
        </Flex>
      )}

      {error && (
        <Text color="red.500" fontSize="14px" mb={3}>
          {error instanceof Error ? error.message : 'Failed to load activity logs'}
        </Text>
      )}

      {pagination && (
        <Text fontSize="14px" color="#4A5565" mb={2}>
          Page {pagination.page} of {pagination.totalPages} — {pagination.total} total
        </Text>
      )}

      <Box borderWidth="1px" borderRadius="12px" overflow="hidden">
        <Meta4ERPTable<ActivityLog>
          data={logs}
          columns={columns}
          showCheckboxes={false}
          idKey="id"
        />
        {logs.length === 0 && !isLoading && (
          <Box py={4}>
            <Text fontSize="14px" color="#4A5565" textAlign="center">
              No activity found.
            </Text>
          </Box>
        )}
      </Box>

      {pagination && pagination.totalPages > 1 && (
        <Flex gap={2} mt={4} alignItems="center">
          <Text fontSize="14px" color="#4A5565">
            Page:
          </Text>
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            style={{
              padding: '4px 10px',
              border: '1px solid #E5E5E5',
              borderRadius: '6px',
              background: page <= 1 ? '#f5f5f5' : 'white',
              cursor: page <= 1 ? 'not-allowed' : 'pointer',
              fontSize: '14px',
            }}
          >
            Previous
          </button>
          <Text fontSize="14px" color="#111723">
            {page} / {pagination.totalPages}
          </Text>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            disabled={page >= pagination.totalPages}
            style={{
              padding: '4px 10px',
              border: '1px solid #E5E5E5',
              borderRadius: '6px',
              background: page >= pagination.totalPages ? '#f5f5f5' : 'white',
              cursor: page >= pagination.totalPages ? 'not-allowed' : 'pointer',
              fontSize: '14px',
            }}
          >
            Next
          </button>
        </Flex>
      )}
    </Box>
  );
};
