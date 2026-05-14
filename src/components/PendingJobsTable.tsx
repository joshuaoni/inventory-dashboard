import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTableSearch } from "../hooks/useTableSearch";
import { Box, Flex, Spinner, Text } from "@chakra-ui/react";
import { TableToolbar, BulkConfirmModal, BulkRejectModal } from "./ui/TableToolbar";
import { StationFilterModal } from "./StationFilterModal";
import { Meta4ERPTable, type TableColumn, type TableAction } from "./ui/Meta4ERPTable";
import { TableActionMenu } from "./ui/TableActionMenu";
import { ApproveWithStationModal } from "./Approvals/ApproveWithStationModal";
import { RejectReasonModal } from "./Approvals/RejectReasonModal";
import { Eye, CheckCircle, PlayCircle, XCircle } from "lucide-react";
import type { Project, StartJobActionMode } from "../store/projectStore";
import type { TransferApiResponse } from "../api/transfers";

export interface PendingJobEntry {
  project: Project;
  station: { id: string; name: string };
  stationId: string;
  stationType?: string;
  incomingTransfers: TransferApiResponse[];
  assignedTo?: string[];
  assignedToIds?: string[];
  actionMode?: StartJobActionMode;
  canStartJob?: boolean;
}

type EntryWithId = PendingJobEntry & { id: string };

interface PendingJobsTableProps {
  entries: PendingJobEntry[];
  onApproveRequest?: (entry: PendingJobEntry, toStationId: string, reassignToUserId?: string) => void;
  onRejectRequest?: (entry: PendingJobEntry, reason?: string, reassignToUserId?: string) => void;
  onMoveToProduction: (project: Project) => void;
  onBulkMoveToProduction?: (projects: Project[]) => void;
  onStartJob: (
    project: Project,
    e: React.MouseEvent,
    mode: string,
    transfers: TransferApiResponse[],
    stationId: string,
    actionMode?: StartJobActionMode,
  ) => void;
  workstations?: { id: string; name: string; category?: string }[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  isApproving?: boolean;
  isLoading?: boolean;
  hideApproveReject?: boolean;
  startJobLabel?: string;
  onBulkStartJob?: (entries: PendingJobEntry[]) => void;
  onBulkApprove?: (entries: PendingJobEntry[]) => void;
  onBulkReject?: (entries: PendingJobEntry[], reason?: string) => void;
}

export function PendingJobsTable({
  entries, onApproveRequest, onRejectRequest,
  onMoveToProduction, onBulkMoveToProduction, onStartJob,
  workstations = [], personnels = [], isApproving, isLoading,
  hideApproveReject = false, startJobLabel,
  onBulkStartJob, onBulkApprove, onBulkReject,
}: PendingJobsTableProps) {
  const navigate = useNavigate();
  const [approveTarget, setApproveTarget] = useState<PendingJobEntry | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PendingJobEntry | null>(null);

  const allData = useMemo<EntryWithId[]>(
    () => entries.map((e) => ({ ...e, id: `${e.project.id}-${e.stationId}` })),
    [entries],
  );

  const { search, setSearch, filtered: searchedData } = useTableSearch(allData, (e) => [
    e.project.name, e.station.name,
  ]);
  const [filterStation, setFilterStation] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pageItemCount, setPageItemCount] = useState(10);
  const [bulkConfirmMove, setBulkConfirmMove] = useState(false);
  const [bulkConfirmApprove, setBulkConfirmApprove] = useState(false);
  const [bulkConfirmReject, setBulkConfirmReject] = useState(false);

  const stationOptions = useMemo(() => {
    const names = new Set(entries.map((e) => e.station.name));
    return [{ label: "All stations", value: "" }, ...Array.from(names).map((n) => ({ label: n, value: n }))];
  }, [entries]);

  const data = useMemo(() =>
    filterStation ? searchedData.filter((e) => e.station.name === filterStation) : searchedData,
  [searchedData, filterStation]);

  const selectedEntries = useMemo(
    () => data.filter((e) => selectedIds.includes(e.id)),
    [data, selectedIds],
  );

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={10}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="md" color="#1447E6" />
          <Text fontSize="14px" color="#4A5565">Loading pending jobs...</Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<EntryWithId>[] = [
    {
      key: "project", label: "Project Name",
      render: (item) => (
        <Box>
          <Text fontSize="14px" color="#111723" fontWeight={500}>{item.project.name}</Text>
          <Text fontSize="12px" color="#4A5565">{item.project.idTag}</Text>
        </Box>
      ),
    },
    {
      key: "station", label: "Workstation",
      render: (item) => <Text fontSize="14px" color="#111723">{item.station.name}</Text>,
    },
    {
      key: "assignedTo", label: "Assigned To",
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {item.assignedTo?.join(", ") ??
            item.project.workstations.find((ws) => ws.id === item.stationId)?.assignedTo?.join(", ") ??
            "—"}
        </Text>
      ),
    },
  ];

  const actions: TableAction<EntryWithId>[] = [
    {
      render: (item) => (
        <TableActionMenu
          items={[
            { icon: <Eye size={18} />, label: "View", iconColor: "#4A5565", onClick: (e) => { e.stopPropagation(); navigate(`/projects/${item.project.id}`); } },
            ...(!hideApproveReject ? [{ icon: <CheckCircle size={16} />, label: "Approve Request", iconColor: "#4A5565", onClick: (e: React.MouseEvent) => { e.stopPropagation(); setApproveTarget(item); } }] : []),
            item.canStartJob === false
              ? { icon: <PlayCircle size={18} />, label: "Move to production", iconColor: "#4A5565", onClick: (e) => { e.stopPropagation(); onMoveToProduction(item.project); } }
              : { icon: <PlayCircle size={18} />, label: startJobLabel ?? (item.incomingTransfers.length > 0 ? "Receive" : "Start job"), iconColor: "#4A5565", onClick: (e) => { e.stopPropagation(); onStartJob(item.project, e, "Incoming", item.incomingTransfers, item.stationId, item.actionMode); } },
            ...(!hideApproveReject ? [{ icon: <XCircle size={16} />, label: "Reject Request", iconColor: "#E07070", onClick: (e: React.MouseEvent) => { e.stopPropagation(); setRejectTarget(item); } }] : []),
          ]}
        />
      ),
    },
  ];

  const moveToProductionEntries = selectedEntries.filter((e) => e.canStartJob === false);

  return (
    <>
      <TableToolbar
        search={search} onSearchChange={setSearch}
        searchPlaceholder="Search by project or station…"
        selectedCount={selectedIds.length} totalCount={pageItemCount}
        onOpenFilter={() => setIsFilterOpen(true)} filterActiveCount={filterStation ? 1 : 0}
        bulkActions={[
          ...(onBulkStartJob ? [{ label: 'Start job', onClick: () => onBulkStartJob(selectedEntries) }] : []),
          ...(!hideApproveReject && onBulkApprove ? [{ label: 'Approve selected', onClick: () => setBulkConfirmApprove(true) }] : []),
          ...(!hideApproveReject && onBulkReject ? [{ label: 'Reject selected', onClick: () => setBulkConfirmReject(true), danger: true }] : []),
          ...(onBulkMoveToProduction && moveToProductionEntries.length > 0
            ? [{ label: `Move ${moveToProductionEntries.length} to production`, onClick: () => setBulkConfirmMove(true) }]
            : []),
        ]}
      />
      <Meta4ERPTable<EntryWithId>
        data={data} columns={columns} actions={actions}
        showRowNumbers idKey="id" onPageChange={setPageItemCount}
      />

      {bulkConfirmMove && onBulkMoveToProduction && (
        <BulkConfirmModal
          count={moveToProductionEntries.length} actionLabel="Move to production"
          onConfirm={() => { onBulkMoveToProduction(moveToProductionEntries.map((e) => e.project)); setSelectedIds([]); }}
          onClose={() => setBulkConfirmMove(false)}
        />
      )}

      {approveTarget && onApproveRequest && (
        <ApproveWithStationModal
          projectName={approveTarget.project.name}
          workstations={workstations}
          personnels={personnels}
          isSubmitting={isApproving}
          onClose={() => setApproveTarget(null)}
          onAccept={(toStationId, reassignToUserId) => {
            onApproveRequest(approveTarget, toStationId, reassignToUserId);
            setApproveTarget(null);
          }}
        />
      )}

      {rejectTarget && onRejectRequest && (
        <RejectReasonModal
          projectName={rejectTarget.project.name}
          workstationId={rejectTarget.stationId}
          personnels={personnels}
          onClose={() => setRejectTarget(null)}
          onConfirm={(reason, reassignToUserId) => {
            onRejectRequest(rejectTarget, reason, reassignToUserId);
            setRejectTarget(null);
          }}
        />
      )}

      {bulkConfirmApprove && onBulkApprove && (
        <BulkConfirmModal
          count={selectedEntries.length}
          actionLabel="Approve"
          onConfirm={() => { onBulkApprove(selectedEntries); setSelectedIds([]); }}
          onClose={() => setBulkConfirmApprove(false)}
        />
      )}

      {bulkConfirmReject && onBulkReject && (
        <BulkRejectModal
          count={selectedEntries.length}
          onConfirm={(reason) => { onBulkReject(selectedEntries, reason); setSelectedIds([]); }}
          onClose={() => setBulkConfirmReject(false)}
        />
      )}

      <StationFilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        currentStation={filterStation}
        stationOptions={stationOptions.filter(o => o.value).map(o => o.value)}
        onApply={(station) => setFilterStation(station)}
      />
    </>
  );
}
