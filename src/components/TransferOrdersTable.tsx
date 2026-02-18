import { Box, Flex, Spinner, Text, Button } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import { isTransferAwaitingApproval, type TransferApiResponse, type TransferStationRef } from '../api/transfers';

interface TransferOrdersTableProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  onApprove?: (order: TransferApiResponse) => void;
}

function projectName(t: TransferApiResponse): string {
  const p = t.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

function stationName(s: string | TransferStationRef | undefined): string {
  if (!s) return '—';
  if (typeof s === 'object' && s?.name) return s.name;
  return typeof s === 'string' ? s : '—';
}

function createdByName(t: TransferApiResponse): string {
  const u = t.createdBy;
  if (!u) return '—';
  if (typeof u === 'string') return u;
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : '—';
}

export function TransferOrdersTable({ orders, isLoading, onApprove }: TransferOrdersTableProps) {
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
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {stationName(item.fromStation)} → {stationName(item.toStation)}
        </Text>
      ),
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

  const actions: TableAction<TransferApiResponse>[] =
    onApprove != null
      ? [
          {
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
          },
        ]
      : [];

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
