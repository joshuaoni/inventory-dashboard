import { useState, useMemo } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { TransferOrderTest } from './TransferOrderTest';
import { SelectDesignWorkstation, SelectProductionWorkstation } from './SelectWorkstation';
import { SelectDate } from './SelectDate';
import { Stepper } from './Stepper';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';
import { assignStaffToStation } from '../../api/workstations';

const STEPS = [
  { label: 'Project details' },
  { label: 'Workflow setup' },
  { label: 'Timeline setup' },
];

interface CreateProjectPopupProps {
  onClose: () => void;
}

export const CreateProjectPopup = ({ onClose }: CreateProjectPopupProps) => {
  const workstations = useWorkstationStore((s) => s.workstations);
  const { createNewProject, isCreatingProject } = useProjectStore();
  const token = useAuthStore((s) => s.token);
  const [currentStep, setCurrentStep] = useState(0);
  const [projectType, setProjectType] = useState('');
  const [startPoint, setStartPoint] = useState('');
  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedDesign, setSelectedDesign] = useState<Record<string, boolean>>({});
  const [selectedProduction, setSelectedProduction] = useState<Record<string, boolean>>({});
  const [assignedStaff, setAssignedStaff] = useState<Record<string, string>>({});

  const isStep1Valid =
    projectType &&
    startPoint &&
    projectName.trim() &&
    quantity.trim() &&
    startDate &&
    endDate;

  const hasDesignSelected = useMemo(
    () => Object.values(selectedDesign).some(Boolean),
    [selectedDesign]
  );

  const hasProductionSelected = useMemo(
    () => Object.values(selectedProduction).some(Boolean),
    [selectedProduction]
  );

  const isStep2Valid = useMemo(() => {
    if (startPoint === 'design') return hasDesignSelected;
    if (startPoint === 'production') return hasProductionSelected;
    return false;
  }, [startPoint, hasDesignSelected, hasProductionSelected]);

  const designWorkstations = useMemo(
    () =>
      workstations.filter(
        (ws) => ws.category && ws.category.toLowerCase().includes('design')
      ),
    [workstations]
  );

  const selectedWorkstations = useMemo(() => {
    if (startPoint === 'design') {
      return designWorkstations
        .filter((ws) => selectedDesign[ws.id])
        .map((ws) => ({ id: ws.id, name: ws.name }));
    }
    if (startPoint === 'production') {
      return workstations
        .filter((ws) => selectedProduction[ws.id])
        .map((ws) => ({ id: ws.id, name: ws.name }));
    }
    return [];
  }, [startPoint, selectedDesign, selectedProduction, designWorkstations, workstations]);

  /** Step 3: every selected workstation must have assigned staff */
  const isStep3Valid = useMemo(
    () =>
      selectedWorkstations.length > 0 &&
      selectedWorkstations.every((ws) => (assignedStaff[ws.id] ?? '').trim().length > 0),
    [selectedWorkstations, assignedStaff]
  );

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleNext = () => {
    if (currentStep === 0 && !isStep1Valid) return;
    if (currentStep === 1 && !isStep2Valid) return;
    if (currentStep < STEPS.length - 1) setCurrentStep((s) => s + 1);
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    if (!isStep1Valid) return;
    if (!isStep2Valid) return;
    if (!isStep3Valid) return;

    const backendProjectType =
      projectType === 'internal'
        ? 'INTERNAL'
        : projectType === 'external'
          ? 'CLIENT'
          : undefined;

    // Build stations: for design use selected design workstations (in order); for production use selected production workstations (in global order)
    let stations:
      | Array<{
          station: string;
          index: number;
        }>
      | undefined;

    if (startPoint === 'design') {
      const orderedDesignIds = designWorkstations
        .filter((ws) => selectedDesign[ws.id])
        .map((ws) => ws.id);
      if (orderedDesignIds.length > 0) {
        stations = orderedDesignIds.map((stationId, index) => ({
          station: stationId,
          index,
        }));
      }
    } else if (startPoint === 'production') {
      const orderedSelectedIds = workstations
        .map((ws) => ws.id)
        .filter((id) => selectedProduction[id]);
      if (orderedSelectedIds.length > 0) {
        stations = orderedSelectedIds.map((stationId, index) => ({
          station: stationId,
          index,
        }));
      }
    }

    try {
      await createNewProject(
        {
          projectName: projectName.trim(),
          description: description.trim() || undefined,
          quantity: quantity ? parseInt(quantity, 10) : undefined,
          stations,
          startDate: startDate || undefined,
          deadline: endDate || undefined,
          projectType: backendProjectType,
        },
        token || undefined
      );

      // Assign staff to each selected workstation (backend: POST /api/stations/:stationId/assign-staff)
      const assignResults = await Promise.allSettled(
        selectedWorkstations
          .filter((ws) => (assignedStaff[ws.id] ?? '').trim())
          .map((ws) =>
            assignStaffToStation(ws.id, assignedStaff[ws.id].trim(), token ?? undefined)
          )
      );
      const failed = assignResults.filter((r) => r.status === 'rejected');
      if (failed.length > 0) {
        console.warn('Some staff assignments failed:', failed);
        // Still close; project was created. Optionally show a partial-success message.
      }

      onClose();
    } catch {
      // Error already captured in store (createProjectError)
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
        maxH={{ base: '90vh', sm: '85vh' }}
        overflowY="auto"
        w={{ base: '100%', sm: '520px' }}
        maxW={{ base: '100%', sm: '520px' }}
        mx={{ base: 0, sm: 0 }}
        mb={{ base: 0, sm: 0 }}
        spaceY={2}
        border="1px solid #D1D5DC"
        borderRadius={{ base: '16px 16px 0 0', sm: '16px' }}
        position="relative"
        onClick={(e) => e.stopPropagation()}
      >
        <Flex w="100%" justifyContent="space-between" alignItems="start" mb={2}>
          <Box p={5}>
            <Text fontSize={{ base: '18px', md: '22px' }} fontWeight={500}>
              Create New Project
            </Text>
            <Text color="#4A5565" fontSize={{ base: '14px', md: '16px' }}>
              Follow the steps to create a new system.
            </Text>
          </Box>
        </Flex>

        <Box px={5} pb={4}>
          <Stepper steps={STEPS} currentStep={currentStep} />
        </Box>

        <Box p={5} pt={0} spaceY={5}>
          {currentStep === 0 && (
            <TransferOrderTest
              projectType={projectType}
              startPoint={startPoint}
              projectName={projectName}
              description={description}
              quantity={quantity}
              startDate={startDate}
              endDate={endDate}
              onProjectTypeChange={setProjectType}
              onStartPointChange={setStartPoint}
              onProjectNameChange={setProjectName}
              onDescriptionChange={setDescription}
              onQuantityChange={setQuantity}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
          )}
          {currentStep === 1 && (
            <Box spaceY={6}>
              {startPoint === 'design' && (
                <SelectDesignWorkstation
                  selected={selectedDesign}
                  onSelectedChange={setSelectedDesign}
                />
              )}
              {startPoint === 'production' && (
                <SelectProductionWorkstation
                  selected={selectedProduction}
                  onSelectedChange={setSelectedProduction}
                />
              )}
              {!startPoint && (
                <Text color="#4A5565" fontSize="14px">
                  Please select a project start point (Design or Production) in Step 1.
                </Text>
              )}
            </Box>
          )}
          {currentStep === 2 && (
            <SelectDate
              selectedWorkstations={selectedWorkstations}
              assignedStaff={assignedStaff}
              onAssignedStaffChange={setAssignedStaff}
            />
          )}

          <Flex gap={3} mt={6}>
            {currentStep > 0 ? (
              <Meta4ERPButton
                variant="outline"
                onClick={handleBack}
                flex={1}
                bg="#FFFFFF"
                color="#111723"
              >
                Back
              </Meta4ERPButton>
            ) : null}
            <Meta4ERPButton
              onClick={
                currentStep < STEPS.length - 1 ? handleNext : handleSubmit
              }
              flex={1}
              disabled={
                isCreatingProject ||
                (currentStep === 0 && !isStep1Valid) ||
                (currentStep === 1 && !isStep2Valid) ||
                (currentStep === 2 && !isStep3Valid)
              }
            >
              {currentStep < STEPS.length - 1
                ? 'Next'
                : isCreatingProject
                  ? 'Creating...'
                  : 'Submit'}
            </Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Box>
  );
};
