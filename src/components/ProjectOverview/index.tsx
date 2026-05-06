import { Box, Flex, Image, Text, Spinner } from "@chakra-ui/react";
import { BreadCrumb } from "../ui/Breadcrumb";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import calendarIcon from "../../assets/icons/calendar.svg";
import projectStartPointIcon from "../../assets/icons/project-start-point.svg";
import { WorkstationsTimeline } from "./WorkstationsTimeline";
import { TabShell } from "../ui/TabShell";
import { TransferTimelineTabs } from "../ui/GroupTab";
import { EditProjectModal } from "./EditProjectModal";
import { EditProjectQuantityModal } from "./EditProjectQuantityModal";
import { useProjectStore } from "../../store";
import { useRecentItemsStore } from "../../store/recentItemsStore";
// import { useWorkstationStore } from "../../store/workstationStore";
import type { Project } from "../../store/projectStore";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { EditProjectDropdown } from "../NewProjectPopup/EditProjectDropdown";
import type {
  EditProjectQuantitySection,
  EditProjectQuantityValues,
} from "../NewProjectPopup/EditProjectQuantityPopup";
import { fetchProjectById, resumeProject } from "../../api/projects";
import { mapApiProjectToProject } from "../../store/projectStore";
import { useAuthStore } from "../../store/authStore";
import { formatDate } from "../../utils/dateFormat";
import projectsIcon from "../../assets/icons/projects.svg";
import userIcon from "../../assets/icons/user-circle.svg";
import statusIcon from "../../assets/icons/new-status.svg";
import projectType from "../../assets/icons/project-type.svg";
// import { WorkstationsTimeline } from './WorkstationsTimeline';

interface ProjectOverviewProps {
  projectId?: string;
}

export const ProjectOverview = ({ projectId }: ProjectOverviewProps) => {
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.currentUserProfile);
  const { getProjectById, fetchProjects, openSuccessPopup } = useProjectStore();
  // const workstationsFromStore = useWorkstationStore((s) => s.workstations);
  const queryClient = useQueryClient();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(!!projectId);
  const [isResuming, setIsResuming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdminOrManager =
    currentUser?.role === "ADMIN" || currentUser?.role === "MANAGER";
  const isAdmin = currentUser?.role === "ADMIN";

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEditQuantityOpen, setIsEditQuantityOpen] = useState(false);
  const [isUpdatingQuantity, setIsUpdatingQuantity] = useState(false);
  const [workstationSectionTab, setWorkstationSectionTab] =
    useState("workstations");

  useEffect(() => {
    if (!projectId || !token) {
      if (!projectId) {
        setProject(null);
        setIsLoading(false);
      }
      return;
    }
    const cached = getProjectById(projectId);
    if (cached) {
      setProject(cached);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    fetchProjectById(projectId, token)
      .then((res) => {
        if (cancelled) return;
        if (res.project) {
          setProject(mapApiProjectToProject(res.project));
        } else {
          setProject(null);
        }
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Failed to load project",
          );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, token, getProjectById]);

  const displayProject =
    project ?? (projectId ? getProjectById(projectId) : null);
  const canResume = isAdminOrManager && displayProject?.status === "On Hold";

  const handleResume = async () => {
    if (!displayProject?.id || !token) return;
    setIsResuming(true);
    try {
      await resumeProject(displayProject.id, token);
      openSuccessPopup("Project resumed successfully.");
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      fetchProjects(token);
      setProject((prev) =>
        prev ? { ...prev, status: "In Progress" as const } : null,
      );
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to resume project",
      );
    } finally {
      setIsResuming(false);
    }
  };

  const addRecentProject = useRecentItemsStore((s) => s.addRecentProject);
  useEffect(() => {
    if (displayProject?.id && displayProject?.name) {
      addRecentProject(displayProject.id, displayProject.name);
    }
  }, [displayProject?.id, displayProject?.name, addRecentProject]);

  const openEdit = () => {
    if (!displayProject) return;
    setIsEditOpen(true);
  };

  const editQuantitySections: EditProjectQuantitySection[] =
    displayProject?.workstations?.map((ws) => ({
      id: ws.id,
      name: ws.name,
      incomingQuantity: ws.incomingQuantity ?? ws.quantity ?? 0,
    })) ?? [];

  const openEditQuantity = () => {
    if (!displayProject) return;
    setIsEditQuantityOpen(true);
  };

  const handleEditQuantityUpdate = async (
    values: EditProjectQuantityValues[],
  ) => {
    void values;
    // TODO: call API to update project quantities per station when backend supports it
    setIsUpdatingQuantity(true);
    try {
      // Placeholder: close after a short delay; replace with actual API call
      await new Promise((r) => setTimeout(r, 400));
      openSuccessPopup("Quantities updated.");
      setIsEditQuantityOpen(false);
      if (token && displayProject?.id) {
        const res = await fetchProjectById(displayProject.id, token);
        if (res.project) setProject(mapApiProjectToProject(res.project));
      }
    } finally {
      setIsUpdatingQuantity(false);
    }
  };

  if (isLoading && !displayProject) {
    return (
      <Box
        bg="#FFFFFF"
        minH="100vh"
        p={{ base: 4, md: 5 }}
        display="flex"
        alignItems="center"
        justifyContent="center">
        <Spinner size="xl" color="#1447E6" />
      </Box>
    );
  }

  if (error) {
    return (
      <Box bg="#FFFFFF" minH="100vh" p={{ base: 4, md: 5 }}>
        <Text color="red.500" fontSize="22px" fontWeight={500}>
          {error}
        </Text>
      </Box>
    );
  }

  if (!displayProject) {
    return (
      <Box bg="#FFFFFF" minH="100vh" p={{ base: 4, md: 5 }}>
        <Text color="black" fontSize="22px" fontWeight={500}>
          Project not found
        </Text>
      </Box>
    );
  }

  return (
    <Box bg="#F9FAFB" minH="100vh" py={{ base: 4, md: 5 }}>
      <Box m={4}>
        <BreadCrumb
          segments={[
            { label: "Projects", href: "/projects" },
            { label: displayProject.name },
          ]}
        />
      </Box>
      <Flex
        gap={3}
        alignItems="center"
        mb={5}
        flexWrap="wrap"
        px={{ base: 4, md: 7 }}>
        <Box flex={1} minW={0}>
          <Flex alignItems="center" gap={2} flexWrap="wrap">
            <Text color="#102A3C" fontSize="32px" fontWeight={700}>
              {displayProject.name}
            </Text>
            {displayProject.projectTag === "PROTOTYPE" && (
              <Box
                as="span"
                px={2}
                py={0.5}
                borderRadius="12px"
                bg="#EDF4FF"
                color="#084278"
                fontSize="12px"
                fontWeight={600}>
                PT
              </Box>
            )}
            {displayProject.projectTag === "MASS_PRODUCTION" && (
              <Box
                as="span"
                px={2}
                py={0.5}
                borderRadius="12px"
                bg="#EDF4FF"
                color="#347FF4"
                fontSize="12px"
                fontWeight={600}>
                MP
              </Box>
            )}
          </Flex>
          {displayProject.idTag && (
            <Text fontSize="sm" fontWeight={500} color="#4A5565" mt={0.5}>
              {displayProject.idTag}
            </Text>
          )}
        </Box>

        <Flex gap={2} flexWrap="wrap">
          {isAdmin && (
            <EditProjectDropdown
              onEditDetails={openEdit}
              onEditQuantity={openEditQuantity}
            />
          )}
          {canResume && (
            <Meta4ERPButton
              onClick={handleResume}
              width="auto"
              bg="#5CB882"
              _hover={{ bg: "#4AA872" }}
              loading={isResuming}>
              Resume Project
            </Meta4ERPButton>
          )}
        </Flex>
      </Flex>

      <Box
        bg="white"
        mt={5}
        border="1px solid #E5E5E5"
        borderRadius="2px"
        px={7}
        py={12}
        color="#4A5565">
        <Flex
          gap={8}
          alignItems="flex-start"
          flexDirection={{ base: "column", md: "row" }}>
          {/* Left column */}
          <Box
            flex={1}
            display="grid"
            gridTemplateColumns="auto 1fr"
            rowGap={5}
            columnGap="56px"
            alignItems="center">
            <Flex gap={2} alignItems="center">
              <Image src={projectStartPointIcon} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                Project Start Point
              </Text>
            </Flex>
            <Text fontSize="16px" color="#4A5565">
              {displayProject.designWorkflowMode !== undefined ||
              displayProject.designStarted
                ? "Design"
                : "Production"}
            </Text>

            <Flex gap={2} alignItems="center">
              <Image src={projectsIcon} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                Quantity Ordered
              </Text>
            </Flex>
            <Text fontSize="16px" color="#4A5565">
              {displayProject.quantity
                ? `${displayProject.quantity} units`
                : "—"}
            </Text>

            <Flex gap={2} alignItems="center">
              <Image src={calendarIcon} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                Start Date
              </Text>
            </Flex>
            <Text fontSize="16px" color="#4A5565">
              {displayProject.dateStarted
                ? formatDate(displayProject.dateStarted)
                : "—"}
            </Text>

            <Flex gap={2} alignItems="center">
              <Image src={calendarIcon} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                End Date
              </Text>
            </Flex>
            <Text fontSize="16px" color="#4A5565">
              {displayProject.deadline || "—"}
            </Text>
          </Box>

          {/* Right column */}
          <Box
            flex={1}
            display="grid"
            gridTemplateColumns="auto 1fr"
            rowGap={5}
            columnGap="56px"
            alignItems="center">
            <Flex gap={2} alignItems="center">
              <Image src={userIcon} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                Created By
              </Text>
            </Flex>
            <Text fontSize="16px" color="#4A5565">
              {displayProject.createdBy || "—"}
            </Text>

            <Flex gap={2} alignItems="center">
              <Image src={projectType} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                Project Type
              </Text>
            </Flex>
            <Text fontSize="16px" color="#4A5565">
              {displayProject.projectType === "CLIENT"
                ? "External"
                : displayProject.projectType === "INTERNAL"
                  ? "Internal"
                  : "—"}
            </Text>

            <Flex gap={2} alignItems="center">
              <Image src={projectsIcon} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                Project Component
              </Text>
            </Flex>
            <Text fontSize="16px" color="#4A5565">
              {(displayProject.components?.length ?? 0) > 0
                ? displayProject.components!.join(", ")
                : "—"}
            </Text>

            <Flex gap={2} alignItems="center">
              <Image src={statusIcon} alt="" boxSize="21px" />
              <Text fontSize="16px" fontWeight={500} color="#223E58">
                Status
              </Text>
            </Flex>
            <Box>
              {(() => {
                const s = displayProject.status;
                const statusMap: Record<
                  string,
                  { dot: string; bg: string; textColor: string }
                > = {
                  "Not Started": {
                    dot: "#7890A2",
                    bg: "#E8EEF2",
                    textColor: "#3E5A6B",
                  },
                  "In Progress": {
                    dot: "#3B82F6",
                    bg: "#EBF5FF",
                    textColor: "#1D4ED8",
                  },
                  "Production done": {
                    dot: "#8B5CF6",
                    bg: "#F0EEFF",
                    textColor: "#5B21B6",
                  },
                  Completed: {
                    dot: "#22C55E",
                    bg: "#E6F9EE",
                    textColor: "#15803D",
                  },
                  Delivered: {
                    dot: "#F59E0B",
                    bg: "#FEF3E2",
                    textColor: "#B45309",
                  },
                  "On Hold": {
                    dot: "#EF4444",
                    bg: "#FEE2E2",
                    textColor: "#B91C1C",
                  },
                  Archived: {
                    dot: "#94A3B8",
                    bg: "#F1F5F9",
                    textColor: "#64748B",
                  },
                };
                const badge = s ? statusMap[s] : undefined;
                if (!badge)
                  return (
                    <Text fontSize="16px" color="#4A5565">
                      {s || "—"}
                    </Text>
                  );
                return (
                  <Flex
                    display="inline-flex"
                    alignItems="center"
                    gap="10px"
                    px="9px"
                    py="2px"
                    borderRadius="8px"
                    bg={badge.bg}>
                    <Box
                      w="8px"
                      h="8px"
                      borderRadius="50%"
                      bg={badge.dot}
                      flexShrink={0}
                    />
                    <Text
                      fontSize="16px"
                      fontWeight={400}
                      color={badge.textColor}
                      letterSpacing="-0.5px">
                      {s}
                    </Text>
                  </Flex>
                );
              })()}
            </Box>
          </Box>
        </Flex>
      </Box>

      <Box mt={0}>
        <Box borderY="1px solid #E4E7EC" px={5} py={12} bg="#F3F5F8">
          <Text color="#102A3C" fontSize="22px" fontWeight={600}>
            Project Description
          </Text>
          <Text color="#5E7490" mt={3}>
            {displayProject.description || "No description provided."}
          </Text>
        </Box>

        <Flex gap={5} px={5} my={10}>
          <Meta4ERPButton
            px={12}
            py={5}
            borderRadius={"2px"}
            bg={workstationSectionTab === "workstations" ? "#BCDAF5" : "white"}
            border={
              workstationSectionTab === "workstations"
                ? "1px solid #0C5696"
                : "1px solid #8C9BB0"
            }
            color={
              workstationSectionTab === "workstations" ? "#102A3C" : "#8C9BB0"
            }
            fontWeight={500}
            mt={4}
            onClick={() => setWorkstationSectionTab("workstations")}>
            Activity Log
          </Meta4ERPButton>
          <Meta4ERPButton
            px={12}
            py={5}
            fontWeight={500}
            borderRadius={"2px"}
            bg={workstationSectionTab === "workstations" ? "white" : "#BCDAF5"}
            border={
              workstationSectionTab === "workstations"
                ? "1px solid #8C9BB0 "
                : "1px solid #0C5696"
            }
            color={
              workstationSectionTab === "workstations" ? "#8C9BB0" : "#102A3C"
            }
            mt={4}
            onClick={() => setWorkstationSectionTab("workstations-timeline")}>
            Production Timeline
          </Meta4ERPButton>
        </Flex>
      </Box>

      {workstationSectionTab === "workstations" && (
        <TabShell px={7}>
          <TransferTimelineTabs
            projectId={projectId ?? ""}
            project={displayProject}
          />
        </TabShell>
      )}

      {workstationSectionTab === "workstations-timeline" && (
        <Box px={7}>
          <WorkstationsTimeline
            projectId={projectId ?? ""}
            project={displayProject}
          />
        </Box>
      )}

      <EditProjectModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        project={displayProject}
        token={token ?? undefined}
        onAfterSave={async () => {
          openSuccessPopup("Project updated successfully.");
          queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
          queryClient.invalidateQueries({ queryKey: ["projects-all"] });
          if (projectId && token) {
            const res = await fetchProjectById(projectId, token);
            if (res.project) setProject(mapApiProjectToProject(res.project));
          }
        }}
      />

      <EditProjectQuantityModal
        isOpen={isEditQuantityOpen}
        onClose={() => setIsEditQuantityOpen(false)}
        sections={editQuantitySections}
        onUpdate={handleEditQuantityUpdate}
        isUpdating={isUpdatingQuantity}
      />
    </Box>
  );
};
