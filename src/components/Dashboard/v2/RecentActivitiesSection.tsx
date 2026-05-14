import { useState, useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActivityLog } from '../../../api/logs';
import { friendlyLogParts } from '../../../api/logs';

const PAGE_SIZE = 6;

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (isNaN(diff) || diff < 0) return '';
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}mins ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

interface RecentActivitiesSectionProps {
  logs: ActivityLog[];
  isLoading?: boolean;
}

export const RecentActivitiesSection = ({
  logs,
  isLoading,
}: RecentActivitiesSectionProps) => {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(logs.length / PAGE_SIZE));

  useEffect(() => { setPage(0); }, [logs]);
  const paged = logs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <Box mt={5} border="1px solid" borderColor="#E7EBF0" borderRadius="12px" overflow="hidden">
      {/* Dark header */}
      <Flex
        bg="#102A3C"
        px={5}
        py={4}
        justify="space-between"
        align="center"
      >
        <Text fontSize="15px" fontWeight={600} color="white">
          Recent Activities
        </Text>
        <Flex align="center" gap={1}>
          <Flex
            as="button"
            w="26px"
            h="26px"
            align="center"
            justify="center"
            borderRadius="6px"
            cursor="pointer"
            _hover={{ bg: 'rgba(255,255,255,0.08)' }}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            opacity={page === 0 ? 0.4 : 1}
          >
            <ChevronLeft size={18} color="white" />
          </Flex>
          <Flex
            as="button"
            w="26px"
            h="26px"
            align="center"
            justify="center"
            borderRadius="6px"
            cursor="pointer"
            _hover={{ bg: 'rgba(255,255,255,0.08)' }}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            opacity={page >= totalPages - 1 ? 0.4 : 1}
          >
            <ChevronRight size={18} color="white" />
          </Flex>
        </Flex>
      </Flex>

      {/* Rows */}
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
          paged.map((log) => {
            const parts = friendlyLogParts(log);
            return (
              <Flex
                key={log._id}
                px={5}
                py="14px"
                justify="space-between"
                align="center"
                borderBottom="1px solid"
                borderColor="#F0F2F5"
                _last={{ borderBottom: 'none' }}
              >
                <Text fontSize="13px" color="#4A5565" flex={1} mr={4} lineHeight="1.5">
                  {parts.before}
                  {parts.entity && (
                    <>
                      {' '}
                      <Text as="span" fontWeight={600} color="#111723">
                        {parts.entity}
                      </Text>
                    </>
                  )}
                  {parts.after ? ` ${parts.after}` : ''}
                </Text>
                <Text fontSize="12px" color="#8896A5" whiteSpace="nowrap" flexShrink={0}>
                  {timeAgo(log.createdAt)}
                </Text>
              </Flex>
            );
          })
        )}
      </Box>
    </Box>
  );
};
