import { useState, useEffect } from 'react';
import { Box, Button, Flex, Text } from '@chakra-ui/react';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { usePersonnelStore } from '../../store/personnelStore';
import { useWorkstationStore } from '../../store/workstationStore';
import {
  assignStaffToStation,
  unassignStaffFromStation,
} from '../../api/workstations';
import { useAuthStore } from '../../store/authStore';

export const AssignWorkstation = () => {
  const {
    closeAssignWorkstationPopup,
    selectedPersonnelForAssignWorkstation,
    fetchPersonnels,
    openSuccessPopup,
  } = usePersonnelStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);
  const [selectedWorkstationIds, setSelectedWorkstationIds] = useState<
    string[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token) fetchWorkstations(token);
  }, [fetchWorkstations, token]);

  // Map current personnel workstations (names) to IDs for initial selection
  useEffect(() => {
    if (selectedPersonnelForAssignWorkstation && workstations.length > 0) {
      const currentWorkstationNames =
        selectedPersonnelForAssignWorkstation.workstations || [];
      const currentWorkstationIds = workstations
        .filter((ws) => currentWorkstationNames.includes(ws.name))
        .map((ws) => ws.id);
      setSelectedWorkstationIds(currentWorkstationIds);
    }
  }, [selectedPersonnelForAssignWorkstation, workstations]);

  const handleAssign = async () => {
    if (!selectedPersonnelForAssignWorkstation) return;

    setIsLoading(true);
    setError(null);

    try {
      const userId = selectedPersonnelForAssignWorkstation.id;
      const originalWorkstationNames =
        selectedPersonnelForAssignWorkstation.workstations || [];
      const originalWorkstationIds = workstations
        .filter((ws) => originalWorkstationNames.includes(ws.name))
        .map((ws) => ws.id);

      // Calculate which stations to assign and which to unassign
      const stationsToAssign = selectedWorkstationIds.filter(
        (id) => !originalWorkstationIds.includes(id)
      );
      const stationsToUnassign = originalWorkstationIds.filter(
        (id) => !selectedWorkstationIds.includes(id)
      );

      // Make API calls for each change
      const assignPromises = stationsToAssign.map((stationId) =>
        assignStaffToStation(stationId, userId, token ?? undefined)
      );
      const unassignPromises = stationsToUnassign.map((stationId) =>
        unassignStaffFromStation(stationId, userId, token ?? undefined)
      );

      // Execute all API calls in parallel
      await Promise.all([...assignPromises, ...unassignPromises]);

      // Refresh personnel list to show updated workstations
      if (token) await fetchPersonnels(token);

      closeAssignWorkstationPopup();

      // Show success popup
      openSuccessPopup('Workstation assigned successfully');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to assign workstations. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeAssignWorkstationPopup();
    }
  };

  if (!selectedPersonnelForAssignWorkstation) return null;

  const workstationOptions = workstations.map((ws) => ({
    label: ws.name,
    value: ws.id,
  }));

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
      alignItems="center"
      p={4}
      overflowY="auto"
      onClick={handleBackdropClick}
    >
      <Box
        bg="white"
        color="#111723"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="100%"
        maxW={{ base: 'calc(100vw - 32px)', sm: '400px' }}
        maxH="90vh"
        overflowY="auto"
        p={6}
        my="auto"
        onClick={(e) => e.stopPropagation()}
      >
        <Box mb={6}>
          <Text fontSize="22px" fontWeight={500} mb={2}>
            Assign Workstation
          </Text>
          <Text color="#4A5565" fontSize="14px">
            Assign workstations to{' '}
            <Text as="span" fontWeight={600}>
              {selectedPersonnelForAssignWorkstation.name}
            </Text>
            . You can select multiple workstations.
          </Text>
        </Box>

        <Box mb={6}>
          <Meta4ERPSelect
            label="Workstations"
            options={workstationOptions}
            placeholder="Select Workstations"
            value={selectedWorkstationIds}
            onChange={(value) => setSelectedWorkstationIds(value as string[])}
            multiple={true}
          />
        </Box>

        {error && (
          <Box
            mb={4}
            p={3}
            bg="red.50"
            borderRadius="8px"
            border="1px solid red.200"
          >
            <Text color="red.600" fontSize="14px">
              {error}
            </Text>
          </Box>
        )}

        <Flex gap={3} w="100%">
          <Button
            flex={1}
            color="#111723"
            border="1px solid #111723"
            borderRadius="10px"
            py={3}
            bg="transparent"
            _hover={{ bg: '#F8F8F8' }}
            onClick={closeAssignWorkstationPopup}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            flex={1}
            border="1px solid #111723"
            bg="#111723"
            color="#fff"
            borderRadius="10px"
            py={3}
            _hover={{ bg: '#0A0E14' }}
            onClick={handleAssign}
            disabled={isLoading || selectedWorkstationIds.length === 0}
            opacity={isLoading || selectedWorkstationIds.length === 0 ? 0.5 : 1}
            cursor={
              isLoading || selectedWorkstationIds.length === 0
                ? 'not-allowed'
                : 'pointer'
            }
          >
            {isLoading ? 'Assigning...' : 'Assign'}
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
