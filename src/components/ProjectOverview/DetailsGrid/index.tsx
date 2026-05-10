import { Box, Flex } from "@chakra-ui/react";
import { DetailRow } from "./DetailRow";
import { StatusBadge } from "./StatusBadge";
import type { Project } from "../../../store/projectStore";
import { formatDate } from "../../../utils/dateFormat";
import calendarIcon from "../../../assets/icons/calendar.svg";
import projectStartPointIcon from "../../../assets/icons/project-start-point.svg";
import projectsIcon from "../../../assets/icons/projects.svg";
import userIcon from "../../../assets/icons/user-circle.svg";
import statusIcon from "../../../assets/icons/new-status.svg";
import projectTypeIcon from "../../../assets/icons/project-type.svg";

interface ProjectDetailsGridProps {
  project: Project;
}

const COLUMN_GRID = {
  flex: 1,
  display: "grid" as const,
  gridTemplateColumns: "auto 1fr",
  rowGap: 5,
  columnGap: "56px",
  alignItems: "center",
};

export function ProjectDetailsGrid({ project }: ProjectDetailsGridProps) {
  const startPoint =
    project.designWorkflowMode !== undefined || project.designStarted
      ? "Design"
      : "Production";

  const quantityValue = project.quantity
    ? `${project.quantity} units`
    : "—";

  const startDateValue = project.dateStarted
    ? formatDate(project.dateStarted)
    : "—";

  const projectTypeValue =
    project.projectType === "CLIENT"
      ? "External"
      : project.projectType === "INTERNAL"
        ? "Internal"
        : "—";

  const componentsValue =
    (project.components?.length ?? 0) > 0
      ? project.components!.join(", ")
      : "—";

  return (
    <Box
      bg="white"
      mt={5}
      border="1px solid #E5E5E5"
      borderRadius="2px"
      px={7}
      py={12}
      color="#4A5565">
      <Flex
        gap={8}
        alignItems="flex-start"
        flexDirection={{ base: "column", md: "row" }}>
        <Box {...COLUMN_GRID}>
          <DetailRow
            icon={projectStartPointIcon}
            label="Project Start Point"
            value={startPoint}
          />
          <DetailRow
            icon={projectsIcon}
            label="Quantity Ordered"
            value={quantityValue}
          />
          <DetailRow
            icon={calendarIcon}
            label="Start Date"
            value={startDateValue}
          />
          <DetailRow
            icon={calendarIcon}
            label="End Date"
            value={project.deadline || "—"}
          />
        </Box>

        <Box {...COLUMN_GRID}>
          <DetailRow
            icon={userIcon}
            label="Created By"
            value={project.createdBy || "—"}
          />
          <DetailRow
            icon={projectTypeIcon}
            label="Project Type"
            value={projectTypeValue}
          />
          <DetailRow
            icon={projectsIcon}
            label="Project Component"
            value={componentsValue}
          />
          <DetailRow
            icon={statusIcon}
            label="Status"
            value={<StatusBadge status={project.status} />}
          />
        </Box>
      </Flex>
    </Box>
  );
}
