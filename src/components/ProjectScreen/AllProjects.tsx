import { useEffect, useState } from 'react';
import { Box, Flex, Text, useMediaQuery } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { SearchIcon } from '../ui/icons/SearchIcon';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import plusIcon from '../../assets/icons/plus.svg';
import { ProjectsTable } from './ProjectsTable';
import { usePageLoading } from '../../hooks/usePageLoading';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { Meta4Loader } from '../ui/Meta4Loader';

export const AllProjects = () => {
  const {
    openNewProject,
    projects,
    fetchProjects,
    isLoadingProjects,
    projectsError,
  } = useProjectStore();
  const token = useAuthStore((s) => s.token);
  const [search, setSearch] = useState('');
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);

  useEffect(() => {
    fetchProjects(token || undefined);
  }, [fetchProjects, token]);

  usePageLoading(isLoadingProjects);
  if (isLoadingProjects) {
    return (
      <Flex minH="60vh" align="center" justify="center">
        <Meta4Loader size={60} />
      </Flex>
    );
  }

  if (projectsError) {
    return (
      <Box>
        <Text color="red.500" mb={4}>
          Error: {projectsError}
        </Text>
      </Box>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects =
    normalizedSearch.length === 0
      ? projects
      : projects.filter((p) => {
          const name = p.name?.toLowerCase() ?? '';
          const idTag = p.idTag?.toLowerCase() ?? '';
          const status = p.status?.toLowerCase() ?? '';
          const workstationNames = p.workstations
            .map((ws) => ws.name.toLowerCase())
            .join(' ');
          return (
            name.includes(normalizedSearch) ||
            idTag.includes(normalizedSearch) ||
            status.includes(normalizedSearch) ||
            workstationNames.includes(normalizedSearch)
          );
        });

  return (
    <Box>
      <Text fontSize={{ base: '20px', md: '22px' }} fontWeight={500} color="#111723">
        All Projects
      </Text>
      <Text color="#4A5565" fontSize={{ base: '13px', md: '14px' }}>Search for project</Text>

      <Box pt={5}>
        <Flex
          flexDirection={isMobile ? 'column' : 'row'}
          justifyContent="space-between"
          gap={4}
        >
          <Meta4ERPInputField
            icon={SearchIcon}
            type="text"
            placeholder="Search for project"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            width={isMobile ? '100%' : undefined}
          />

          <Meta4ERPButton
            icon={plusIcon}
            color="#D6EAF5"
            onClick={openNewProject}
            width={isMobile ? '100%' : undefined}
          >
            Create Project
          </Meta4ERPButton>
        </Flex>
      </Box>

      <Box mt={{ base: 5, md: 7 }}>
        <ProjectsTable
          data={filteredProjects}
          projectsTab="all"
          showReadyForProduction
        />
      </Box>
    </Box>
  );
};
