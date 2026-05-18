import { useEffect, useMemo } from "react";
import { ProjectsTable } from "../ProjectsTable";
import { TabContent } from "../TabContent";
import { useProjectsTab } from "../TabContent/useProjectsTab";
import { isFulfillmentStation, searchProjects } from "../utils";
import { applyProjectTableFilters } from "../../../utils/projectTableFilters";
import type { ProjectTableFiltersState } from "../../../utils/projectTableFilters";
import type { Project } from "../../../store/projectStore";
import type { TabKey } from "../TabBar";

interface ProductionTabProps {
  tableFilters: ProjectTableFiltersState;
  onFilteredProjects: (projects: Project[]) => void;
  onOpenFilter: () => void;
  onTabChange?: (tab: TabKey) => void;
}

export function ProductionTab({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
  onTabChange,
}: ProductionTabProps) {
  const tab = useProjectsTab();
  const { assignedProjectIds } = tab;

  const filteredProjects = useMemo(() => {
    const baseList =
      assignedProjectIds !== null
        ? tab.projects.filter((p) => assignedProjectIds.has(p.id))
        : tab.projects;
    const searched = searchProjects(baseList, tab.normalizedSearch);
    const slice = searched.filter(
      (p) =>
        p.status !== "Archived" &&
        p.workstations.length > 0 &&
        p.workstations.some(
          (ws) =>
            !tab.designStationIds.has(ws.id) && !isFulfillmentStation(ws),
        ),
    );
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
          projectsTab="production"
          designStationIds={tab.designStationIds}
          showOnlyProductionWorkstations
          onSelectionChange={tab.setSelectedProjectIds}
          onPageChange={tab.setPageItemCount}
          selectionResetKey={tab.tableResetKey}
          onTabChange={onTabChange}
        />
      )}
    />
  );
}
