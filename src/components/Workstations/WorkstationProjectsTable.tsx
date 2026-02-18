import { Box, Text } from '@chakra-ui/react';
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

export const WorkstationProjectsTable = ({
  data,
  incomingTransfers = [],
  outgoingTransfers = [],
  activeTab = 'All',
  workstationId,
}: WorkstationProjectsTableProps) => {
  const navigate = useNavigate();
  const { openStartJobPopup, openTransferOrder, setProjectForTransfer } = useProjectStore();
  const { currentUserProfile } = useAuthStore();

  const isStaff = currentUserProfile?.role === 'STAFF';

  const handleSelectionChange = (selectedIds: string[]) => {
    console.log('Selected project IDs:', selectedIds);
  };

  // Show "Start Job" in "Incoming" tab (receives transfer)
  // Show "Transfer" in "In Progress" tab (transfers to another station)
  const shouldShowStartJob = activeTab === 'Incoming';
  const shouldShowTransfer = activeTab === 'In Progress';

  const actions: TableAction<Project>[] = [];

  // Helper to derive row status in this table (mirrors getStatus logic)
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

  // Incoming tab: Start Job action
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

  // In Progress tab: Transfer action
  if (shouldShowTransfer) {
    actions.push({
      icon: <ThreeDotsIcon />,
      onClick: (item, event?: React.MouseEvent) => {
        if (event) {
          setProjectForTransfer(item);
          openTransferOrder();
        }
      },
      tooltip: 'Transfer to another station',
    });
  }

  // All tab: per-row behavior based on status
  if (activeTab === 'All') {
    actions.push({
      icon: <ThreeDotsIcon />,
      onClick: (item, event?: React.MouseEvent) => {
        if (!event) return;
        const status = getRowStatus(item);

        if (status === 'Incoming') {
          openStartJobPopup(item, event, 'Incoming', incomingTransfers, workstationId);
        } else if (status === 'In Progress') {
          setProjectForTransfer(item);
          openTransferOrder();
        } else {
          // Transferred or unknown: no action
          return;
        }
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
        showCheckboxes={!isStaff} // Hide checkboxes for staff
        onSelectionChange={handleSelectionChange}
        actions={actions}
        pageSize={25}
        onRowClick={(item) => {
          // For workstation projects, clicking the row should navigate to the project overview
          console.log(
            '[WorkstationProjectsTable] row click item:',
            item,
            'item.id:',
            item.id,
            'type:',
            typeof item.id
          );
          navigate(`/projects/${item.id}`);
        }}
      />
    </Box>
  );
};
