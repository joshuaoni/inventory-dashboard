import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Box, Flex, Text, Portal } from "@chakra-ui/react";
import { X } from "lucide-react";
import { ProjectDetailsForm } from "./ProjectDetailsForm";
import {
  SelectDesignWorkstation,
  SelectProductionWorkstation,
} from "./SelectWorkstation";
import { SelectDate } from "./SelectDate";
import { useProjectStore } from "../../store";
import { useAuthStore } from "../../store/authStore";
import { useWorkstationStore } from "../../store/workstationStore";
import { usePersonnelStore } from "../../store/personnelStore";
import { assignStaffToStation } from "../../api/workstations";
import type { ProjectComponentOption } from "../../api/projects";
import type { CreateProjectDraft } from "../../store/projectStore";
import { ProjectPreview } from "./ProjectPreview";

const STEPS = [
  { label: "Project Details" },
  { label: "Workflow" },
  { label: "Timeline" },
  { label: "Preview" },
] as const;

interface CreateProjectPopupSubProps {
  onClose: () => void;
}

function getDraft(state: {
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
}): CreateProjectDraft {
  return {
    ...state,
    selectedDesign: { ...state.selectedDesign },
    selectedProduction: { ...state.selectedProduction },
    assignedStaff: { ...state.assignedStaff },
    workstationDates: JSON.parse(JSON.stringify(state.workstationDates)),
    selectedComponents: [...state.selectedComponents],
  };
}

/** Tab label + underline progress bar matching Figma design. */
function TabBar({ currentStep }: { currentStep: number }) {
  const total = STEPS.length;
  const progressPct = ((currentStep + 1) / total) * 100;

  return (
    <Box>
      <Flex gap="27px" mb="10px">
        {STEPS.map((step, i) => (
          <Text
            key={step.label}
            fontSize="14px"
            fontWeight={500}
            color={i === currentStep ? "#223E58" : "#8C9BB0"}
            lineHeight="1.45">
            {step.label}
          </Text>
        ))}
      </Flex>
      <Box
        position="relative"
        h="3px"
        w="100%"
        borderRadius="28px"
        bg="#E7EBF0">
        <Box
          position="absolute"
          left={0}
          top={0}
          h="3px"
          w={`${progressPct}%`}
          bg="#111723"
          borderRadius="28px"
          transition="width 0.3s ease"
        />
      </Box>
    </Box>
  );
}

/** Right-side custom scroll position indicator. */
function ScrollIndicator({
  scrollRef,
}: {
  scrollRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [thumbTop, setThumbTop] = useState(0);
  const [thumbH, setThumbH] = useState(0);
  const trackH = 600;

  const update = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight) {
      setThumbH(0);
      return;
    }
    const ratio = clientHeight / scrollHeight;
    setThumbH(Math.max(40, ratio * trackH));
    setScrollTop(scrollTop, scrollHeight, clientHeight, trackH, setThumbTop);
  }, [scrollRef]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    update();
    return () => el.removeEventListener("scroll", update);
  }, [scrollRef, update]);

  return (
    <Box
      position="relative"
      w="7px"
      h={`${trackH}px`}
      flexShrink={0}
      borderRadius="5px"
      bg="#D2D9E4"
      ml="20px">
      {thumbH > 0 && (
        <Box
          position="absolute"
          left={0}
          top={`${thumbTop}px`}
          w="7px"
          h={`${thumbH}px`}
          bg="#223E58"
          borderRadius="2px"
          transition="top 0.1s linear"
        />
      )}
    </Box>
  );
}

function setScrollTop(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
  trackH: number,
  set: (v: number) => void,
) {
  const maxScroll = scrollHeight - clientHeight;
  const ratio = clientHeight / scrollHeight;
  const thumbH = Math.max(40, ratio * trackH);
  const maxThumbTop = trackH - thumbH;
  set((scrollTop / maxScroll) * maxThumbTop);
}

export const CreateProjectPopupSub = ({
  onClose,
}: CreateProjectPopupSubProps) => {
  const workstations = useWorkstationStore((s) => s.workstations);
  const {
    createNewProject,
    isCreatingProject,
    createProjectDraft,
    saveCreateProjectDraft,
  } = useProjectStore();
  const { fetchPersonnels } = usePersonnelStore();
  const token = useAuthStore((s) => s.token);

  const [currentStep, setCurrentStep] = useState(
    createProjectDraft?.currentStep ?? 0,
  );
  const [projectType, setProjectType] = useState(
    createProjectDraft?.projectType ?? "",
  );
  const [startPoint, setStartPoint] = useState(
    createProjectDraft?.startPoint ?? "",
  );
  const [projectName, setProjectName] = useState(
    createProjectDraft?.projectName ?? "",
  );
  const [description, setDescription] = useState(
    createProjectDraft?.description ?? "",
  );
  const [quantity, setQuantity] = useState(createProjectDraft?.quantity ?? "");
  const [startDate, setStartDate] = useState(
    createProjectDraft?.startDate ?? "",
  );
  const [endDate, setEndDate] = useState(createProjectDraft?.endDate ?? "");
  const [selectedDesign, setSelectedDesign] = useState<Record<string, boolean>>(
    () => createProjectDraft?.selectedDesign ?? {},
  );
  const [selectedProduction, setSelectedProduction] = useState<
    Record<string, boolean>
  >(() => createProjectDraft?.selectedProduction ?? {});
  const [assignedStaff, setAssignedStaff] = useState<Record<string, string>>(
    () => createProjectDraft?.assignedStaff ?? {},
  );
  const [workstationDates, setWorkstationDates] = useState<
    Record<string, { startDate: string; endDate: string }>
  >(() => createProjectDraft?.workstationDates ?? {});
  const [projectTag, setProjectTag] = useState<string>(
    createProjectDraft?.projectTag ?? "",
  );
  const [selectedComponents, setSelectedComponents] = useState<
    ProjectComponentOption[]
  >(() => createProjectDraft?.selectedComponents ?? []);

  const scrollRef = useRef<HTMLDivElement>(null);
  // Prevents auto-save from re-writing the draft after successful creation clears it
  const projectSubmittedRef = useRef(false);

  // Keep draft in sync with component state so any close path preserves progress
  useEffect(() => {
    if (projectSubmittedRef.current) return;
    saveCreateProjectDraft(
      getDraft({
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
      }),
    );
    // saveCreateProjectDraft is a stable Zustand action reference
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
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
  ]);

  const isStep1Valid =
    projectType &&
    startPoint &&
    projectName.trim() &&
    (startPoint === "design" || quantity.trim()) &&
    startDate &&
    endDate &&
    endDate >= startDate;

  const hasDesignSelected = useMemo(
    () => Object.values(selectedDesign).some(Boolean),
    [selectedDesign],
  );
  const hasProductionSelected = useMemo(
    () => Object.values(selectedProduction).some(Boolean),
    [selectedProduction],
  );
  const isStep2Valid = useMemo(() => {
    if (startPoint === "design") return hasDesignSelected;
    if (startPoint === "production") return hasProductionSelected;
    return false;
  }, [startPoint, hasDesignSelected, hasProductionSelected]);

  const designWorkstations = useMemo(
    () =>
      workstations.filter(
        (ws) => ws.category && ws.category.toLowerCase().includes("design"),
      ),
    [workstations],
  );

  const selectedWorkstations = useMemo(() => {
    if (startPoint === "design")
      return designWorkstations
        .filter((ws) => selectedDesign[ws.id])
        .map((ws) => ({ id: ws.id, name: ws.name }));
    if (startPoint === "production")
      return workstations
        .filter((ws) => selectedProduction[ws.id])
        .map((ws) => ({ id: ws.id, name: ws.name }));
    return [];
  }, [
    startPoint,
    selectedDesign,
    selectedProduction,
    designWorkstations,
    workstations,
  ]);

  const workstationDatesValid = useMemo(
    () =>
      selectedWorkstations.every((ws) => {
        const d = workstationDates[ws.id];
        if (!d?.startDate || !d?.endDate) return false;
        return d.endDate >= d.startDate;
      }),
    [selectedWorkstations, workstationDates],
  );

  const designStaffComplete = useMemo(() => {
    if (startPoint !== "design") return true;
    return selectedWorkstations.every((ws) =>
      (assignedStaff[ws.id] ?? "").trim(),
    );
  }, [startPoint, selectedWorkstations, assignedStaff]);

  const isStep3Valid = useMemo(
    () =>
      selectedWorkstations.length > 0 &&
      workstationDatesValid &&
      designStaffComplete,
    [selectedWorkstations, workstationDatesValid, designStaffComplete],
  );

  const isLastStep = currentStep === STEPS.length - 1;

  const isNextDisabled =
    (currentStep === 0 && !isStep1Valid) ||
    (currentStep === 1 && !isStep2Valid) ||
    (currentStep === 2 && !isStep3Valid) ||
    isCreatingProject;

  const saveDraftAndClose = () => {
    saveCreateProjectDraft(
      getDraft({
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
      }),
    );
    onClose();
  };

  const handleNext = () => {
    setCurrentStep((s) => s + 1);
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    if (!isStep1Valid || !isStep2Valid || !isStep3Valid) return;

    const backendType =
      projectType === "internal"
        ? "INTERNAL"
        : projectType === "external"
          ? "CLIENT"
          : undefined;

    let stations:
      | Array<{
          station: string;
          index: number;
          assignedTo?: string[];
          startDate?: string;
          dueDate?: string;
        }>
      | undefined;

    if (startPoint === "design") {
      const ids = designWorkstations
        .filter((ws) => selectedDesign[ws.id])
        .map((ws) => ws.id);
      if (ids.length) {
        stations = ids.map((id, i) => {
          const userId = (assignedStaff[id] ?? "").trim();
          const dates = workstationDates[id];
          return {
            station: id,
            index: i,
            ...(userId ? { assignedTo: [userId] } : {}),
            ...(dates?.startDate ? { startDate: dates.startDate } : {}),
            ...(dates?.endDate ? { dueDate: dates.endDate } : {}),
          };
        });
      }
    } else if (startPoint === "production") {
      const ids = workstations
        .map((ws) => ws.id)
        .filter((id) => selectedProduction[id]);
      if (ids.length) {
        stations = ids.map((id, i) => {
          const userId = (assignedStaff[id] ?? "").trim();
          const dates = workstationDates[id];
          return {
            station: id,
            index: i,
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
          projectTag:
            projectTag === "PROTOTYPE" || projectTag === "MASS_PRODUCTION"
              ? projectTag
              : undefined,
          components: selectedComponents.length
            ? selectedComponents
            : undefined,
          stations,
          startDate: startDate.trim() || undefined,
          deadline: endDate || undefined,
          projectType: backendType,
        },
        token || undefined,
      );

      if (token && stations?.length) {
        const assigns: Promise<unknown>[] = [];
        for (const entry of stations) {
          for (const userId of entry.assignedTo ?? []) {
            if (userId)
              assigns.push(
                assignStaffToStation(entry.station, userId, token).catch(
                  () => {},
                ),
              );
          }
        }
        await Promise.all(assigns);
        await fetchPersonnels(token);
      }

      // Prevent auto-save from restoring draft after the store clears it on success
      projectSubmittedRef.current = true;
      onClose();
    } catch {
      // error captured in store
    }
  };

  return (
    <Portal>
      <Box
        position="fixed"
        inset={0}
        bg="rgba(0,0,0,0.5)"
        zIndex={1000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={0}
        overflowY="auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) saveDraftAndClose();
        }}>
        <Box
          bg="white"
          border="2px solid #B5C0CF"
          borderRadius="22px"
          boxShadow="0px 10px 15px -3px rgba(0,0,0,0.1), 0px 4px 6px -4px rgba(0,0,0,0.1)"
          w="100%"
          maxW="600px"
          maxH="90vh"
          position="relative"
          display="flex"
          flexDirection="column"
          onClick={(e) => e.stopPropagation()}>
          {/* Close button */}
          <Box
            as="button"
            position="absolute"
            top="24px"
            right="24px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            w="34px"
            h="34px"
            borderRadius="6px"
            bg="transparent"
            cursor="pointer"
            _hover={{ bg: "#F3F5F8" }}
            onClick={saveDraftAndClose}
            zIndex={1}>
            <X size={20} color="#102A3C" />
          </Box>

          {/* Tab bar */}
          <Box px="20px" pt="32px" pb="20px" flexShrink={0}>
            <Box w="70%">
              <TabBar currentStep={currentStep} />
            </Box>
          </Box>

          {/* Body: form + scroll indicator */}
          <Flex flex={1} minH={0} px="20px" pb="28px" gap={0} overflow="hidden">
            {/* Left: title + scrollable form + buttons */}
            <Box
              flex={1}
              minW={0}
              display="flex"
              flexDirection="column"
              overflow="hidden">
              {/* Title — hidden on preview step since ProjectPreview renders its own heading */}
              {currentStep !== 3 && (
                <Box mb="28px" flexShrink={0}>
                  <Text
                    fontSize="24px"
                    fontWeight={600}
                    color="#102A3C"
                    letterSpacing="-0.48px"
                    lineHeight="1.2"
                    my="20px"
                    mb="8px">
                    Create New Project
                  </Text>
                  <Text
                    fontSize="16px"
                    fontWeight={400}
                    color="#7890A2"
                    lineHeight="1.45">
                    Enter all details required to create this project.
                  </Text>
                </Box>
              )}

              {/* Scrollable form */}
              <Box
                ref={scrollRef}
                flex={1}
                minH={0}
                overflowY="auto"
                pr="12px"
                css={{
                  "&::-webkit-scrollbar": { display: "none" },
                  scrollbarWidth: "none",
                }}>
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
                  <Box>
                    {startPoint === "design" && (
                      <SelectDesignWorkstation
                        selected={selectedDesign}
                        onSelectedChange={setSelectedDesign}
                      />
                    )}
                    {startPoint === "production" && (
                      <SelectProductionWorkstation
                        selected={selectedProduction}
                        onSelectedChange={setSelectedProduction}
                      />
                    )}
                    {!startPoint && (
                      <Text color="#7890A2" fontSize="15px">
                        Please select a project start point in Step 1.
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
                    staffOptional={startPoint === "production"}
                  />
                )}
                {currentStep === 3 && (
                  <ProjectPreview
                    projectType={projectType}
                    startPoint={startPoint}
                    projectName={projectName}
                    description={description}
                    quantity={quantity}
                    startDate={startDate}
                    endDate={endDate}
                    projectTag={projectTag}
                    selectedComponents={selectedComponents}
                    selectedWorkstations={selectedWorkstations}
                    assignedStaff={assignedStaff}
                    workstationDates={workstationDates}
                  />
                )}
                {/* Bottom padding so content clears the button bar */}
                <Box h="8px" />
              </Box>

              {/* Back / Next buttons */}
              <Flex
                gap="16px"
                justifyContent="flex-end"
                mt="20px"
                flexShrink={0}>
                <button
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "112px",
                    height: "45px",
                    border: "1px solid #8C9BB0",
                    borderRadius: "8px",
                    background: "transparent",
                    cursor: currentStep === 0 ? "not-allowed" : "pointer",
                    opacity: currentStep === 0 ? 0.5 : 1,
                  }}
                  disabled={currentStep === 0}
                  onClick={handleBack}>
                  <span
                    style={{
                      fontSize: "16px",
                      fontWeight: 500,
                      color: "#8C9BB0",
                    }}>
                    Back
                  </span>
                </button>
                <button
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "112px",
                    height: "45px",
                    background: isNextDisabled ? "#8C9BB0" : "#111723",
                    borderRadius: "8px",
                    border: "none",
                    cursor: isNextDisabled
                      ? "not-allowed"
                      : isCreatingProject
                        ? "wait"
                        : "pointer",
                    opacity: isNextDisabled ? 0.6 : 1,
                    transition: "background 0.2s ease, opacity 0.2s ease",
                  }}
                  disabled={isNextDisabled}
                  onClick={isLastStep ? handleSubmit : handleNext}>
                  <span
                    style={{
                      fontSize: "16px",
                      fontWeight: 400,
                      color: "#D6EAF5",
                    }}>
                    {isLastStep
                      ? isCreatingProject
                        ? "Creating…"
                        : "Submit"
                      : "Next"}
                  </span>
                </button>
              </Flex>
            </Box>

            {/* Right: custom scroll indicator */}
            <ScrollIndicator scrollRef={scrollRef} />
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};
