import { Box, Button, Flex, Text, Textarea, Portal } from '@chakra-ui/react';
import { useState } from 'react';
import type { Project } from '../../store/projectStore';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { useQueryClient } from '@tanstack/react-query';
import { startProjectAtStation, requestPauseProject } from '../../api/projects';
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
  const { currentUserProfile, token } = useAuthStore();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [isPausing, setIsPausing] = useState(false);
  const [pauseError, setPauseError] = useState('');

  const role = currentUserProfile?.role;
  const isAdminOrManager = role === 'ADMIN' || role === 'MANAGER';
  const isTeamLead =
    role === 'STAFF' && (currentUserProfile?.leadingStations?.length ?? 0) > 0;
  const canPause = isAdminOrManager || isTeamLead;

  const handlePause = async () => {
    if (!workstationId) return;
    setIsPausing(true);
    setPauseError('');
    try {
      await requestPauseProject(
        project.id,
        workstationId,
        pauseReason || undefined,
        token ?? undefined
      );
      openSuccessPopup(
        isAdminOrManager
          ? 'Project paused successfully.'
          : 'Request sent successfully.'
      );
      setShowPauseModal(false);
      setPauseReason('');
      queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
      queryClient.invalidateQueries({ queryKey: ['projects-all'] });
    } catch (err: unknown) {
      setPauseError(
        err instanceof Error ? err.message : 'Failed to pause project'
      );
    } finally {
      setIsPausing(false);
    }
  };

  const handleStartJobImmediate = async () => {
    if (!workstationId || isLoading) return;
    setIsLoading(true);

    const incomingForProjectAtStation = (incomingTransfers || []).filter(
      (transfer: TransferApiResponse) => {
        const t = transfer as any;
        // Dashboard transfers carry projectId (the real ID) and project (the name string).
        // Always prefer projectId when available.
        if (t.projectId) return t.projectId === project.id;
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
        queryClient.invalidateQueries({ queryKey: ['stationDashboard'] });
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
            queryClient.refetchQueries({
              queryKey: ['stationDashboard', workstationId, token],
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
        await receiveTransfer((projectTransfer as any).id ?? projectTransfer._id, token ?? undefined);
        queryClient.invalidateQueries({ queryKey: ['transfers'] });
        queryClient.invalidateQueries({ queryKey: ['transfersToStation'] });
        queryClient.invalidateQueries({ queryKey: ['transfersFromStation'] });
        queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
        queryClient.invalidateQueries({ queryKey: ['stationDashboard'] });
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
            queryClient.refetchQueries({
              queryKey: ['stationDashboard', workstationId, token],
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
    <>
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
          <Flex gap={3}>
            <Button
              flex={1}
              bg="#111723"
              borderRadius="8px"
              loading={isLoading}
              onClick={handleStartJobImmediate}
            >
              <Flex
                w="100%"
                gap={2}
                alignItems="center"
                justifyContent="center"
              >
                <Text>Start Job</Text>
                <Text fontSize="18px">→</Text>
              </Flex>
            </Button>
            {canPause && (
              <Button
                flex={1}
                bg="white"
                color="#111723"
                border="1px solid #111723"
                borderRadius="8px"
                _hover={{ bg: '#F8F8F8' }}
                onClick={() => setShowPauseModal(true)}
              >
                {isAdminOrManager ? 'Pause' : 'Request Pause'}
              </Button>
            )}
          </Flex>
        </Box>
      </Box>

      {showPauseModal && (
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
            onClick={() => setShowPauseModal(false)}
          >
            <Box
              bg="white"
              borderRadius="12px"
              p={5}
              maxW="92%"
              w="100%"
              boxShadow="0 8px 30px rgba(0,0,0,0.15)"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            >
              <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
                {isAdminOrManager ? 'Pause Project' : 'Request Pause'}
              </Text>
              <Text fontSize="13px" color="#4A5565" mb={4}>
                {isAdminOrManager
                  ? `This will immediately pause ${project.name}.`
                  : `Request to pause ${project.name}. An admin or manager must approve.`}
              </Text>
              <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
                Reason (optional)
              </Text>
              <Textarea
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
                placeholder="Why should this project be paused?"
                fontSize="13px"
                borderColor="#E2E8F0"
                color="#111723"
                rows={3}
                mb={3}
              />
              {pauseError && (
                <Text fontSize="12px" color="red.500" mb={3}>
                  {pauseError}
                </Text>
              )}
              <Flex gap={2} justifyContent="flex-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPauseModal(false)}
                  disabled={isPausing}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  bg={isAdminOrManager ? '#E07070' : '#E8A838'}
                  color="white"
                  _hover={{ bg: isAdminOrManager ? '#C55' : '#D09730' }}
                  onClick={handlePause}
                  disabled={isPausing}
                >
                  {isPausing
                    ? 'Processing…'
                    : isAdminOrManager
                      ? 'Pause Project'
                      : 'Request Pause'}
                </Button>
              </Flex>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
};
