import { useMemo, useState } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProjectApiResponse } from '../../api/projects';
import type { DesignReviewApiResponse } from '../../api/designReviews';
import type { TransferApiResponse } from '../../api/transfers';

const MS_PER_HOUR = 3_600_000;

function projectName(p: ProjectApiResponse) {
  return p.projectName ?? p.projectCode ?? p._id.slice(-6);
}

function joinNames(names: string[], max = 4) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return rest > 0 ? `${shown.join(', ')} +${rest} more` : shown.join(', ');
}

interface AttentionItem {
  key: string;
  count: number;
  prefix: string;
  keyword: string;
  suffix: string;
  keywordColor: string;
  names: string;
  show: boolean;
}

interface NeedsAttentionPanelProps {
  projects: ProjectApiResponse[];
  designReviews: DesignReviewApiResponse[];
  transfers: TransferApiResponse[];
}

export const NeedsAttentionPanel = ({
  projects,
  designReviews,
  transfers,
}: NeedsAttentionPanelProps) => {
  const [page, setPage] = useState(0);

  const items = useMemo<AttentionItem[]>(() => {
    const now = Date.now();
    const done = ['COMPLETED', 'DELIVERED', 'ARCHIVED'];

    const overdue = projects.filter((p) => {
      if (done.includes((p.status ?? '').toUpperCase())) return false;
      const d = p.deadline ? new Date(p.deadline) : null;
      return d && !isNaN(d.getTime()) && d.getTime() < now;
    });

    const awaitingApproval = designReviews.filter(
      (r) => r.status === 'IN_REVIEW' && now - new Date(r.submittedAt).getTime() >= 48 * MS_PER_HOUR,
    );
    const awaitingProjectNames = [
      ...new Set(
        awaitingApproval.map((r) => {
          const p = r.project;
          return typeof p === 'string' ? p.slice(-6) : (p?.projectName ?? p?._id?.slice(-6) ?? '');
        }),
      ),
    ];

    const idle = projects.filter((p) => {
      const active = ['ACTIVE', 'PENDING', 'NOT_STARTED'];
      if (!active.includes((p.status ?? '').toUpperCase())) return false;
      const updated = p.updatedAt ? new Date(p.updatedAt).getTime() : null;
      return updated && now - updated >= 3 * 24 * MS_PER_HOUR;
    });

    const unacked = transfers.filter((t) => {
      const s = (t.status ?? '').toUpperCase();
      return (
        (s === 'PENDING' || s === 'IN_TRANSIT') &&
        now - new Date(t.createdAt).getTime() >= 24 * MS_PER_HOUR
      );
    });

    return [
      {
        key: 'overdue',
        count: overdue.length,
        prefix: '',
        keyword: 'overdue',
        suffix: 'yesterday',
        keywordColor: '#D03030',
        names: joinNames(overdue.map(projectName)),
        show: overdue.length > 0,
      },
      {
        key: 'approval',
        count: awaitingApproval.length,
        prefix: '',
        keyword: 'awaiting approval',
        suffix: 'for 48h+',
        keywordColor: '#C98A00',
        names: joinNames(awaitingProjectNames),
        show: awaitingApproval.length > 0,
      },
      {
        key: 'idle',
        count: idle.length,
        prefix: '',
        keyword: 'idle',
        suffix: '3+ days',
        keywordColor: '#C98A00',
        names: joinNames(
          idle.map((p) => {
            const days = p.updatedAt
              ? Math.floor((now - new Date(p.updatedAt).getTime()) / (24 * MS_PER_HOUR))
              : 0;
            return `${projectName(p)} (${days}d)`;
          }),
        ),
        show: idle.length > 0,
      },
      {
        key: 'unacked',
        count: unacked.length,
        prefix: '',
        keyword: 'not acknowledged',
        suffix: 'after 24h',
        keywordColor: '#C98A00',
        names: 'Receiving workstations have not confirmed receipt',
        show: unacked.length > 0,
      },
    ];
  }, [projects, designReviews, transfers]);

  const visible = items.filter((i) => i.show);
  const PAGE_SIZE = 3;
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const paged = visible.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <Box
      border="1px solid"
      borderColor="#D2D9E4"
      borderRadius="12px"
      p={5}
      bg="white"
      h="100%"
      display="flex"
      flexDirection="column"
    >
      <Flex justify="space-between" align="center" mb={5}>
        <Text fontSize="11px" fontWeight={600} color="#8896A5" letterSpacing="0.08em">
          NEEDS ATTENTION
        </Text>
        <Flex align="center" gap={1}>
          <Flex
            as="button"
            w="24px"
            h="24px"
            align="center"
            justify="center"
            borderRadius="6px"
            border="1px solid"
            borderColor="#D2D9E4"
            cursor="pointer"
            _hover={{ bg: '#F5F7FA' }}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            opacity={page === 0 ? 0.4 : 1}
          >
            <ChevronLeft size={14} color="#4A5565" />
          </Flex>
          <Flex
            as="button"
            w="24px"
            h="24px"
            align="center"
            justify="center"
            borderRadius="6px"
            border="1px solid"
            borderColor="#D2D9E4"
            cursor="pointer"
            _hover={{ bg: '#F5F7FA' }}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            opacity={page >= totalPages - 1 ? 0.4 : 1}
          >
            <ChevronRight size={14} color="#4A5565" />
          </Flex>
        </Flex>
      </Flex>

      {visible.length === 0 ? (
        <Text fontSize="13px" color="#8896A5">
          All caught up — nothing needs attention right now.
        </Text>
      ) : (
        <Flex flexDirection="column" gap={5} flex="1">
          {paged.map((item) => (
            <Box key={item.key}>
              <Text fontSize="15px" fontWeight={600} color="#111723" lineHeight="1.4">
                {item.count}{' '}
                {item.count === 1 ? 'project' : 'projects'}{' '}
                {item.key === 'unacked' ? (
                  <>{item.count}{' transfers '}
                    <Text as="span" color={item.keywordColor}>{item.keyword}</Text>
                    {' '}{item.suffix}
                  </>
                ) : (
                  <>
                    {item.prefix && `${item.prefix} `}
                    <Text as="span" color={item.keywordColor}>{item.keyword}</Text>
                    {item.suffix ? ` ${item.suffix}` : ''}
                  </>
                )}
              </Text>
              {item.names && (
                <Text fontSize="12px" color="#6B7A8A" mt={1} lineHeight="1.5">
                  {item.names}
                </Text>
              )}
            </Box>
          ))}
        </Flex>
      )}
    </Box>
  );
};
