import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTableSearch } from '../hooks/useTableSearch';
import { Box, Flex, Text, Portal } from '@chakra-ui/react';
import { Meta4Loader } from './ui/Meta4Loader';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import { TableActionMenu } from './ui/TableActionMenu';
import { ApproveWithStationModal } from './Approvals/ApproveWithStationModal';
import { TableToolbar } from './ui/TableToolbar';
import { StationFilterModal } from './StationFilterModal';
import { RejectReasonModal } from './Approvals/RejectReasonModal';
import { formatDate } from '../utils/dateFormat';
import type { ProjectApiResponse } from '../api/projects';
import { Eye, CheckCircle, XCircle } from 'lucide-react';
import expandIcon from '../assets/icons/expand-icon.svg';
import arrowExpandIcon from '../assets/icons/arrow-expand-01.svg';

interface PausedProjectsTableProps {
  projects: ProjectApiResponse[];
  isLoading?: boolean;
  onApprove: (projectId: string) => void;
  onReject: (projectId: string, reason?: string) => void;
  actingProjectId: string | null;
  workstations: { id: string; name?: string }[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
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
  actingProjectId, workstations, personnels = [],
}: PausedProjectsTableProps) {
  const navigate = useNavigate();
  const { search, setSearch, filtered: searchedProjects } = useTableSearch(projects, (p) => [
    p.projectName, p.projectCode ?? '',
  ]);
  const [filterStation, setFilterStation] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const stationNames = useMemo(() =>
    [...new Set(projects.map(p => getStationName(p, workstations)).filter(n => n !== '—'))],
  [projects, workstations]);

  const filteredProjects = useMemo(() =>
    filterStation ? searchedProjects.filter(p => getStationName(p, workstations) === filterStation) : searchedProjects,
  [searchedProjects, filterStation, workstations]);

  const [rejectTarget, setRejectTarget] = useState<ProjectApiResponse | null>(null);
  const [confirmApproveTarget, setConfirmApproveTarget] = useState<ProjectApiResponse | null>(null);
  const [expandedComment, setExpandedComment] = useState<string | null>(null);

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
          <Meta4Loader size={40} />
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
      cellProps: { overflow: 'visible' },
      render: (item) => {
        const text = item.pauseRequest?.reason || '';
        if (!text) return <Text fontSize="14px" color="#4A5565">—</Text>;
        return (
          <Flex align="center" justify="space-between" w="100%">
            <Text
              fontSize="14px"
              color="#4A5565"
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
              flex={1}
              mr={2}>
              {text}
            </Text>
            <button
              type="button"
              aria-label="View full reason"
              title="View full reason"
              style={{
                flexShrink: 0,
                padding: 4,
                lineHeight: 0,
                borderRadius: 6,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#F1F5F9'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              onClick={(e) => { e.stopPropagation(); setExpandedComment(text); }}>
              <img src={expandIcon} alt="" width={18} height={18} style={{ display: 'block' }} />
            </button>
          </Flex>
        );
      },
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
        searchPlaceholder="Search by project name or workstation"
        selectedCount={0} totalCount={0}
        onOpenFilter={() => setIsFilterOpen(true)} filterActiveCount={filterStation ? 1 : 0}
        bulkActions={[]}
      />
      <Meta4ERPTable<ProjectApiResponse>
        data={filteredProjects} columns={columns} actions={actions}
        showRowNumbers idKey="_id"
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

      <StationFilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        currentStation={filterStation}
        stationOptions={stationNames}
        onApply={(station) => setFilterStation(station)}
      />

      {expandedComment && (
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
            p={4}
            onClick={() => setExpandedComment(null)}>
            <Box
              bg="white"
              borderRadius="12px"
              p={6}
              maxW={{ base: 'calc(100vw - 32px)', sm: '480px' }}
              w="100%"
              maxH="min(70vh, 480px)"
              display="flex"
              flexDirection="column"
              boxShadow="0 8px 30px rgba(0,0,0,0.15)"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}>
              <Flex align="center" gap={3} flex="1" minH={0} overflowY="auto">
                <Text
                  fontSize="14px"
                  color="#4A5565"
                  whiteSpace="pre-wrap"
                  flex="1">
                  {expandedComment}
                </Text>
                <button
                  type="button"
                  aria-label="Close"
                  style={{
                    flexShrink: 0,
                    padding: 4,
                    lineHeight: 0,
                    borderRadius: 6,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                  onClick={() => setExpandedComment(null)}>
                  <img src={arrowExpandIcon} alt="Close" width={20} height={20} style={{ display: 'block' }} />
                </button>
              </Flex>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
}
