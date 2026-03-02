import { Box, Flex, Spinner, Text, Button } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import {
  getTransferStationName,
  isTransferAwaitingApproval,
  type TransferApiResponse,
  type TransferStationRef,
} from '../api/transfers';
import { useWorkstationStore } from '../store/workstationStore';

interface TransferOrdersTableProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  onApprove?: (order: TransferApiResponse) => void;
  onReject?: (order: TransferApiResponse) => void;
}

function projectName(t: TransferApiResponse): string {
  const p = t.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

function normalizeStationId(ref: string | TransferStationRef | undefined): string | undefined {
  if (!ref) return undefined;
  if (typeof ref === 'string') return ref.trim() || undefined;
  const raw = ref._id;
  if (raw == null) return undefined;
  if (typeof raw === 'string') return raw.trim() || undefined;
  if (typeof raw === 'object' && raw !== null && '$oid' in raw) {
    return String((raw as { $oid: string }).$oid).trim() || undefined;
  }
  return String(raw).trim() || undefined;
}

function resolveStationDisplay(
  ref: string | TransferStationRef | undefined,
  workstations: { id: string; name?: string }[]
): string {
  if (!ref) return '—';
  const idStr = normalizeStationId(ref);
  if (idStr && workstations.length > 0) {
    const ws = workstations.find((w) => w.id === idStr || w.id.trim() === idStr);
    if (ws?.name) return ws.name;
  }
  return getTransferStationName(ref);
}

function createdByName(t: TransferApiResponse): string {
  const u = t.createdBy;
  if (!u) return '—';
  if (typeof u === 'string') return u;
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : '—';
}

export function TransferOrdersTable({
  orders,
  isLoading,
  onApprove,
  onReject,
}: TransferOrdersTableProps) {
  const { workstations } = useWorkstationStore();

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={6}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="sm" />
          <Text fontSize="14px" color="#4A5565">
            Loading transfer orders...
          </Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<TransferApiResponse>[] = [
    {
      key: 'project',
      label: 'Project',
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {projectName(item)}
        </Text>
      ),
    },
    {
      key: 'createdBy',
      label: 'Requested by',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {createdByName(item)}
        </Text>
      ),
    },
    {
      key: 'fromStation',
      label: 'From → To',
      render: (item) => {
        const fromId = normalizeStationId(item.fromStation);
        const toId = normalizeStationId(item.toStation);
        const fromName = resolveStationDisplay(item.fromStation, workstations);
        const toName = resolveStationDisplay(item.toStation, workstations);
        const text =
          fromId && toId && fromId === toId
            ? `${fromName} (start at station)`
            : `${fromName} → ${toName}`;
        return (
          <Text fontSize="14px" color="#4A5565">
            {text}
          </Text>
        );
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {item.quantity}
        </Text>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {isTransferAwaitingApproval(item)
            ? 'Pending approval'
            : item.status.replace('_', ' ')}
        </Text>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created At',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {item.createdAt
            ? new Date(item.createdAt).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : 'N/A'}
        </Text>
      ),
    },
  ];

  const actions: TableAction<TransferApiResponse>[] = [];

  if (onApprove) {
    actions.push({
      render: (item) => (
        <Button
          size="xs"
          variant="outline"
          colorScheme="green"
          disabled={item.status !== 'PENDING'}
          onClick={(e) => {
            e.stopPropagation();
            onApprove(item);
          }}
        >
          Approve
        </Button>
      ),
      onClick: () => {},
    });
  }

  if (onReject) {
    actions.push({
      render: (item) => (
        <Button
          size="xs"
          variant="outline"
          colorScheme="red"
          disabled={item.status !== 'PENDING'}
          onClick={(e) => {
            e.stopPropagation();
            onReject(item);
          }}
        >
          Reject
        </Button>
      ),
      onClick: () => {},
    });
  }

  return (
    <Box borderWidth="1px" borderRadius="12px" overflow="hidden">
      <Meta4ERPTable<TransferApiResponse>
        data={orders}
        columns={columns}
        actions={actions.length ? actions : undefined}
        showCheckboxes={false}
        idKey="_id"
      />
      {orders.length === 0 && !isLoading && (
        <Box py={4}>
          <Text fontSize="14px" color="#4A5565" textAlign="center">
            No transfer orders found.
          </Text>
        </Box>
      )}
    </Box>
  );
}
