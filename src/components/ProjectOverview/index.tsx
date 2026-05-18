import { Box, Text } from "@chakra-ui/react";
import { Meta4Loader } from "../ui/Meta4Loader";
import { BreadCrumb } from "../ui/Breadcrumb";
import { TabShell } from "../ui/TabShell";
import { TransferTimelineTabs } from "../ui/GroupTab";
import { EditProjectModal } from "../ProjectScreen/EditProjectModal";
import { useProjectOverview } from "./useProjectOverview";
import { ProjectOverviewHeader } from "./Header";
import { ProjectDetailsGrid } from "./DetailsGrid";
import { DescriptionBlock } from "./DescriptionBlock";
import { SectionTabs } from "./SectionTabs";
import { WorkstationsTimeline } from "./WorkstationsTimeline";

interface ProjectOverviewProps {
  projectId?: string;
}

export const ProjectOverview = ({ projectId }: ProjectOverviewProps) => {
  const {
    displayProject,
    isLoading,
    error,
    isAdmin,
    isEditOpen,
    setIsEditOpen,
    workstationSectionTab,
    setWorkstationSectionTab,
    openEdit,
    refreshProject,
  } = useProjectOverview(projectId);

  if (isLoading && !displayProject) {
    return (
      <Box
        bg="#FFFFFF"
        minH="100vh"
        p={{ base: 4, md: 5 }}
        display="flex"
        alignItems="center"
        justifyContent="center">
        <Meta4Loader size={60} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box bg="#FFFFFF" minH="100vh" p={{ base: 4, md: 5 }}>
        <Text color="red.500" fontSize="22px" fontWeight={500}>
          {error}
        </Text>
      </Box>
    );
  }

  if (!displayProject) {
    return (
      <Box bg="#FFFFFF" minH="100vh" p={{ base: 4, md: 5 }}>
        <Text color="black" fontSize="22px" fontWeight={500}>
          Project not found
        </Text>
      </Box>
    );
  }

  return (
    <Box bg="#F9FAFB" minH="100vh" py={{ base: 4, md: 5 }}>
      <Box m={4}>
        <BreadCrumb
          segments={[
            { label: "Projects", href: "/projects" },
            { label: displayProject.name },
          ]}
        />
      </Box>

      <ProjectOverviewHeader
        project={displayProject}
        isAdmin={isAdmin}
        onEditDetails={openEdit}
      />

      <ProjectDetailsGrid project={displayProject} />

      <Box mt={0}>
        <DescriptionBlock description={displayProject.description} />
        <SectionTabs
          activeTab={workstationSectionTab}
          onTabChange={setWorkstationSectionTab}
        />
      </Box>

      {workstationSectionTab === "workstations" && (
        <TabShell px={7}>
          <TransferTimelineTabs
            projectId={projectId ?? ""}
            project={displayProject}
          />
        </TabShell>
      )}

      {workstationSectionTab === "workstations-timeline" && (
        <Box px={7}>
          <WorkstationsTimeline
            projectId={projectId ?? ""}
            project={displayProject}
          />
        </Box>
      )}

      {isEditOpen && (
        <EditProjectModal
          project={displayProject}
          onClose={() => setIsEditOpen(false)}
          onAfterSave={refreshProject}
        />
      )}

    </Box>
  );
};
