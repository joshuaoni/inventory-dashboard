import { Box, Flex } from "@chakra-ui/react";
import { BreadCrumb } from "../../ui/Breadcrumb";
import { Meta4ERPButton } from "../../ui/Meta4ERPButton";
import { ExportProjectsMenu } from "../ExportProjectsMenu";
import plusIcon from "../../../assets/icons/plus.svg";
import type { Project } from "../../../store/projectStore";

interface ProjectScreenHeaderProps {
  tabProjects: Project[];
  tabSlug: string;
  onCreateNew: () => void;
}

export function ProjectScreenHeader({
  tabProjects,
  tabSlug,
  onCreateNew,
}: ProjectScreenHeaderProps) {
  return (
    <>
      <BreadCrumb segments={[{ label: "Projects" }]} />
      <Flex my={5} justifyContent="space-between">
        <Box color="#102A3C" fontSize="28px" fontWeight={600}>
          Projects
        </Box>
        <Flex gap={4} alignItems="center">
          <Meta4ERPButton px={7} py={2} icon={plusIcon} onClick={onCreateNew}>
            Create New
          </Meta4ERPButton>
          <ExportProjectsMenu projects={tabProjects} filenameSlug={tabSlug} />
        </Flex>
      </Flex>
    </>
  );
}
