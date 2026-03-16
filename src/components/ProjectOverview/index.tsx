import { Box, Flex, Grid, Image, Text, Spinner, Textarea, Input } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import reportIcon from '../../assets/icons/report.svg';
import calendarIcon from '../../assets/icons/calendar.svg';
import projectsIcon from '../../assets/icons/projects.svg';
import { Tabs } from './Tabs';
import { useProjectStore } from '../../store';
import { useRecentItemsStore } from '../../store/recentItemsStore';
import type { Project } from '../../store/projectStore';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { fetchProjectById, resumeProject, updateProject } from '../../api/projects';
import { mapApiProjectToProject } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';

interface ProjectOverviewProps {
  projectId?: string;
}

export const ProjectOverview = ({ projectId }: ProjectOverviewProps) => {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.currentUserProfile);
  const { getProjectById, fetchProjects, openSuccessPopup } = useProjectStore();
  const queryClient = useQueryClient();
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(!!projectId);
  const [isResuming, setIsResuming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdminOrManager = currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';
  const isAdmin = currentUser?.role === 'ADMIN';

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editProjectType, setEditProjectType] = useState<'INTERNAL' | 'CLIENT'>('INTERNAL');
  const [editClientName, setEditClientName] = useState('');
  const [editClientDetails, setEditClientDetails] = useState('');
  const [editDeadline, setEditDeadline] = useState('');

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
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load project');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [projectId, token, getProjectById]);

  const displayProject = project ?? (projectId ? getProjectById(projectId) : null);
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
      setProject((prev) => prev ? { ...prev, status: 'Active' as const } : null);
    } catch (err) {
      openSuccessPopup('Error', err instanceof Error ? err.message : 'Failed to resume project');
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
    setEditProjectType((displayProject.projectType as 'INTERNAL' | 'CLIENT') ?? 'INTERNAL');
    setEditClientName(displayProject.clientName ?? '');
    setEditClientDetails(displayProject.clientDetails ?? '');
    setEditDeadline(displayProject.rawDeadline?.slice(0, 10) ?? '');
    setIsEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!displayProject?.id || !editName.trim() || !token) return;
    await updateProject(
      displayProject.id,
      {
        projectName: editName.trim(),
        description: editDescription.trim() || undefined,
        projectType: editProjectType,
        clientName: editClientName.trim() || undefined,
        clientDetails: editClientDetails.trim() || undefined,
        deadline: editDeadline || undefined,
      },
      token
    );
    openSuccessPopup('Project updated successfully.');
    queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
    queryClient.invalidateQueries({ queryKey: ['projects-all'] });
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
          <Text color="black" fontSize="22px" fontWeight={500}>
            {displayProject.name}
          </Text>
          {displayProject.idTag && (
            <Text fontSize="sm" color="#4A5565" mt={0.5}>
              {displayProject.idTag}
            </Text>
          )}
        </Box>

        <Flex gap={2} flexWrap="wrap">
          {isAdmin && (
            <Meta4ERPButton onClick={openEdit} width="auto" variant="outline" bg="white" color="#111723" _hover={{ bg: '#F5F5F5' }}>
              Edit project
            </Meta4ERPButton>
          )}
          <Meta4ERPButton
            onClick={() => navigate(`/projects/${projectId}/flow`)}
            width="auto"
          >
            View Flow
          </Meta4ERPButton>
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
        <Grid
          templateColumns={{ base: '1fr', md: '1fr 1fr' }}
          maxW={{ base: '100%', md: '56%' }}
          gapY={3}
          columnGap={6}
        >
          <Box>
            <Flex gap={2}>
              <Image src={projectsIcon} alt="quantity" />
              <Text>Quantity</Text>
            </Flex>
          </Box>
          <Box>
            <Flex alignItems="center" gap={2}>
              <Text>{displayProject.quantity} units</Text>
            </Flex>
          </Box>

          <Box>
            <Flex gap={2}>
              <Image src={reportIcon} alt="status" />
              <Text>Status</Text>
            </Flex>
          </Box>
          <Box>
            <Flex alignItems="center" gap={2}>
              <Text>{displayProject.status}</Text>
            </Flex>
          </Box>

          <Box>
            <Flex gap={2}>
              <Image src={calendarIcon} alt="status" />
              <Text>Created date</Text>
            </Flex>
          </Box>
          <Box>
            <Flex alignItems="center" gap={2}>
              <Text>{displayProject.createdDate || displayProject.dateStarted || '—'}</Text>
            </Flex>
          </Box>

          <Box>
            <Flex gap={2}>
              <Image src={calendarIcon} alt="status" />
              <Text>Deadline</Text>
            </Flex>
          </Box>
          <Box>
            <Flex alignItems="center" gap={2}>
              <Text>{displayProject.deadline || '—'}</Text>
            </Flex>
          </Box>

          {displayProject.projectTag && (
            <>
              <Box>
                <Flex gap={2}>
                  <Image src={reportIcon} alt="status" />
                  <Text>Tag</Text>
                </Flex>
              </Box>
              <Box>
                <Flex alignItems="center" gap={2}>
                  <Text>{displayProject.projectTag}</Text>
                </Flex>
              </Box>
            </>
          )}

          <Box>
            <Flex gap={2}>
              <Image src={reportIcon} alt="status" />
              <Text>Project type</Text>
            </Flex>
          </Box>
          <Box>
            <Flex alignItems="center" gap={2}>
              <Text>{displayProject.projectType === 'CLIENT' ? 'Client' : 'Internal'}</Text>
            </Flex>
          </Box>

          {(displayProject.clientName ?? '').trim() && (
            <>
              <Box>
                <Flex gap={2}>
                  <Image src={projectsIcon} alt="quantity" />
                  <Text>Client name</Text>
                </Flex>
              </Box>
              <Box>
                <Flex alignItems="center" gap={2}>
                  <Text>{displayProject.clientName}</Text>
                </Flex>
              </Box>
            </>
          )}

          {(displayProject.clientDetails ?? '').trim() && (
            <>
              <Box>
                <Flex gap={2}>
                  <Image src={reportIcon} alt="status" />
                  <Text>Client details</Text>
                </Flex>
              </Box>
              <Box>
                <Flex alignItems="center" gap={2}>
                  <Text>{displayProject.clientDetails}</Text>
                </Flex>
              </Box>
            </>
          )}

          {(displayProject.description ?? '').trim() && (
            <>
              <Box>
                <Flex gap={2}>
                  <Image src={reportIcon} alt="status" />
                  <Text>Description</Text>
                </Flex>
              </Box>
              <Box>
                <Flex alignItems="center" gap={2}>
                  <Text whiteSpace="pre-wrap">{displayProject.description}</Text>
                </Flex>
              </Box>
            </>
          )}

          {(displayProject.components?.length ?? 0) > 0 && (
            <>
              <Box>
                <Flex gap={2}>
                  <Image src={projectsIcon} alt="quantity" />
                  <Text>Components</Text>
                </Flex>
              </Box>
              <Box>
                <Flex alignItems="center" gap={2} flexWrap="wrap">
                  {displayProject.components!.map((comp) => (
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
                      mr={1}
                      mb={1}
                    >
                      {comp}
                    </Box>
                  ))}
                </Flex>
              </Box>
            </>
          )}

          {(displayProject.categories?.length ?? 0) > 0 && (
            <>
              <Box>
                <Flex gap={2}>
                  <Image src={reportIcon} alt="status" />
                  <Text>Categories</Text>
                </Flex>
              </Box>
              <Box>
                <Flex alignItems="center" gap={2} flexWrap="wrap">
                  {displayProject.categories!.map((cat) => (
                    <Box
                      key={cat}
                      as="span"
                      px={2}
                      py={0.5}
                      borderRadius="6px"
                      bg="#E9EEF9"
                      color="#4A5565"
                      fontSize="sm"
                      fontWeight={500}
                      mr={1}
                      mb={1}
                    >
                      {cat}
                    </Box>
                  ))}
                </Flex>
              </Box>
            </>
          )}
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
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>Description</Text>
                <Textarea
                  placeholder="Description"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  size="sm"
                  borderColor="#E2E8F0"
                  borderRadius="6px"
                  minH="60px"
                />
              </Box>
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>Project type</Text>
                <select
                  value={editProjectType}
                  onChange={(e) => setEditProjectType(e.target.value as 'INTERNAL' | 'CLIENT')}
                  style={{
                    width: '100%',
                    height: '36px',
                    padding: '0 10px',
                    fontSize: '14px',
                    border: '1px solid #E2E8F0',
                    borderRadius: '6px',
                    backgroundColor: 'white',
                  }}
                >
                  <option value="INTERNAL">Internal</option>
                  <option value="CLIENT">Client</option>
                </select>
              </Box>
              <Meta4ERPInputField
                label="Client name"
                type="text"
                placeholder="Client name"
                value={editClientName}
                onChange={(e) => setEditClientName(e.target.value)}
              />
              <Meta4ERPInputField
                label="Client details"
                type="text"
                placeholder="Client details"
                value={editClientDetails}
                onChange={(e) => setEditClientDetails(e.target.value)}
              />
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>Deadline</Text>
                <Input
                  type="date"
                  size="sm"
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  borderColor="#E2E8F0"
                  borderRadius="6px"
                />
              </Box>
            </Flex>
            <Flex mt={5} justifyContent="flex-end" gap={3}>
              <Meta4ERPButton width="auto" py="8px" bg="white" color="#111723" _hover={{ bg: '#F5F5F5' }} onClick={() => setIsEditOpen(false)}>
                Cancel
              </Meta4ERPButton>
              <Meta4ERPButton width="auto" py="8px" onClick={handleSaveEdit}>
                Save
              </Meta4ERPButton>
            </Flex>
          </Box>
        </Box>
      )}
    </Box>
  );
};
