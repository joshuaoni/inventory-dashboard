import { useEffect, useState, useMemo } from 'react';
import { Box, Flex, Text, useMediaQuery } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import searchIcon from '../../assets/icons/search.svg';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import plusIcon from '../../assets/icons/plus.svg';
import { ProjectsTable } from './ProjectsTable';
import { LoadingScreen } from '../LoadingScreen';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { useWorkstationStore } from '../../store/workstationStore';

const TABS = ['Design', 'Production'] as const;
type TabKey = (typeof TABS)[number];

/** Design tab: projects that only have design workstations (or none). Assigning production workstations moves them to Production tab. */
const DesignProjects = () => {
  const {
    openNewProject,
    projects,
    fetchProjects,
    isLoadingProjects,
    projectsError,
  } = useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token, currentUserProfile } = useAuthStore();
  const [search, setSearch] = useState('');
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes('design'))
          .map((ws) => ws.id)
      ),
    [workstations]
  );

  // Only design staff (STAFF with at least one design station) see just their assigned projects
  const isDesignStaff = Boolean(
    currentUserProfile?.role === 'STAFF' &&
      currentUserProfile?.stations?.some((s) =>
        designStationIds.has((s as { _id?: string })._id ?? (s as { id?: string }).id ?? '')
      )
  );
  const assignedProjectIds = useMemo(
    () =>
      isDesignStaff && currentUserProfile?.assignedProjects?.length
        ? new Set(currentUserProfile.assignedProjects.map((p) => p._id))
        : null,
    [isDesignStaff, currentUserProfile?.assignedProjects]
  );

  useEffect(() => {
    fetchProjects(token || undefined);
  }, [fetchProjects, token]);

  useEffect(() => {
    if (token && workstations.length === 0) {
      fetchWorkstations(token);
    }
  }, [token, workstations.length, fetchWorkstations]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects = useMemo(() => {
    // Design staff only: restrict to assigned projects
    const baseList =
      assignedProjectIds !== null
        ? projects.filter((p) => assignedProjectIds.has(p.id))
        : projects;
    if (normalizedSearch.length === 0) return baseList;
    return baseList.filter((p) => {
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
  }, [projects, normalizedSearch, assignedProjectIds]);

  const designProjects = useMemo(
    () =>
      filteredProjects.filter(
        (p) =>
          p.workstations.length === 0 ||
          p.workstations.every((ws) => designStationIds.has(ws.id))
      ),
    [filteredProjects, designStationIds]
  );

  if (isLoadingProjects) {
    return <LoadingScreen message="Loading projects..." />;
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

  return (
    <Box>
      <Text fontSize={{ base: '20px', md: '22px' }} fontWeight={500} color="#111723">
        Design
      </Text>
      <Text color="#4A5565" fontSize={{ base: '13px', md: '14px' }}>
        Design projects. Assign production workstations to move a project to Production.
      </Text>

      <Box pt={5}>
        <Flex
          flexDirection={isMobile ? 'column' : 'row'}
          justifyContent="space-between"
          gap={4}
        >
          <Meta4ERPInputField
            icon={searchIcon}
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
        <ProjectsTable data={designProjects} showReadyForProduction hideQuantityColumn />
      </Box>
    </Box>
  );
};

const ProductionProjects = () => {
  const {
    openNewProject,
    projects,
    fetchProjects,
    isLoadingProjects,
    projectsError,
  } = useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token, currentUserProfile } = useAuthStore();
  const [search, setSearch] = useState('');
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes('design'))
          .map((ws) => ws.id)
      ),
    [workstations]
  );

  // Only design staff (STAFF with at least one design station) see just their assigned projects
  const isDesignStaff = Boolean(
    currentUserProfile?.role === 'STAFF' &&
      currentUserProfile?.stations?.some((s) =>
        designStationIds.has((s as { _id?: string })._id ?? (s as { id?: string }).id ?? '')
      )
  );
  const assignedProjectIds = useMemo(
    () =>
      isDesignStaff && currentUserProfile?.assignedProjects?.length
        ? new Set(currentUserProfile.assignedProjects.map((p) => p._id))
        : null,
    [isDesignStaff, currentUserProfile?.assignedProjects]
  );

  useEffect(() => {
    fetchProjects(token || undefined);
  }, [fetchProjects, token]);

  useEffect(() => {
    if (token && workstations.length === 0) {
      fetchWorkstations(token);
    }
  }, [token, workstations.length, fetchWorkstations]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects = useMemo(() => {
    // Design staff only: restrict to assigned projects
    const baseList =
      assignedProjectIds !== null
        ? projects.filter((p) => assignedProjectIds.has(p.id))
        : projects;
    if (normalizedSearch.length === 0) return baseList;
    return baseList.filter((p) => {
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
  }, [projects, normalizedSearch, assignedProjectIds]);

  const productionReadyProjects = useMemo(
    () =>
      filteredProjects.filter(
        (p) =>
          p.workstations.length > 0 &&
          p.workstations.some((ws) => !designStationIds.has(ws.id))
      ),
    [filteredProjects, designStationIds]
  );

  if (isLoadingProjects) {
    return <LoadingScreen message="Loading projects..." />;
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

  return (
    <Box>
      <Text fontSize={{ base: '20px', md: '22px' }} fontWeight={500} color="#111723">
        Production
      </Text>
      <Text color="#4A5565" fontSize={{ base: '13px', md: '14px' }}>
        Projects with production workstations assigned.
      </Text>

      <Box pt={5}>
        <Flex
          flexDirection={isMobile ? 'column' : 'row'}
          justifyContent="space-between"
          gap={4}
        >
          <Meta4ERPInputField
            icon={searchIcon}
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
          data={productionReadyProjects}
          designStationIds={designStationIds}
          showOnlyProductionWorkstations
        />
      </Box>
    </Box>
  );
};

export const ProjectScreen = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('Design');

  return (
    <Box>
      <Flex borderBottom="1px solid #E2E8F0" mb={4}>
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          return (
            <Box
              key={tab}
              py={2}
              px={4}
              cursor="pointer"
              borderBottom={isActive ? '2px solid #1447E6' : '2px solid transparent'}
              onClick={() => setActiveTab(tab)}
              mr={2}
            >
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? '#111723' : '#4A5565'}
              >
                {tab}
              </Text>
            </Box>
          );
        })}
      </Flex>

      {activeTab === 'Design' && <DesignProjects />}
      {activeTab === 'Production' && <ProductionProjects />}
    </Box>
  );
};
