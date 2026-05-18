import { useState, useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActivityLog } from '../../../api/logs';
import { formatLogUserName, friendlyLogParts } from '../../../api/logs';

const PAGE_SIZE = 6;

const RESOURCE_LABELS: Record<string, string> = {
  auth: 'Authentication',
  project: 'Project',
  station: 'Workstation',
  transfer: 'Transfer',
  user: 'Users',
  category: 'Category',
  department: 'Department',
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const period = hours >= 12 ? 'p.m.' : 'a.m.';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${period}`;
}

function formatDateLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const logDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (logDay.getTime() === today.getTime()) return 'Today';
  if (logDay.getTime() === yesterday.getTime()) return 'Yesterday';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function resolveDisplayText(
  log: ActivityLog,
  entityNames: Record<string, string>,
): { actor: string; text: string } {
  const actor = formatLogUserName(log);

  // Prefer the backend message — it already contains full context
  const raw = log.message?.trim();
  if (raw) {
    const actorPrefix = `${actor} `;
    const text = raw.startsWith(actorPrefix) ? raw.slice(actorPrefix.length) : raw;
    return { actor, text };
  }

  // Fallback: derive from path/metadata
  const parts = friendlyLogParts(log, entityNames);
  const prefix = `${actor} `;
  const before = parts.before.startsWith(prefix)
    ? parts.before.slice(prefix.length)
    : parts.before;
  const chunks = [before.trim(), parts.entity?.trim(), parts.after?.trim()].filter(Boolean);
  return { actor, text: chunks.join(' ') };
}

function LogEntry({ log, entityNames }: { log: ActivityLog; entityNames: Record<string, string> }) {
  const { actor, text } = resolveDisplayText(log, entityNames);
  const resourceLabel = RESOURCE_LABELS[log.resource?.toLowerCase()] ?? log.resource;
  const comment =
    typeof log.metadata?.comment === 'string' && log.metadata.comment
      ? log.metadata.comment
      : null;

  return (
    <Box px={5} py="14px" borderBottom="1px solid" borderColor="#F0F2F5" _last={{ borderBottom: 'none' }}>
      <Flex justify="space-between" align="flex-start">
        <Box flex={1} mr={4} color="#102A3C">
          <Text fontSize="13px" lineHeight="1.5">
            <Box as="span" fontWeight={600}>{actor}{' '}</Box>
            {text}
          </Text>
          <Flex color="#8896A5" fontSize="12px" gap={2} align="center" mt="2px">
            <Text>{formatTime(log.createdAt)}</Text>
            {resourceLabel && (
              <>
                <Text>•</Text>
                <Text textTransform="capitalize">{resourceLabel}</Text>
              </>
            )}
          </Flex>
        </Box>
        <Text fontSize="12px" color="#8896A5" whiteSpace="nowrap" flexShrink={0}>
          {formatDateLabel(log.createdAt)}
        </Text>
      </Flex>

      {comment && (
        <Box
          bg="#F8F8F8"
          border="1px solid #D1D5DB"
          borderRadius="8px"
          p={3}
          mt={3}
          maxW="480px">
          <Text fontSize="13px" color="#111723">{comment}</Text>
        </Box>
      )}
    </Box>
  );
}

interface RecentActivitiesSectionProps {
  logs: ActivityLog[];
  isLoading?: boolean;
  entityNames?: Record<string, string>;
}

export const RecentActivitiesSection = ({
  logs,
  isLoading,
  entityNames = {},
}: RecentActivitiesSectionProps) => {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(logs.length / PAGE_SIZE));

  useEffect(() => { setPage(0); }, [logs]);
  const paged = logs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <Box mt={5} border="1px solid" borderColor="#E7EBF0" borderRadius="12px" overflow="hidden">
      <Flex bg="#102A3C" px={5} py={4} justify="space-between" align="center">
        <Text fontSize="15px" fontWeight={600} color="white">Recent Activities</Text>
        <Flex align="center" gap={1}>
          <Flex
            as="button" w="26px" h="26px" align="center" justify="center"
            borderRadius="6px" cursor="pointer" _hover={{ bg: 'rgba(255,255,255,0.08)' }}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            opacity={page === 0 ? 0.4 : 1}>
            <ChevronLeft size={18} color="white" />
          </Flex>
          <Flex
            as="button" w="26px" h="26px" align="center" justify="center"
            borderRadius="6px" cursor="pointer" _hover={{ bg: 'rgba(255,255,255,0.08)' }}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            opacity={page >= totalPages - 1 ? 0.4 : 1}>
            <ChevronRight size={18} color="white" />
          </Flex>
        </Flex>
      </Flex>

      <Box bg="white">
        {isLoading ? (
          <Flex px={5} py={4}>
            <Text fontSize="13px" color="#8896A5">Loading activities…</Text>
          </Flex>
        ) : paged.length === 0 ? (
          <Flex px={5} py={4}>
            <Text fontSize="13px" color="#8896A5">No recent activity.</Text>
          </Flex>
        ) : (
          paged.map((log) => (
            <LogEntry key={log._id ?? log.id} log={log} entityNames={entityNames} />
          ))
        )}
      </Box>
    </Box>
  );
};
