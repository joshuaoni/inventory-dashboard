import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Box, Flex, Text, Textarea, Image } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import plusIcon from '../../assets/icons/plus.svg';
import xCloseIcon from '../../assets/icons/x-close.svg';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { createTransfer } from '../../api/transfers';
import { projectKeys } from '../../queries/projects';

export const TransferOrderPopup = () => {
  const { closeTransferOrder, openSuccessPopup, selectedProjectForStartJob } =
    useProjectStore();
  const token = useAuthStore((s) => s.token);
  const { workstationId } = useParams<{ workstationId: string }>();
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState<string>('');
  const [toStationId, setToStationId] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAfterTransferCreated = async (
    fromStationId?: string,
    destinationStationId?: string
  ) => {
    const invalidations = [
      queryClient.invalidateQueries({
        queryKey: ['transfers-pending', token],
        exact: true,
      }),
      queryClient.invalidateQueries({
        queryKey: ['transfers-all', token],
        exact: true,
      }),
      queryClient.invalidateQueries({
        queryKey: projectKeys.pendingJobsRoot,
        exact: true,
      }),
      queryClient.invalidateQueries({
        queryKey: projectKeys.list(),
        exact: true,
      }),
    ];

    if (fromStationId) {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: ['transfersFromStation', fromStationId, token],
          exact: true,
        }),
        queryClient.invalidateQueries({
          queryKey: projectKeys.byStation(fromStationId, token ?? undefined),
          exact: true,
        }),
        queryClient.invalidateQueries({
          queryKey: ['stationDashboard', fromStationId],
        })
      );
    }

    if (destinationStationId) {
      invalidations.push(
        queryClient.invalidateQueries({
          queryKey: ['transfersToStation', destinationStationId, token],
          exact: true,
        }),
        queryClient.invalidateQueries({
          queryKey: projectKeys.byStation(destinationStationId, token ?? undefined),
          exact: true,
        }),
        queryClient.invalidateQueries({
          queryKey: ['stationDashboard', destinationStationId],
        })
      );
    }

    await Promise.all(invalidations);
  };

  // Only show workstations that are part of this project (excluding current station)
  const stationOptions =
    selectedProjectForStartJob?.workstations
      ?.filter((ws) => ws.id !== workstationId)
      .map((ws) => ({ label: ws.name, value: ws.id })) ?? [];

  const handleSubmit = async () => {
    if (!selectedProjectForStartJob || !toStationId || !quantity.trim()) {
      setError('Project, destination station and quantity are required.');
      return;
    }
    if (!reason.trim()) {
      setError('Description is required.');
      return;
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      setError('Quantity must be a positive number.');
      return;
    }
    if (
      selectedProjectForStartJob.quantity != null &&
      qty > selectedProjectForStartJob.quantity
    ) {
      setError(
        `Quantity cannot exceed project quantity (${selectedProjectForStartJob.quantity}).`
      );
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await createTransfer(
        {
          project: selectedProjectForStartJob.id,
          fromStation: workstationId || undefined,
          toStation: toStationId,
          quantity: qty,
          reason: reason.trim(),
        },
        token ?? undefined
      );
      await refreshAfterTransferCreated(workstationId, toStationId);
      closeTransferOrder();
      openSuccessPopup('Transfer order created successfully');
      setQuantity('');
      setToStationId('');
      setReason('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create transfer'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeTransferOrder();
    }
  };

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0, 0, 0, 0.5)"
      zIndex={1000}
      display="flex"
      justifyContent="center"
      alignItems={{ base: 'flex-end', sm: 'center' }}
      onClick={handleBackdropClick}
    >
      <Box
        bg="white"
        color="#111723"
        h="fit-content"
        maxH={{ base: '90vh', sm: '90vh' }}
        overflowY="auto"
        w={{ base: '100%', sm: '100%' }}
        maxW={{ base: '100%', sm: '468px' }}
        mx={{ base: 0, sm: 0 }}
        mb={{ base: 0, sm: 0 }}
        my={{ sm: 'auto' }}
        spaceY={2}
        border="1px solid #D1D5DC"
        borderRadius={{ base: '16px 16px 0 0', sm: '16px' }}
        position="relative"
        onClick={(e) => e.stopPropagation()}
      >
        <Flex
          borderBottom="1px solid #D1D5DC"
          w="100%"
          justifyContent="space-between"
          alignItems="start"
          mb={2}
        >
          <Box p={5}>
            <Text fontSize={{ base: '18px', md: '22px' }} fontWeight={500}>
              Transfer Order Form
            </Text>
            <Text color="#4A5565" fontSize={{ base: '14px', md: '16px' }}>
              This information is required to transfer the project workflow.
            </Text>
          </Box>
          <Box
            as="button"
            onClick={closeTransferOrder}
            cursor="pointer"
            p={5}
            display="flex"
            alignItems="center"
            justifyContent="center"
            _hover={{ opacity: 0.7 }}
            aria-label="Close"
            transition="opacity 0.2s"
          >
            <Image src={xCloseIcon} alt="Close" w="34px" h="34px" />
          </Box>
        </Flex>

        <Box p={5} spaceY={5}>
          {!selectedProjectForStartJob ? (
            <Text color="#4A5565">
              No project selected. Use Start Job from a workstation to create a
              transfer.
            </Text>
          ) : (
            <>
              {/* <Box>
                <Text color="#111723" fontWeight={500}>
                  Project description
                </Text>
                <Text color="#4A5565">
                  {selectedProjectForStartJob.description ||
                    'No description available for this project.'}
                </Text>
              </Box> */}

              <Box>
                <Flex
                  alignItems="center"
                  justifyContent="space-between"
                  gap={2}
                >
                  <Box>
                    <Text
                      color="#666666"
                      fontSize={{ base: '14px', md: '16px' }}
                    >
                      Quantity available for transfer
                    </Text>
                    <Text fontSize={{ base: '14px', md: '16px' }}>
                      {selectedProjectForStartJob.quantity ?? 0}
                    </Text>
                  </Box>
                  <Box>
                    <Text
                      color="#666666"
                      fontSize={{ base: '14px', md: '16px' }}
                    >
                      Date completed
                    </Text>
                    <Text fontSize={{ base: '14px', md: '16px' }}>
                      {selectedProjectForStartJob.createdDate ?? '—'}
                    </Text>
                  </Box>
                </Flex>
              </Box>

              <Text color="#666" fontSize="14px" fontWeight={500}>
                Quantity printed
              </Text>

              <Box bg="#F8F8F8" borderRadius="xl" border="1px solid #D1D5DC">
                <Text borderTopRadius="xl" bg="#D6EAF5" fontWeight={500} p={2}>
                  {selectedProjectForStartJob.name}
                </Text>
                <Box p={2}>
                  <Box>
                    <Text
                      color="#666666"
                      fontSize={{ base: '14px', md: '16px' }}
                    >
                      Edit available quantity for transfer and location
                    </Text>
                  </Box>
                  <Flex gap={4}>
                    <Box flex={1}>
                      <Meta4ERPInputField
                        label=" "
                        type="number"
                        placeholder="0"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholderColor="#666666"
                      />
                    </Box>
                    <Box flex={1}>
                      <Meta4ERPSelect
                        label=""
                        placeholder={
                          stationOptions.length === 0
                            ? 'No other stations in this project'
                            : 'Select location'
                        }
                        options={stationOptions}
                        value={toStationId}
                        onChange={(v) =>
                          setToStationId(
                            typeof v === 'string' ? v : (v?.[0] ?? '')
                          )
                        }
                        multiple={false}
                      />
                    </Box>
                  </Flex>
                </Box>
              </Box>

              <Box>
                <Text mb={2} fontSize="14px" color="#111723">
                  Description <Text as="span" color="red.500">*</Text>
                </Text>
                <Textarea
                  placeholder="Enter description of transfer here"
                  bg="#F8F8F8"
                  border="1px solid #D1D5DC"
                  borderRadius="10px"
                  p={2}
                  h="100px"
                  color="#111723"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Box>

              {error && (
                <Text color="red.500" fontSize="sm">
                  {error}
                </Text>
              )}

              <Meta4ERPButton
                icon={plusIcon}
                width="100%"
                onClick={handleSubmit}
                disabled={isSubmitting || !toStationId || !quantity.trim() || !reason.trim()}
              >
                {isSubmitting ? 'Creating...' : 'Make transfer'}
              </Meta4ERPButton>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};
