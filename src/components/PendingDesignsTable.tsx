import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTableSearch } from '../hooks/useTableSearch';
import { Box, Flex, Spinner, Text, Link } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import { TableActionMenu } from './ui/TableActionMenu';
import { TableToolbar, BulkRejectModal } from './ui/TableToolbar';
import { Meta4ERPSelect } from './ui/Meta4ERPSelect';
import { ApproveWithStationModal } from './Approvals/ApproveWithStationModal';
import { RejectReasonModal } from './Approvals/RejectReasonModal';
import { formatDate } from '../utils/formatDate';
import { Eye, CheckCircle, XCircle } from 'lucide-react';
import {
  getDesignReviewRowId,
  type DesignReviewApiResponse,
} from '../api/designReviews';

export type PendingDesignsWorkstationOption = {
  id: string;
  name: string;
  category?: string;
};

interface PendingDesignsTableProps {
  reviews: DesignReviewApiResponse[];
  isLoading?: boolean;
  onApprove: (review: DesignReviewApiResponse, toStationId?: string, reassignToUserId?: string) => void;
  onReject: (review: DesignReviewApiResponse, reason?: string, reassignToUserId?: string) => void;
  actingReviewId: string | null;
  workstations: PendingDesignsWorkstationOption[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: (review: DesignReviewApiResponse) => void;
  actingMarkCompleteProjectId?: string | null;
  onBulkReject?: (reviews: DesignReviewApiResponse[], reason?: string) => void;
}

function getProjectName(r: DesignReviewApiResponse): string {
  const p = r.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

function getProjectId(r: DesignReviewApiResponse): string | undefined {
  const p = r.project;
  if (!p) return undefined;
  if (typeof p === 'string') return p;
  return p.id ?? p._id;
}

function getStationName(station: DesignReviewApiResponse['station'] | undefined): string {
  if (!station) return '—';
  if (typeof station === 'object') {
    const s = station as { name?: string; _id?: string; id?: string };
    if (s?.name) return s.name;
    if (s?.id) return s.id;
    if (s?._id) return s._id;
    return '—';
  }
  return typeof station === 'string' ? station : '—';
}

function getStationId(station: DesignReviewApiResponse['station'] | DesignReviewApiResponse['requestedToStation'] | undefined): string | undefined {
  if (!station) return undefined;
  if (typeof station === 'string') return station;
  const s = station as { _id?: string; id?: string };
  return s?.id ?? s?._id;
}

function getSubmittedByName(r: DesignReviewApiResponse): string {
  const u = r.submittedBy;
  if (!u || typeof u === 'string') return '—';
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : u.email ?? '—';
}

export function PendingDesignsTable({
  reviews, isLoading, onApprove, onReject,
  actingReviewId, workstations, personnels = [],
  showMarkDesignComplete = false, onMarkDesignComplete,
  actingMarkCompleteProjectId = null, onBulkReject,
}: PendingDesignsTableProps) {
  const navigate = useNavigate();
  const { search, setSearch, filtered: searchedReviews } = useTableSearch(reviews, (r) => [
    getProjectName(r), getSubmittedByName(r),
  ]);
  const [filterStation, setFilterStation] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkConfirmReject, setBulkConfirmReject] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<DesignReviewApiResponse | null>(null);
  const [acceptTarget, setAcceptTarget] = useState<DesignReviewApiResponse | null>(null);

  const stationOptions = useMemo(() => {
    const names = new Set(reviews.map(r => getStationName(r.station)).filter(n => n !== '—'));
    return [{ label: 'All stations', value: '' }, ...Array.from(names).map(n => ({ label: n, value: n }))];
  }, [reviews]);

  const filteredReviews = useMemo(() =>
    filterStation ? searchedReviews.filter(r => getStationName(r.station) === filterStation) : searchedReviews,
  [searchedReviews, filterStation]);

  const selectedReviews = useMemo(
    () => filteredReviews.filter(r => selectedIds.includes(getDesignReviewRowId(r))),
    [filteredReviews, selectedIds],
  );

  const prevActingReviewId = useRef<string | null>(null);
  useEffect(() => {
    if (prevActingReviewId.current !== null && actingReviewId === null) {
      setAcceptTarget(null);
      setRejectTarget(null);
    }
    prevActingReviewId.current = actingReviewId;
  }, [actingReviewId]);

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={10}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="md" color="#1447E6" />
          <Text fontSize="14px" color="#4A5565">Loading pending designs...</Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<DesignReviewApiResponse>[] = [
    {
      key: 'project', label: 'Project',
      render: (item) => <Text fontSize="14px" fontWeight={500} color="#111723">{getProjectName(item)}</Text>,
    },
    {
      key: 'station', label: 'Station',
      render: (item) => <Text fontSize="14px" color="#4A5565">{getStationName(item.station)}</Text>,
    },
    {
      key: 'submittedBy', label: 'Submitted by',
      render: (item) => <Text fontSize="14px" color="#4A5565">{getSubmittedByName(item)}</Text>,
    },
    {
      key: 'requestedToStation', label: 'Send to',
      render: (item) => <Text fontSize="14px" color="#4A5565">{getStationName(item.requestedToStation)}</Text>,
    },
    {
      key: 'link', label: 'Design link',
      render: (item) => (
        <Link href={item.link} target="_blank" rel="noopener noreferrer"
          fontSize="14px" color="#1447E6" _hover={{ textDecoration: 'underline' }}
          maxW="180px" title={item.link} overflow="hidden" textOverflow="ellipsis"
          whiteSpace="nowrap" display="block"
        >
          {item.link}
        </Link>
      ),
    },
    {
      key: 'submittedAt', label: 'Submitted',
      render: (item) => <Text fontSize="14px" color="#4A5565">{formatDate(item.submittedAt)}</Text>,
    },
  ];

  const actions: TableAction<DesignReviewApiResponse>[] = [
    {
      render: (item) => {
        const id = getDesignReviewRowId(item);
        const isActing = actingReviewId === id;
        const projectId = getProjectId(item);
        return (
          <TableActionMenu
            disabled={isActing}
            items={[
              { icon: <Eye size={18} />, label: 'View', iconColor: '#4A5565', onClick: (e) => { e.stopPropagation(); if (projectId) navigate(`/projects/${projectId}`); } },
              { icon: <CheckCircle size={16} />, label: 'Approve Request', iconColor: '#4A5565', onClick: (e) => { e.stopPropagation(); setAcceptTarget(item); } },
              { icon: <XCircle size={16} />, label: 'Reject Request', iconColor: '#E07070', onClick: (e) => { e.stopPropagation(); setRejectTarget(item); } },
            ]}
          />
        );
      },
      onClick: () => {},
    },
  ];

  const filterContent = (
    <Box>
      <Text fontSize="sm" fontWeight={600} color="#111723" mb={3}>Filter reviews</Text>
      <Meta4ERPSelect
        label="Station" options={stationOptions} value={filterStation}
        onChange={(v) => setFilterStation(typeof v === 'string' ? v : '')}
      />
      {filterStation && (
        <Box mt={3}>
          <Box as="button" fontSize="13px" color="#1447E6" onClick={() => setFilterStation('')}>Clear filter</Box>
        </Box>
      )}
    </Box>
  );

  return (
    <>
      <TableToolbar
        search={search} onSearchChange={setSearch}
        searchPlaceholder="Search by project or submitted by…"
        selectedCount={selectedIds.length} totalCount={filteredReviews.length}
        filterContent={filterContent} filterActiveCount={filterStation ? 1 : 0}
        bulkActions={[
          ...(onBulkReject ? [{ label: 'Reject selected', onClick: () => setBulkConfirmReject(true), danger: true }] : []),
        ]}
      />
      <Meta4ERPTable<DesignReviewApiResponse>
        data={filteredReviews} columns={columns} actions={actions}
        showCheckboxes idKey="_id" onSelectionChange={setSelectedIds}
        emptyState={<Box py={4}><Text fontSize="14px" color="#4A5565" textAlign="center">No pending design reviews.</Text></Box>}
      />

      {rejectTarget && (() => {
        const stationId = getStationId(rejectTarget.station);
        return (
          <RejectReasonModal
            projectName={getProjectName(rejectTarget)}
            workstationId={stationId}
            personnels={personnels}
            isSubmitting={!!actingReviewId}
            onClose={() => setRejectTarget(null)}
            onConfirm={(reason, reassignToUserId) => onReject(rejectTarget, reason, reassignToUserId)}
          />
        );
      })()}

      {acceptTarget && (() => (
        <ApproveWithStationModal
          key={getDesignReviewRowId(acceptTarget)}
          title="Accept design review"
          subtitle="Review the design and choose a design workstation to send to. Click Accept to approve and create the transfer."
          designLink={acceptTarget.link}
          projectName={typeof acceptTarget.project === 'object' ? acceptTarget.project.projectName : undefined}
          workstations={workstations}
          personnels={personnels}
          filterDesignOnly
          isSubmitting={!!actingReviewId}
          onClose={() => setAcceptTarget(null)}
          onAccept={(toStationId, reassignToUserId) => onApprove(acceptTarget, toStationId, reassignToUserId)}
          showMarkDesignComplete={showMarkDesignComplete}
          onMarkDesignComplete={
            showMarkDesignComplete && onMarkDesignComplete
              ? () => onMarkDesignComplete(acceptTarget)
              : undefined
          }
          isMarkingComplete={
            !!getProjectId(acceptTarget) &&
            actingMarkCompleteProjectId === getProjectId(acceptTarget)
          }
        />
      ))()}

      {bulkConfirmReject && onBulkReject && (
        <BulkRejectModal
          count={selectedReviews.length}
          onConfirm={(reason) => { onBulkReject(selectedReviews, reason); setSelectedIds([]); }}
          onClose={() => setBulkConfirmReject(false)}
        />
      )}
    </>
  );
}
