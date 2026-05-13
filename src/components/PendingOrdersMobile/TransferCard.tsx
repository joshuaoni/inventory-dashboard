import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Eye, CheckCircle, PlayCircle, XCircle } from 'lucide-react';
import { TableActionMenu } from '../ui/TableActionMenu';
import { ApproveWithStationModal } from '../Approvals/ApproveWithStationModal';
import { RejectReasonModal } from '../Approvals/RejectReasonModal';
import { useWorkstationStore } from '../../store/workstationStore';
import {
  getTransferProjectName,
  getTransferCreatedByName,
  getTransferStationName,
  type TransferApiResponse,
  type TransferStationRef,
} from '../../api/transfers';

function getStationId(ref: string | TransferStationRef | undefined): string | undefined {
  if (!ref) return undefined;
  const raw = typeof ref === 'string' ? ref : ref?._id;
  return raw != null ? String(raw).trim() : undefined;
}

function resolveTransferStation(
  ref: string | TransferStationRef | undefined,
  workstations: { id: string; name?: string }[],
): string {
  if (!ref) return '—';
  const idStr = getStationId(ref);
  if (idStr) {
    const ws = workstations.find((w) => w.id === idStr);
    if (ws?.name) return ws.name;
  }
  return getTransferStationName(ref);
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Text fontSize="14px" color="#4A5565">
      <Box as="span" fontWeight={500} color="#111723">{label}:</Box>{' '}{children}
    </Text>
  );
}

interface TransferCardProps {
  order: TransferApiResponse;
  onApprove: () => void;
  onReject: (reason?: string) => void;
  onStartJob?: (e: React.MouseEvent) => void;
  personnels: { id: string; name: string; workstationIds?: string[] }[];
  isApproving?: boolean;
  isRejecting?: boolean;
}

export function TransferCard({ order, onApprove, onReject, onStartJob, personnels, isApproving, isRejecting }: TransferCardProps) {
  const { workstations } = useWorkstationStore();
  const navigate = useNavigate();
  const [showApprove, setShowApprove] = useState(false);
  const [showReject, setShowReject] = useState(false);

  const wasApproving = useRef(false);
  useEffect(() => {
    if (wasApproving.current && !isApproving) setShowApprove(false);
    wasApproving.current = isApproving ?? false;
  }, [isApproving]);

  const wasRejecting = useRef(false);
  useEffect(() => {
    if (wasRejecting.current && !isRejecting) setShowReject(false);
    wasRejecting.current = isRejecting ?? false;
  }, [isRejecting]);

  const projName = getTransferProjectName(order);
  const projectId = typeof order.project === 'object' ? order.project._id : order.project;
  const fromId = getStationId(order.fromStation);
  const toId = getStationId(order.toStation);
  const fromName = resolveTransferStation(order.fromStation, workstations);
  const toName = resolveTransferStation(order.toStation, workstations);
  const route = fromId && toId && fromId === toId
    ? `${fromName} (start at station)`
    : `${fromName} → ${toName}`;

  return (
    <>
      <Box border="1px solid #E4E7EC" borderRadius="xl" p={4} boxShadow="sm" mb={3}>
        <Flex justify="space-between" align="flex-start" mb={3} gap={2}>
          <Text fontSize="16px" fontWeight={600} color="#111723" flex={1}>{projName}</Text>
          <TableActionMenu items={[
            { icon: <Eye size={18} />, label: 'View', iconColor: '#4A5565', onClick: () => { if (projectId) navigate(`/projects/${projectId}`); } },
            { icon: <CheckCircle size={16} />, label: 'Approve Request', iconColor: '#4A5565', onClick: () => setShowApprove(true) },
            ...(onStartJob ? [{ icon: <PlayCircle size={18} />, label: 'Start job', iconColor: '#4A5565', onClick: (e: React.MouseEvent) => onStartJob(e) }] : []),
            { icon: <XCircle size={16} />, label: 'Reject Request', iconColor: '#E07070', onClick: () => setShowReject(true) },
          ]} />
        </Flex>
        <Flex direction="column" gap={1.5}>
          <Field label="From → To">{route}</Field>
          <Field label="Requested by">{getTransferCreatedByName(order)}</Field>
          <Field label="Quantity">{order.quantity}</Field>
        </Flex>
      </Box>
      {showApprove && (
        <ApproveWithStationModal
          projectName={projName}
          workstations={workstations}
          personnels={personnels}
          isSubmitting={isApproving}
          onClose={() => setShowApprove(false)}
          onAccept={() => onApprove()}
        />
      )}
      {showReject && (
        <RejectReasonModal
          projectName={projName}
          workstationId={toId}
          personnels={personnels}
          isSubmitting={isRejecting}
          onClose={() => setShowReject(false)}
          onConfirm={(reason) => onReject(reason)}
        />
      )}
    </>
  );
}

export { resolveTransferStation, getStationId, Field };
