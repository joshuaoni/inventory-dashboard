import { useState, useMemo, useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { ProjectDetailsForm } from './ProjectDetailsForm';
import { SelectDesignWorkstation, SelectProductionWorkstation } from './SelectWorkstation';
import { SelectDate } from './SelectDate';
import { Stepper } from './Stepper';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';
import { usePersonnelStore } from '../../store/personnelStore';
import { assignStaffToStation } from '../../api/workstations';
import type {
  DesignWorkflowMode,
  ProjectComponentOption,
} from '../../api/projects';
import type { CreateProjectDraft } from '../../store/projectStore';

const STEPS = [
  { label: 'Project details' },
  { label: 'Workflow setup' },
  { label: 'Assign staff' },
];

interface CreateProjectPopupProps {
  onClose: () => void;
}

function getDraftFromState(state: {
  currentStep: number;
  projectType: string;
  startPoint: string;
  projectName: string;
  description: string;
  quantity: string;
  startDate: string;
  endDate: string;
  selectedDesign: Record<string, boolean>;
  selectedProduction: Record<string, boolean>;
  assignedStaff: Record<string, string>;
  workstationDates: Record<string, { startDate: string; endDate: string }>;
  projectTag: string;
  selectedComponents: ProjectComponentOption[];
  attemptedStep: number | null;
  designWorkflowMode?: DesignWorkflowMode;
}): CreateProjectDraft {
  return {
    currentStep: state.currentStep,
    projectType: state.projectType,
    startPoint: state.startPoint,
    projectName: state.projectName,
    description: state.description,
    quantity: state.quantity,
    startDate: state.startDate,
    endDate: state.endDate,
    selectedDesign: { ...state.selectedDesign },
    selectedProduction: { ...state.selectedProduction },
    assignedStaff: { ...state.assignedStaff },
    workstationDates: JSON.parse(JSON.stringify(state.workstationDates)),
    projectTag: state.projectTag,
    selectedComponents: [...state.selectedComponents],
    attemptedStep: state.attemptedStep,
    designWorkflowMode: state.designWorkflowMode,
  };
}

export const CreateProjectPopup = ({ onClose }: CreateProjectPopupProps) => {
  const workstations = useWorkstationStore((s) => s.workstations);
  const {
    createNewProject,
    isCreatingProject,
    createProjectDraft,
    saveCreateProjectDraft,
  } = useProjectStore();
  const { fetchPersonnels } = usePersonnelStore();
  const token = useAuthStore((s) => s.token);
  const [currentStep, setCurrentStep] = useState(createProjectDraft?.currentStep ?? 0);
  const [projectType, setProjectType] = useState(createProjectDraft?.projectType ?? '');
  const [startPoint, setStartPoint] = useState(createProjectDraft?.startPoint ?? '');
  const [projectName, setProjectName] = useState(createProjectDraft?.projectName ?? '');
  const [description, setDescription] = useState(createProjectDraft?.description ?? '');
  const [quantity, setQuantity] = useState(createProjectDraft?.quantity ?? '');
  const [startDate, setStartDate] = useState(createProjectDraft?.startDate ?? '');
  const [endDate, setEndDate] = useState(createProjectDraft?.endDate ?? '');
  const [selectedDesign, setSelectedDesign] = useState<Record<string, boolean>>(
    () => createProjectDraft?.selectedDesign ?? {}
  );
  const [selectedProduction, setSelectedProduction] = useState<Record<string, boolean>>(
    () => createProjectDraft?.selectedProduction ?? {}
  );
  const [assignedStaff, setAssignedStaff] = useState<Record<string, string>>(
    () => createProjectDraft?.assignedStaff ?? {}
  );
  const [workstationDates, setWorkstationDates] = useState<
    Record<string, { startDate: string; endDate: string }>
  >(() => createProjectDraft?.workstationDates ?? {});
  const [projectTag, setProjectTag] = useState<string>(createProjectDraft?.projectTag ?? '');
  const [selectedComponents, setSelectedComponents] = useState<ProjectComponentOption[]>(
    () => createProjectDraft?.selectedComponents ?? []
  );
  const [attemptedStep, setAttemptedStep] = useState<number | null>(
    createProjectDraft?.attemptedStep ?? null
  );
  const [designWorkflowMode, setDesignWorkflowMode] =
    useState<DesignWorkflowMode>(
      createProjectDraft?.designWorkflowMode ?? 'TRANSFER_REQUIRED'
    );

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
    if (!startDate) parts.push('Start Date');
    if (!endDate) parts.push('Due Date');
    if (startDate && endDate && endDate < startDate) parts.push('Due Date must be on or after Start Date');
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

  const selectedDesignCount = useMemo(
    () => Object.values(selectedDesign).filter(Boolean).length,
    [selectedDesign]
  );

  useEffect(() => {
    if (startPoint !== 'design' || selectedDesignCount < 2) {
      setDesignWorkflowMode('TRANSFER_REQUIRED');
    }
  }, [startPoint, selectedDesignCount]);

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

  /** Step 3: per station, due >= start when both set. For design, every workstation must have assigned staff; for production, staff is optional. */
  const workstationDatesValid = useMemo(() => {
    return selectedWorkstations.every((ws) => {
      const d = workstationDates[ws.id];
      if (!d?.startDate && !d?.endDate) return true;
      if (!d.startDate || !d.endDate) return true;
      if (d.endDate < d.startDate) return false;
      return true;
    });
  }, [selectedWorkstations, workstationDates]);

  const isStep3Valid = useMemo(() => {
    if (selectedWorkstations.length === 0 || !workstationDatesValid) return false;
    if (startPoint === 'production') return true;
    return selectedWorkstations.every((ws) => (assignedStaff[ws.id] ?? '').trim().length > 0);
  }, [selectedWorkstations, assignedStaff, workstationDatesValid, startPoint]);

  useEffect(() => {
    if (currentStep === 0 && isStep1Valid) setAttemptedStep((a) => (a === 0 ? null : a));
    if (currentStep === 1 && isStep2Valid) setAttemptedStep((a) => (a === 1 ? null : a));
    if (currentStep === 2 && isStep3Valid) setAttemptedStep((a) => (a === 2 ? null : a));
  }, [currentStep, isStep1Valid, isStep2Valid, isStep3Valid]);

  const step3ErrorMessage = useMemo(() => {
    if (selectedWorkstations.length === 0) return null;
    if (startPoint !== 'production') {
      const missingStaff = selectedWorkstations.filter(
        (ws) => !(assignedStaff[ws.id] ?? '').trim()
      );
      if (missingStaff.length > 0) {
        return `Assign staff to every workstation: ${missingStaff.map((ws) => ws.name).join(', ')}.`;
      }
    }
    const dateIssues: string[] = [];
    selectedWorkstations.forEach((ws) => {
      const d = workstationDates[ws.id];
      if (!d?.startDate || !d?.endDate) return;
      if (d.endDate < d.startDate) {
        dateIssues.push(`${ws.name}: Due Date must be on or after Start Date. `);
      }
    });
    if (dateIssues.length > 0) return dateIssues.join(' ');
    return null;
  }, [selectedWorkstations, assignedStaff, workstationDates, startPoint]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      saveCreateProjectDraft(
        getDraftFromState({
          currentStep,
          projectType,
          startPoint,
          projectName,
          description,
          quantity,
          startDate,
          endDate,
          selectedDesign,
          selectedProduction,
          assignedStaff,
          workstationDates,
          projectTag,
          selectedComponents,
          attemptedStep,
          designWorkflowMode,
        })
      );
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
          stations,
          // startDate is not sent: backend sets it when the project actually starts
          deadline: endDate || undefined,
          projectType: backendProjectType,
          ...(startPoint === 'design' &&
          stations &&
          stations.length >= 2 && {
            designWorkflowMode,
          }),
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
            <ProjectDetailsForm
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
              {startPoint === 'design' && selectedDesignCount >= 2 && (
                <Box>
                  <Text fontSize="14px" fontWeight={600} color="#111723" mb={2}>
                    Design workflow
                  </Text>
                  <Flex direction="column" gap={3}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 12,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name="designWorkflowMode"
                        style={{ marginTop: 4 }}
                        checked={designWorkflowMode === 'TRANSFER_REQUIRED'}
                        onChange={() =>
                          setDesignWorkflowMode('TRANSFER_REQUIRED')
                        }
                      />
                      <Box>
                        <Text fontWeight={500} fontSize="14px">
                          Sequential (transfers)
                        </Text>
                        <Text fontSize="12px" color="#4A5565">
                          Design stations hand off in order using transfer orders.
                        </Text>
                      </Box>
                    </label>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 12,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name="designWorkflowMode"
                        style={{ marginTop: 4 }}
                        checked={designWorkflowMode === 'INDEPENDENT'}
                        onChange={() => setDesignWorkflowMode('INDEPENDENT')}
                      />
                      <Box>
                        <Text fontWeight={500} fontSize="14px">
                          Parallel (independent)
                        </Text>
                        <Text fontSize="12px" color="#4A5565">
                          Assigned design stations work at the same time; all
                          must finish before production starts.
                        </Text>
                      </Box>
                    </label>
                  </Flex>
                </Box>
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
              staffOptional={startPoint === 'production'}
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
                  ? 'Creating…'
                  : 'Submit'}
            </Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Box>
  );
};
