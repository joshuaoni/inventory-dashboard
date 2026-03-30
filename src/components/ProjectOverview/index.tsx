import {
  Box,
  Flex,
  Grid,
  Image,
  Text,
  Spinner,
  Textarea,
  Input,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import reportIcon from '../../assets/icons/report.svg';
import calendarIcon from '../../assets/icons/calendar.svg';
import projectsIcon from '../../assets/icons/projects.svg';
import { Tabs } from './Tabs';
import { useProjectStore } from '../../store';
import { useRecentItemsStore } from '../../store/recentItemsStore';
import { useWorkstationStore } from '../../store/workstationStore';
import type { Project } from '../../store/projectStore';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { EditProjectDropdown } from '../NewProjectPopup/EditProjectDropdown';
import {
  EditProjectQuantityPopup,
  type EditProjectQuantitySection,
  type EditProjectQuantityValues,
} from '../NewProjectPopup/EditProjectQuantityPopup';
import {
  fetchProjectById,
  resumeProject,
  updateProject,
} from '../../api/projects';
import { mapApiProjectToProject } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../utils/dateFormat';
import { projectKeys } from '../../queries/projects';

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
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editProjectType, setEditProjectType] = useState<'INTERNAL' | 'CLIENT'>(
    'INTERNAL'
  );
  const [editDeadline, setEditDeadline] = useState('');
  const [isEditQuantityOpen, setIsEditQuantityOpen] = useState(false);
  const [isUpdatingQuantity, setIsUpdatingQuantity] = useState(false);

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
      queryClient.invalidateQueries({ queryKey: projectKeys.byStationRoot() });
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
      void fetchProjects(token, { force: true });
      setProject((prev) =>
        prev ? { ...prev, status: 'Active' as const } : null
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
    setEditName(displayProject.name);
    setEditDescription(displayProject.description ?? '');
    setEditProjectType(
      (displayProject.projectType as 'INTERNAL' | 'CLIENT') ?? 'INTERNAL'
    );
    setEditDeadline(displayProject.rawDeadline?.slice(0, 10) ?? '');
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
    _values: EditProjectQuantityValues[]
  ) => {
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

  const handleSaveEdit = async () => {
    if (!displayProject?.id || !editName.trim() || !token) return;
    await updateProject(
      displayProject.id,
      {
        projectName: editName.trim(),
        description: editDescription.trim() || undefined,
        projectType: editProjectType,
        deadline: editDeadline || undefined,
      },
      token
    );
    openSuccessPopup('Project updated successfully.');
    queryClient.invalidateQueries({ queryKey: projectKeys.byStationRoot() });
    queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    const res = await fetchProjectById(displayProject.id, token);
    if (res.project) setProject(mapApiProjectToProject(res.project));
    setIsEditOpen(false);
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
          templateColumns={{ base: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }}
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

          <Flex
            alignItems="flex-start"
            gap={3}
            minW={0}
            gridColumn={{ base: '1', sm: 'span 2' }}
          >
            <Flex gap={2} alignItems="center" flexShrink={0}>
              <Image src={reportIcon} alt="description" />
              <Text>Description:</Text>
            </Flex>
            <Text flex={1} minW={0} whiteSpace="pre-wrap">
              {(displayProject.description ?? '').trim() || '—'}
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

          <Flex
            alignItems="center"
            gap={3}
            minW={0}
            gridColumn={{ base: '1', sm: 'span 2' }}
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
                gridColumn={{ base: '1', sm: 'span 2' }}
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
                gridColumn={{ base: '1', sm: 'span 2' }}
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

      <Box color="black" mt={10}>
        <Tabs projectId={projectId ?? ''} project={displayProject} />
      </Box>

      {isEditOpen && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bg="rgba(0,0,0,0.4)"
          zIndex={1500}
          display="flex"
          alignItems="center"
          justifyContent="center"
          p={4}
          overflowY="auto"
          onClick={() => setIsEditOpen(false)}
        >
          <Box
            bg="white"
            p={5}
            borderRadius="12px"
            border="1px solid #D1D5DC"
            minW={{ base: '280px', sm: '420px' }}
            maxW={{ base: 'calc(100vw - 32px)', sm: '520px' }}
            w="100%"
            maxH="90vh"
            overflowY="auto"
            my="auto"
            onClick={(e) => e.stopPropagation()}
          >
            <Text fontSize="18px" fontWeight={500} mb={4} color="#111723">
              Edit project
            </Text>
            <Flex flexDirection="column" gap={3}>
              <Meta4ERPInputField
                label="Project name"
                type="text"
                placeholder="Project name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Description
                </Text>
                <Textarea
                  placeholder="Description"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  size="sm"
                  borderColor="#E2E8F0"
                  borderRadius="6px"
                  minH="60px"
                  color="#111723"
                />
              </Box>
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Project type
                </Text>
                <select
                  value={editProjectType}
                  onChange={(e) =>
                    setEditProjectType(e.target.value as 'INTERNAL' | 'CLIENT')
                  }
                  style={{
                    width: '100%',
                    height: '36px',
                    padding: '0 10px',
                    fontSize: '14px',
                    border: '1px solid #E2E8F0',
                    borderRadius: '6px',
                    backgroundColor: 'white',
                    color: '#111723',
                  }}
                >
                  <option value="INTERNAL">Internal</option>
                  <option value="CLIENT">Client</option>
                </select>
              </Box>
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Due Date
                </Text>
                <Input
                  type="date"
                  size="sm"
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  borderColor="#E2E8F0"
                  borderRadius="6px"
                  color="#111723"
                />
              </Box>
            </Flex>
            <Flex mt={5} justifyContent="flex-end" gap={3}>
              <Meta4ERPButton
                width="auto"
                py="8px"
                bg="white"
                color="#111723"
                _hover={{ bg: '#F5F5F5' }}
                onClick={() => setIsEditOpen(false)}
              >
                Cancel
              </Meta4ERPButton>
              <Meta4ERPButton width="auto" py="8px" onClick={handleSaveEdit}>
                Save
              </Meta4ERPButton>
            </Flex>
          </Box>
        </Box>
      )}

      {isEditQuantityOpen && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bg="rgba(0,0,0,0.4)"
          zIndex={1500}
          display="flex"
          alignItems="center"
          justifyContent="center"
          p={4}
          overflowY="auto"
          onClick={() => setIsEditQuantityOpen(false)}
        >
          <Box
            maxW={{ base: '100%', sm: '520px' }}
            w="100%"
            maxH="90vh"
            overflowY="auto"
            my="auto"
            onClick={(e) => e.stopPropagation()}
          >
            <EditProjectQuantityPopup
              sections={editQuantitySections}
              onUpdate={handleEditQuantityUpdate}
              onClose={() => setIsEditQuantityOpen(false)}
              isUpdating={isUpdatingQuantity}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
};
