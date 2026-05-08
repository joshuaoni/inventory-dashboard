import { useState, useEffect, useMemo } from "react";
import { Box, Flex, Text, Textarea, Input, Portal } from "@chakra-ui/react";
import { X } from "lucide-react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { useAuthStore } from "../../store/authStore";
import { useProjectStore } from "../../store";
import { useWorkstationStore } from "../../store/workstationStore";
import { useQueryClient } from "@tanstack/react-query";
import type { Project } from "../../store/projectStore";
import type { ProjectComponentOption, UpdateProjectRequest } from "../../api/projects";
import {
  COMPONENT_OPTIONS,
  PROJECT_TAG_OPTIONS,
} from "../NewProjectPopup/ProjectDetailsForm";

const PROJECT_TYPE_OPTIONS = [
  { label: "Internal", value: "INTERNAL" },
  { label: "External", value: "CLIENT" },
];

interface EditProjectModalProps {
  project: Project;
  onClose: () => void;
  onAfterSave?: () => void | Promise<void>;
}

export function EditProjectModal({
  project,
  onClose,
  onAfterSave,
}: EditProjectModalProps) {
  const token = useAuthStore((s) => s.token);
  const { updateProject, fetchProjects, openSuccessPopup } = useProjectStore();
  const { workstations: allWorkstations, fetchWorkstations } =
    useWorkstationStore();
  const queryClient = useQueryClient();

  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [projectType, setProjectType] = useState<"INTERNAL" | "CLIENT">(
    project.projectType ?? "INTERNAL",
  );
  const [projectTag, setProjectTag] = useState(project.projectTag ?? "");
  const [components, setComponents] = useState<ProjectComponentOption[]>(
    (project.components ?? []) as ProjectComponentOption[],
  );
  const [quantity, setQuantity] = useState(
    String(project.quantityOrdered ?? project.quantity ?? ""),
  );
  const [startDate, setStartDate] = useState(
    project.rawStartDate?.slice(0, 10) ?? "",
  );
  const [deadline, setDeadline] = useState(
    project.rawDeadline?.slice(0, 10) ?? "",
  );
  const [clientName, setClientName] = useState(project.clientName ?? "");
  // Full set of selected workstation IDs — starts from the project's current workstations
  const [selectedWsIds, setSelectedWsIds] = useState<string[]>(
    () => (project.workstations ?? []).map((ws) => ws.id),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);

  useEffect(() => {
    if (token && allWorkstations.length === 0) {
      void fetchWorkstations(token);
    }
  }, [token, allWorkstations.length, fetchWorkstations]);

  // Original IDs — used to detect changes in the save payload
  const origWsIds = useMemo(
    () => new Set((project.workstations ?? []).map((ws) => ws.id)),
    [project.workstations],
  );

  // All design workstations from the system (shown in the dropdown list)
  const allDesignWorkstations = useMemo(
    () =>
      allWorkstations.filter((ws) =>
        ws.category?.toLowerCase().includes("design"),
      ),
    [allWorkstations],
  );

  // Resolved selected workstation objects for the chip row display
  const selectedWorkstations = useMemo(
    () =>
      selectedWsIds.flatMap((id) => {
        const existing = (project.workstations ?? []).find((ws) => ws.id === id);
        if (existing) return [existing];
        const fromStore = allWorkstations.find((ws) => ws.id === id);
        return fromStore
          ? [{ id: fromStore.id, name: fromStore.name, quantity: 0 }]
          : [];
      }),
    [selectedWsIds, project.workstations, allWorkstations],
  );

  // Only design-only projects support workstation editing via this modal
  const isDesignOnlyProject = useMemo(() => {
    if (!project.workstations?.length) return true;
    return project.workstations.every(
      (ws) =>
        allWorkstations.some(
          (w) =>
            w.id === ws.id &&
            (w.category?.toLowerCase().includes("design") ||
              w.name?.trim().toLowerCase() === "fulfillment"),
        ) || ws.name?.trim().toLowerCase() === "fulfillment",
    );
  }, [project.workstations, allWorkstations]);

  const handleSave = async () => {
    if (!name.trim() || !token) return;
    setIsSaving(true);
    try {
      const patch: UpdateProjectRequest = {
        projectName: name.trim(),
        description: description.trim() || undefined,
        projectType,
        ...(projectTag === "PROTOTYPE" || projectTag === "MASS_PRODUCTION"
          ? { projectTag }
          : {}),
        components,
        // Explicitly preserve productionRequired to prevent backend side-effects
        productionRequired: project.productionRequired === true,
        ...(quantity.trim() && !isNaN(Number(quantity))
          ? { quantity: Number(quantity) }
          : {}),
        ...(startDate ? { startDate } : {}),
        ...(deadline ? { deadline } : {}),
        ...(projectType === "CLIENT" && clientName.trim()
          ? { clientName: clientName.trim() }
          : {}),
      };

      const wsChanged =
        selectedWsIds.length !== origWsIds.size ||
        selectedWsIds.some((id) => !origWsIds.has(id));
      if (wsChanged) {
        patch.stations = selectedWsIds.map((id, i) => {
          const existing = (project.workstations ?? []).find(
            (ws) => ws.id === id,
          );
          return {
            station: id,
            index: i,
            ...(existing?.assignedToIds?.length
              ? { assignedTo: existing.assignedToIds }
              : {}),
          };
        });
      }

      await updateProject(project.id, patch, token);
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
      openSuccessPopup("Project updated successfully.");
      await onAfterSave?.();
      onClose();
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to update project",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Portal>
      <Box
        position="fixed"
        inset={0}
        bg="rgba(0,0,0,0.4)"
        zIndex={1500}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius="16px"
          border="1px solid #D1D5DC"
          w="100%"
          maxW={{ base: "calc(100vw - 32px)", sm: "520px" }}
          maxH="90vh"
          display="flex"
          flexDirection="column"
          my="auto"
          onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <Box px="2.1rem" pt="30px" pb={4} flexShrink={0}>
            <Flex justifyContent="space-between" alignItems="flex-start">
              <Box pt={5}>
                <Text
                  fontSize="24px"
                  fontWeight={600}
                  color="#102A3C"
                  letterSpacing="-0.02em"
                  lineHeight="1.2">
                  Edit Project Details
                </Text>
                <Text fontSize="16px" color="#7890A2" mt="6px">
                  Update key information about this project.
                </Text>
              </Box>
              <Box
                as="button"
                onClick={onClose}
                cursor="pointer"
                display="flex"
                alignItems="center"
                justifyContent="center"
                w="34px"
                h="34px"
                borderRadius="50%"
                bg="#111723"
                flexShrink={0}
                mt={1}
                _hover={{ bg: "#1E2A3B" }}>
                <X size={16} color="white" />
              </Box>
            </Flex>
          </Box>

          {/* Scrollable body */}
          <Box flex={1} overflowY="auto" px="35px" pt={2} pb={4}>
            <Flex direction="column" gap={6}>
              {/* Project Name */}
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Project Name
                </Text>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Edit Existing Name"
                  bg="#F3F5F8"
                  border="1px solid #B5C0CF"
                  borderRadius="10px"
                  h="48px"
                  px="11px"
                  fontSize="16px"
                  color="#102A3C"
                  _placeholder={{ color: "#7890A2" }}
                />
              </Box>

              {/* Description */}
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Description
                </Text>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter description of project here..."
                  bg="#F3F5F8"
                  border="1px solid #D1D5DC"
                  borderRadius="10px"
                  h="136px"
                  px="11px"
                  pt="17px"
                  fontSize="16px"
                  color="#102A3C"
                  _placeholder={{ color: "#7890A2" }}
                  resize="none"
                />
              </Box>

              {/* Project Type */}
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Project Type
                </Text>
                <Meta4ERPSelect
                  options={PROJECT_TYPE_OPTIONS}
                  value={projectType}
                  onChange={(v) =>
                    setProjectType((v || "INTERNAL") as "INTERNAL" | "CLIENT")
                  }
                  placeholder="Select Project Type"
                  bg="#F3F5F8"
                  border="1px solid #B5C0CF"
                  size="lg"
                />
              </Box>

              {/* Client Name — only for external projects */}
              {projectType === "CLIENT" && (
                <Box>
                  <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                    Client Name
                  </Text>
                  <Input
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Enter client name"
                    bg="#F3F5F8"
                    border="1px solid #B5C0CF"
                    borderRadius="10px"
                    h="48px"
                    px="11px"
                    fontSize="16px"
                    color="#102A3C"
                    _placeholder={{ color: "#7890A2" }}
                  />
                </Box>
              )}

              {/* Project Tag */}
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Project Tag
                </Text>
                <Meta4ERPSelect
                  options={PROJECT_TAG_OPTIONS}
                  value={projectTag}
                  onChange={(v) =>
                    setProjectTag(typeof v === "string" ? v : (v?.[0] ?? ""))
                  }
                  placeholder="Select Project Tag"
                  bg="#F3F5F8"
                  border="1px solid #B5C0CF"
                  size="lg"
                />
              </Box>

              {/* Project Component */}
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Project Component
                </Text>
                <Meta4ERPSelect
                  options={COMPONENT_OPTIONS}
                  value={components}
                  onChange={(v) =>
                    setComponents(
                      (Array.isArray(v)
                        ? v
                        : v
                          ? [v]
                          : []) as ProjectComponentOption[],
                    )
                  }
                  multiple
                  placeholder="Select Project Component"
                  bg="#F3F5F8"
                  border="1px solid #B5C0CF"
                  size="lg"
                />
              </Box>

              {/* Quantity */}
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Quantity
                </Text>
                <Input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  bg="#F3F5F8"
                  border="1px solid #B5C0CF"
                  borderRadius="10px"
                  h="48px"
                  px="11px"
                  fontSize="16px"
                  color="#102A3C"
                  _placeholder={{ color: "#7890A2" }}
                  min={0}
                />
              </Box>

              {/* Start Date & Deadline in a row */}
              <Flex gap={4}>
                <Box flex={1}>
                  <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                    Start Date
                  </Text>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    bg="#F3F5F8"
                    border="1px solid #B5C0CF"
                    borderRadius="10px"
                    h="48px"
                    px="11px"
                    fontSize="16px"
                    color={startDate ? "#102A3C" : "#7890A2"}
                  />
                </Box>
                <Box flex={1}>
                  <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                    Deadline
                  </Text>
                  <Input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    bg="#F3F5F8"
                    border="1px solid #B5C0CF"
                    borderRadius="10px"
                    h="48px"
                    px="11px"
                    fontSize="16px"
                    color={deadline ? "#102A3C" : "#7890A2"}
                  />
                </Box>
              </Flex>

              {/* Edit Workstation */}
              <Box position="relative">
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Edit Workstation
                </Text>

                {/* Chip row — clickable trigger for design-only projects */}
                <Flex
                  bg="white"
                  border="1px solid #B5C0CF"
                  borderRadius="12px"
                  px="12px"
                  py="13px"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={2}
                  cursor={isDesignOnlyProject ? "pointer" : "default"}
                  userSelect="none"
                  onClick={
                    isDesignOnlyProject
                      ? () => setWsDropdownOpen((o) => !o)
                      : undefined
                  }>
                  <Flex gap={2} alignItems="center" flex={1} overflow="hidden">
                    {selectedWorkstations.length === 0 ? (
                      <Text fontSize="16px" color="#7890A2">
                        No workstations assigned
                      </Text>
                    ) : (
                      <>
                        {selectedWorkstations.slice(0, 3).map((ws) => (
                          <Box
                            key={ws.id}
                            bg="#EDF0F4"
                            border="1px solid #E7EBF0"
                            borderRadius="8px"
                            h="35px"
                            px="12px"
                            display="flex"
                            alignItems="center"
                            flexShrink={0}>
                            <Text
                              fontSize="14px"
                              color="#8C9BB0"
                              whiteSpace="nowrap">
                              {ws.name.length > 10
                                ? `${ws.name.slice(0, 10)}…`
                                : ws.name}
                            </Text>
                          </Box>
                        ))}
                        {selectedWorkstations.length > 3 && (
                          <Box
                            bg="#EDF0F4"
                            border="1px solid #E7EBF0"
                            borderRadius="7px"
                            h="35px"
                            px="8px"
                            display="flex"
                            alignItems="center"
                            flexShrink={0}>
                            <Text fontSize="14px" color="#223E58">
                              +{selectedWorkstations.length - 3}
                            </Text>
                          </Box>
                        )}
                      </>
                    )}
                  </Flex>
                  <Box
                    flexShrink={0}
                    style={{
                      transform: wsDropdownOpen ? "rotate(180deg)" : "none",
                      transition: "transform 0.15s",
                    }}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path
                        d="M5 7.5L10 12.5L15 7.5"
                        stroke="#7890A2"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Box>
                </Flex>

                {/* Inline dropdown list */}
                {isDesignOnlyProject && wsDropdownOpen && (
                  <Box
                    bg="white"
                    border="1px solid #D1D5DC"
                    borderRadius="10px"
                    mt={1}
                    maxH="200px"
                    overflowY="auto"
                    boxShadow="0px 4px 12px rgba(0,0,0,0.08)"
                    zIndex={10}
                    position="relative">
                    {allDesignWorkstations.length === 0 && (
                      <Box px={3} py={3}>
                        <Text fontSize="14px" color="#7890A2">
                          No design workstations available.
                        </Text>
                      </Box>
                    )}
                    {allDesignWorkstations.map((ws) => {
                      const isChecked = selectedWsIds.includes(ws.id);
                      return (
                        <Flex
                          key={ws.id}
                          px={3}
                          py="10px"
                          alignItems="center"
                          gap={2}
                          cursor="pointer"
                          _hover={{ bg: "#F3F5F8" }}
                          onClick={() =>
                            setSelectedWsIds((prev) =>
                              prev.includes(ws.id)
                                ? prev.filter((id) => id !== ws.id)
                                : [...prev, ws.id],
                            )
                          }>
                          <Box
                            w="16px"
                            h="16px"
                            borderRadius="3px"
                            border="1.5px solid"
                            borderColor={isChecked ? "#111723" : "#D1D5DC"}
                            bg={isChecked ? "#111723" : "white"}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            flexShrink={0}>
                            {isChecked && (
                              <Text
                                color="white"
                                fontSize="10px"
                                lineHeight="1"
                                fontWeight={700}>
                                ✓
                              </Text>
                            )}
                          </Box>
                          <Text fontSize="14px" color="#102A3C">
                            {ws.name}
                          </Text>
                        </Flex>
                      );
                    })}
                  </Box>
                )}
              </Box>
            </Flex>
          </Box>

          {/* Footer */}
          <Box px="35px" py={5} flexShrink={0}>
            <Flex gap={3} h="45px">
              <Box
                as="button"
                flex={1}
                border="1px solid #8C9BB0"
                borderRadius="9px"
                bg="transparent"
                color="#102A3C"
                fontSize="16px"
                fontWeight={500}
                cursor="pointer"
                onClick={onClose}
                _hover={{ bg: "#F8F8F8" }}>
                Cancel
              </Box>
              <Box
                as="button"
                flex={1}
                bg="#111723"
                color="#D6EAF5"
                borderRadius="8px"
                fontSize="16px"
                fontWeight={500}
                cursor={isSaving ? "not-allowed" : "pointer"}
                opacity={isSaving ? 0.7 : 1}
                onClick={isSaving ? undefined : handleSave}
                _hover={{ bg: isSaving ? "#111723" : "#1E2A3B" }}>
                {isSaving ? "Saving…" : "Save Updates"}
              </Box>
            </Flex>
          </Box>
        </Box>
      </Box>
    </Portal>
  );
}
