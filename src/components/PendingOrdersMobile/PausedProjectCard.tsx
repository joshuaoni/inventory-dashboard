import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Eye, CheckCircle, XCircle } from 'lucide-react';
import { TableActionMenu } from '../ui/TableActionMenu';
import { ApproveWithStationModal } from '../Approvals/ApproveWithStationModal';
import { RejectReasonModal } from '../Approvals/RejectReasonModal';
import { useWorkstationStore } from '../../store/workstationStore';
import type { ProjectApiResponse } from '../../api/projects';

function getPauseRequesterName(p: ProjectApiResponse): string {
  const req = p.pauseRequest?.requestedBy;
  if (!req) return '—';
  if (typeof req === 'string') return req;
  const parts = [req.firstName, req.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : req.email ?? '—';
}

function getPauseStationName(p: ProjectApiResponse, workstations: { id: string; name?: string }[]): string {
  const sid = p.pauseRequest?.stationId;
  if (!sid) return '—';
  if (typeof sid === 'object' && sid.name) return sid.name;
  const id = typeof sid === 'string' ? sid : sid._id;
  return workstations.find((w) => w.id === id)?.name || '—';
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Text fontSize="14px" color="#4A5565">
      <Box as="span" fontWeight={500} color="#111723">{label}:</Box>{' '}{children}
    </Text>
  );
}

interface PausedProjectCardProps {
  project: ProjectApiResponse;
  onApprove: () => void;
  onReject: (reason?: string) => void;
  personnels: { id: string; name: string; workstationIds?: string[] }[];
  isApproving?: boolean;
  isRejecting?: boolean;
}

export function PausedProjectCard({ project, onApprove, onReject, personnels, isApproving, isRejecting }: PausedProjectCardProps) {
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

  return (
    <>
      <Box border="1px solid #E4E7EC" borderRadius="xl" p={4} boxShadow="sm" mb={3}>
        <Flex justify="space-between" align="flex-start" mb={3} gap={2}>
          <Text fontSize="16px" fontWeight={600} color="#111723" flex={1}>{project.projectName}</Text>
          <TableActionMenu items={[
            { icon: <Eye size={18} />, label: 'View', iconColor: '#4A5565', onClick: () => navigate(`/projects/${project._id}`) },
            { icon: <CheckCircle size={16} />, label: 'Approve Request', iconColor: '#4A5565', onClick: () => setShowApprove(true) },
            { icon: <XCircle size={16} />, label: 'Reject Request', iconColor: '#E07070', onClick: () => setShowReject(true) },
          ]} />
        </Flex>
        <Flex direction="column" gap={1.5}>
          <Field label="Requested by">{getPauseRequesterName(project)}</Field>
          <Field label="Station">{getPauseStationName(project, workstations)}</Field>
          {project.pauseRequest?.reason && <Field label="Reason">{project.pauseRequest.reason}</Field>}
        </Flex>
      </Box>
      {showApprove && (
        <ApproveWithStationModal
          projectName={project.projectName}
          workstations={workstations}
          personnels={personnels}
          isSubmitting={isApproving}
          onClose={() => setShowApprove(false)}
          onAccept={() => onApprove()}
        />
      )}
      {showReject && (
        <RejectReasonModal
          projectName={project.projectName}
          isSubmitting={isRejecting}
          onClose={() => setShowReject(false)}
          onConfirm={(reason) => onReject(reason)}
        />
      )}
    </>
  );
}

export { getPauseStationName };
