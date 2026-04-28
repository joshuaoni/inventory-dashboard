import { useEffect, useRef, useState } from 'react';
import { Box, Text, Image, Grid, Flex, Portal } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import projectsIcon from '../../assets/icons/projects.svg';
import xCloseIcon from '../../assets/icons/x-close.svg';
import { useProjectStore } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { queryKeys } from '../../queries/queryKeys';
import { receiveTransfer, type TransferApiResponse } from '../../api/transfers';
import { startProjectAtStation } from '../../api/projects';

export const StartJobPopup = () => {
  const {
    closeStartJobPopup,
    selectedProjectForStartJob,
    startJobPopupPosition,
    openTransferOrder,
    startJobActiveTab,
    startJobIncomingTransfers,
    startJobWorkstationId,
  } = useProjectStore();
  const { openSuccessPopup } = useProjectStore();
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const [isReceiving, setIsReceiving] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(event.target as Node)
      ) {
        closeStartJobPopup();
      }
    };

    if (selectedProjectForStartJob && startJobPopupPosition) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [selectedProjectForStartJob, startJobPopupPosition, closeStartJobPopup]);

  const handleStartJob = async () => {
    // Incoming tab: either receive a transfer or (when there is no transfer yet) start job at this station
    if (
      startJobActiveTab === 'Incoming' &&
      selectedProjectForStartJob &&
      startJobWorkstationId
    ) {
      // Group incoming transfers at THIS station for THIS project
      const incomingForProjectAtStation = startJobIncomingTransfers.filter(
        (transfer: TransferApiResponse) => {
          const t = transfer as any;
          // Dashboard transfers carry projectId (the real ID) and project (the name string).
          // Always prefer projectId when available.
          if (t.projectId) return t.projectId === selectedProjectForStartJob.id;
          if (!transfer.project) return false;
          const transferProjectId =
            typeof transfer.project === 'string'
              ? transfer.project
              : transfer.project._id;
          return transferProjectId === selectedProjectForStartJob.id;
        }
      );

      // Case 1: No incoming transfers at this station for this project → treat as "start job" without transfer
      if (incomingForProjectAtStation.length === 0) {
        setIsReceiving(true);
        try {
          await startProjectAtStation(
            selectedProjectForStartJob.id,
            startJobWorkstationId,
            token ?? undefined
          );
          queryClient.invalidateQueries({ queryKey: queryKeys.transfers.all() });
          queryClient.invalidateQueries({ queryKey: queryKeys.transfers.allList() });
          queryClient.invalidateQueries({ queryKey: queryKeys.transfers.toStation() });
          queryClient.invalidateQueries({ queryKey: queryKeys.transfers.fromStation() });
          queryClient.invalidateQueries({ queryKey: queryKeys.projects.byStationRoot() });
          queryClient.invalidateQueries({ queryKey: queryKeys.projects.pendingJobsRoot() });
          queryClient.invalidateQueries({ queryKey: queryKeys.workstations.dashboardRoot() });
          if (token) {
            await Promise.all([
              queryClient.refetchQueries({
                queryKey: queryKeys.transfers.toStation(startJobWorkstationId, token),
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: queryKeys.projects.byStation(startJobWorkstationId, token),
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: queryKeys.workstations.dashboard(startJobWorkstationId, token),
                exact: true,
              }),
            ]);
          }
          closeStartJobPopup();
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
          setIsReceiving(false);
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
        setIsReceiving(true);
        try {
          await receiveTransfer((projectTransfer as any).id ?? projectTransfer._id, token ?? undefined);
          queryClient.invalidateQueries({ queryKey: ['transfers'] });
          queryClient.invalidateQueries({ queryKey: ['transfers-all'] });
          queryClient.invalidateQueries({ queryKey: ['transfersToStation'] });
          queryClient.invalidateQueries({ queryKey: ['transfersFromStation'] });
          queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
          queryClient.invalidateQueries({ queryKey: ['projectsByStation-pendingJobs'] });
          queryClient.invalidateQueries({ queryKey: ['stationDashboard'] });
          if (startJobWorkstationId && token) {
            await Promise.all([
              queryClient.refetchQueries({
                queryKey: ['transfersToStation', startJobWorkstationId, token],
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: ['projectsByStation', startJobWorkstationId, token],
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: ['stationDashboard', startJobWorkstationId, token],
                exact: true,
              }),
            ]);
          }
          closeStartJobPopup();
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
          setIsReceiving(false);
        }
        return;
      }

      // 3) Any other transfer for this project at this station (already received / not receivable)
      const anyTransferForProject = incomingForProjectAtStation.length > 0;
      if (anyTransferForProject) {
        closeStartJobPopup();
        openSuccessPopup(
          'Notice',
          'This transfer has already been received or is not in a receivable state.'
        );
        return;
      }

      // 4) No receivable transfer and no matching transfer at this station
      closeStartJobPopup();
      openSuccessPopup(
        'Error',
        'No incoming transfer found for this project at this workstation.'
      );
      return;
    }

    // Not Incoming tab: open transfer order popup (for creating new transfers)
    if (startJobActiveTab !== 'Incoming') {
      openTransferOrder();
      closeStartJobPopup(true);
    }
  };

  if (!selectedProjectForStartJob || !startJobPopupPosition) return null;

  // Adjust position if popup would go off screen
  const popupWidth = 600;
  const popupHeight = 700; // Approximate height
  let adjustedRight = startJobPopupPosition.right;
  let adjustedTop = startJobPopupPosition.top;

  // Check if popup would go off bottom edge - show above if needed
  const spaceBelow = window.innerHeight - adjustedTop;
  const spaceAbove = adjustedTop;
  const showAbove = spaceBelow < popupHeight && spaceAbove > spaceBelow;

  if (showAbove) {
    adjustedTop = adjustedTop - popupHeight - 8;
  }

  // Check if popup would go off right edge
  const calculatedLeft = window.innerWidth - adjustedRight - popupWidth;
  if (calculatedLeft < 16) {
    adjustedRight = window.innerWidth - popupWidth - 16;
  }

  // Ensure popup doesn't go off top edge
  if (adjustedTop < 16) {
    adjustedTop = 16;
  }

  return (
    <Portal>
      <Box
        ref={popupRef}
        position="fixed"
        top={`${adjustedTop}px`}
        right={`${adjustedRight}px`}
        bg="white"
        color="#111723"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="468px"
        p={6}
        zIndex={1000}
        boxShadow="0px 4px 12px rgba(0, 0, 0, 0.15)"
      >
        <Box borderBottom="1px solid #D1D5DC">
          <Text fontSize="22px" fontWeight={500} color="#111723" mb={1}>
            Project details
          </Text>
          <Text color="#4A5565" mb={3}>
            All the information you need for this task
          </Text>

          <Flex position="absolute" top={5} right={5} p={2}>
            <Image
              src={xCloseIcon}
              alt="x-close"
              cursor="pointer"
              onClick={() => closeStartJobPopup()}
              _hover={{ opacity: 0.7 }}
            />
          </Flex>
        </Box>

        <Box mt={4} mb={6}>
          <Text color="#4A5565" fontWeight={500} mb={1}>
            Project name:
          </Text>
          <Text fontWeight={500} fontSize="32px" color="#111723">
            {selectedProjectForStartJob.name}
          </Text>
        </Box>

        <Grid templateColumns="1fr 1fr" gap={4} mb={6}>
          <Box>
            <Text color="#4A5565" fontWeight={500} mb={1}>
              Quantity
            </Text>
            <Flex alignItems="center" gap={1}>
              <Image src={projectsIcon} alt="projects" w={5} h={5} />
              <Text color="#111723">
                {selectedProjectForStartJob.quantity} units
              </Text>
            </Flex>
          </Box>

          <Box>
            <Text color="#4A5565" fontWeight={500} mb={1}>
              Project ID
            </Text>
            <Flex alignItems="center" gap={1}>
              <Image src={projectsIcon} alt="projects" w={5} h={5} />
              <Text color="#111723">{selectedProjectForStartJob.idTag}</Text>
            </Flex>
          </Box>
        </Grid>

        <Box mb={6}>
          <Text color="#111723" fontWeight={500} mb={2}>
            Project description:
          </Text>
          <Text color="#4A5565">
            {selectedProjectForStartJob.description ||
              'No description available for this project.'}
          </Text>
        </Box>

        <Meta4ERPButton
          onClick={handleStartJob}
          width="100%"
          loading={isReceiving}
        >
          {startJobActiveTab === 'Incoming'
            ? 'Start Job (Receive Transfer)'
            : 'Start Job'}
        </Meta4ERPButton>
      </Box>
    </Portal>
  );
};
