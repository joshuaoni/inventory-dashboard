import { useEffect, useMemo } from "react";
import { ProjectsTable } from "../ProjectsTable";
import { TabContent } from "../TabContent";
import { useProjectsTab } from "../TabContent/useProjectsTab";
import { isFulfillmentStation, searchProjects } from "../utils";
import { applyProjectTableFilters } from "../../../utils/projectTableFilters";
import type { ProjectTableFiltersState } from "../../../utils/projectTableFilters";
import type { Project } from "../../../store/projectStore";
import type { TabKey } from "../TabBar";

interface DesignTabProps {
  tableFilters: ProjectTableFiltersState;
  onFilteredProjects: (projects: Project[]) => void;
  onOpenFilter: () => void;
  onTabChange?: (tab: TabKey) => void;
}

export function DesignTab({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
  onTabChange,
}: DesignTabProps) {
  const tab = useProjectsTab();
  const { assignedProjectIds } = tab;

  const filteredProjects = useMemo(() => {
    const baseList =
      assignedProjectIds !== null
        ? tab.projects.filter((p) => assignedProjectIds.has(p.id))
        : tab.projects;
    const searched = searchProjects(baseList, tab.normalizedSearch);
    const slice = searched.filter((p) => {
      if (p.status === "Archived") return false;
      if (p.status === "On Hold") return false;
      if (p.status === "Design Completed") return true;
      const isDesignOnly =
        p.workstations.length === 0 ||
        p.workstations.every(
          (ws) =>
            tab.designStationIds.has(ws.id) || isFulfillmentStation(ws),
        );
      return isDesignOnly && !p.productionRequired;
    });
    return applyProjectTableFilters(slice, tableFilters, tab.designStationIds);
  }, [
    tab.projects,
    tab.normalizedSearch,
    assignedProjectIds,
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
      renderTable={() => (
        <ProjectsTable
          data={filteredProjects}
          projectsTab="design"
          showReadyForProduction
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
