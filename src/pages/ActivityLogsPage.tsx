import { useState } from 'react';
import { Box, Flex, Text, Input, Spinner } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { fetchActivityLogs, type ActivityLog, type ActivityLogsQuery } from '../api/logs';
import { Meta4ERPTable, type TableColumn } from '../components/ui/Meta4ERPTable';
import { Meta4ERPSelect } from '../components/ui/Meta4ERPSelect';

const ACTION_OPTIONS = [
  '',
  'LOGIN',
  'LOGOUT',
  'CREATE',
  'UPDATE',
  'DELETE',
  'VIEW',
  'START_PROJECT',
  'TRANSFER',
  'APPROVE',
  'RECEIVE',
  'ASSIGN',
  'UNASSIGN',
  'OTHER',
];

const RESOURCE_OPTIONS = [
  '',
  'project',
  'station',
  'user',
  'category',
  'department',
  'transfer',
  'auth',
  'other',
];

function formatUser(log: ActivityLog): string {
  const u = log.user;
  if (!u) return '—';
  if (typeof u === 'string') return u;
  const parts = [u.firstName, u.lastName].filter(Boolean);
  if (parts.length) return parts.join(' ');
  return u.email ?? '—';
}

export const ActivityLogsPage = () => {
  const token = useAuthStore((s) => s.token);
  const [page, setPage] = useState(1);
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

  const logs = data?.logs ?? [];
  const pagination = data?.pagination;

  const columns: TableColumn<ActivityLog>[] = [
    {
      key: 'user',
      label: 'User',
      render: (item) => (
        <Text fontSize="14px" color="#111723">
          {formatUser(item)}
        </Text>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {item.action ?? '—'}
        </Text>
      ),
    },
    {
      key: 'resource',
      label: 'Resource',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {item.resource ?? '—'}
        </Text>
      ),
    },
    {
      key: 'method',
      label: 'Method',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {item.method ?? '—'}
        </Text>
      ),
    },
    {
      key: 'path',
      label: 'Path',
      width: '200px',
      render: (item) => (
        <Text fontSize="12px" color="#4A5565" title={item.path} css={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2 }}>
          {item.path ?? '—'}
        </Text>
      ),
    },
    {
      key: 'message',
      label: 'Message',
      width: '180px',
      render: (item) => (
        <Text fontSize="12px" color="#4A5565" title={item.message} css={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2 }}>
          {item.message ?? '—'}
        </Text>
      ),
    },
    {
      key: 'createdAt',
      label: 'Date',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {item.createdAt
            ? new Date(item.createdAt).toLocaleString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '—'}
        </Text>
      ),
    },
  ];

  return (
    <Box bg="white" minH="100vh" p={5}>
      <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
        Activity logs
      </Text>
      <Text fontSize="14px" color="#4A5565" mb={5}>
        Platform activity from the backend /api/logs. Filter by action, resource, or search path and message.
      </Text>

      <Flex gap={3} mb={4} wrap="wrap" alignItems="center">
        <Input
          placeholder="Search path or message"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          maxW="240px"
          size="sm"
        />
        <Box width="160px">
          <Meta4ERPSelect
            placeholder="Action"
            options={ACTION_OPTIONS.filter(Boolean).map((a) => ({ value: a, label: a }))}
            value={actionFilter}
            onChange={(v) => {
              setActionFilter((v as string) ?? '');
              setPage(1);
            }}
          />
        </Box>
        <Box width="140px">
          <Meta4ERPSelect
            placeholder="Resource"
            options={RESOURCE_OPTIONS.filter(Boolean).map((r) => ({ value: r, label: r }))}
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
          <Spinner size="sm" />
          <Text fontSize="14px" color="#4A5565">
            Loading logs...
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
          idKey="_id"
        />
        {logs.length === 0 && !isLoading && (
          <Box py={4}>
            <Text fontSize="14px" color="#4A5565" textAlign="center">
              No activity logs found.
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
