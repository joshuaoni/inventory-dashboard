import { Box, Flex, Grid, Image, Text, Spinner } from '@chakra-ui/react';
import { BreadCrumb } from '../ui/Breadcrumb';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import reportIcon from '../../assets/icons/report.svg';
import calendarIcon from '../../assets/icons/calendar.svg';
import projectsIcon from '../../assets/icons/projects.svg';
import { WorkstationsTimeline } from './WorkstationsTimeline';
import { TabShell } from '../ui/TabShell';
import { TransferTimelineTabs } from '../ui/GroupTab';
import { EditProjectModal } from './EditProjectModal';
import { EditProjectQuantityModal } from './EditProjectQuantityModal';
import { useProjectStore } from '../../store';
import { useRecentItemsStore } from '../../store/recentItemsStore';
import { useWorkstationStore } from '../../store/workstationStore';
import type { Project } from '../../store/projectStore';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { EditProjectDropdown } from '../NewProjectPopup/EditProjectDropdown';
import type {
  EditProjectQuantitySection,
  EditProjectQuantityValues,
} from '../NewProjectPopup/EditProjectQuantityPopup';
import { fetchProjectById, resumeProject } from '../../api/projects';
import { mapApiProjectToProject } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils/dateFormat';
import { Meta4ERPTabs } from '../ui/Meta4ERPTabs';
// import { WorkstationsTimeline } from './WorkstationsTimeline';

interface ProjectOverviewProps {
  projectId?: string;
}

export const ProjectOverview = ({ projectId }: ProjectOverviewProps) => {
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.currentUserProfile);
  const { getProjectById, fetchProjects, openSuccessPopup } = useProjectStore();
  const workstationsFromStore = useWorkstationStore((s) => s.workstations);
  const queryClient = useQueryClient();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(!!projectId);
  const [isResuming, setIsResuming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdminOrManager =
    currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';
  const isAdmin = currentUser?.role === 'ADMIN';

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isEditQuantityOpen, setIsEditQuantityOpen] = useState(false);
  const [isUpdatingQuantity, setIsUpdatingQuantity] = useState(false);
  const [workstationSectionTab, setWorkstationSectionTab] =
    useState('workstations');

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
            err instanceof Error ? err.message : 'Failed to load project'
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
  const canResume = isAdminOrManager && displayProject?.status === 'On Hold';

  const handleResume = async () => {
    if (!displayProject?.id || !token) return;
    setIsResuming(true);
    try {
      await resumeProject(displayProject.id, token);
      openSuccessPopup('Project resumed successfully.');
      queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
      queryClient.invalidateQueries({ queryKey: ['projects-all'] });
      fetchProjects(token);
      setProject((prev) =>
        prev ? { ...prev, status: 'In Progress' as const } : null
      );
    } catch (err) {
      openSuccessPopup(
        'Error',
        err instanceof Error ? err.message : 'Failed to resume project'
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
    values: EditProjectQuantityValues[]
  ) => {
    void values;
    // TODO: call API to update project quantities per station when backend supports it
    setIsUpdatingQuantity(true);
    try {
      // Placeholder: close after a short delay; replace with actual API call
      await new Promise((r) => setTimeout(r, 400));
      openSuccessPopup('Quantities updated.');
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
        justifyContent="center"
      >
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
    <Box bg="#FFFFFF" minH="100vh" p={{ base: 4, md: 5 }}>
      <BreadCrumb
        segments={[
          { label: "Projects", href: "/projects" },
          { label: displayProject.name },
        ]}
      />
      <Flex gap={3} alignItems="center" mb={5} flexWrap="wrap">
        <Box flex={1} minW={0}>
          <Flex alignItems="center" gap={2} flexWrap="wrap">
            <Text color="black" fontSize="22px" fontWeight={500}>
              {displayProject.name}
            </Text>
            {displayProject.projectTag === 'PROTOTYPE' && (
              <Box
                as="span"
                px={2}
                py={0.5}
                borderRadius="6px"
                bg="#E0F2F1"
                color="#0D9488"
                fontSize="xs"
                fontWeight={600}
                lineHeight="1.25"
              >
                PT
              </Box>
            )}
            {displayProject.projectTag === 'MASS_PRODUCTION' && (
              <Box
                as="span"
                px={2}
                py={0.5}
                borderRadius="6px"
                bg="#DBEAFE"
                color="#1D4ED8"
                fontSize="xs"
                fontWeight={600}
                lineHeight="1.25"
              >
                MP
              </Box>
            )}
          </Flex>
          {displayProject.idTag && (
            <Text fontSize="sm" color="#4A5565" mt={0.5}>
              {displayProject.idTag}
            </Text>
          )}
          {displayProject.description && (
            <Text fontSize="sm" color="#4A5565" mt={1} whiteSpace="pre-wrap">
              {displayProject.description}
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
              _hover={{ bg: '#4AA872' }}
              loading={isResuming}
            >
              Resume Project
            </Meta4ERPButton>
          )}
        </Flex>
      </Flex>

      <Box
        mt={5}
        border="1px solid #E5E5E5"
        borderRadius="2px"
        p={5}
        color="#4A5565"
      >
        <Text fontSize="16px" fontWeight={600} color="#111723" mb={4}>
          Project details
        </Text>
        <Grid
          templateColumns={{ base: '1fr', sm: 'repeat(3, minmax(0, 1fr))' }}
          gapX={{ base: 0, sm: 8 }}
          gapY={4}
        >
          <Flex alignItems="center" gap={3} minW={0}>
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={projectsIcon} alt="name" />
              <Text>Name:</Text>
            </Flex>
            <Text flex={1} minW={0} lineClamp={1}>
              {displayProject.name || '—'}
            </Text>
          </Flex>

          <Flex alignItems="center" gap={3} minW={0}>
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={reportIcon} alt="project type" />
              <Text>Project type:</Text>
            </Flex>
            <Text flex={1} minW={0} lineClamp={1}>
              {displayProject.projectType === 'CLIENT'
                ? 'Client'
                : displayProject.projectType === 'INTERNAL'
                  ? 'Internal'
                  : '—'}
            </Text>
          </Flex>

          {(() => {
            const hasDesignStation = (displayProject.workstations ?? []).some(
              (ws) =>
                workstationsFromStore.some(
                  (w) =>
                    w.id === ws.id &&
                    w.category?.toLowerCase().includes('design')
                )
            );
            const startPoint = hasDesignStation
              ? 'Design'
              : displayProject.workstations?.length
                ? 'Production'
                : '—';
            return (
              <Flex alignItems="center" gap={3} minW={0}>
                <Flex gap={2} alignItems="center" flexShrink={0}>
                  <Image src={reportIcon} alt="start point" />
                  <Text>Start point:</Text>
                </Flex>
                <Text flex={1} minW={0} lineClamp={1}>
                  {startPoint}
                </Text>
              </Flex>
            );
          })()}

          <Flex alignItems="center" gap={3} minW={0}>
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={reportIcon} alt="status" />
              <Text>Status:</Text>
            </Flex>
            <Text flex={1} minW={0} lineClamp={1}>
              {displayProject.status}
            </Text>
          </Flex>

          <Flex alignItems="center" gap={3} minW={0}>
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={projectsIcon} alt="quantity" />
              <Text>Quantity:</Text>
            </Flex>
            <Text flex={1} minW={0} lineClamp={1}>
              {displayProject.quantity} units
            </Text>
          </Flex>

          <Flex alignItems="center" gap={3} minW={0}>
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={calendarIcon} alt="start date" />
              <Text>Start Date:</Text>
            </Flex>
            <Text flex={1} minW={0} lineClamp={1}>
              {displayProject.rawStartDate
                ? formatDate(displayProject.rawStartDate)
                : displayProject.dateStarted
                  ? formatDate(displayProject.dateStarted)
                  : displayProject.createdDate || '—'}
            </Text>
          </Flex>

          <Flex alignItems="center" gap={3} minW={0}>
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={calendarIcon} alt="due date" />
              <Text>Due Date:</Text>
            </Flex>
            <Text flex={1} minW={0} lineClamp={1}>
              {displayProject.deadline || '—'}
            </Text>
          </Flex>

          <Flex alignItems="center" gap={3} minW={0}>
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={reportIcon} alt="project tag" />
              <Text>Project Tag:</Text>
            </Flex>
            <Text flex={1} minW={0} lineClamp={1}>
              {displayProject.projectTag === 'PROTOTYPE'
                ? 'Prototype'
                : displayProject.projectTag === 'MASS_PRODUCTION'
                  ? 'Mass production'
                  : '—'}
            </Text>
          </Flex>

          {(() => {
            const stationIdToLead = new Map<string, string>();
            workstationsFromStore.forEach((w) => {
              if (w.teamLeadName?.trim())
                stationIdToLead.set(w.id, w.teamLeadName.trim());
            });
            (displayProject.workstations ?? []).forEach((ws) => {
              if (ws.teamLeadName?.trim())
                stationIdToLead.set(ws.id, ws.teamLeadName!.trim());
            });
            const teamLeadNames = [...new Set(stationIdToLead.values())];
            return (
              <Flex alignItems="center" gap={3} minW={0}>
                <Flex gap={2} alignItems="center" flexShrink={0}>
                  <Image src={reportIcon} alt="team lead" />
                  <Text>Team lead:</Text>
                </Flex>
                <Text flex={1} minW={0} lineClamp={1}>
                  {teamLeadNames.length > 0 ? teamLeadNames.join(', ') : '—'}
                </Text>
              </Flex>
            );
          })()}

          {(() => {
            const assignedNames = [
              ...new Set(
                (displayProject.workstations ?? []).flatMap(
                  (ws) => ws.assignedTo ?? []
                )
              ),
            ];
            return (
              <Flex alignItems="center" gap={3} minW={0}>
                <Flex gap={2} alignItems="center" flexShrink={0}>
                  <Image src={reportIcon} alt="assigned staff" />
                  <Text>Assigned staff:</Text>
                </Flex>
                <Text flex={1} minW={0} lineClamp={1}>
                  {assignedNames.length > 0 ? assignedNames.join(', ') : '—'}
                </Text>
              </Flex>
            );
          })()}

          <Flex
            alignItems="center"
            gap={3}
            minW={0}
            gridColumn={{ base: '1', sm: 'span 3' }}
          >
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={projectsIcon} alt="components" />
              <Text>Project Components:</Text>
            </Flex>
            <Flex flex={1} minW={0} alignItems="center" gap={2} flexWrap="wrap">
              {(displayProject.components?.length ?? 0) > 0 ? (
                displayProject.components!.map((comp) => (
                  <Box
                    key={comp}
                    as="span"
                    px={2}
                    py={0.5}
                    borderRadius="6px"
                    bg="#E0F2F1"
                    color="#0D9488"
                    fontSize="sm"
                    fontWeight={500}
                  >
                    {comp}
                  </Box>
                ))
              ) : (
                <Text>—</Text>
              )}
            </Flex>
          </Flex>

          {(() => {
            const stationIdToLead = new Map<string, string>();
            workstationsFromStore.forEach((w) => {
              if (w.teamLeadName?.trim())
                stationIdToLead.set(w.id, w.teamLeadName.trim());
            });
            (displayProject.workstations ?? []).forEach((ws) => {
              if (ws.teamLeadName?.trim())
                stationIdToLead.set(ws.id, ws.teamLeadName!.trim());
            });
            const teamLeadNames = [...new Set(stationIdToLead.values())];
            return (
              <Flex
                alignItems="center"
                gap={3}
                minW={0}
                gridColumn={{ base: '1', sm: 'span 3' }}
              >
                <Flex gap={2} alignItems="center" flexShrink={0}>
                  <Image src={reportIcon} alt="team lead" />
                  <Text>Team lead:</Text>
                </Flex>
                <Text flex={1} minW={0} lineClamp={1}>
                  {teamLeadNames.length > 0 ? teamLeadNames.join(', ') : '—'}
                </Text>
              </Flex>
            );
          })()}

          {(() => {
            const assignedNames = [
              ...new Set(
                (displayProject.workstations ?? []).flatMap(
                  (ws) => ws.assignedTo ?? []
                )
              ),
            ];
            return (
              <Flex
                alignItems="center"
                gap={3}
                minW={0}
                gridColumn={{ base: '1', sm: 'span 3' }}
              >
                <Flex gap={2} alignItems="center" flexShrink={0}>
                  <Image src={reportIcon} alt="assigned staff" />
                  <Text>Assigned staff:</Text>
                </Flex>
                <Text flex={1} minW={0} lineClamp={1}>
                  {assignedNames.length > 0 ? assignedNames.join(', ') : '—'}
                </Text>
              </Flex>
            );
          })()}
        </Grid>
      </Box>

      <Box mt={10}>
        <Meta4ERPTabs
          variant="underline"
          items={[
            { label: 'Workstations', value: 'workstations' },
            { label: 'Workstations timeline', value: 'workstations-timeline' },
          ]}
          value={workstationSectionTab}
          onValueChange={setWorkstationSectionTab}
          scrollClassName="hide-horizontal-scrollbar"
        >
          {''}
        </Meta4ERPTabs>
      </Box>

      {workstationSectionTab === 'workstations' && (
        <TabShell>
          <TransferTimelineTabs
            projectId={projectId ?? ''}
            project={displayProject}
          />
        </TabShell>
      )}

      {workstationSectionTab === 'workstations-timeline' && (
        <WorkstationsTimeline
          projectId={projectId ?? ''}
          project={displayProject}
        />
      )}

      <EditProjectModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        project={displayProject}
        token={token ?? undefined}
        onAfterSave={async () => {
          openSuccessPopup('Project updated successfully.');
          queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
          queryClient.invalidateQueries({ queryKey: ['projects-all'] });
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
