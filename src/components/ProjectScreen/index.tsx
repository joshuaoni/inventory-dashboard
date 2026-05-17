import { Box } from "@chakra-ui/react";
import { useProjectScreen } from "./useProjectScreen";
import { ProjectScreenHeader } from "./Header";
import { ProjectScreenTabBar } from "./TabBar";
import { AllTab } from "./Tabs/AllTab";
import { DesignTab } from "./Tabs/DesignTab";
import { ProductionReadyTab } from "./Tabs/ProductionReadyTab";
import { ProductionTab } from "./Tabs/ProductionTab";
import { PausedTab } from "./Tabs/PausedTab";
import { ArchivedTab } from "./Tabs/ArchivedTab";
import { ProjectsFilter } from "./ProjectsFilter";

export const ProjectScreen = () => {
  const {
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
  } = useProjectScreen();

  const tabProps = {
    tableFilters,
    onFilteredProjects: setTabProjects,
    onOpenFilter: () => setFilterOpen(true),
    onTabChange: setActiveTab,
  };

  return (
    <Box>
      <ProjectScreenHeader
        tabProjects={tabProjects}
        tabSlug={tabSlug}
        onCreateNew={openNewProject}
      />
      <ProjectScreenTabBar activeTab={activeTab} onTabChange={setActiveTab} />

      {activeTab === "All" && <AllTab {...tabProps} />}
      {activeTab === "Design" && <DesignTab {...tabProps} />}
      {activeTab === "Production Ready" && (
        <ProductionReadyTab {...tabProps} />
      )}
      {activeTab === "Production" && <ProductionTab {...tabProps} />}
      {activeTab === "Paused" && <PausedTab {...tabProps} />}
      {activeTab === "Archives" && <ArchivedTab {...tabProps} />}

      <ProjectsFilter
        isOpen={filterOpen}
        filters={tableFilters}
        onChange={setTableFilters}
        onClose={() => setFilterOpen(false)}
      />
    </Box>
  );
};
