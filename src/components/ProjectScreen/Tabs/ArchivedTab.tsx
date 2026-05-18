import { useEffect, useMemo } from "react";
import { ProjectsTable } from "../ProjectsTable";
import { TabContent } from "../TabContent";
import { useProjectsTab } from "../TabContent/useProjectsTab";
import { searchProjects } from "../utils";
import { applyProjectTableFilters } from "../../../utils/projectTableFilters";
import type { ProjectTableFiltersState } from "../../../utils/projectTableFilters";
import type { Project } from "../../../store/projectStore";
import type { TabKey } from "../TabBar";

interface ArchivedTabProps {
  tableFilters: ProjectTableFiltersState;
  onFilteredProjects: (projects: Project[]) => void;
  onOpenFilter: () => void;
  onTabChange?: (tab: TabKey) => void;
}

export function ArchivedTab({
  tableFilters,
  onFilteredProjects,
  onOpenFilter,
  onTabChange,
}: ArchivedTabProps) {
  const tab = useProjectsTab();

  const filteredProjects = useMemo(() => {
    const base = tab.projects.filter((p) => p.status === "Archived");
    const searched = searchProjects(base, tab.normalizedSearch);
    return applyProjectTableFilters(searched, tableFilters, tab.designStationIds);
  }, [tab.projects, tab.normalizedSearch, tableFilters, tab.designStationIds]);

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
          onSelectionChange={tab.setSelectedProjectIds}
          onPageChange={tab.setPageItemCount}
          selectionResetKey={tab.tableResetKey}
          onTabChange={onTabChange}
        />
      )}
    />
  );
}
