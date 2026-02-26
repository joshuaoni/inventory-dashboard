import { useState } from 'react';
import { Box, Button, Flex, Portal, Spinner, Text, Textarea } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn } from './ui/Meta4ERPTable';
import type { ProjectApiResponse } from '../api/projects';

interface PausedProjectsTableProps {
  projects: ProjectApiResponse[];
  isLoading?: boolean;
  onApprove: (projectId: string) => void;
  onReject: (projectId: string, reason?: string) => void;
  actingProjectId: string | null;
  workstations: { id: string; name?: string }[];
}

function getRequesterName(p: ProjectApiResponse): string {
  const req = p.pauseRequest?.requestedBy;
  if (!req) return '—';
  if (typeof req === 'string') return req;
  const parts = [req.firstName, req.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : req.email ?? '—';
}

function getStationName(
  p: ProjectApiResponse,
  workstations: { id: string; name?: string }[]
): string {
  const sid = p.pauseRequest?.stationId;
  if (!sid) return '—';
  if (typeof sid === 'object' && sid.name) return sid.name;
  const id = typeof sid === 'string' ? sid : sid._id;
  const ws = workstations.find((w) => w.id === id);
  return ws?.name || '—';
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Inline reject-with-reason modal
const RejectReasonModal = ({
  projectName,
  onClose,
  onConfirm,
}: {
  projectName: string;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
}) => {
  const [reason, setReason] = useState('');

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW="420px"
          w="90%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Reject pause request
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            Reject the pause request for <strong>{projectName}</strong>.
          </Text>

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this pause request being rejected?"
            fontSize="13px"
            borderColor="#E2E8F0"
            _focus={{ borderColor: '#3182CE' }}
            rows={3}
            mb={3}
          />

          <Flex gap={2} justifyContent="flex-end">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              bg="#E07070"
              color="white"
              _hover={{ bg: '#C55' }}
              onClick={() => {
                onConfirm(reason || undefined);
                onClose();
              }}
            >
              Reject
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

export function PausedProjectsTable({
  projects,
  isLoading,
  onApprove,
  onReject,
  actingProjectId,
  workstations,
}: PausedProjectsTableProps) {
  const [rejectTarget, setRejectTarget] = useState<ProjectApiResponse | null>(null);

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={6}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="sm" />
          <Text fontSize="14px" color="#4A5565">
            Loading pause requests...
          </Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<ProjectApiResponse>[] = [
    {
      key: 'projectName',
      label: 'Project',
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {item.projectName}
        </Text>
      ),
    },
    {
      key: 'quantity',
      label: 'Requested by',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {getRequesterName(item)}
        </Text>
      ),
    },
    {
      key: 'status',
      label: 'Station',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {getStationName(item, workstations)}
        </Text>
      ),
    },
    {
      key: 'description',
      label: 'Reason',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565" maxW="200px" lineClamp={2}>
          {item.pauseRequest?.reason || '—'}
        </Text>
      ),
    },
    {
      key: 'createdAt',
      label: 'Requested',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {formatDate(item.pauseRequest?.requestedAt)}
        </Text>
      ),
    },
    {
      key: '_id',
      label: 'Actions',
      render: (item) => {
        const isActing = actingProjectId === item._id;
        return (
          <Flex gap={2}>
            <Button
              size="xs"
              bg="#5CB882"
              color="white"
              _hover={{ bg: '#4AA872' }}
              disabled={isActing}
              onClick={(e) => {
                e.stopPropagation();
                onApprove(item._id);
              }}
            >
              Approve
            </Button>
            <Button
              size="xs"
              variant="outline"
              borderColor="#E07070"
              color="#E07070"
              _hover={{ bg: '#FEF2F2' }}
              disabled={isActing}
              onClick={(e) => {
                e.stopPropagation();
                setRejectTarget(item);
              }}
            >
              Reject
            </Button>
          </Flex>
        );
      },
    },
  ];

  return (
    <>
      <Box borderWidth="1px" borderRadius="12px" overflow="hidden">
        <Meta4ERPTable<ProjectApiResponse>
          data={projects}
          columns={columns}
          showCheckboxes={false}
          idKey="_id"
        />
        {projects.length === 0 && (
          <Box py={4}>
            <Text fontSize="14px" color="#4A5565" textAlign="center">
              No pending pause requests.
            </Text>
          </Box>
        )}
      </Box>

      {rejectTarget && (
        <RejectReasonModal
          projectName={rejectTarget.projectName}
          onClose={() => setRejectTarget(null)}
          onConfirm={(reason) => onReject(rejectTarget._id, reason)}
        />
      )}
    </>
  );
}
