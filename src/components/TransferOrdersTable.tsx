import { useState, useRef, useEffect } from 'react';
import { Box, Flex, Portal, Spinner, Text, Textarea, Button } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import {
  getTransferStationName,
  isTransferAwaitingApproval,
  type TransferApiResponse,
  type TransferStationRef,
} from '../api/transfers';
import { useWorkstationStore } from '../store/workstationStore';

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

const RejectReasonModal = ({
  projectLabel,
  onClose,
  onConfirm,
}: {
  projectLabel: string;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
}) => {
  const [reason, setReason] = useState('');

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
        p={4}
        overflowY="auto"
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: 'calc(100vw - 32px)', sm: '420px' }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto"
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Reject transfer
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            Reject the transfer for <strong>{projectLabel}</strong>.
          </Text>

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this transfer being rejected?"
            fontSize="13px"
            borderColor="#E2E8F0"
            color="#111723"
            _focus={{ borderColor: '#3182CE' }}
            rows={3}
            mb={3}
          />

          <Flex gap={2} justifyContent="flex-end">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              bg="#E07070"
              color="white"
              _hover={{ bg: '#C55' }}
              onClick={() => {
                onConfirm(reason || undefined);
                onClose();
              }}
            >
              Reject
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

interface TransferOrdersTableProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  onApprove?: (order: TransferApiResponse) => void;
  onReject?: (order: TransferApiResponse, reason?: string) => void;
}

function projectName(t: TransferApiResponse): string {
  const p = t.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

function normalizeStationId(ref: string | TransferStationRef | undefined): string | undefined {
  if (!ref) return undefined;
  if (typeof ref === 'string') return ref.trim() || undefined;
  const raw = ref._id;
  if (raw == null) return undefined;
  if (typeof raw === 'string') return raw.trim() || undefined;
  if (typeof raw === 'object' && raw !== null && '$oid' in raw) {
    return String((raw as { $oid: string }).$oid).trim() || undefined;
  }
  return String(raw).trim() || undefined;
}

function resolveStationDisplay(
  ref: string | TransferStationRef | undefined,
  workstations: { id: string; name?: string }[]
): string {
  if (!ref) return '—';
  const idStr = normalizeStationId(ref);
  if (idStr && workstations.length > 0) {
    const ws = workstations.find((w) => w.id === idStr || w.id.trim() === idStr);
    if (ws?.name) return ws.name;
  }
  return getTransferStationName(ref);
}

function createdByName(t: TransferApiResponse): string {
  const u = t.createdBy;
  if (!u) return '—';
  if (typeof u === 'string') return u;
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : '—';
}

export function TransferOrdersTable({
  orders,
  isLoading,
  onApprove,
  onReject,
}: TransferOrdersTableProps) {
  const { workstations } = useWorkstationStore();

  const [rejectTarget, setRejectTarget] = useState<TransferApiResponse | null>(null);
  const [menuOpenForId, setMenuOpenForId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRefMap = useRef<Record<string, HTMLDivElement | null>>({});
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpenForId) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRefMap.current[menuOpenForId] &&
        !triggerRefMap.current[menuOpenForId]!.contains(e.target as Node)
      ) {
        setMenuOpenForId(null);
        setMenuPos(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpenForId]);

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={6}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="sm" />
          <Text fontSize="14px" color="#4A5565">
            Loading transfer orders...
          </Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<TransferApiResponse>[] = [
    {
      key: 'project',
      label: 'Project',
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {projectName(item)}
        </Text>
      ),
    },
    {
      key: 'createdBy',
      label: 'Requested by',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {createdByName(item)}
        </Text>
      ),
    },
    {
      key: 'fromStation',
      label: 'From → To',
      render: (item) => {
        const fromId = normalizeStationId(item.fromStation);
        const toId = normalizeStationId(item.toStation);
        const fromName = resolveStationDisplay(item.fromStation, workstations);
        const toName = resolveStationDisplay(item.toStation, workstations);
        const text =
          fromId && toId && fromId === toId
            ? `${fromName} (start at station)`
            : `${fromName} → ${toName}`;
        return (
          <Text fontSize="14px" color="#4A5565">
            {text}
          </Text>
        );
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {item.quantity}
        </Text>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {isTransferAwaitingApproval(item)
            ? 'Pending approval'
            : item.status.replace('_', ' ')}
        </Text>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created At',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {item.createdAt
            ? new Date(item.createdAt).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : 'N/A'}
        </Text>
      ),
    },
  ];

  const actions: TableAction<TransferApiResponse>[] = [];

  if (onApprove || onReject) {
    actions.push({
      render: (item) => {
        const id = item._id;
        const isPending = item.status === 'PENDING';
        const open = menuOpenForId === id;

        const toggle = (e: React.MouseEvent) => {
          e.stopPropagation();
          if (!isPending) return;
          if (!open && triggerRefMap.current[id]) {
            const rect = triggerRefMap.current[id]!.getBoundingClientRect();
            setMenuPos({ top: rect.bottom + 4, left: rect.left });
          }
          setMenuOpenForId(open ? null : id);
        };

        return (
          <Box position="relative" display="inline-block">
            <Box
              ref={(el: HTMLDivElement | null) => {
                triggerRefMap.current[id] = el;
              }}
              onClick={toggle}
              display="inline-block"
              opacity={isPending ? 1 : 0.5}
              cursor={isPending ? 'pointer' : 'default'}
            >
              <ThreeDotsIcon />
            </Box>
            {open && menuPos && (
              <Portal>
                <Box
                  ref={menuRef}
                  position="fixed"
                  top={`${menuPos.top}px`}
                  left={`${menuPos.left}px`}
                  bg="white"
                  border="1px solid #E2E8F0"
                  borderRadius="8px"
                  boxShadow="0 4px 12px rgba(0,0,0,0.1)"
                  zIndex={9999}
                  minW="120px"
                  py={1}
                >
                  {onApprove && (
                    <Box
                      px={3}
                      py={2}
                      cursor="pointer"
                      _hover={{ bg: '#F0FDF4' }}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        setMenuOpenForId(null);
                        setMenuPos(null);
                        onApprove(item);
                      }}
                    >
                      <Text fontSize="13px" color="#059669">
                        Accept
                      </Text>
                    </Box>
                  )}
                  {onReject && (
                    <Box
                      px={3}
                      py={2}
                      cursor="pointer"
                      _hover={{ bg: '#FEF2F2' }}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        setMenuOpenForId(null);
                        setMenuPos(null);
                        setRejectTarget(item);
                      }}
                    >
                      <Text fontSize="13px" color="#E07070">
                        Reject
                      </Text>
                    </Box>
                  )}
                </Box>
              </Portal>
            )}
          </Box>
        );
      },
      onClick: () => {},
    });
  }

  return (
    <>
      <Box borderWidth="1px" borderRadius="12px" overflow="hidden">
        <Meta4ERPTable<TransferApiResponse>
          data={orders}
          columns={columns}
          actions={actions.length ? actions : undefined}
          showCheckboxes={false}
          idKey="_id"
        />
        {orders.length === 0 && !isLoading && (
          <Box py={4}>
            <Text fontSize="14px" color="#4A5565" textAlign="center">
              No transfer orders found.
            </Text>
          </Box>
        )}
      </Box>

      {rejectTarget && onReject && (
        <RejectReasonModal
          projectLabel={projectName(rejectTarget)}
          onClose={() => setRejectTarget(null)}
          onConfirm={(reason) => {
            onReject(rejectTarget, reason);
            setRejectTarget(null);
          }}
        />
      )}
    </>
  );
}
