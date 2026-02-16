import { useEffect, useState } from 'react';
import { Box, Flex, Text, Input, Spinner, Button } from '@chakra-ui/react';
import { useAuthStore } from '../store/authStore';
import {
  fetchActivityLogs,
  type ActivityLog,
  type ActivityLogsQuery,
} from '../api/logs';
import { formatDateTimeShort } from '../utils/dateFormat';
import { Meta4ERPTable, type TableColumn } from '../components/ui/Meta4ERPTable';

/** User-friendly labels for action codes */
const ACTION_LABELS: Record<string, string> = {
  LOGIN: 'Logged in',
  LOGOUT: 'Logged out',
  CREATE: 'Created',
  UPDATE: 'Updated',
  DELETE: 'Deleted',
  VIEW: 'Viewed',
  START_PROJECT: 'Started project',
  TRANSFER: 'Transfer created',
  APPROVE: 'Approved',
  RECEIVE: 'Received transfer',
  ASSIGN: 'Assigned',
  UNASSIGN: 'Unassigned',
  OTHER: 'Other',
};

function getActionLabel(log: ActivityLog): string {
  if (log.message && log.message.trim().length > 0 && log.message.length <= 120) {
    return log.message.trim();
  }
  return ACTION_LABELS[log.action] ?? log.action;
}

export const ActivityLogsPage = () => {
  const token = useAuthStore((s) => s.token);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<ActivityLogsQuery>({
    page: 1,
    limit: 20,
  });

  const fetchLogs = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchActivityLogs(query, token);
      setLogs(res.logs);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load activity logs'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, query.action, query.resource, query.search, query.page, query.limit]);

  const handleFilterChange =
    (field: keyof ActivityLogsQuery) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value || undefined;
      setQuery((prev) => ({
        ...prev,
        [field]: value,
        page: 1,
      }));
    };

  const columns: TableColumn<ActivityLog>[] = [
    {
      key: 'createdAt',
      label: 'Time',
      render: (log) => <Text>{formatDateTimeShort(log.createdAt)}</Text>,
    },
    {
      key: 'user',
      label: 'User',
      render: (log) => {
        const user =
          log.user && typeof log.user === 'object'
            ? `${log.user.firstName ?? ''} ${log.user.lastName ?? ''}`.trim() ||
              log.user.email ||
              '—'
            : '—';
        return <Text>{user}</Text>;
      },
    },
    {
      key: 'action',
      label: 'Action',
      render: (log) => <Text>{getActionLabel(log)}</Text>,
    },
    { key: 'resource', label: 'Resource' },
    { key: 'method', label: 'Method' },
    {
      key: 'path',
      label: 'Path',
      render: (log) => (
        <Text maxW="260px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
          {log.path}
        </Text>
      ),
    },
    {
      key: 'message',
      label: 'Message',
      render: (log) => (
        <Text maxW="320px" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap">
          {log.message || '—'}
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
        Recent actions across projects, workstations, users and transfers.
      </Text>

      <Flex gap={3} mb={4} wrap="wrap">
        <Input
          placeholder="Search path or message"
          value={query.search ?? ''}
          onChange={handleFilterChange('search')}
          maxW="260px"
          size="sm"
        />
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
          {error}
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
              No activity logs found for the current filters.
            </Text>
          </Box>
        )}

        {pagination.totalPages > 1 && (
          <Flex
            mt={4}
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={3}
          >
            <Text fontSize="14px" color="#4A5565">
              Page {pagination.page} of {pagination.totalPages}
              {pagination.total > 0 &&
                ` (${pagination.total} total)`}
            </Text>
            <Flex gap={2}>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() =>
                  setQuery((q) => ({ ...q, page: (q.page ?? 1) - 1 }))
                }
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setQuery((q) => ({ ...q, page: (q.page ?? 1) + 1 }))
                }
              >
                Next
              </Button>
            </Flex>
          </Flex>
        )}
      </Box>
    </Box>
  );
};

