import { useNavigate } from 'react-router-dom';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Eye, PlayCircle } from 'lucide-react';
import { TableActionMenu } from '../ui/TableActionMenu';

export interface PendingJobEntryMobile {
  project: { id: string; name: string; idTag: string };
  station: { id: string; name: string };
  stationId: string;
  assignedTo?: string[];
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

export function PendingJobCard({ job }: PendingJobCardProps) {
  const navigate = useNavigate();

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
            { icon: <PlayCircle size={18} />, label: 'Start job', iconColor: '#4A5565', onClick: (e) => job.onStartJob(e) },
          ]} />
        </Flex>
        <Flex direction="column" gap={1.5}>
          <Field label="Workstation">{job.station.name}</Field>
          {job.assignedTo && job.assignedTo.length > 0 && (
            <Field label="Assigned To">{job.assignedTo.join(', ')}</Field>
          )}
        </Flex>
      </Box>
    </>
  );
}
