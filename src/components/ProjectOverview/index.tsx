import { Box, Flex, Grid, Image, Text, Spinner } from '@chakra-ui/react';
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
import { fetchProjectById, resumeProject } from '../../api/projects';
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
      <Flex gap={3} alignItems="center" mb={5}>
        <Box flex={1}>
          <Text color="black" fontSize="22px" fontWeight={500}>
            {displayProject.name}
          </Text>
        </Box>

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

      <Box
        mt={5}
        border="1px solid #E5E5E5"
        borderRadius="2px"
        p={5}
        color="#4A5565"
      >
        <Grid
          templateColumns={{ base: '1fr', md: '1fr 1fr' }}
          maxW={{ base: '100%', md: '40%' }}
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
              <Image src={projectsIcon} alt="status" />
              <Text>{displayProject.quantity} units</Text>
            </Flex>
          </Box>
          <Box>
            <Flex alignItems="center" gap={2}>
              <Image src={reportIcon} alt="status" />
              <Text>Created date</Text>
            </Flex>
          </Box>
          <Box>
            <Flex alignItems="center" gap={2}>
              <Image src={calendarIcon} alt="status" />
              <Text>{displayProject.createdDate || displayProject.dateStarted}</Text>
            </Flex>
          </Box>
        </Grid>
      </Box>

      <Box color="black" mt={10}>
        <Tabs projectId={projectId ?? ''} project={displayProject} />
      </Box>
    </Box>
  );
};
