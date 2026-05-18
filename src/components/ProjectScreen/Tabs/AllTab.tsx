import { useEffect, useMemo } from "react";
import { ProjectsTable } from "../ProjectsTable";
import { TabContent } from "../TabContent";
import { useProjectsTab } from "../TabContent/useProjectsTab";
import { searchProjects } from "../utils";
import { applyProjectTableFilters } from "../../../utils/projectTableFilters";
import type { ProjectTableFiltersState } from "../../../utils/projectTableFilters";
import type { Project } from "../../../store/projectStore";
import type { TabKey } from "../TabBar";

interface AllTabProps {
  tableFilters: ProjectTableFiltersState;
  onFilteredProjects: (projects: Project[]) => void;
  onOpenFilter: () => void;
  onTabChange?: (tab: TabKey) => void;
}

export function AllTab({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
  onTabChange,
}: AllTabProps) {
  const tab = useProjectsTab();
  const { assignedProjectIds } = tab;

  const filteredProjects = useMemo(() => {
    const baseList =
      assignedProjectIds !== null
        ? tab.projects.filter((p) => assignedProjectIds.has(p.id))
        : tab.projects;
    const searched = searchProjects(baseList, tab.normalizedSearch);
    return applyProjectTableFilters(searched, tableFilters, tab.designStationIds);
  }, [
    tab.projects,
    tab.normalizedSearch,
    assignedProjectIds,
    tableFilters,
    tab.designStationIds,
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
          projectsTab="all"
          designStationIds={tab.designStationIds}
          showReadyForProduction
          onSelectionChange={tab.setSelectedProjectIds}
          onPageChange={tab.setPageItemCount}
          selectionResetKey={tab.tableResetKey}
          onTabChange={onTabChange}
        />
      )}
    />
  );
}
