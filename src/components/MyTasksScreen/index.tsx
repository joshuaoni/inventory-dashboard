import { useState, useMemo } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { ProjectScreenTabBar, type TabKey } from "../ProjectScreen/TabBar";
import { TabContent } from "../ProjectScreen/TabContent";
import { useProjectsTab } from "../ProjectScreen/TabContent/useProjectsTab";
import { ProjectsTable } from "../ProjectScreen/ProjectsTable";
import { ProjectsFilter } from "../ProjectScreen/ProjectsFilter";
import { isFulfillmentStation, searchProjects } from "../ProjectScreen/utils";
import {
  applyProjectTableFilters,
  defaultProjectTableFilters,
  type ProjectTableFiltersState,
} from "../../utils/projectTableFilters";
import { useAuthStore } from "../../store/authStore";

export function MyTasksScreen() {
  const { currentUserProfile } = useAuthStore();
  const userId = currentUserProfile?.id ?? "";
  const userName = currentUserProfile
    ? `${currentUserProfile.firstName} ${currentUserProfile.lastName}`
    : "Staff";

  const [activeTab, setActiveTab] = useState<TabKey>("All");
  const [filterOpen, setFilterOpen] = useState(false);
  const [tableFilters, setTableFilters] =
    useState<ProjectTableFiltersState>(defaultProjectTableFilters);

  const tab = useProjectsTab();

  const staffProjects = useMemo(() => {
    if (!userId) return [];
    return tab.projects.filter((p) =>
      p.workstations.some((ws) => ws.assignedToIds?.includes(userId)),
    );
  }, [tab.projects, userId]);

  const filteredProjects = useMemo(() => {
    const searched = searchProjects(staffProjects, tab.normalizedSearch);
    let slice = searched;

    if (activeTab === "Design") {
      slice = searched.filter((p) => {
        if (p.status === "Archived") return false;
        if (p.status === "Design Completed") return true;
        const isDesignOnly =
          p.workstations.length === 0 ||
          p.workstations.every(
            (ws) =>
              tab.designStationIds.has(ws.id) || isFulfillmentStation(ws),
          );
        return isDesignOnly && !p.productionRequired;
      });
    } else if (activeTab === "Production Ready") {
      slice = searched.filter((p) => {
        if (p.status === "Archived" || p.status === "Design Completed")
          return false;
        const isDesignOnly =
          p.workstations.length === 0 ||
          p.workstations.every(
            (ws) =>
              tab.designStationIds.has(ws.id) || isFulfillmentStation(ws),
          );
        return isDesignOnly && p.productionRequired === true;
      });
    } else if (activeTab === "Production") {
      slice = searched.filter(
        (p) =>
          p.status !== "Archived" &&
          p.workstations.length > 0 &&
          p.workstations.some(
            (ws) =>
              !tab.designStationIds.has(ws.id) && !isFulfillmentStation(ws),
          ),
      );
    } else if (activeTab === "Paused") {
      slice = searched.filter((p) => p.status === "On Hold");
    } else if (activeTab === "Archives") {
      slice = searched.filter((p) => p.status === "Archived");
    }

    return applyProjectTableFilters(slice, tableFilters, tab.designStationIds);
  }, [
    staffProjects,
    tab.normalizedSearch,
    tab.designStationIds,
    activeTab,
    tableFilters,
  ]);

  const handleTabChange = (newTab: TabKey) => {
    setActiveTab(newTab);
    tab.setSearch("");
    tab.setSelectedProjectIds([]);
  };

  const tabTableProps = useMemo(() => {
    switch (activeTab) {
      case "Design":
        return {
          projectsTab: "design" as const,
          showReadyForProduction: true,
          hideQuantityColumn: true,
        };
      case "Production Ready":
        return {
          projectsTab: "production_ready" as const,
          designStationIds: tab.designStationIds,
          showAddProductionWorkstationsOnly: true,
          hideQuantityColumn: true,
        };
      case "Production":
        return {
          projectsTab: "production" as const,
          designStationIds: tab.designStationIds,
          showOnlyProductionWorkstations: true,
        };
      default:
        return {
          projectsTab: "all" as const,
          designStationIds: tab.designStationIds,
          showReadyForProduction: true,
        };
    }
  }, [activeTab, tab.designStationIds]);

  return (
    <Box>
      <Flex justifyContent="space-between" alignItems="flex-end" mb={2}>
        <Box>
          <Text
            fontSize="28px"
            fontWeight={600}
            color="#102A3C"
            letterSpacing="-0.02em">
            My Tasks
          </Text>
          <Text fontSize="14px" color="#5E7490" mt={1}>
            Projects assigned to {userName}
          </Text>
        </Box>
      </Flex>

      <ProjectScreenTabBar activeTab={activeTab} onTabChange={handleTabChange} />

      <TabContent
        projectCount={filteredProjects.length}
        selectedProjectIds={tab.selectedProjectIds}
        onClearSelection={tab.clearSelection}
        isLoadingProjects={tab.isLoadingProjects}
        projectsError={tab.projectsError}
        search={tab.search}
        onSearchChange={tab.setSearch}
        isMobile={tab.isMobile}
        onOpenFilter={() => setFilterOpen(true)}
        renderTable={() => (
          <ProjectsTable
            data={filteredProjects}
            assignedToId={userId}
            onSelectionChange={tab.setSelectedProjectIds}
            {...tabTableProps}
          />
        )}
      />

      <ProjectsFilter
        isOpen={filterOpen}
        filters={tableFilters}
        onChange={setTableFilters}
        onClose={() => setFilterOpen(false)}
      />
    </Box>
  );
}
