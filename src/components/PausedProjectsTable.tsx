import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTableSearch } from '../hooks/useTableSearch';
import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import { TableActionMenu } from './ui/TableActionMenu';
import { ApproveWithStationModal } from './Approvals/ApproveWithStationModal';
import { TableToolbar, BulkConfirmModal, BulkRejectModal } from './ui/TableToolbar';
import { StationFilterModal } from './StationFilterModal';
import { RejectReasonModal } from './Approvals/RejectReasonModal';
import { formatDate } from '../utils/formatDate';
import type { ProjectApiResponse } from '../api/projects';
import { Eye, CheckCircle, XCircle } from 'lucide-react';

interface PausedProjectsTableProps {
  projects: ProjectApiResponse[];
  isLoading?: boolean;
  onApprove: (projectId: string) => void;
  onReject: (projectId: string, reason?: string) => void;
  actingProjectId: string | null;
  workstations: { id: string; name?: string }[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  onBulkApprove?: (projects: ProjectApiResponse[]) => void;
  onBulkReject?: (projects: ProjectApiResponse[], reason?: string) => void;
}

function getRequesterName(p: ProjectApiResponse): string {
  const req = p.pauseRequest?.requestedBy;
  if (!req) return '—';
  if (typeof req === 'string') return req;
  const parts = [req.firstName, req.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : req.email ?? '—';
}

function getStationName(p: ProjectApiResponse, workstations: { id: string; name?: string }[]): string {
  const sid = p.pauseRequest?.stationId;
  if (!sid) return '—';
  if (typeof sid === 'object' && sid.name) return sid.name;
  const id = typeof sid === 'string' ? sid : sid._id;
  const ws = workstations.find((w) => w.id === id);
  return ws?.name || '—';
}

export function PausedProjectsTable({
  projects, isLoading, onApprove, onReject,
  actingProjectId, workstations, personnels = [], onBulkApprove, onBulkReject,
}: PausedProjectsTableProps) {
  const navigate = useNavigate();
  const { search, setSearch, filtered: searchedProjects } = useTableSearch(projects, (p) => [
    p.projectName, p.projectCode ?? '',
  ]);
  const [filterStation, setFilterStation] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pageItemCount, setPageItemCount] = useState(10);

  const stationNames = useMemo(() =>
    [...new Set(projects.map(p => getStationName(p, workstations)).filter(n => n !== '—'))],
  [projects, workstations]);

  const filteredProjects = useMemo(() =>
    filterStation ? searchedProjects.filter(p => getStationName(p, workstations) === filterStation) : searchedProjects,
  [searchedProjects, filterStation, workstations]);

  const [bulkConfirmApprove, setBulkConfirmApprove] = useState(false);
  const [bulkConfirmReject, setBulkConfirmReject] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<ProjectApiResponse | null>(null);
  const [confirmApproveTarget, setConfirmApproveTarget] = useState<ProjectApiResponse | null>(null);

  const selectedProjects = useMemo(
    () => filteredProjects.filter(p => selectedIds.includes(p._id)),
    [filteredProjects, selectedIds],
  );

  const prevActingProjectId = useRef<string | null>(null);
  useEffect(() => {
    if (prevActingProjectId.current !== null && actingProjectId === null) {
      setConfirmApproveTarget(null);
      setRejectTarget(null);
    }
    prevActingProjectId.current = actingProjectId;
  }, [actingProjectId]);

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={10}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="md" color="#1447E6" />
          <Text fontSize="14px" color="#4A5565">Loading pause requests...</Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<ProjectApiResponse>[] = [
    {
      key: 'projectName', label: 'Project Name',
      render: (item) => <Text fontSize="14px" fontWeight={500} color="#111723">{item.projectName}</Text>,
    },
    {
      key: 'pauseRequest', label: 'Requested By',
      render: (item) => <Text fontSize="14px" color="#4A5565">{getRequesterName(item)}</Text>,
    },
    {
      key: 'stations', label: 'Workstation',
      render: (item) => <Text fontSize="14px" color="#4A5565">{getStationName(item, workstations)}</Text>,
    },
    {
      key: 'status', label: 'Reason',
      render: (item) => <Text fontSize="14px" color="#4A5565" maxW="200px" lineClamp={2}>{item.pauseRequest?.reason || '—'}</Text>,
    },
    {
      key: 'createdAt', label: 'Date Requested',
      render: (item) => <Text fontSize="14px" color="#4A5565">{formatDate(item.pauseRequest?.requestedAt)}</Text>,
    },
  ];

  const actions: TableAction<ProjectApiResponse>[] = [
    {
      render: (item) => (
        <TableActionMenu
          disabled={actingProjectId === item._id}
          items={[
            { icon: <Eye size={18} />, label: 'View', iconColor: '#4A5565', onClick: (e) => { e.stopPropagation(); navigate(`/projects/${item._id}`); } },
            { icon: <CheckCircle size={16} />, label: 'Approve Request', iconColor: '#4A5565', onClick: (e) => { e.stopPropagation(); setConfirmApproveTarget(item); } },
            { icon: <XCircle size={16} />, label: 'Reject Request', iconColor: '#E07070', onClick: (e) => { e.stopPropagation(); setRejectTarget(item); } },
          ]}
        />
      ),
      onClick: () => {},
    },
  ];

  return (
    <>
      <TableToolbar
        search={search} onSearchChange={setSearch}
        searchPlaceholder="Search by project name…"
        selectedCount={selectedIds.length} totalCount={pageItemCount}
        onOpenFilter={() => setIsFilterOpen(true)} filterActiveCount={filterStation ? 1 : 0}
        bulkActions={[
          ...(onBulkApprove ? [{ label: 'Approve selected', onClick: () => setBulkConfirmApprove(true) }] : []),
          ...(onBulkReject ? [{ label: 'Reject selected', onClick: () => setBulkConfirmReject(true), danger: true }] : []),
        ]}
      />
      <Meta4ERPTable<ProjectApiResponse>
        data={filteredProjects} columns={columns} actions={actions}
        showRowNumbers idKey="_id" onPageChange={setPageItemCount}
        emptyState={<Box py={4}><Text fontSize="14px" color="#4A5565" textAlign="center">No pending pause requests.</Text></Box>}
      />

      {rejectTarget && (() => {
        const sid = rejectTarget.pauseRequest?.stationId;
        const stationId = typeof sid === 'string' ? sid : (sid as { _id?: string; id?: string } | undefined)?._id ?? (sid as { _id?: string; id?: string } | undefined)?.id;
        return (
          <RejectReasonModal
            projectName={rejectTarget.projectName}
            personnels={personnels}
            workstationId={stationId}
            isSubmitting={actingProjectId !== null}
            onClose={() => setRejectTarget(null)}
            onConfirm={(reason) => onReject(rejectTarget._id, reason)}
          />
        );
      })()}

      {confirmApproveTarget && (() => {
        const projectStations = (confirmApproveTarget.stations ?? []).map((s) => ({
          id: typeof s.station === 'string' ? s.station : s.station._id,
          name: typeof s.station === 'string' ? s.station : s.station.name,
        }));
        return (
          <ApproveWithStationModal
            projectName={confirmApproveTarget.projectName}
            workstations={projectStations}
            personnels={personnels}
            isSubmitting={actingProjectId !== null}
            onClose={() => setConfirmApproveTarget(null)}
            onAccept={() => onApprove(confirmApproveTarget._id)}
          />
        );
      })()}

      {bulkConfirmApprove && onBulkApprove && (
        <BulkConfirmModal
          count={selectedProjects.length} actionLabel="Approve"
          onConfirm={() => { onBulkApprove(selectedProjects); setSelectedIds([]); }}
          onClose={() => setBulkConfirmApprove(false)}
        />
      )}

      {bulkConfirmReject && onBulkReject && (
        <BulkRejectModal
          count={selectedProjects.length}
          onConfirm={(reason) => { onBulkReject(selectedProjects, reason); setSelectedIds([]); }}
          onClose={() => setBulkConfirmReject(false)}
        />
      )}

      <StationFilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        currentStation={filterStation}
        stationOptions={stationNames}
        onApply={(station) => setFilterStation(station)}
      />
    </>
  );
}
