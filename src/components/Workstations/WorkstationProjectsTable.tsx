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
import { formatDate } from '../../utils/dateFormat';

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
  workstationId?: string
): TableColumn<Project>[] => {
  // For Transferred tab: sum quantity transferred out for this project
  const getTransferredQuantity = (projectId: string): number => {
    if (!outgoingTransfers || !workstationId) return 0;
    return outgoingTransfers
      .filter((t) => {
        if (!t.project) return false;
        const pid = typeof t.project === 'string' ? t.project : t.project._id;
        return pid === projectId;
      })
      .reduce((sum, t) => sum + (t.quantity ?? 0), 0);
  };

  // For Transferred tab: list of destinations (station name + quantity) for this project
  const getTransferredTo = (projectId: string): { name: string; quantity: number }[] => {
    if (!outgoingTransfers) return [];
    return outgoingTransfers
      .filter((t) => {
        if (!t.project) return false;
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
            onClick={() => navigate(`/project/${item.id}`)}
          >
            {item.name}
          </Text>
        ),
    },
    { key: 'idTag', label: 'ID Tag' },
    {
      key: 'quantity',
      label: activeTab === 'Transferred' ? 'Transferred' : 'Quantity',
      render: (item) => (
        <Text>
          {activeTab === 'Transferred'
            ? getTransferredQuantity(item.id)
            : item.quantity}
        </Text>
      ),
    },
    {
      key: 'dateStarted',
      label: 'Date Started',
      render: (item) => <Text>{formatDate(item.dateStarted)}</Text>,
    },
  ];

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

  // Show "Start Job" in "Incoming" tab (receives transfer) - staff and managers
  // Show "Transfer" in "In Progress" tab (transfers to another station) - staff and managers
  const shouldShowStartJob = activeTab === 'Incoming';
  const shouldShowTransfer = activeTab === 'In Progress';

  const actions: TableAction<Project>[] = [];
  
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
      icon: <ThreeDotsIcon />,
      onClick: (item, event?: React.MouseEvent) => {
        if (event) {
          // Store the project for transfer and open transfer order popup
          setProjectForTransfer(item);
          openTransferOrder();
        }
      },
      tooltip: 'Transfer to another station',
    });
  }

  return (
    <Box>
      <Meta4ERPTable
        data={data}
        columns={getColumns(navigate, isStaff, activeTab, outgoingTransfers, workstationId)}
        showCheckboxes={!isStaff} // Hide checkboxes for staff
        onSelectionChange={handleSelectionChange}
        actions={actions}
      />
    </Box>
  );
};
