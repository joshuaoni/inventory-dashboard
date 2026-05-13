import { useState } from 'react';
import { Box, Button, Flex, Text, Textarea, Portal } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import type { Project } from '../../store/projectStore';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { startProjectAtStation, requestPauseProject } from '../../api/projects';
import { receiveTransfer, type TransferApiResponse } from '../../api/transfers';
import { ProjectCard } from './ProjectCard';

interface IncomingBoxProps {
  project: Project;
  workstationId?: string;
  incomingTransfers?: TransferApiResponse[];
  statusLabel?: string;
}

export const IncomingBox = ({
  project,
  workstationId,
  incomingTransfers,
  statusLabel = 'Incoming',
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
        token ?? undefined,
      );
      openSuccessPopup(
        isAdminOrManager ? 'Project paused successfully.' : 'Request sent successfully.',
      );
      setShowPauseModal(false);
      setPauseReason('');
      queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
      queryClient.invalidateQueries({ queryKey: ['projects-all'] });
    } catch (err: unknown) {
      setPauseError(err instanceof Error ? err.message : 'Failed to pause project');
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
        if (t.projectId) return t.projectId === project.id;
        if (!transfer.project) return false;
        const transferProjectId =
          typeof transfer.project === 'string'
            ? transfer.project
            : transfer.project._id;
        return transferProjectId === project.id;
      },
    );

    if (incomingForProjectAtStation.length === 0) {
      try {
        await startProjectAtStation(project.id, workstationId, token ?? undefined);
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
        openSuccessPopup('Job started successfully. Project moved to In Progress.');
      } catch (err: unknown) {
        openSuccessPopup('Error', err instanceof Error ? err.message : String(err));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    const projectTransfer = incomingForProjectAtStation.find((transfer) =>
      ['PENDING', 'IN_TRANSIT', 'PAUSED'].includes(transfer.status ?? ''),
    );

    if (projectTransfer) {
      try {
        await receiveTransfer(
          (projectTransfer as any).id ?? projectTransfer._id,
          token ?? undefined,
        );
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
        openSuccessPopup('Transfer received successfully. Project moved to In Progress.');
      } catch (error: unknown) {
        openSuccessPopup('Error', error instanceof Error ? error.message : String(error));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (incomingForProjectAtStation.length > 0) {
      openSuccessPopup('Notice', 'This transfer has already been received or is not in a receivable state.');
      setIsLoading(false);
      return;
    }

    openSuccessPopup('Error', 'No incoming transfer found for this project at this workstation.');
    setIsLoading(false);
  };

  const menuItems = [
    { label: isLoading ? 'Starting…' : 'Start Job', onClick: handleStartJobImmediate },
    ...(canPause
      ? [{ label: isAdminOrManager ? 'Pause' : 'Request Pause', onClick: () => setShowPauseModal(true) }]
      : []),
  ];

  return (
    <>
      <ProjectCard project={project} statusLabel={statusLabel} menuItems={menuItems} />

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
            onClick={() => setShowPauseModal(false)}>
            <Box
              bg="white"
              borderRadius="12px"
              p={5}
              maxW="92%"
              w="100%"
              boxShadow="0 8px 30px rgba(0,0,0,0.15)"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}>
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
                  disabled={isPausing}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  bg={isAdminOrManager ? '#E07070' : '#E8A838'}
                  color="white"
                  _hover={{ bg: isAdminOrManager ? '#C55' : '#D09730' }}
                  onClick={handlePause}
                  disabled={isPausing}>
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
