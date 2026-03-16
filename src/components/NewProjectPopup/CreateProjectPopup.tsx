import { useState, useMemo, useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { TransferOrderTest } from './TransferOrderTest';
import { SelectDesignWorkstation, SelectProductionWorkstation } from './SelectWorkstation';
import { SelectDate } from './SelectDate';
import { Stepper } from './Stepper';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';
import { usePersonnelStore } from '../../store/personnelStore';
import { assignStaffToStation } from '../../api/workstations';
import { fetchCategories } from '../../api/categories';
import type { ProjectComponentOption } from '../../api/projects';

const STEPS = [
  { label: 'Project details' },
  { label: 'Workflow setup' },
  { label: 'Assign staff' },
];

interface CreateProjectPopupProps {
  onClose: () => void;
}

export const CreateProjectPopup = ({ onClose }: CreateProjectPopupProps) => {
  const workstations = useWorkstationStore((s) => s.workstations);
  const { createNewProject, isCreatingProject } = useProjectStore();
  const { fetchPersonnels } = usePersonnelStore();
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
  const [workstationDates, setWorkstationDates] = useState<
    Record<string, { startDate: string; endDate: string }>
  >({});
  const [projectTag, setProjectTag] = useState<string>('');
  const [selectedComponents, setSelectedComponents] = useState<ProjectComponentOption[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [attemptedStep, setAttemptedStep] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCategories(token ?? undefined)
      .then((res) => {
        if (cancelled || !res.categories?.length) return;
        setCategoryOptions(
          res.categories.map((c) => ({ label: c.name, value: c._id }))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Backend: design-only projects do not require quantity; production projects do.
  const isStep1Valid =
    projectType &&
    startPoint &&
    projectName.trim() &&
    (startPoint === 'design' || quantity.trim()) &&
    startDate &&
    endDate &&
    endDate >= startDate;

  const step1ErrorMessage = useMemo(() => {
    if (isStep1Valid) return null;
    const parts: string[] = [];
    if (!projectType) parts.push('Project type');
    if (!startPoint) parts.push('Project start point');
    if (!projectName.trim()) parts.push('Project name');
    if (startPoint === 'production' && !quantity.trim()) parts.push('Quantity');
    if (!startDate) parts.push('Start date');
    if (!endDate) parts.push('End date');
    if (startDate && endDate && endDate < startDate) parts.push('End date must be on or after start date');
    return parts.length > 0 ? `Complete all required fields: ${parts.join(', ')}.` : null;
  }, [isStep1Valid, projectType, startPoint, projectName, quantity, startDate, endDate]);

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

  const step2ErrorMessage = useMemo(() => {
    if (isStep2Valid) return null;
    return 'Select at least one workstation to continue.';
  }, [isStep2Valid]);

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

  /** Step 3: every selected workstation must have assigned staff; dates must be valid (end >= start) and within project range. */
  const workstationDatesValid = useMemo(() => {
    return selectedWorkstations.every((ws) => {
      const d = workstationDates[ws.id];
      if (!d?.startDate && !d?.endDate) return true;
      if (!d.startDate || !d.endDate) return true;
      if (d.endDate < d.startDate) return false;
      if (startDate && d.startDate < startDate) return false;
      if (endDate && d.endDate > endDate) return false;
      return true;
    });
  }, [selectedWorkstations, workstationDates, startDate, endDate]);

  const isStep3Valid = useMemo(
    () =>
      selectedWorkstations.length > 0 &&
      selectedWorkstations.every((ws) => (assignedStaff[ws.id] ?? '').trim().length > 0) &&
      workstationDatesValid,
    [selectedWorkstations, assignedStaff, workstationDatesValid]
  );

  useEffect(() => {
    if (currentStep === 0 && isStep1Valid) setAttemptedStep((a) => (a === 0 ? null : a));
    if (currentStep === 1 && isStep2Valid) setAttemptedStep((a) => (a === 1 ? null : a));
    if (currentStep === 2 && isStep3Valid) setAttemptedStep((a) => (a === 2 ? null : a));
  }, [currentStep, isStep1Valid, isStep2Valid, isStep3Valid]);

  const step3ErrorMessage = useMemo(() => {
    if (selectedWorkstations.length === 0) return null;
    const missingStaff = selectedWorkstations.filter(
      (ws) => !(assignedStaff[ws.id] ?? '').trim()
    );
    if (missingStaff.length > 0) {
      return `Assign staff to every workstation: ${missingStaff.map((ws) => ws.name).join(', ')}.`;
    }
    const dateIssues: string[] = [];
    selectedWorkstations.forEach((ws) => {
      const d = workstationDates[ws.id];
      if (!d?.startDate || !d?.endDate) return;
      if (d.endDate < d.startDate) {
        dateIssues.push(`${ws.name}: end date must be on or after start date. `);
        return;
      }
      if (startDate && d.startDate < startDate) {
        dateIssues.push(`${ws.name}: dates must be within project range (${startDate} to ${endDate}). `);
        return;
      }
      if (endDate && d.endDate > endDate) {
        dateIssues.push(`${ws.name}: dates must be within project range (${startDate} to ${endDate}). `);
      }
    });
    if (dateIssues.length > 0) return dateIssues.join(' ');
    return null;
  }, [selectedWorkstations, assignedStaff, workstationDates, startDate, endDate]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleNext = () => {
    if (currentStep === 0) {
      if (!isStep1Valid) {
        setAttemptedStep(0);
        return;
      }
      setAttemptedStep(null);
      setCurrentStep((s) => s + 1);
      return;
    }
    if (currentStep === 1) {
      if (!isStep2Valid) {
        setAttemptedStep(1);
        return;
      }
      setAttemptedStep(null);
      setCurrentStep((s) => s + 1);
      return;
    }
    setCurrentStep((s) => s + 1);
  };

  const handleBack = () => {
    setAttemptedStep(null);
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    if (!isStep1Valid) return;
    if (!isStep2Valid) return;
    if (!isStep3Valid) {
      setAttemptedStep(2);
      return;
    }
    setAttemptedStep(null);

    const backendProjectType =
      projectType === 'internal'
        ? 'INTERNAL'
        : projectType === 'external'
          ? 'CLIENT'
          : undefined;

    // Build stations with optional assignedTo, startDate, dueDate (backend stores per-station)
    let stations:
      | Array<{
          station: string;
          index: number;
          assignedTo?: string[];
          startDate?: string;
          dueDate?: string;
        }>
      | undefined;

    if (startPoint === 'design') {
      const orderedDesignIds = designWorkstations
        .filter((ws) => selectedDesign[ws.id])
        .map((ws) => ws.id);
      if (orderedDesignIds.length > 0) {
        stations = orderedDesignIds.map((stationId, index) => {
          const userId = (assignedStaff[stationId] ?? '').trim();
          const dates = workstationDates[stationId];
          return {
            station: stationId,
            index,
            ...(userId ? { assignedTo: [userId] } : {}),
            ...(dates?.startDate ? { startDate: dates.startDate } : {}),
            ...(dates?.endDate ? { dueDate: dates.endDate } : {}),
          };
        });
      }
    } else if (startPoint === 'production') {
      const orderedSelectedIds = workstations
        .map((ws) => ws.id)
        .filter((id) => selectedProduction[id]);
      if (orderedSelectedIds.length > 0) {
        stations = orderedSelectedIds.map((stationId, index) => {
          const userId = (assignedStaff[stationId] ?? '').trim();
          const dates = workstationDates[stationId];
          return {
            station: stationId,
            index,
            ...(userId ? { assignedTo: [userId] } : {}),
            ...(dates?.startDate ? { startDate: dates.startDate } : {}),
            ...(dates?.endDate ? { dueDate: dates.endDate } : {}),
          };
        });
      }
    }

    try {
      await createNewProject(
        {
          projectName: projectName.trim(),
          description: description.trim() || undefined,
          quantity: quantity ? parseInt(quantity, 10) : undefined,
          projectTag: projectTag === 'PROTOTYPE' || projectTag === 'MASS_PRODUCTION' ? projectTag : undefined,
          components: selectedComponents.length > 0 ? selectedComponents : undefined,
          categories: selectedCategoryIds.length > 0 ? selectedCategoryIds : undefined,
          stations,
          // startDate is not sent: backend sets it when the project actually starts
          deadline: endDate || undefined,
          projectType: backendProjectType,
        },
        token || undefined
      );

      // Sync staff assignments to Personnel page: assign each user to their stations
      // so that Personnel workstations list reflects project-creation assignments
      if (token && stations?.length) {
        const assignPromises: Promise<unknown>[] = [];
        for (const entry of stations) {
          const userIds = entry.assignedTo ?? [];
          for (const userId of userIds) {
            if (userId) {
              assignPromises.push(
                assignStaffToStation(entry.station, userId, token).catch(() => {
                  // Ignore errors (e.g. already assigned); Personnel will still refresh
                })
              );
            }
          }
        }
        await Promise.all(assignPromises);
        await fetchPersonnels(token);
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
      p={{ base: 0, sm: 4 }}
      overflowY="auto"
      onClick={handleBackdropClick}
    >
      <Box
        bg="white"
        color="#111723"
        h="fit-content"
        maxH={{ base: '90vh', sm: '90vh' }}
        overflowY="auto"
        w={{ base: '100%', sm: '100%' }}
        maxW={{ base: '100%', sm: '520px' }}
        mx={{ base: 0, sm: 0 }}
        mb={{ base: 0, sm: 0 }}
        my={{ sm: 'auto' }}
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
              projectTag={projectTag}
              onProjectTagChange={setProjectTag}
              selectedComponents={selectedComponents}
              onComponentsChange={setSelectedComponents}
              categoryOptions={categoryOptions}
              selectedCategoryIds={selectedCategoryIds}
              onCategoryIdsChange={setSelectedCategoryIds}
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
              workstationDates={workstationDates}
              onWorkstationDatesChange={setWorkstationDates}
              projectStartDate={startDate}
              projectEndDate={endDate}
            />
          )}

          {currentStep === 0 && !isStep1Valid && step1ErrorMessage && attemptedStep === 0 && (
            <Box px={3} py={2} borderRadius="8px" bg="red.50" borderWidth="1px" borderColor="red.200">
              <Text fontSize="13px" color="red.700">{step1ErrorMessage}</Text>
            </Box>
          )}
          {currentStep === 1 && !isStep2Valid && step2ErrorMessage && attemptedStep === 1 && (
            <Box px={3} py={2} borderRadius="8px" bg="red.50" borderWidth="1px" borderColor="red.200">
              <Text fontSize="13px" color="red.700">{step2ErrorMessage}</Text>
            </Box>
          )}
          {currentStep === 2 && !isStep3Valid && step3ErrorMessage && attemptedStep === 2 && (
            <Box
              px={3}
              py={2}
              borderRadius="8px"
              bg="red.50"
              borderWidth="1px"
              borderColor="red.200"
            >
              <Text fontSize="13px" color="red.700">
                {step3ErrorMessage}
              </Text>
            </Box>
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
              disabled={isCreatingProject}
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
