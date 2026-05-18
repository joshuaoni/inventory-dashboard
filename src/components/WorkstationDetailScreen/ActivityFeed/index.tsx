import { useMemo } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Meta4Loader } from '../../ui/Meta4Loader';
import {
  activityTableActivityParts,
  type ActivityLog,
} from '../../../api/logs';
import { useWorkstationStore } from '../../../store/workstationStore';
import { useProjectStore } from '../../../store';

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

interface ActivityFeedProps {
  logs: ActivityLog[];
  isLoading: boolean;
}

export function StationActivityFeed({ logs, isLoading }: ActivityFeedProps) {
  const { workstations } = useWorkstationStore();
  const { projects } = useProjectStore();

  const entityNames = useMemo(() => {
    const map: Record<string, string> = {};
    workstations.forEach((ws) => {
      map[ws.id] = ws.name;
    });
    projects.forEach((p) => {
      map[p.id] = p.name;
    });
    return map;
  }, [workstations, projects]);

  if (isLoading) {
    return (
      <Flex justifyContent="center" py="48px">
        <Meta4Loader size={40} />
      </Flex>
    );
  }

  if (!logs.length) {
    return (
      <Text color="#4A5565" mt={8} fontSize="14px">
        No activity yet for this workstation.
      </Text>
    );
  }

  return (
    <Box>
      {logs.map((log, idx) => {
        const activity = activityTableActivityParts(log, entityNames);
        const segments = activity.segments ?? [
          { id: 'activity-text', text: activity.text },
        ];
        const resourceLabel =
          RESOURCE_LABELS[log.resource?.toLowerCase()] ?? log.resource;
        const comment =
          typeof log.metadata?.comment === 'string' && log.metadata.comment
            ? log.metadata.comment
            : null;
        const key = log._id || log.id || `log-${idx}`;

        return (
          <Box
            key={key}
            py="1rem"
            my="1rem"
            borderBottom="1px solid #D1D5DC"
          >
            <Flex
              justifyContent="space-between"
              width={{ base: '95%', md: '100%' }}
            >
              <Box color="#102A3C">
                <Text>
                  {activity.actor && (
                    <Box as="span" fontWeight={600}>
                      {activity.actor}{' '}
                    </Box>
                  )}
                  {segments.map((segment) => (
                    <Box
                      key={`${key}-segment-${segment.id ?? segment.text}`}
                      as="span"
                      fontWeight={segment.bold ? 600 : 400}
                    >
                      {segment.text}
                    </Box>
                  ))}
                </Text>
                <Flex
                  color="#5E7490"
                  fontSize="14px"
                  gap={2}
                  alignItems="center"
                >
                  <Text>{formatTime(log.createdAt)}</Text>
                  {resourceLabel && (
                    <>
                      <Text>•</Text>
                      <Text textTransform="capitalize">{resourceLabel}</Text>
                    </>
                  )}
                </Flex>
              </Box>

              <Text
                color="#3C5470"
                whiteSpace="nowrap"
                ml={4}
                fontSize="14px"
              >
                {formatDateLabel(log.createdAt)}
              </Text>
            </Flex>

            {comment && (
              <Box
                backgroundColor="#F8F8F8"
                border="1px solid #D1D5DB"
                borderRadius="8px"
                maxW="513px"
                p="16px"
                mt="16px"
              >
                <Text color="#111723" fontSize="14px">
                  {comment}
                </Text>
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
