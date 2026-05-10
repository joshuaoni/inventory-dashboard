import { useState } from "react";
import { useProjectStore } from "../../store";
import {
  defaultProjectTableFilters,
  type ProjectTableFiltersState,
} from "../../utils/projectTableFilters";
import { type TabKey } from "./TabBar";
import type { Project } from "../../store/projectStore";

export function useProjectScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>("All");
  const [tableFilters, setTableFilters] = useState<ProjectTableFiltersState>(
    defaultProjectTableFilters,
  );
  const [tabProjects, setTabProjects] = useState<Project[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const { openNewProject } = useProjectStore();

  const tabSlug = activeTab.toLowerCase().replace(/\s+/g, "-");

  return {
    activeTab,
    setActiveTab,
    tableFilters,
    setTableFilters,
    tabProjects,
    setTabProjects,
    filterOpen,
    setFilterOpen,
    openNewProject,
    tabSlug,
  };
}
