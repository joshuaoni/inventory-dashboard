import { Box, Button, Flex, Image, Text } from '@chakra-ui/react';
import { useState } from 'react';
import type { Project } from '../../store/projectStore';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { useQueryClient } from '@tanstack/react-query';
import { startProjectAtStation } from '../../api/projects';
import { receiveTransfer, type TransferApiResponse } from '../../api/transfers';
// import startIcon from '../../assets/icons/play-icon.svg';

interface IncomingBoxProps {
  project: Project;
  workstationId?: string;
  incomingTransfers?: TransferApiResponse[];
}

export const IncomingBox = ({
  project,
  workstationId,
  incomingTransfers,
}: IncomingBoxProps) => {
  const { openSuccessPopup } = useProjectStore();
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);

  const handleStartJobImmediate = async () => {
    if (!workstationId || isLoading) return;
    setIsLoading(true);

    const incomingForProjectAtStation = (incomingTransfers || []).filter(
      (transfer: TransferApiResponse) => {
        if (!transfer.project) return false;
        const transferProjectId =
          typeof transfer.project === 'string'
            ? transfer.project
            : transfer.project._id;
        return transferProjectId === project.id;
      }
    );

    // Case 1: No incoming transfers at this station for this project → "start job" without transfer
    if (incomingForProjectAtStation.length === 0) {
      try {
        await startProjectAtStation(
          project.id,
          workstationId,
          token ?? undefined
        );
        queryClient.invalidateQueries({ queryKey: ['transfers'] });
        queryClient.invalidateQueries({ queryKey: ['transfersToStation'] });
        queryClient.invalidateQueries({ queryKey: ['transfersFromStation'] });
        queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
        if (token) {
          await Promise.all([
            queryClient.refetchQueries({
              queryKey: ['transfersToStation', workstationId, token],
              exact: true,
            }),
            queryClient.refetchQueries({
              queryKey: ['projectsByStation', workstationId, token],
              exact: true,
            }),
          ]);
        }
        openSuccessPopup(
          'Job started successfully. Project moved to In Progress.'
        );
      } catch (err: unknown) {
        console.error(
          'Failed to start job at station:',
          err instanceof Error ? err.message : String(err)
        );
        openSuccessPopup(
          'Error',
          err instanceof Error ? err.message : String(err)
        );
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // 2) Look for a receivable transfer (PENDING/IN_TRANSIT/PAUSED) for this project at this station
    const projectTransfer = incomingForProjectAtStation.find(
      (transfer: TransferApiResponse) => {
        const isReceivable =
          transfer.status === 'PENDING' ||
          transfer.status === 'IN_TRANSIT' ||
          transfer.status === 'PAUSED';
        return isReceivable;
      }
    );

    if (projectTransfer) {
      try {
        await receiveTransfer(projectTransfer._id, token ?? undefined);
        queryClient.invalidateQueries({ queryKey: ['transfers'] });
        queryClient.invalidateQueries({ queryKey: ['transfersToStation'] });
        queryClient.invalidateQueries({ queryKey: ['transfersFromStation'] });
        queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
        if (workstationId && token) {
          await Promise.all([
            queryClient.refetchQueries({
              queryKey: ['transfersToStation', workstationId, token],
              exact: true,
            }),
            queryClient.refetchQueries({
              queryKey: ['projectsByStation', workstationId, token],
              exact: true,
            }),
          ]);
        }
        openSuccessPopup(
          'Transfer received successfully. Project moved to In Progress.'
        );
      } catch (error: unknown) {
        console.error(
          'Failed to receive transfer:',
          error instanceof Error ? error.message : String(error)
        );
        openSuccessPopup(
          'Error',
          error instanceof Error ? error.message : String(error)
        );
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // 3) Any other transfer for this project at this station (already received / not receivable)
    const anyTransferForProject = incomingForProjectAtStation.length > 0;
    if (anyTransferForProject) {
      openSuccessPopup(
        'Notice',
        'This transfer has already been received or is not in a receivable state.'
      );
      setIsLoading(false);
      return;
    }

    // 4) No receivable transfer and no matching transfer at this station
    openSuccessPopup(
      'Error',
      'No incoming transfer found for this project at this workstation.'
    );
    setIsLoading(false);
  };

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
          {project.name}
        </Text>
      </Box>
      <Box bg="white" p={4} spaceY={3}>
        <Text fontSize="14px" color="#0F2A39">
          Incoming to this station
        </Text>
        <Text color="#808080" fontSize="14px">
          Project ID: {project.idTag}
        </Text>
        <Text color="#091A23" fontSize="14px">
          Quantity: {project.quantity}
        </Text>
        <Button
          w="100%"
          bg="#111723"
          borderRadius="8px"
          loading={isLoading}
          onClick={handleStartJobImmediate}
        >
          <Flex w="100%" gap={3} alignItems="center" justifyContent="center">
            <Text>Start Job</Text>
            <Text fontSize="18px">→</Text>
          </Flex>
        </Button>
      </Box>
    </Box>
  );
};
