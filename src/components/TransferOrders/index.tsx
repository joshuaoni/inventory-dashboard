import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  fetchTransfers,
  isTransferAwaitingApproval,
  receiveTransfer,
  rejectTransfer,
  type TransferApiResponse,
} from '../../api/transfers';
import { TransferOrdersTable } from '../TransferOrdersTable';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';
import {
  Box,
  Text,
  //  Flex,  Button, Spinner
} from '@chakra-ui/react';
import { useMediaQuery } from '@chakra-ui/react';
import { PendingOrdersMobile } from '../PendingOrdersMobile';

export function TransferOrders() {
  const token = useAuthStore((s) => s.token);
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const [actingTransferId, setActingTransferId] = useState<string | null>(null);
  const { workstations, fetchWorkstations } = useWorkstationStore();

  // Ensure workstations are loaded so the desktop table can show station names instead of IDs
  useEffect(() => {
    if (token && workstations.length === 0) {
      void fetchWorkstations(token);
    }
  }, [token, workstations.length, fetchWorkstations]);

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

  const allOrders = useMemo(
    () => data?.transfers ?? [],
    [data?.transfers]
  );

  // "Pending transfer approvals" = awaiting approval (by backend flag or status PENDING), minus self-transfers
  const pendingApprovalOrders = useMemo(() => {
    const isSelfTransfer = (t: TransferApiResponse): boolean => {
      const fromId =
        typeof t.fromStation === 'string' ? t.fromStation : t.fromStation?._id;
      const toId =
        typeof t.toStation === 'string' ? t.toStation : t.toStation?._id;
      return !!fromId && !!toId && fromId === toId;
    };

    return allOrders.filter((t) => {
      const awaitingApproval =
        isTransferAwaitingApproval(t) || t.status === 'PENDING';
      return awaitingApproval && !isSelfTransfer(t);
    });
  }, [allOrders]);

  const approveMutation = useMutation({
    mutationFn: async (order: TransferApiResponse) => {
      if (!token) throw new Error('Not authenticated');
      return receiveTransfer(order._id, token);
    },
    onMutate: (order) => setActingTransferId(order._id),
    onSuccess: () => void refetch(),
    onSettled: () => setActingTransferId(null),
  });

  const rejectMutation = useMutation({
    mutationFn: async ({
      order,
      reason,
    }: {
      order: TransferApiResponse;
      reason?: string;
    }) => {
      if (!token) throw new Error('Not authenticated');
      return rejectTransfer(order._id, token, reason);
    },
    onMutate: ({ order }) => setActingTransferId(order._id),
    onSuccess: () => void refetch(),
    onSettled: () => setActingTransferId(null),
  });

  const stats = useMemo(() => {
    const totalOrders = pendingApprovalOrders.length;
    const totalQuantity = pendingApprovalOrders.reduce(
      (acc, o) => acc + o.quantity,
      0
    );
    const fromStations = new Set(
      pendingApprovalOrders
        .map((o) =>
          typeof o.fromStation === 'object' && o.fromStation?.name
            ? o.fromStation.name
            : String(o.fromStation ?? '')
        )
        .filter(Boolean)
    ).size;
    const toStations = new Set(
      pendingApprovalOrders
        .map((o) =>
          typeof o.toStation === 'object' && o.toStation?.name
            ? o.toStation.name
            : String(o.toStation ?? '')
        )
        .filter(Boolean)
    ).size;
    const completedCount = pendingApprovalOrders.filter(
      (o) => o.status === 'COMPLETED'
    ).length;

    return {
      totalOrders,
      totalQuantity,
      uniqueFromStations: fromStations,
      uniqueToStations: toStations,
      completedCount,
    };
  }, [pendingApprovalOrders]);

  if (isMobile) {
    return (
      <PendingOrdersMobile
        orders={pendingApprovalOrders}
        isLoading={isLoading}
        onApprove={(order) => approveMutation.mutate(order)}
        onReject={(order, reason) => rejectMutation.mutate({ order, reason })}
        actingTransferId={actingTransferId}
        isApprovePending={approveMutation.isPending}
        isRejectPending={rejectMutation.isPending}
      />
    );
  }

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

      <TransferOrdersTable
        orders={pendingApprovalOrders}
        isLoading={isLoading || approveMutation.isPending}
        onApprove={(order) => approveMutation.mutate(order)}
      />
    </Box>
  );
}
