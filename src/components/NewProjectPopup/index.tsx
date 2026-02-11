import { useState, useEffect } from 'react';
import { Box, Flex, Text, Textarea } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import plusIcon from '../../assets/icons/plus.svg';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { useProjectStore } from '../../store';
import { useWorkstationStore } from '../../store/workstationStore';
import { useAuthStore } from '../../store/authStore';

export const NewProjectPopup = () => {
  const { closeNewProject, createNewProject, isCreatingProject, createProjectError } = useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);

  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [selectedStationIds, setSelectedStationIds] = useState<string[]>([]);

  useEffect(() => {
    if (!token) return;
    fetchWorkstations(token);
  }, [fetchWorkstations, token]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeNewProject();
    }
  };

  const handleSubmit = async () => {
    if (!projectName.trim()) {
      return;
    }

    try {
      // Derive process order from global workstation order (STATION_DISPLAY_ORDER via backend).
      // Quantity is applied to the first selected station in that global order.
      const orderedSelectedIds =
        selectedStationIds.length > 0
          ? workstations
              .map((ws) => ws.id)
              .filter((id) => selectedStationIds.includes(id))
          : [];

      const stations =
        orderedSelectedIds.length > 0
          ? orderedSelectedIds.map((stationId, index) => ({ station: stationId, index }))
          : undefined;

      await createNewProject(
        {
          projectName: projectName.trim(),
          description: description.trim() || undefined,
          quantity: quantity ? parseInt(quantity, 10) : undefined,
          stations,
        },
        token || undefined
      );

      // Reset form
      setProjectName('');
      setDescription('');
      setQuantity('');
      setSelectedStationIds([]);
    } catch (error) {
      // Error is handled by store
      console.error('Failed to create project:', error);
    }
  };

  // Prepare workstation options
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
      onClick={handleBackdropClick}
    >
      <Box
        bg="white"
        color="#111723"
        p={5}
        h="685px"
        w="468px"
        spaceY={2}
        border="1px solid #D1D5DC"
        borderRadius="16px"
        position="relative"
        onClick={(e) => e.stopPropagation()}
      >
        <Flex justifyContent="space-between" alignItems="start" mb={2}>
          <Box>
            <Text fontSize="22px" fontWeight={500}>
              Create New Project
            </Text>
            <Text color="#4A5565">Follow the steps to create a new system</Text>
          </Box>
          <Box
            as="button"
            onClick={closeNewProject}
            cursor="pointer"
            fontSize="24px"
            lineHeight="1"
            color="#4A5565"
            _hover={{ color: '#111723' }}
            ml={4}
            aria-label="Close"
          >
            ×
          </Box>
        </Flex>

        <Box pt={5} spaceY={5}>
          <Meta4ERPInputField
            label="Project Name"
            type="text"
            placeholder="Name of project"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
          />

          <Box>
            <Text>Description</Text>
            <Textarea
              placeholder="Enter description of project here"
              bg="#F8F8F8"
              border="1px solid #D1D5DC"
              borderRadius="10px"
              p={2}
              h="100px"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Box>

          <Meta4ERPInputField
            label="Quantity of products"
            type="number"
            placeholder="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <Meta4ERPSelect
            label="Workstations"
            placeholder="Select workstations (quantity applies to first in system order)"
            options={workstationOptions}
            value={selectedStationIds}
            onChange={(value) => setSelectedStationIds((value as string[]) ?? [])}
            multiple
          />
          {selectedStationIds.length > 0 && (
            <Text fontSize="sm" color="#4A5565">
              Quantity is applied to the first workstation in the system order (e.g. Printing-Station),
              not necessarily the first one you click.
            </Text>
          )}

          {createProjectError && (
            <Box>
              <Text color="red.500" fontSize="14px">
                {createProjectError}
              </Text>
            </Box>
          )}

          <Meta4ERPButton
            icon={plusIcon}
            width={'100%'}
            onClick={handleSubmit}
            disabled={isCreatingProject || !projectName.trim()}
          >
            {isCreatingProject ? 'Creating...' : 'Create new'}
          </Meta4ERPButton>
        </Box>
      </Box>
    </Box>
  );
};
