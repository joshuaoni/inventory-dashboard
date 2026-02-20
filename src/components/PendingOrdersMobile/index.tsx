import { useMemo, useState } from 'react';
import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { PendingTransferOrder } from './PendingTransferOrder';
import type { TransferApiResponse } from '../../api/transfers';

const TABS = ['Pending transfers', 'Paused projects'] as const;
type TabId = (typeof TABS)[number];

interface PendingOrdersMobileProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  onApprove: (order: TransferApiResponse) => void;
  onReject: (order: TransferApiResponse, reason?: string) => void;
  actingTransferId: string | null;
  isApprovePending: boolean;
  isRejectPending: boolean;
}

function filterByProjectSearch(
  list: TransferApiResponse[],
  search: string
): TransferApiResponse[] {
  if (!search.trim()) return list;
  const q = search.trim().toLowerCase();
  return list.filter((o) => {
    const name =
      typeof o.project === 'object' && o.project?.projectName
        ? o.project.projectName
        : '';
    return name.toLowerCase().includes(q);
  });
}

export const PendingOrdersMobile = ({
  orders,
  isLoading = false,
  onApprove,
  onReject,
  actingTransferId,
  isApprovePending,
  isRejectPending,
}: PendingOrdersMobileProps) => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('Pending transfers');

  const filteredOrders = useMemo(
    () => filterByProjectSearch(orders, search),
    [orders, search]
  );

  const isTabLoading = activeTab === 'Pending transfers' && isLoading;
  const showPendingList = activeTab === 'Pending transfers';
  const emptyMessage =
    orders.length === 0
      ? 'No pending transfer orders.'
      : 'No orders match your search.';

  return (
    <Box bg="white" minH="100vh">
      <Box py={4} pb={5}>
        <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
          Pending transfer approvals
        </Text>
        <Text fontSize="14px" color="#4A5565" mb={3}>
          Review and approve or reject transfer requests.
        </Text>

        <Meta4ERPInputField
          placeholder="Search pending by project name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Box>

      <Flex bg="white" px={4} borderBottom="1px solid #D1D5DC">
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          return (
            <Box
              key={tab}
              flex={1}
              py={2}
              textAlign="center"
              cursor="pointer"
              borderBottom={
                isActive ? '2px solid #1447E6' : '2px solid transparent'
              }
              onClick={() => setActiveTab(tab)}
            >
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? '#111723' : '#4A5565'}
              >
                {tab}
              </Text>
            </Box>
          );
        })}
      </Flex>

      <Box
        bg="white"
        w="100%"
        // borderRight="1px solid #D1D5DC"
        // borderLeft="1px solid #D1D5DC"
        // borderBottom="1px solid #D1D5DC"
        py={4}
      >
        {isTabLoading ? (
          <Flex py={8} justifyContent="center" alignItems="center">
            <Spinner size="lg" />
            <Text ml={3} color="#4A5565">
              Loading...
            </Text>
          </Flex>
        ) : showPendingList && filteredOrders.length === 0 ? (
          <Box py={8}>
            <Text color="#4A5565" textAlign="center">
              {emptyMessage}
            </Text>
          </Box>
        ) : showPendingList ? (
          <Box mt={2}>
            {filteredOrders.map((order) => (
              <PendingTransferOrder
                key={order._id}
                order={order}
                onApprove={() => onApprove(order)}
                onReject={() => onReject(order)}
                isApproving={actingTransferId === order._id && isApprovePending}
                isRejecting={actingTransferId === order._id && isRejectPending}
              />
            ))}
          </Box>
        ) : (
          <Box py={10} px={4}>
            <Text
              textAlign="center"
              color="#4A5565"
              fontSize="15px"
              fontWeight={500}
            >
              This feature is still in development. Pause project requests will
              be available here soon.
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
};
