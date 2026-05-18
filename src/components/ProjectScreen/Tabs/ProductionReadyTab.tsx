import { useEffect, useMemo } from "react";
import { ProjectsTable } from "../ProjectsTable";
import { TabContent } from "../TabContent";
import { useProjectsTab } from "../TabContent/useProjectsTab";
import { isFulfillmentStation, searchProjects } from "../utils";
import { applyProjectTableFilters } from "../../../utils/projectTableFilters";
import type { ProjectTableFiltersState } from "../../../utils/projectTableFilters";
import type { Project } from "../../../store/projectStore";
import type { TabKey } from "../TabBar";

interface ProductionReadyTabProps {
  tableFilters: ProjectTableFiltersState;
  onFilteredProjects: (projects: Project[]) => void;
  onOpenFilter: () => void;
  onTabChange?: (tab: TabKey) => void;
}

export function ProductionReadyTab({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
  onTabChange,
}: ProductionReadyTabProps) {
  const tab = useProjectsTab();

  const filteredProjects = useMemo(() => {
    const searched = searchProjects(tab.projects, tab.normalizedSearch);
    const slice = searched.filter((p) => {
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
    return applyProjectTableFilters(slice, tableFilters, tab.designStationIds);
  }, [
    tab.projects,
    tab.normalizedSearch,
    tab.designStationIds,
    tableFilters,
  ]);

  useEffect(() => {
    onFilteredProjects(filteredProjects);
  }, [filteredProjects, onFilteredProjects]);

  return (
    <TabContent
      projectCount={tab.pageItemCount}
      selectedProjectIds={tab.selectedProjectIds}
      onClearSelection={tab.clearSelection}
      isLoadingProjects={tab.isLoadingProjects}
      projectsError={tab.projectsError}
      search={tab.search}
      onSearchChange={tab.setSearch}
      isMobile={tab.isMobile}
      onOpenFilter={onOpenFilter}
      searchPlaceholder="Search for project"
      renderTable={() => (
        <ProjectsTable
          data={filteredProjects}
          projectsTab="production_ready"
          designStationIds={tab.designStationIds}
          showAddProductionWorkstationsOnly
          hideQuantityColumn
          onSelectionChange={tab.setSelectedProjectIds}
          onPageChange={tab.setPageItemCount}
          selectionResetKey={tab.tableResetKey}
          onTabChange={onTabChange}
        />
      )}
    />
  );
}
