import { useState, useRef, useEffect } from 'react';
import { Box, Text, Flex, Button, Textarea, Portal } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from '../ui/Meta4ERPTable';
import type { Project } from '../../store/projectStore';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import type { TransferApiResponse } from '../../api/transfers';
import { requestPauseProject, approvePauseProject } from '../../api/projects';

interface WorkstationProjectsTableProps {
  data: Project[];
  incomingTransfers?: TransferApiResponse[];
  outgoingTransfers?: TransferApiResponse[];
  activeTab?: string;
  workstationId?: string;
}

// 3-dots menu icon component
const ThreeDotsIcon = () => (
  <Box
    as="svg"
    width="20px"
    height="20px"
    fill="none"
    cursor="pointer"
    display="flex"
    alignItems="center"
    justifyContent="center"
    _hover={{ opacity: 0.7 }}
  >
    <circle cx="12" cy="5" r="2" fill="#4A5565" />
    <circle cx="12" cy="12" r="2" fill="#4A5565" />
    <circle cx="12" cy="19" r="2" fill="#4A5565" />
  </Box>
);

const getColumns = (
  navigate: (path: string) => void,
  isStaff: boolean,
  activeTab?: string,
  outgoingTransfers?: TransferApiResponse[],
  workstationId?: string,
  incomingTransfers?: TransferApiResponse[]
): TableColumn<Project>[] => {
  // Exclude "start at station" self-transfers (fromStation === toStation) - they are not real transfers out
  const isRealOutgoingTransfer = (t: TransferApiResponse): boolean => {
    const fromId = typeof t.fromStation === 'string' ? t.fromStation : t.fromStation?._id;
    const toId = typeof t.toStation === 'string' ? t.toStation : t.toStation?._id;
    return !!fromId && !!toId && fromId !== toId;
  };

  // For Incoming tab: show quantity that is actually incoming to this station.
  // - If there are PENDING / IN_TRANSIT / PAUSED transfers TO this station for this project,
  //   we sum those quantities.
  // - If there are no such transfers (typical for projects initially assigned to this station),
  //   we fall back to the project's current quantity at this station (item.quantity),
  //   so the starting station shows its initial load as "Incoming" before Start Job.
  const getIncomingQuantity = (project: Project): number => {
    const projectId = project.id;
    if (!incomingTransfers || !workstationId) return 0;
    const sum = incomingTransfers
      .filter((t) => {
        if (!t.project) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        // Only count transfers for this project in a receivable state
        const isIncomingStatus =
          t.status === 'PENDING' || t.status === 'IN_TRANSIT' || t.status === 'PAUSED';
        return pid === projectId && isIncomingStatus;
      })
      .reduce((sum, t) => sum + (t.quantity ?? 0), 0);
    if (sum > 0) {
      // Active incoming to this station
      return sum;
    }

    // If there is stock at this station, show that
    if (project.quantity && project.quantity > 0) {
      return project.quantity;
    }

    // Otherwise, fallback to quantity transferred out from this station
    return getTransferredQuantity(projectId);
  };

  // Derive a simple status label per project at this workstation
  const getStatus = (project: Project): string => {
    if (!workstationId) return activeTab === 'Transferred' ? 'Transferred' : activeTab || '';

    // If we are in a specific tab, that tab's label is the status
    if (activeTab && activeTab !== 'All') {
      return activeTab;
    }

    const projectId = project.id;
    const quantityAtStation = project.quantity ?? 0;

    const projectIncoming =
      incomingTransfers?.filter((t) => {
        if (!t.project) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        return pid === projectId;
      }) || [];

    const hasIncomingPending = projectIncoming.some(
      (t) => t.status === 'PENDING' || t.status === 'IN_TRANSIT' || t.status === 'PAUSED'
    );

    const hasReceived = projectIncoming.some(
      (t) => t.status === 'RECEIVED' || t.status === 'COMPLETED'
    );

    const hasRealOutgoing =
      outgoingTransfers?.some((t) => {
        if (!t.project || !isRealOutgoingTransfer(t)) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        return pid === projectId;
      }) || false;

    // 1) Incoming: pending / in-transit / paused transfers to this station
    if (hasIncomingPending) return 'Incoming';

    // 2) Incoming: newly created at this station (no transfers yet), quantity > 0
    //    - No incoming, not yet received, no outgoing from this station
    if (!hasReceived && quantityAtStation > 0 && !hasRealOutgoing) return 'Incoming';

    // 3) In Progress: quantity > 0 here (already started) and no incoming
    if (quantityAtStation > 0) return 'In Progress';

    // 4) Transferred: no quantity here and at least one real outgoing transfer
    if (hasRealOutgoing || hasReceived) return 'Transferred';

    return '';
  };

  // For Transferred tab: sum quantity transferred out (real transfers to other stations only; excludes self "start job").
  const getTransferredQuantity = (projectId: string): number => {
    if (!outgoingTransfers || !workstationId) return 0;
    return outgoingTransfers
      .filter((t) => {
        if (!t.project || !isRealOutgoingTransfer(t)) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        return pid === projectId;
      })
      .reduce((sum, t) => sum + (t.quantity ?? 0), 0);
  };

  // For Transferred tab: list of destinations (station name + quantity) for this project (real transfers only)
  const getTransferredTo = (projectId: string): { name: string; quantity: number }[] => {
    if (!outgoingTransfers) return [];
    return outgoingTransfers
      .filter((t) => {
        if (!t.project || !isRealOutgoingTransfer(t)) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        return pid === projectId;
      })
      .map((t) => {
        const toName =
          typeof t.toStation === 'string' ? 'Station' : t.toStation?.name ?? 'Station';
        return { name: toName, quantity: t.quantity ?? 0 };
      });
  };

  const columns: TableColumn<Project>[] = [
    {
      key: 'name',
      label: 'Project Name',
      render: (item) =>
        isStaff ? (
          <Text color="#111723">{item.name}</Text>
        ) : (
          <Text
            cursor="pointer"
            color="#111723"
            _hover={{ textDecoration: 'underline' }}
            onClick={() => {
              console.log(
                '[WorkstationProjectsTable] name click item:',
                item,
                'item.id:',
                item.id,
                'type:',
                typeof item.id
              );
              navigate(`/projects/${item.id}`);
            }}
          >
            {item.name}
          </Text>
        ),
    },
    { key: 'idTag', label: 'ID Tag' },
    {
      key: 'quantity',
      label:
        activeTab === 'Transferred'
          ? 'Transferred'
          : activeTab === 'Incoming'
          ? 'Incoming'
          : 'Quantity',
      render: (item) => (
        <Text>
          {activeTab === 'Transferred'
            ? getTransferredQuantity(item.id)
            : getIncomingQuantity(item)}
        </Text>
      ),
    },
  ];

  // Status column: only on All tab
  if (activeTab === 'All') {
    columns.splice(2, 0, {
      key: 'status',
      label: 'Status',
      render: (item) => <Text>{getStatus(item)}</Text>,
    });
  }

  // Transferred to column: only on Transferred tab
  if (activeTab === 'Transferred') {
    columns.splice(3, 0, {
      // Use an existing key from Project just to satisfy typing;
      // actual content is fully controlled via render.
      key: 'id',
      label: 'Transferred to',
      render: (item) => {
        const destinations = getTransferredTo(item.id);
        if (destinations.length === 0) return <Text color="#4A5565">—</Text>;
        const text = destinations
          .map((d) => (d.quantity > 0 ? `${d.name} (${d.quantity})` : d.name))
          .join(', ');
        return <Text color="#4A5565">{text}</Text>;
      },
    });
  }

  return columns;
};

// Action menu for "In Progress" rows – offers Transfer + Pause for admin/manager/team lead
const InProgressActionMenu = ({
  project,
  onTransfer,
  canPause,
  isDirectPause,
  onPause,
}: {
  project: Project;
  onTransfer: () => void;
  canPause: boolean;
  isDirectPause: boolean;
  onPause: (project: Project) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.left - 120 });
    }
    setOpen((v) => !v);
  };

  if (!canPause) {
    return (
      <Box ref={triggerRef} onClick={(e: React.MouseEvent) => { e.stopPropagation(); onTransfer(); }}>
        <ThreeDotsIcon />
      </Box>
    );
  }

  return (
    <>
      <Box ref={triggerRef} onClick={toggle}>
        <ThreeDotsIcon />
      </Box>
      {open && pos && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${pos.top}px`}
            left={`${pos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="8px"
            boxShadow="0 4px 12px rgba(0,0,0,0.1)"
            zIndex={9999}
            minW="160px"
            py={1}
          >
            <Box
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: '#F7F8FA' }}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                setOpen(false);
                onTransfer();
              }}
            >
              <Text fontSize="13px" color="#111723">Transfer</Text>
            </Box>
            <Box
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: '#FEF3C7' }}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                setOpen(false);
                onPause(project);
              }}
            >
              <Text fontSize="13px" color="#92400E">
                {isDirectPause ? 'Pause Project' : 'Request Pause'}
              </Text>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
};

// Modal for pause reason – handles both direct pause (admin/manager) and pause request (team lead)
const PauseReasonModal = ({
  project,
  workstationId,
  isDirectPause,
  onClose,
  onSuccess,
}: {
  project: Project;
  workstationId: string;
  isDirectPause: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { token } = useAuthStore();

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const t = token ?? undefined;
      await requestPauseProject(project.id, workstationId, reason || undefined, t);
      if (isDirectPause) {
        await approvePauseProject(project.id, t);
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to pause project');
    } finally {
      setLoading(false);
    }
  };

  const title = isDirectPause ? 'Pause Project' : 'Request Pause';
  const description = isDirectPause
    ? `This will immediately pause <strong>${project.name}</strong>.`
    : `Request to pause <strong>${project.name}</strong>. An admin or manager must approve before the project is paused.`;
  const buttonLabel = isDirectPause ? 'Pause Project' : 'Request Pause';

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
          maxW="440px"
          w="90%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            {title}
          </Text>
          <Text
            fontSize="13px"
            color="#4A5565"
            mb={4}
            dangerouslySetInnerHTML={{ __html: description }}
          />

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why should this project be paused?"
            fontSize="13px"
            borderColor="#E2E8F0"
            _focus={{ borderColor: '#3182CE' }}
            rows={3}
            mb={3}
          />

          {error && (
            <Text fontSize="12px" color="red.500" mb={3}>
              {error}
            </Text>
          )}

          <Flex gap={2} justifyContent="flex-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              bg={isDirectPause ? '#E07070' : '#E8A838'}
              color="white"
              _hover={{ bg: isDirectPause ? '#C55' : '#D09730' }}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Processing…' : buttonLabel}
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

export const WorkstationProjectsTable = ({
  data,
  incomingTransfers = [],
  outgoingTransfers = [],
  activeTab = 'All',
  workstationId,
}: WorkstationProjectsTableProps) => {
  const navigate = useNavigate();
  const { openStartJobPopup, openTransferOrder, setProjectForTransfer, fetchProjects } = useProjectStore();
  const { currentUserProfile, token } = useAuthStore();

  const isStaff = currentUserProfile?.role === 'STAFF';
  const role = currentUserProfile?.role;
  const isAdminOrManager = role === 'ADMIN' || role === 'MANAGER';
  const isTeamLead = isStaff && (currentUserProfile?.leadingStations?.length ?? 0) > 0;
  const canPause = isAdminOrManager || isTeamLead;

  const [pauseTarget, setPauseTarget] = useState<Project | null>(null);

  const handleSelectionChange = (selectedIds: string[]) => {
    console.log('Selected project IDs:', selectedIds);
  };

  const shouldShowStartJob = activeTab === 'Incoming';
  const shouldShowTransfer = activeTab === 'In Progress';

  const actions: TableAction<Project>[] = [];

  const getRowStatus = (project: Project): string => {
    if (!workstationId) return activeTab === 'Transferred' ? 'Transferred' : activeTab || '';
    if (activeTab && activeTab !== 'All') return activeTab;

    const projectId = project.id;
    const quantityAtStation = project.quantity ?? 0;

    const projectIncoming =
      incomingTransfers?.filter((t) => {
        if (!t.project) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        return pid === projectId;
      }) || [];

    const hasIncomingPending = projectIncoming.some(
      (t) => t.status === 'PENDING' || t.status === 'IN_TRANSIT' || t.status === 'PAUSED'
    );

    const hasReceived = projectIncoming.some(
      (t) => t.status === 'RECEIVED' || t.status === 'COMPLETED'
    );

    const hasRealOutgoing =
      outgoingTransfers?.some((t) => {
        if (!t.project || !(typeof t.fromStation === 'string' || typeof t.toStation === 'string' || t.fromStation || t.toStation)) return false;
        const fromId = typeof t.fromStation === 'string' ? t.fromStation : t.fromStation?._id;
        const toId = typeof t.toStation === 'string' ? t.toStation : t.toStation?._id;
        if (!fromId || !toId || fromId === toId) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        return pid === projectId;
      }) || false;

    if (hasIncomingPending) return 'Incoming';
    if (!hasReceived && quantityAtStation > 0 && !hasRealOutgoing) return 'Incoming';
    if (quantityAtStation > 0) return 'In Progress';
    if (hasRealOutgoing || hasReceived) return 'Transferred';
    return '';
  };

  if (shouldShowStartJob) {
    actions.push({
      icon: <ThreeDotsIcon />,
      onClick: (item, event?: React.MouseEvent) => {
        if (event) {
          openStartJobPopup(item, event, activeTab, incomingTransfers, workstationId);
        }
      },
      tooltip: 'Start job (Receive transfer)',
    });
  }

  if (shouldShowTransfer) {
    actions.push({
      render: (item) => (
        <InProgressActionMenu
          project={item}
          canPause={canPause}
          isDirectPause={isAdminOrManager}
          onTransfer={() => {
            setProjectForTransfer(item);
            openTransferOrder();
          }}
          onPause={(p) => setPauseTarget(p)}
        />
      ),
      tooltip: 'Actions',
    });
  }

  if (activeTab === 'All') {
    actions.push({
      render: (item) => {
        const status = getRowStatus(item);
        if (status === 'In Progress' && canPause) {
          return (
            <InProgressActionMenu
              project={item}
              canPause
              isDirectPause={isAdminOrManager}
              onTransfer={() => {
                setProjectForTransfer(item);
                openTransferOrder();
              }}
              onPause={(p) => setPauseTarget(p)}
            />
          );
        }
        return (
          <Box
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              if (status === 'Incoming') {
                openStartJobPopup(item, e, 'Incoming', incomingTransfers, workstationId);
              } else if (status === 'In Progress') {
                setProjectForTransfer(item);
                openTransferOrder();
              }
            }}
          >
            <ThreeDotsIcon />
          </Box>
        );
      },
      tooltip: 'Actions',
    });
  }

  return (
    <Box>
      <Meta4ERPTable
        data={data}
        columns={getColumns(
          navigate,
          isStaff,
          activeTab,
          outgoingTransfers,
          workstationId,
          incomingTransfers
        )}
        showCheckboxes={!isStaff}
        onSelectionChange={handleSelectionChange}
        actions={actions}
        pageSize={10}
        onRowClick={(item) => {
          navigate(`/projects/${item.id}`);
        }}
      />

      {pauseTarget && workstationId && (
        <PauseReasonModal
          project={pauseTarget}
          workstationId={workstationId}
          isDirectPause={isAdminOrManager}
          onClose={() => setPauseTarget(null)}
          onSuccess={() => {
            fetchProjects(token ?? undefined);
          }}
        />
      )}
    </Box>
  );
};
