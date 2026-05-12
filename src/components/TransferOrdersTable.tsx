import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTableSearch } from '../hooks/useTableSearch';
import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import { TableActionMenu } from './ui/TableActionMenu';
import { ApproveWithStationModal } from './Approvals/ApproveWithStationModal';
import { TableToolbar, BulkConfirmModal, BulkRejectModal } from './ui/TableToolbar';
import { Meta4ERPSelect } from './ui/Meta4ERPSelect';
import { Eye, CheckCircle, PlayCircle, XCircle } from 'lucide-react';
import { RejectReasonModal } from './Approvals/RejectReasonModal';
import { formatDate } from '../utils/formatDate';
import {
  getTransferStationName,
  isTransferAwaitingApproval,
  type TransferApiResponse,
  type TransferStationRef,
} from '../api/transfers';
import { useWorkstationStore } from '../store/workstationStore';
import { usePersonnelStore } from '../store/personnelStore';

interface TransferOrdersTableProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  isApproving?: boolean;
  isRejecting?: boolean;
  onApprove?: (order: TransferApiResponse) => void;
  onReject?: (order: TransferApiResponse, reason?: string) => void;
  onStartJob?: (order: TransferApiResponse, e: React.MouseEvent) => void;
  onBulkApprove?: (orders: TransferApiResponse[]) => void;
  onBulkReject?: (orders: TransferApiResponse[], reason?: string) => void;
  workstationsList?: { id: string; name: string; category?: string }[];
  personnelsList?: { id: string; name: string; workstationIds?: string[] }[];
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
  orders, isLoading, isApproving, isRejecting,
  onApprove, onReject, onStartJob, onBulkApprove, onBulkReject,
  workstationsList, personnelsList,
}: TransferOrdersTableProps) {
  const navigate = useNavigate();
  const { workstations: storeWorkstations } = useWorkstationStore();
  const { personnels: storePersonnels } = usePersonnelStore();
  const workstations = storeWorkstations;
  const modalWorkstations = workstationsList ?? storeWorkstations.map((ws) => ({ id: ws.id, name: ws.name ?? ws.id, category: ws.category }));
  const modalPersonnels = personnelsList ?? storePersonnels.map((p) => ({ id: p.id, name: p.name, workstationIds: p.workstationIds }));

  const { search, setSearch, filtered: searchedOrders } = useTableSearch(orders, (o) => [
    projectName(o),
    resolveStationDisplay(o.fromStation, workstations),
    resolveStationDisplay(o.toStation, workstations),
  ]);
  const [filterToStation, setFilterToStation] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkConfirmApprove, setBulkConfirmApprove] = useState(false);
  const [bulkConfirmReject, setBulkConfirmReject] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<TransferApiResponse | null>(null);
  const [acceptTarget, setAcceptTarget] = useState<TransferApiResponse | null>(null);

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

  const toStationOptions = useMemo(() => {
    const names = new Set(orders.map(o => resolveStationDisplay(o.toStation, workstations)).filter(n => n !== '—'));
    return [{ label: 'All stations', value: '' }, ...Array.from(names).map(n => ({ label: n, value: n }))];
  }, [orders, workstations]);

  const filteredOrders = useMemo(() =>
    filterToStation
      ? searchedOrders.filter(o => resolveStationDisplay(o.toStation, workstations) === filterToStation)
      : searchedOrders,
  [searchedOrders, filterToStation, workstations]);

  const selectedOrders = useMemo(
    () => filteredOrders.filter(o => selectedIds.includes(o._id)),
    [filteredOrders, selectedIds],
  );

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={10}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="md" color="#1447E6" />
          <Text fontSize="14px" color="#4A5565">Loading transfer orders...</Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<TransferApiResponse>[] = [
    {
      key: 'project', label: 'Project',
      render: (item) => <Text fontSize="14px" fontWeight={500} color="#111723">{projectName(item)}</Text>,
    },
    {
      key: 'createdBy', label: 'Requested by',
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
    {
      key: 'quantity', label: 'Quantity',
      render: (item) => <Text fontSize="14px" fontWeight={500} color="#111723">{item.quantity}</Text>,
    },
    {
      key: 'status', label: 'Status',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {isTransferAwaitingApproval(item) ? 'Pending approval' : item.status.replace('_', ' ')}
        </Text>
      ),
    },
    {
      key: 'createdAt', label: 'Created At',
      render: (item) => <Text fontSize="14px" color="#4A5565">{item.createdAt ? formatDate(item.createdAt) : 'N/A'}</Text>,
    },
  ];

  const actions: TableAction<TransferApiResponse>[] = [];
  if (onApprove || onReject) {
    actions.push({
      render: (item) => {
        const isPending = isTransferAwaitingApproval(item) || item.status === 'PENDING';
        const projectId = typeof item.project === 'object' ? (item.project as any)._id || (item.project as any).id : item.project;
        return (
          <TableActionMenu
            disabled={!isPending}
            items={[
              { icon: <Eye size={18} />, label: 'View', iconColor: '#4A5565', onClick: (e) => { e.stopPropagation(); if (projectId) navigate(`/projects/${projectId}`); } },
              ...(onApprove ? [{ icon: <CheckCircle size={16} />, label: 'Approve Request', iconColor: '#4A5565', onClick: (e: React.MouseEvent) => { e.stopPropagation(); setAcceptTarget(item); } }] : []),
              ...(onStartJob ? [{ icon: <PlayCircle size={18} />, label: 'Start job', iconColor: '#4A5565', onClick: (e: React.MouseEvent) => { e.stopPropagation(); onStartJob(item, e); } }] : []),
              ...(onReject ? [{ icon: <XCircle size={16} />, label: 'Reject Request', iconColor: '#E07070', onClick: (e: React.MouseEvent) => { e.stopPropagation(); setRejectTarget(item); } }] : []),
            ]}
          />
        );
      },
    });
  }

  const filterContent = (
    <Box>
      <Text fontSize="sm" fontWeight={600} color="#111723" mb={3}>Filter transfers</Text>
      <Meta4ERPSelect
        label="To station" options={toStationOptions} value={filterToStation}
        onChange={(v) => setFilterToStation(typeof v === 'string' ? v : '')}
      />
      {filterToStation && (
        <Box mt={3}>
          <Box as="button" fontSize="13px" color="#1447E6" onClick={() => setFilterToStation('')}>Clear filter</Box>
        </Box>
      )}
    </Box>
  );

  return (
    <>
      <TableToolbar
        search={search} onSearchChange={setSearch}
        searchPlaceholder="Search by project or station…"
        selectedCount={selectedIds.length} totalCount={filteredOrders.length}
        filterContent={filterContent} filterActiveCount={filterToStation ? 1 : 0}
        bulkActions={[
          ...(onBulkApprove ? [{ label: 'Approve selected', onClick: () => setBulkConfirmApprove(true) }] : []),
          ...(onBulkReject ? [{ label: 'Reject selected', onClick: () => setBulkConfirmReject(true), danger: true }] : []),
        ]}
      />
      <Meta4ERPTable<TransferApiResponse>
        data={filteredOrders} columns={columns}
        actions={actions.length ? actions : undefined}
        showCheckboxes idKey="_id" onSelectionChange={setSelectedIds}
        emptyState={<Box py={4}><Text fontSize="14px" color="#4A5565" textAlign="center">No transfer orders found.</Text></Box>}
      />

      {acceptTarget && onApprove && (
        <ApproveWithStationModal
          projectName={projectName(acceptTarget)}
          workstations={modalWorkstations}
          personnels={modalPersonnels}
          isSubmitting={isApproving}
          onClose={() => setAcceptTarget(null)}
          onAccept={() => onApprove(acceptTarget)}
        />
      )}

      {rejectTarget && onReject && (
        <RejectReasonModal
          projectName={projectName(rejectTarget)}
          workstationId={normalizeStationId(rejectTarget.toStation)}
          personnels={modalPersonnels}
          isSubmitting={isRejecting}
          onClose={() => setRejectTarget(null)}
          onConfirm={(reason) => onReject(rejectTarget, reason)}
        />
      )}

      {bulkConfirmApprove && onBulkApprove && (
        <BulkConfirmModal
          count={selectedOrders.length} actionLabel="Approve"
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
