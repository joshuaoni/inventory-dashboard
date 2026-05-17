import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTableSearch } from '../hooks/useTableSearch';
import { Box, Flex, Text } from '@chakra-ui/react';
import actionsIcon from '../assets/icons/actions-icon.svg';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import { ConfirmActionModal } from './ui/ConfirmActionModal';
import { TableToolbar, BulkConfirmModal, BulkRejectModal } from './ui/TableToolbar';
import { Eye, CheckCircle, PlayCircle, XCircle } from 'lucide-react';
import {
  getTransferStationName,
  isTransferAwaitingApproval,
  type TransferApiResponse,
  type TransferStationRef,
} from '../api/transfers';
import { useWorkstationStore } from '../store/workstationStore';
import { Meta4Loader } from './ui/Meta4Loader';
import { TableActionMenu } from './ui/TableActionMenu';

function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function MenuItem({ icon, label, iconColor = "black", onClick }: { icon: React.ReactNode; label: string; iconColor?: string; onClick: (e: React.MouseEvent) => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Box
      px={4}
      py="12px"
      cursor="pointer"
      display="flex"
      alignItems="center"
      gap={3}
      bg={hovered ? "#111723" : "transparent"}
      borderRadius={hovered ? "8px" : "0"}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}>
      <Box display="flex" alignItems="center" color={hovered ? "white" : iconColor}>
        {icon}
      </Box>
      <Text fontSize="13px" fontWeight={500} color={hovered ? "white" : "black"}>{label}</Text>
    </Box>
  );
}

interface TransferOrdersTableProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  isApproving?: boolean;
  isRejecting?: boolean;
  onApprove?: (order: TransferApiResponse) => void;
  onReject?: (order: TransferApiResponse, reason?: string) => void;
  onBulkApprove?: (orders: TransferApiResponse[]) => void;
  onBulkReject?: (orders: TransferApiResponse[], reason?: string) => void;
  onStartJob?: (order: TransferApiResponse, e: React.MouseEvent) => void;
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
  if (typeof raw === 'object' && raw !== null && '$oid' in raw)
    return String((raw as { $oid: string }).$oid).trim() || undefined;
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
  isApproving,
  isRejecting,
  onApprove,
  onReject,
  onBulkApprove,
  onBulkReject,
  onStartJob,
}: TransferOrdersTableProps) {
  const navigate = useNavigate();
  const { workstations: storeWorkstations } = useWorkstationStore();
  const workstations = storeWorkstations;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkConfirmApprove, setBulkConfirmApprove] = useState(false);
  const [bulkConfirmReject, setBulkConfirmReject] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<TransferApiResponse | null>(null);
  const [acceptTarget, setAcceptTarget] = useState<TransferApiResponse | null>(null);

  const { search, setSearch, filtered: searchedOrders } = useTableSearch(orders, (o) => [
    projectName(o),
    resolveStationDisplay(o.fromStation, workstations),
    resolveStationDisplay(o.toStation, workstations),
  ]);

  const wasApproving = useRef(false);
  useEffect(() => {
    if (wasApproving.current && !isApproving) setAcceptTarget(null);
    wasApproving.current = isApproving ?? false;
  }, [isApproving]);

  const wasRejecting = useRef(false);
  useEffect(() => {
    if (wasRejecting.current && !isRejecting) setRejectTarget(null);
    wasRejecting.current = isRejecting ?? false;
  }, [isRejecting]);

  const filteredOrders = useMemo(() =>
    searchedOrders,
  [searchedOrders]);

  const selectedOrders = useMemo(
    () => filteredOrders.filter(o => selectedIds.includes(o._id)),
    [filteredOrders, selectedIds],
  );

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={10}>
        <Flex direction="column" alignItems="center" justifyContent="center" gap={3}>
          <Meta4Loader size={40} />
          <Text fontSize="14px" color="#4A5565">Loading transfer orders...</Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<TransferApiResponse>[] = [
    {
      key: 'project', label: 'Project Name',
      render: (item) => <Text fontSize="14px" fontWeight={500} color="#111723">{projectName(item)}</Text>,
    },
    {
      key: 'quantity', label: 'Quantity',
      render: (item) => <Text fontSize="14px" fontWeight={500} color="#111723">{item.quantity}</Text>,
    },
    {
      key: 'createdAt', label: 'Transfer Date',
      render: (item) => <Text fontSize="14px" color="#4A5565">{item.createdAt ? formatDate(item.createdAt) : '—'}</Text>,
    },
    {
      key: 'createdBy', label: 'Requested By',
      render: (item) => <Text fontSize="14px" color="#4A5565">{createdByName(item)}</Text>,
    },
    {
      key: 'fromStation', label: 'From → To',
      render: (item) => {
        const fromId = normalizeStationId(item.fromStation);
        const toId = normalizeStationId(item.toStation);
        const fromName = resolveStationDisplay(item.fromStation, workstations);
        const toName = resolveStationDisplay(item.toStation, workstations);
        const text = fromId && toId && fromId === toId
          ? `${fromName} (start at station)`
          : `${fromName} → ${toName}`;
        return <Text fontSize="14px" color="#4A5565">{text}</Text>;
      },
    },
  ];

  const actions: TableAction<TransferApiResponse>[] = [];
  if (onApprove || onReject || onStartJob) {
    actions.push({
      render: (item) => {
        const isPending = isTransferAwaitingApproval(item) || item.status === 'PENDING';
        const projectId = typeof item.project === 'object' ? (item.project as any)._id || (item.project as any).id : item.project;

        const menuItems = [
          {
            icon: <Eye size={18} />,
            label: 'View',
            iconColor: '#4A5565',
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
              if (projectId) navigate(`/projects/${projectId}`);
            }
          },
          ...(onApprove ? [{
            icon: <CheckCircle size={16} />,
            label: 'Approve Request',
            iconColor: '#4A5565',
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
              setAcceptTarget(item);
            }
          }] : []),
          ...(onReject ? [{
            icon: <XCircle size={16} />,
            label: 'Reject Request',
            iconColor: '#E07070',
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
              setRejectTarget(item);
            }
          }] : []),
        ];

        return <TableActionMenu items={menuItems} disabled={!isPending} />;
      },
    });
  }

  return (
    <>
      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by project name or workstation"
        selectedCount={selectedIds.length}
        totalCount={filteredOrders.length}
        bulkActions={[
          ...(onBulkApprove ? [{ label: 'Approve selected', onClick: () => setBulkConfirmApprove(true) }] : []),
          ...(onBulkReject ? [{ label: 'Reject selected', onClick: () => setBulkConfirmReject(true), danger: true }] : []),
        ]}
      />
      <Meta4ERPTable<TransferApiResponse>
        data={filteredOrders}
        columns={columns}
        actions={actions.length ? actions : undefined}
        showCheckboxes
        idKey="_id"
        onSelectionChange={setSelectedIds}
        emptyState={<Box py={4}><Text fontSize="14px" color="#4A5565" textAlign="center">No transfer orders found.</Text></Box>}
      />

      {acceptTarget && onApprove && (
        <ConfirmActionModal
          variant="approve"
          loading={isApproving}
          description={<>Are you sure you want to approve the request for <Text as="span" fontWeight={700}>{projectName(acceptTarget)}</Text>?</>}
          onConfirm={() => onApprove(acceptTarget)}
          onClose={() => setAcceptTarget(null)}
        />
      )}

      {rejectTarget && onReject && (
        <ConfirmActionModal
          variant="reject"
          loading={isRejecting}
          description={<>Are you sure you want to reject the request for <Text as="span" fontWeight={700}>{projectName(rejectTarget)}</Text>?</>}
          onConfirm={() => onReject(rejectTarget)}
          onClose={() => setRejectTarget(null)}
        />
      )}

      {bulkConfirmApprove && onBulkApprove && (
        <BulkConfirmModal
          count={selectedOrders.length}
          actionLabel="Approve"
          onConfirm={() => { onBulkApprove(selectedOrders); setSelectedIds([]); }}
          onClose={() => setBulkConfirmApprove(false)}
        />
      )}

      {bulkConfirmReject && onBulkReject && (
        <BulkRejectModal
          count={selectedOrders.length}
          onConfirm={(reason) => { onBulkReject(selectedOrders, reason); setSelectedIds([]); }}
          onClose={() => setBulkConfirmReject(false)}
        />
      )}
    </>
  );
}