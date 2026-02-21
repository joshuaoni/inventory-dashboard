import { Box, Flex, Text, Button } from '@chakra-ui/react';
import type {
  TransferApiResponse,
  TransferStationRef,
} from '../../api/transfers';
import {
  getTransferProjectName,
  getTransferStationName,
  getTransferCreatedByName,
} from '../../api/transfers';
import { useWorkstationStore } from '../../store/workstationStore';

interface PendingTransferOrderProps {
  order: TransferApiResponse;
  onApprove: () => void;
  onReject: () => void;
  isApproving?: boolean;
  isRejecting?: boolean;
}

function getStationId(
  ref: string | TransferStationRef | undefined
): string | undefined {
  if (!ref) return undefined;
  const id = typeof ref === 'string' ? ref : ref?._id;
  return id != null ? String(id).trim() : undefined;
}

function resolveStationDisplay(
  ref: string | TransferStationRef | undefined,
  workstations: { id: string; name?: string }[]
): string {
  if (!ref) return '—';
  const idStr = getStationId(ref);
  // Prefer resolving by id from the workstation list so we show names when API returns only IDs
  if (idStr && workstations.length > 0) {
    const ws = workstations.find((w) => w.id === idStr);
    if (ws?.name) return ws.name;
  }
  return getTransferStationName(ref);
}

export const PendingTransferOrder = ({
  order,
  onApprove,
  onReject,
  isApproving = false,
  isRejecting = false,
}: PendingTransferOrderProps) => {
  const { workstations } = useWorkstationStore();
  const projectName = getTransferProjectName(order);
  const fromName = resolveStationDisplay(order.fromStation, workstations);
  const toName = resolveStationDisplay(order.toStation, workstations);
  const fromId = getStationId(order.fromStation);
  const toId = getStationId(order.toStation);
  const fromTo =
    fromId && toId && fromId === toId
      ? `${fromName} (start at station)`
      : `${fromName} → ${toName}`;
  const quantity = order.quantity;
  const status =
    order.status === 'PENDING'
      ? 'Pending approval'
      : order.status.replace('_', ' ');
  const initiatedBy = getTransferCreatedByName(order);

  return (
    <Box
      bg="#F8F8F8"
      border="1px solid #E5E5E5"
      borderRadius="xl"
      overflow="hidden"
      p={0}
      mb={4}
      boxShadow="md"
    >
      <Box p={4}>
        <Text fontSize="18px" fontWeight={400} color="#111723">
          {projectName}
        </Text>
      </Box>
      <Box bg="white" p={4} spaceY={3}>
        <Box>
          <Text color="#091A23" fontWeight={500} fontSize="14px">
            From → To
          </Text>
          <Text fontSize="14px" color="#4A5565">
            {fromTo}
          </Text>
        </Box>

        <Text color="#091A23" fontWeight={500} fontSize="14px">
          Quantity:{' '}
          <Box as="span" color="#4A5565" fontWeight={400}>
            {quantity}
          </Box>
        </Text>
        <Flex justifyContent="space-between">
          <Text color="#091A23" fontSize="14px">
            Status:{' '}
            <Box
              as="span"
              fontWeight={400}
              color="#FF711A"
              textTransform="lowercase"
            >
              {status}
            </Box>
          </Text>
          <Text color="#091A23" fontWeight={500} fontSize="14px">
            Initiated by:{' '}
            <Box as="span" color="#4A5565" fontWeight={400}>
              {initiatedBy}
            </Box>
          </Text>
        </Flex>
        <Flex gap={5}>
          <Button
            w="50%"
            px={5}
            py={3}
            bg="#111723"
            color="white"
            borderRadius="8px"
            disabled={isRejecting}
            onClick={onApprove}
            _hover={{ bg: '#2d3748' }}
            loading={isApproving}
          >
            <Text fontSize="14px" textAlign="center">
              Approve transfer
            </Text>
          </Button>

          <Button
            w="50%"
            px={5}
            py={3}
            bg="white"
            color="#111723"
            border="1px solid #111723"
            borderRadius="8px"
            disabled={isApproving}
            onClick={onReject}
            _hover={{ bg: 'gray.50' }}
            loading={isRejecting}
          >
            <Text fontSize="14px" textAlign="center">
              Reject transfer
            </Text>
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
