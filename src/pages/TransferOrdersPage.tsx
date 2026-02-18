import { useMutation, useQuery } from '@tanstack/react-query';
import {
  fetchTransfers,
  receiveTransfer,
  type TransferApiResponse,
} from '../api/transfers';
import { TransferOrdersTable } from '../components/TransferOrdersTable';
import { useMemo } from 'react';
import { useAuthStore } from '../store/authStore';
import {
  Box,
  Text,
  //  Flex,  Button, Spinner
} from '@chakra-ui/react';

export function TransferOrdersPage() {
  const token = useAuthStore((s) => s.token);

  const {
    data,
    isLoading,
    refetch,
    //  isFetching
  } = useQuery({
    queryKey: ['transfers-pending', token],
    queryFn: () => fetchTransfers({ status: 'PENDING' }, token ?? undefined),
    enabled: !!token,
  });

  const orders = data?.transfers ?? [];

  const approveMutation = useMutation({
    mutationFn: async (order: TransferApiResponse) => {
      if (!token) throw new Error('Not authenticated');
      return receiveTransfer(order._id, token);
    },
    onSuccess: () => {
      void refetch();
    },
  });

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const totalQuantity = orders.reduce((acc, o) => acc + o.quantity, 0);
    const fromStations = new Set(
      orders
        .map((o) =>
          typeof o.fromStation === 'object' && o.fromStation?.name
            ? o.fromStation.name
            : String(o.fromStation ?? '')
        )
        .filter(Boolean)
    ).size;
    const toStations = new Set(
      orders
        .map((o) =>
          typeof o.toStation === 'object' && o.toStation?.name
            ? o.toStation.name
            : String(o.toStation ?? '')
        )
        .filter(Boolean)
    ).size;
    const completedCount = orders.filter(
      (o) => o.status === 'COMPLETED'
    ).length;

    return {
      totalOrders,
      totalQuantity,
      uniqueFromStations: fromStations,
      uniqueToStations: toStations,
      completedCount,
    };
  }, [orders]);

  return (
    <Box bg="white" minH="100vh" p={5}>
      <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
        Pending transfer approvals
      </Text>
      <Text fontSize="14px" color="#4A5565" mb={4}>
        Team leads, managers and admins can review and approve all pending
        transfer requests. Currently {stats.totalOrders} pending with total
        quantity {stats.totalQuantity}.
      </Text>

      {/* <Flex alignItems="center" justifyContent="space-between" mb={4} gap={3} wrap="wrap">
        <Button
          size="sm"
          variant="outline"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          {isFetching ? <Spinner size="xs" marginRight={2} /> : null}
          Refresh
        </Button>
      </Flex> */}

      <TransferOrdersTable
        orders={orders}
        isLoading={isLoading || approveMutation.isPending}
        onApprove={(order) => approveMutation.mutate(order)}
      />
    </Box>
  );
}
