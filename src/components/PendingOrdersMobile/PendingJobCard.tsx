import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Eye, CheckCircle, PlayCircle, XCircle } from 'lucide-react';
import { TableActionMenu } from '../ui/TableActionMenu';
import { ApproveWithStationModal } from '../Approvals/ApproveWithStationModal';
import { RejectReasonModal } from '../Approvals/RejectReasonModal';

export interface PendingJobEntryMobile {
  project: { id: string; name: string; idTag: string };
  station: { id: string; name: string };
  stationId: string;
  onStartJob: (e: React.MouseEvent) => void;
  onApproveRequest?: (toStationId: string, reassignToUserId?: string) => void;
  onRejectRequest?: (reason?: string) => void;
}

interface PendingJobCardProps {
  job: PendingJobEntryMobile;
  workstations: { id: string; name: string; category?: string }[];
  personnels: { id: string; name: string; workstationIds?: string[] }[];
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Text fontSize="14px" color="#4A5565">
      <Box as="span" fontWeight={500} color="#111723">{label}:</Box>{' '}{children}
    </Text>
  );
}

export function PendingJobCard({ job, workstations, personnels }: PendingJobCardProps) {
  const navigate = useNavigate();
  const [showApprove, setShowApprove] = useState(false);
  const [showReject, setShowReject] = useState(false);

  return (
    <>
      <Box border="1px solid #E4E7EC" borderRadius="xl" p={4} boxShadow="sm" mb={3}>
        <Flex justify="space-between" align="flex-start" mb={2} gap={2}>
          <Box flex={1}>
            <Text fontSize="16px" fontWeight={600} color="#111723">{job.project.name}</Text>
            {job.project.idTag && <Text fontSize="12px" color="#4A5565" mt={0.5}>{job.project.idTag}</Text>}
          </Box>
          <TableActionMenu items={[
            { icon: <Eye size={18} />, label: 'View', iconColor: '#4A5565', onClick: () => navigate(`/projects/${job.project.id}`) },
            { icon: <CheckCircle size={16} />, label: 'Approve Request', iconColor: '#4A5565', onClick: () => setShowApprove(true) },
            { icon: <PlayCircle size={18} />, label: 'Start job', iconColor: '#4A5565', onClick: (e) => job.onStartJob(e) },
            { icon: <XCircle size={16} />, label: 'Reject Request', iconColor: '#E07070', onClick: () => setShowReject(true) },
          ]} />
        </Flex>
        <Field label="Station">{job.station.name}</Field>
      </Box>
      {showApprove && (
        <ApproveWithStationModal
          projectName={job.project.name}
          workstations={workstations}
          personnels={personnels}
          onClose={() => setShowApprove(false)}
          onAccept={(toStationId, reassignToUserId) => {
            job.onApproveRequest?.(toStationId, reassignToUserId);
            setShowApprove(false);
          }}
        />
      )}
      {showReject && (
        <RejectReasonModal
          projectName={job.project.name}
          workstationId={job.stationId}
          personnels={personnels}
          onClose={() => setShowReject(false)}
          onConfirm={(reason) => { job.onRejectRequest?.(reason); setShowReject(false); }}
        />
      )}
    </>
  );
}
