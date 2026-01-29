import { useEffect, useRef, useState } from 'react';
import { Box, Text, Image, Grid, Flex, Portal } from '@chakra-ui/react';
import { useQueryClient } from '@tanstack/react-query';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import calendarIcon from '../../assets/icons/calendar.svg';
import projectsIcon from '../../assets/icons/projects.svg';
import xCloseIcon from '../../assets/icons/x-close.svg';
import { useProjectStore } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { useAppSelector } from '../../store/hooks';
import { receiveTransfer, type TransferApiResponse } from '../../api/transfers';
import { formatDateLong } from '../../utils/dateFormat';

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
  const { token: authToken } = useAuthStore();
  const { token: reduxToken } = useAppSelector((state) => state.auth);
  const token = reduxToken || authToken;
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
    // If in "Incoming" tab, receive the transfer instead of creating a new one
    if (
      startJobActiveTab === 'Incoming' &&
      selectedProjectForStartJob &&
      startJobIncomingTransfers.length > 0
    ) {
      // Find a receivable transfer (PENDING/IN_TRANSIT/PAUSED) for this project
      // IMPORTANT: Filter for receivable status FIRST, then match project
      // This ensures we find the correct transfer when multiple transfers exist
      const projectTransfer = startJobIncomingTransfers.find((transfer: TransferApiResponse) => {
        if (!transfer.project) return false;
        
        // First check if transfer is in a receivable state
        const isReceivable = transfer.status === 'PENDING' ||
          transfer.status === 'IN_TRANSIT' ||
          transfer.status === 'PAUSED';
        
        if (!isReceivable) return false;
        
        // Then check if it matches the project
        const transferProjectId =
          typeof transfer.project === 'string'
            ? transfer.project
            : transfer.project._id;
        return transferProjectId === selectedProjectForStartJob.id;
      });

      // If we found a receivable transfer, receive it
      if (projectTransfer) {
        setIsReceiving(true);
        try {
          await receiveTransfer(projectTransfer._id, token ?? undefined);
          
          // Invalidate and immediately refetch queries to refresh data
          // This ensures the UI updates right away without needing multiple clicks
          if (startJobWorkstationId && token) {
            // Invalidate first
            queryClient.invalidateQueries({ queryKey: ['transfers'] });
            queryClient.invalidateQueries({ queryKey: ['transfersToStation'] });
            queryClient.invalidateQueries({ queryKey: ['transfersFromStation'] });
            queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
            
            // Then immediately refetch the critical queries with exact keys
            await Promise.all([
              queryClient.refetchQueries({ 
                queryKey: ['transfersToStation', startJobWorkstationId, token],
                exact: true
              }),
              queryClient.refetchQueries({ 
                queryKey: ['projectsByStation', startJobWorkstationId, token],
                exact: true
              }),
            ]);
          } else {
            // Fallback: just invalidate if we don't have workstationId or token
            queryClient.invalidateQueries({ queryKey: ['transfers'] });
            queryClient.invalidateQueries({ queryKey: ['transfersToStation'] });
            queryClient.invalidateQueries({ queryKey: ['transfersFromStation'] });
            queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
          }
          
          closeStartJobPopup();
          openSuccessPopup('Transfer received successfully. Project moved to In Progress.');
        } catch (error: any) {
          console.error('Failed to receive transfer:', error);
          openSuccessPopup('Error', error.message || 'Failed to receive transfer');
        } finally {
          setIsReceiving(false);
        }
        return;
      } else {
        // Check if there are any transfers for this project (but not receivable)
        const anyTransferForProject = startJobIncomingTransfers.find((transfer: TransferApiResponse) => {
          if (!transfer.project) return false;
          const transferProjectId =
            typeof transfer.project === 'string'
              ? transfer.project
              : transfer.project._id;
          return transferProjectId === selectedProjectForStartJob.id;
        });
        
        if (anyTransferForProject) {
          // Transfer exists but not in receivable state
          closeStartJobPopup();
          openSuccessPopup('Notice', 'This transfer has already been received or is not in a receivable state.');
          return;
        } else {
          // No transfer found for this project in Incoming tab
          closeStartJobPopup();
          openSuccessPopup('Error', 'No incoming transfer found for this project.');
          return;
        }
      }
    }

    // Default behavior: If not in Incoming tab, open transfer order popup (for creating new transfers)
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
              Created date
            </Text>

            <Flex alignItems="center" gap={1}>
              <Image src={calendarIcon} alt="calendar" w={5} h={5} />
              <Text color="#111723">
                {selectedProjectForStartJob.createdDate
                  ? formatDateLong(selectedProjectForStartJob.createdDate)
                  : 'N/A'}
              </Text>
            </Flex>
          </Box>

          <Box>
            <Text color="#4A5565" fontWeight={500} mb={1}>
              Date started
            </Text>
            <Flex alignItems="center" gap={1}>
              <Image src={calendarIcon} alt="calendar" w={5} h={5} />
              <Text color="#111723">
                {formatDateLong(selectedProjectForStartJob.dateStarted)}
              </Text>
            </Flex>
          </Box>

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
          isLoading={isReceiving}
          loadingText={startJobActiveTab === 'Incoming' ? 'Receiving...' : 'Starting...'}
        >
          {startJobActiveTab === 'Incoming' ? 'Start Job (Receive Transfer)' : 'Start Job'}
        </Meta4ERPButton>
      </Box>
    </Portal>
  );
};
