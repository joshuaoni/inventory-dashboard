import { useEffect, useState, useMemo } from "react";
import { Box, Flex, Text, useMediaQuery } from "@chakra-ui/react";
import { ChevronDown } from "lucide-react";
import { BreadCrumb } from "../ui/Breadcrumb";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { SearchIcon } from "../ui/icons/SearchIcon";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import plusIcon from "../../assets/icons/plus.svg";
import { ProjectsTable } from "./ProjectsTable";
import { ProjectBulkActionsMenu } from "./ProjectBulkActionsMenu";
import { Filter } from "../ui";
import { LoadingScreen } from "../LoadingScreen";
import { useProjectStore } from "../../store";
import type { Project } from "../../store/projectStore";
import { useAuthStore } from "../../store/authStore";
import { useWorkstationStore } from "../../store/workstationStore";
import { ExportProjectsMenu } from "./ExportProjectsMenu";
import {
  applyProjectTableFilters,
  defaultProjectTableFilters,
  type ProjectTableFiltersState,
} from "../../utils/projectTableFilters";
import { ProjectsFilter } from "./ProjectsFilter";

type ProjectsTabFilterProps = {
  tableFilters: ProjectTableFiltersState;
  onTableFiltersChange: (next: ProjectTableFiltersState) => void;
  onFilteredProjects: (projects: Project[]) => void;
  onOpenFilter: () => void;
};

const TABS = ["All", "Design", "Production Ready", "Production", "Paused", "Archives"] as const;
type TabKey = (typeof TABS)[number];

/**
 * TAB RULES (plain language):
 *
 * Each PROJECT has a list of WORKSTATIONS. Each workstation has a category (e.g. "Design", "UV", "Assembly").
 * We treat a workstation as "design" if its category includes the word "design". The "Fulfillment" station
 * is special and is ignored when deciding Production vs Design.
 *
 * DESIGN TAB
 *   Shown when: the project has ONLY design workstations (or none). No production workstations have been
 *   added yet, AND the project has not been marked "Production ready".
 *   In code: every workstation is either design OR Fulfillment, and productionRequired is false.
 *
 * PRODUCTION READY TAB
 *   Shown when: same as Design (only design workstations), BUT the project HAS been marked "Production ready".
 *   So it's waiting for someone to add production workstations.
 *   In code: same "design only" check, and productionRequired is true.
 *
 * PRODUCTION TAB
 *   Shown when: the project has AT LEAST ONE production workstation (a workstation whose category is
 *   not "design" and is not the Fulfillment station). So real production work has been assigned.
 *   In code: at least one workstation is not in designStationIds and not Fulfillment.
 */
function isFulfillmentStation(ws: { name?: string }): boolean {
  return ws.name?.trim().toLowerCase() === "fulfillment";
}

/** All tab: every project (search and role filters only). */
const AllProjects = ({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
}: ProjectsTabFilterProps) => {
  const { projects, fetchProjects, isLoadingProjects, projectsError } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token, currentUserProfile } = useAuthStore();
  const [search, setSearch] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes("design"))
          .map((ws) => ws.id),
      ),
    [workstations],
  );

  const isDesignStaff = Boolean(
    currentUserProfile?.role === "STAFF" &&
    currentUserProfile?.stations?.some((s) => designStationIds.has(s.id)),
  );
  const assignedProjectIds = useMemo(
    () =>
      isDesignStaff && currentUserProfile?.assignedProjects?.length
        ? new Set(currentUserProfile.assignedProjects.map((p) => p.id))
        : null,
    [isDesignStaff, currentUserProfile],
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
    const baseList =
      assignedProjectIds !== null
        ? projects.filter((p) => assignedProjectIds.has(p.id))
        : projects;
    const searchFiltered =
      normalizedSearch.length === 0
        ? baseList
        : baseList.filter((p) => {
            const name = p.name?.toLowerCase() ?? "";
            const idTag = p.idTag?.toLowerCase() ?? "";
            const status = p.status?.toLowerCase() ?? "";
            const workstationNames = p.workstations
              .map((ws) => ws.name.toLowerCase())
              .join(" ");
            return (
              name.includes(normalizedSearch) ||
              idTag.includes(normalizedSearch) ||
              status.includes(normalizedSearch) ||
              workstationNames.includes(normalizedSearch)
            );
          });
    return applyProjectTableFilters(
      searchFiltered,
      tableFilters,
      designStationIds,
    );
  }, [
    projects,
    normalizedSearch,
    assignedProjectIds,
    tableFilters,
    designStationIds,
  ]);

  useEffect(() => {
    onFilteredProjects(filteredProjects);
  }, [filteredProjects, onFilteredProjects]);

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
      {/* <BreadCrumb segments={[{ label: "Projects" }]} /> */}

      {filteredProjects.length > 0 && <Box pt={5}>
        <Flex
          flexDirection={isMobile ? "column" : "row"}
          justifyContent="space-between"
          alignItems={isMobile ? "stretch" : "flex-start"}
          gap={4}>
          <Flex
            gap={2}
            alignItems="center"
            flex={isMobile ? undefined : 1}
            maxW={isMobile ? undefined : "460px"}
            w={isMobile ? "100%" : undefined}>
            <Box flex={1}>
              <Meta4ERPInputField
                icon={SearchIcon}
                type="text"
                placeholder="Search for project using project name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Filter onClick={onOpenFilter} />
          </Flex>

          <Flex alignItems="center" gap={4}>
            <Text fontSize="14px" color="#5E7490" fontWeight={500}>
              {selectedProjectIds.length} out of {filteredProjects.length}
            </Text>
            <ProjectBulkActionsMenu
              selectedIds={selectedProjectIds}
              trigger={
                <Meta4ERPButton
                  bg={selectedProjectIds.length > 0 ? "#111723" : "#8C9BB0"}
                  color="white"
                  cursor={
                    selectedProjectIds.length > 0 ? "pointer" : "not-allowed"
                  }
                  _hover={{
                    bg: selectedProjectIds.length > 0 ? "#1e2a3a" : "#8C9BB0",
                  }}>
                  Bulk Action
                  <ChevronDown size={16} style={{ marginLeft: 4 }} />
                </Meta4ERPButton>
              }
            />
          </Flex>
        </Flex>
      </Box>}

      <Box mt={{ base: 5, md: 7 }}>
        <ProjectsTable
          data={filteredProjects}
          projectsTab="all"
          designStationIds={designStationIds}
          showReadyForProduction
          onSelectionChange={setSelectedProjectIds}
        />
      </Box>
    </Box>
  );
};

/** Design tab: projects that only have design workstations (or none). Assigning production workstations moves them to Production tab. */
const DesignProjects = ({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
}: ProjectsTabFilterProps) => {
  const { projects, fetchProjects, isLoadingProjects, projectsError } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token, currentUserProfile } = useAuthStore();
  const [search, setSearch] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes("design"))
          .map((ws) => ws.id),
      ),
    [workstations],
  );

  // Only design staff (STAFF with at least one design station) see just their assigned projects
  const isDesignStaff = Boolean(
    currentUserProfile?.role === "STAFF" &&
    currentUserProfile?.stations?.some((s) => designStationIds.has(s.id)),
  );
  const assignedProjectIds = useMemo(
    () =>
      isDesignStaff && currentUserProfile?.assignedProjects?.length
        ? new Set(currentUserProfile.assignedProjects.map((p) => p.id))
        : null,
    [isDesignStaff, currentUserProfile],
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
      const name = p.name?.toLowerCase() ?? "";
      const idTag = p.idTag?.toLowerCase() ?? "";
      const status = p.status?.toLowerCase() ?? "";
      const workstationNames = p.workstations
        .map((ws) => ws.name.toLowerCase())
        .join(" ");
      return (
        name.includes(normalizedSearch) ||
        idTag.includes(normalizedSearch) ||
        status.includes(normalizedSearch) ||
        workstationNames.includes(normalizedSearch)
      );
    });
  }, [projects, normalizedSearch, assignedProjectIds]);

  // Design-only projects that are not yet marked production ready (still in design phase).
  // Exclude Fulfillment from "non-design": design + Fulfillment only still counts as design-only.
  const designProjects = useMemo(() => {
    const slice = filteredProjects.filter((p) => {
      if (p.status === "Archived") return false;
      if (p.status === "Design Done" || p.status === "Design Completed") return true;
      const isDesignOnly =
        p.workstations.length === 0 ||
        p.workstations.every(
          (ws) => designStationIds.has(ws.id) || isFulfillmentStation(ws),
        );
      const notMarkedProductionReady = !p.productionRequired;
      return isDesignOnly && notMarkedProductionReady;
    });
    return applyProjectTableFilters(slice, tableFilters, designStationIds);
  }, [filteredProjects, designStationIds, tableFilters]);

  useEffect(() => {
    onFilteredProjects(designProjects);
  }, [designProjects, onFilteredProjects]);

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
      {designProjects.length > 0 && <Box pt={5}>
        <Flex
          flexDirection={isMobile ? "column" : "row"}
          justifyContent="space-between"
          alignItems={isMobile ? "stretch" : "flex-start"}
          gap={4}>
          <Flex
            gap={2}
            alignItems="center"
            flex={isMobile ? undefined : 1}
            maxW={isMobile ? undefined : "460px"}
            w={isMobile ? "100%" : undefined}>
            <Box flex={1}>
              <Meta4ERPInputField
                icon={SearchIcon}
                type="text"
                placeholder="Search for project using project name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Filter onClick={onOpenFilter} />
          </Flex>

          <Flex alignItems="center" gap={4}>
            <Text fontSize="14px" color="#5E7490" fontWeight={500}>
              {selectedProjectIds.length} out of {designProjects.length}
            </Text>
            <ProjectBulkActionsMenu
              selectedIds={selectedProjectIds}
              trigger={
                <Meta4ERPButton
                  bg={selectedProjectIds.length > 0 ? "#111723" : "#8C9BB0"}
                  color="white"
                  cursor={
                    selectedProjectIds.length > 0 ? "pointer" : "not-allowed"
                  }
                  _hover={{
                    bg: selectedProjectIds.length > 0 ? "#1e2a3a" : "#8C9BB0",
                  }}>
                  Bulk Action
                  <ChevronDown size={16} style={{ marginLeft: 4 }} />
                </Meta4ERPButton>
              }
            />
          </Flex>
        </Flex>
      </Box>}

      <Box mt={{ base: 5, md: 7 }}>
        <ProjectsTable
          data={designProjects}
          projectsTab="design"
          showReadyForProduction
          hideQuantityColumn
          onSelectionChange={setSelectedProjectIds}
        />
      </Box>
    </Box>
  );
};

const ProductionProjects = ({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
}: ProjectsTabFilterProps) => {
  const { projects, fetchProjects, isLoadingProjects, projectsError } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token, currentUserProfile } = useAuthStore();
  const [search, setSearch] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes("design"))
          .map((ws) => ws.id),
      ),
    [workstations],
  );

  // Only design staff (STAFF with at least one design station) see just their assigned projects
  const isDesignStaff = Boolean(
    currentUserProfile?.role === "STAFF" &&
    currentUserProfile?.stations?.some((s) => designStationIds.has(s.id)),
  );
  const assignedProjectIds = useMemo(
    () =>
      isDesignStaff && currentUserProfile?.assignedProjects?.length
        ? new Set(currentUserProfile.assignedProjects.map((p) => p.id))
        : null,
    [isDesignStaff, currentUserProfile],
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
      const name = p.name?.toLowerCase() ?? "";
      const idTag = p.idTag?.toLowerCase() ?? "";
      const status = p.status?.toLowerCase() ?? "";
      const workstationNames = p.workstations
        .map((ws) => ws.name.toLowerCase())
        .join(" ");
      return (
        name.includes(normalizedSearch) ||
        idTag.includes(normalizedSearch) ||
        status.includes(normalizedSearch) ||
        workstationNames.includes(normalizedSearch)
      );
    });
  }, [projects, normalizedSearch, assignedProjectIds]);

  // Projects that have at least one production workstation (full production workflow).
  // Fulfillment does not count as production; only real production workstations do.
  const productionProjects = useMemo(() => {
    const slice = filteredProjects.filter(
      (p) =>
        p.status !== "Archived" &&
        p.workstations.length > 0 &&
        p.workstations.some(
          (ws) => !designStationIds.has(ws.id) && !isFulfillmentStation(ws),
        ),
    );
    return applyProjectTableFilters(slice, tableFilters, designStationIds);
  }, [filteredProjects, designStationIds, tableFilters]);

  useEffect(() => {
    onFilteredProjects(productionProjects);
  }, [productionProjects, onFilteredProjects]);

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
      {productionProjects.length > 0 && <Box pt={5}>
        <Flex
          flexDirection={isMobile ? "column" : "row"}
          justifyContent="space-between"
          alignItems={isMobile ? "stretch" : "flex-start"}
          gap={4}>
          <Flex
            gap={2}
            alignItems="center"
            flex={isMobile ? undefined : 1}
            maxW={isMobile ? undefined : "460px"}
            w={isMobile ? "100%" : undefined}>
            <Box flex={1}>
              <Meta4ERPInputField
                icon={SearchIcon}
                type="text"
                placeholder="Search for project using project name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Filter onClick={onOpenFilter} />
          </Flex>

          <Flex alignItems="center" gap={4}>
            <Text fontSize="14px" color="#5E7490" fontWeight={500}>
              {selectedProjectIds.length} out of {productionProjects.length}
            </Text>
            <ProjectBulkActionsMenu
              selectedIds={selectedProjectIds}
              trigger={
                <Meta4ERPButton
                  bg={selectedProjectIds.length > 0 ? "#111723" : "#8C9BB0"}
                  color="white"
                  cursor={
                    selectedProjectIds.length > 0 ? "pointer" : "not-allowed"
                  }
                  _hover={{
                    bg: selectedProjectIds.length > 0 ? "#1e2a3a" : "#8C9BB0",
                  }}>
                  Bulk Action
                  <ChevronDown size={16} style={{ marginLeft: 4 }} />
                </Meta4ERPButton>
              }
            />
          </Flex>
        </Flex>
      </Box>}

      <Box mt={{ base: 5, md: 7 }}>
        <ProjectsTable
          data={productionProjects}
          projectsTab="production"
          designStationIds={designStationIds}
          showOnlyProductionWorkstations
          onSelectionChange={setSelectedProjectIds}
        />
      </Box>
    </Box>
  );
};

/** Production ready tab: design-only projects marked production ready; admin/team lead assigns production workstations here. */
const ProductionReadyProjects = ({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
}: ProjectsTabFilterProps) => {
  const { projects, fetchProjects, isLoadingProjects, projectsError } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token } = useAuthStore();
  const [search, setSearch] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  useEffect(() => {
    fetchProjects(token || undefined);
  }, [fetchProjects, token]);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes("design"))
          .map((ws) => ws.id),
      ),
    [workstations],
  );

  useEffect(() => {
    if (token && workstations.length === 0) {
      fetchWorkstations(token);
    }
  }, [token, workstations.length, fetchWorkstations]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects = useMemo(() => {
    if (normalizedSearch.length === 0) return projects;
    return projects.filter((p) => {
      const name = p.name?.toLowerCase() ?? "";
      const idTag = p.idTag?.toLowerCase() ?? "";
      const status = p.status?.toLowerCase() ?? "";
      const workstationNames = p.workstations
        .map((ws) => ws.name.toLowerCase())
        .join(" ");
      return (
        name.includes(normalizedSearch) ||
        idTag.includes(normalizedSearch) ||
        status.includes(normalizedSearch) ||
        workstationNames.includes(normalizedSearch)
      );
    });
  }, [projects, normalizedSearch]);

  // Design-only projects that have been marked production ready (awaiting workstation assignment).
  // Exclude Fulfillment from "non-design" so design + Fulfillment only counts as design-only.
  const productionReadyProjects = useMemo(() => {
    const slice = filteredProjects.filter((p) => {
      if (p.status === "Archived") return false;
      if (p.status === "Design Done" || p.status === "Design Completed") return false;
      const isDesignOnly =
        p.workstations.length === 0 ||
        p.workstations.every(
          (ws) => designStationIds.has(ws.id) || isFulfillmentStation(ws),
        );
      return isDesignOnly && p.productionRequired === true;
    });
    return applyProjectTableFilters(slice, tableFilters, designStationIds);
  }, [filteredProjects, designStationIds, tableFilters]);

  useEffect(() => {
    onFilteredProjects(productionReadyProjects);
  }, [productionReadyProjects, onFilteredProjects]);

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
      {productionReadyProjects.length > 0 && <Box pt={5}>
        <Flex
          flexDirection={isMobile ? "column" : "row"}
          justifyContent="space-between"
          alignItems={isMobile ? "stretch" : "flex-start"}
          gap={4}>
          <Flex
            gap={2}
            alignItems="center"
            flex={isMobile ? undefined : 1}
            maxW={isMobile ? undefined : "460px"}
            w={isMobile ? "100%" : undefined}>
            <Box flex={1}>
              <Meta4ERPInputField
                icon={SearchIcon}
                type="text"
                placeholder="Search for project"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Filter onClick={onOpenFilter} />
          </Flex>
          <Flex alignItems="center" gap={4}>
            <Text fontSize="14px" color="#5E7490" fontWeight={500}>
              {selectedProjectIds.length} out of{" "}
              {productionReadyProjects.length}
            </Text>
            <ProjectBulkActionsMenu
              selectedIds={selectedProjectIds}
              trigger={
                <Meta4ERPButton
                  bg={selectedProjectIds.length > 0 ? "#111723" : "#8C9BB0"}
                  color="white"
                  cursor={
                    selectedProjectIds.length > 0 ? "pointer" : "not-allowed"
                  }
                  _hover={{
                    bg: selectedProjectIds.length > 0 ? "#1e2a3a" : "#8C9BB0",
                  }}>
                  Bulk Action
                  <ChevronDown size={16} style={{ marginLeft: 4 }} />
                </Meta4ERPButton>
              }
            />
          </Flex>
        </Flex>
      </Box>}

      <Box mt={{ base: 5, md: 7 }}>
        <ProjectsTable
          data={productionReadyProjects}
          projectsTab="production_ready"
          designStationIds={designStationIds}
          showAddProductionWorkstationsOnly
          hideQuantityColumn
          onSelectionChange={setSelectedProjectIds}
        />
      </Box>
    </Box>
  );
};

const PausedProjects = ({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
}: ProjectsTabFilterProps) => {
  const { projects, fetchProjects, isLoadingProjects, projectsError } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token } = useAuthStore();
  const [search, setSearch] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes("design"))
          .map((ws) => ws.id),
      ),
    [workstations],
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
  const pausedProjects = useMemo(() => {
    const base = projects.filter((p) => p.status === "On Hold");
    const searched =
      normalizedSearch.length === 0
        ? base
        : base.filter((p) => {
            const name = p.name?.toLowerCase() ?? "";
            const idTag = p.idTag?.toLowerCase() ?? "";
            const workstationNames = p.workstations
              .map((ws) => ws.name.toLowerCase())
              .join(" ");
            return (
              name.includes(normalizedSearch) ||
              idTag.includes(normalizedSearch) ||
              workstationNames.includes(normalizedSearch)
            );
          });
    return applyProjectTableFilters(searched, tableFilters, designStationIds);
  }, [projects, normalizedSearch, tableFilters, designStationIds]);

  useEffect(() => {
    onFilteredProjects(pausedProjects);
  }, [pausedProjects, onFilteredProjects]);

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
      {pausedProjects.length > 0 && <Box pt={5}>
        <Flex
          flexDirection={isMobile ? "column" : "row"}
          justifyContent="space-between"
          alignItems={isMobile ? "stretch" : "flex-start"}
          gap={4}>
          <Flex
            gap={2}
            alignItems="center"
            flex={isMobile ? undefined : 1}
            maxW={isMobile ? undefined : "460px"}
            w={isMobile ? "100%" : undefined}>
            <Box flex={1}>
              <Meta4ERPInputField
                icon={SearchIcon}
                type="text"
                placeholder="Search for project using project name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Filter onClick={onOpenFilter} />
          </Flex>

          <Flex alignItems="center" gap={4}>
            <Text fontSize="14px" color="#5E7490" fontWeight={500}>
              {selectedProjectIds.length} out of {pausedProjects.length}
            </Text>
            <ProjectBulkActionsMenu
              selectedIds={selectedProjectIds}
              trigger={
                <Meta4ERPButton
                  bg={selectedProjectIds.length > 0 ? "#111723" : "#8C9BB0"}
                  color="white"
                  cursor={
                    selectedProjectIds.length > 0 ? "pointer" : "not-allowed"
                  }
                  _hover={{
                    bg: selectedProjectIds.length > 0 ? "#1e2a3a" : "#8C9BB0",
                  }}>
                  Bulk Action
                  <ChevronDown size={16} style={{ marginLeft: 4 }} />
                </Meta4ERPButton>
              }
            />
          </Flex>
        </Flex>
      </Box>}

      <Box mt={{ base: 5, md: 7 }}>
        <ProjectsTable
          data={pausedProjects}
          projectsTab="all"
          designStationIds={designStationIds}
          onSelectionChange={setSelectedProjectIds}
        />
      </Box>
    </Box>
  );
};

const ArchivedProjects = ({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
}: ProjectsTabFilterProps) => {
  const { projects, fetchProjects, isLoadingProjects, projectsError } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token } = useAuthStore();
  const [search, setSearch] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes("design"))
          .map((ws) => ws.id),
      ),
    [workstations],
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
  const archivedProjects = useMemo(() => {
    const base = projects.filter((p) => p.status === "Archived");
    const searched =
      normalizedSearch.length === 0
        ? base
        : base.filter((p) => {
            const name = p.name?.toLowerCase() ?? "";
            const idTag = p.idTag?.toLowerCase() ?? "";
            const workstationNames = p.workstations
              .map((ws) => ws.name.toLowerCase())
              .join(" ");
            return (
              name.includes(normalizedSearch) ||
              idTag.includes(normalizedSearch) ||
              workstationNames.includes(normalizedSearch)
            );
          });
    return applyProjectTableFilters(searched, tableFilters, designStationIds);
  }, [projects, normalizedSearch, tableFilters, designStationIds]);

  useEffect(() => {
    onFilteredProjects(archivedProjects);
  }, [archivedProjects, onFilteredProjects]);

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
      {archivedProjects.length > 0 && <Box pt={5}>
        <Flex
          flexDirection={isMobile ? "column" : "row"}
          justifyContent="space-between"
          alignItems={isMobile ? "stretch" : "flex-start"}
          gap={4}>
          <Flex
            gap={2}
            alignItems="center"
            flex={isMobile ? undefined : 1}
            maxW={isMobile ? undefined : "460px"}
            w={isMobile ? "100%" : undefined}>
            <Box flex={1}>
              <Meta4ERPInputField
                icon={SearchIcon}
                type="text"
                placeholder="Search for project using project name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Filter onClick={onOpenFilter} />
          </Flex>

          <Flex alignItems="center" gap={4}>
            <Text fontSize="14px" color="#5E7490" fontWeight={500}>
              {selectedProjectIds.length} out of {archivedProjects.length}
            </Text>
            <ProjectBulkActionsMenu
              selectedIds={selectedProjectIds}
              trigger={
                <Meta4ERPButton
                  bg={selectedProjectIds.length > 0 ? "#111723" : "#8C9BB0"}
                  color="white"
                  cursor={
                    selectedProjectIds.length > 0 ? "pointer" : "not-allowed"
                  }
                  _hover={{
                    bg: selectedProjectIds.length > 0 ? "#1e2a3a" : "#8C9BB0",
                  }}>
                  Bulk Action
                  <ChevronDown size={16} style={{ marginLeft: 4 }} />
                </Meta4ERPButton>
              }
            />
          </Flex>
        </Flex>
      </Box>}

      <Box mt={{ base: 5, md: 7 }}>
        <ProjectsTable
          data={archivedProjects}
          projectsTab="all"
          designStationIds={designStationIds}
          onSelectionChange={setSelectedProjectIds}
        />
      </Box>
    </Box>
  );
};

export const ProjectScreen = () => {
  const [activeTab, setActiveTab] = useState<TabKey>("All");
  const [tableFilters, setTableFilters] = useState(defaultProjectTableFilters);
  const [tabProjects, setTabProjects] = useState<Project[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const { openNewProject } = useProjectStore();

  const tabSlug = activeTab.toLowerCase().replace(/\s+/g, "-");

  return (
    <Box>
      <BreadCrumb segments={[{ label: "Projects" }]} />

      <Flex my={5} justifyContent={"space-between"}>
        <Box color="#102A3C" fontSize="28px" fontWeight={600}>
          Projects
        </Box>
        <Flex gap={4} alignItems="center">
          <Meta4ERPButton
            px={7}
            py={2}
            icon={plusIcon}
            onClick={openNewProject}>
            Create New
          </Meta4ERPButton>
          <ExportProjectsMenu projects={tabProjects} filenameSlug={tabSlug} />
        </Flex>
      </Flex>
      <Flex borderBottom="1px solid #E2E8F0" mb={4}>
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          return (
            <Box
              key={tab}
              py={2}
              px={4}
              cursor="pointer"
              borderBottom={
                isActive ? "2px solid #1447E6" : "2px solid transparent"
              }
              onClick={() => setActiveTab(tab)}
              mr={2}>
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? "#111723" : "#4A5565"}>
                {tab}
              </Text>
            </Box>
          );
        })}
      </Flex>

      {activeTab === "All" && (
        <AllProjects
          tableFilters={tableFilters}
          onTableFiltersChange={setTableFilters}
          onFilteredProjects={setTabProjects}
          onOpenFilter={() => setFilterOpen(true)}
        />
      )}
      {activeTab === "Design" && (
        <DesignProjects
          tableFilters={tableFilters}
          onTableFiltersChange={setTableFilters}
          onFilteredProjects={setTabProjects}
          onOpenFilter={() => setFilterOpen(true)}
        />
      )}
      {activeTab === "Production Ready" && (
        <ProductionReadyProjects
          tableFilters={tableFilters}
          onTableFiltersChange={setTableFilters}
          onFilteredProjects={setTabProjects}
          onOpenFilter={() => setFilterOpen(true)}
        />
      )}
      {activeTab === "Production" && (
        <ProductionProjects
          tableFilters={tableFilters}
          onTableFiltersChange={setTableFilters}
          onFilteredProjects={setTabProjects}
          onOpenFilter={() => setFilterOpen(true)}
        />
      )}
      {activeTab === "Paused" && (
        <PausedProjects
          tableFilters={tableFilters}
          onTableFiltersChange={setTableFilters}
          onFilteredProjects={setTabProjects}
          onOpenFilter={() => setFilterOpen(true)}
        />
      )}
      {activeTab === "Archives" && (
        <ArchivedProjects
          tableFilters={tableFilters}
          onTableFiltersChange={setTableFilters}
          onFilteredProjects={setTabProjects}
          onOpenFilter={() => setFilterOpen(true)}
        />
      )}

      <ProjectsFilter
        isOpen={filterOpen}
        filters={tableFilters}
        onChange={setTableFilters}
        onClose={() => setFilterOpen(false)}
      />
    </Box>
  );
};
