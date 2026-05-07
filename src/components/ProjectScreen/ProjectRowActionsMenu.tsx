import { Box, Image, Menu, Portal, Text } from "@chakra-ui/react";
import { CircleCheck, Eye, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Project } from "../../store/projectStore";
import actionsIcon from "../../assets/icons/actions-icon.svg";
import doubleTick from "../../assets/icons/tick-double.svg";
import pauseIcon from "../../assets/icons/pause-icon2.svg";
import archiveIcon from "../../assets/icons/archive.svg";
import resumeIcon from "../../assets/icons/resume.svg";
import moveToProductionIcon from "../../assets/icons/move-to-production.svg";

export type ProjectsScreenTab =
  | "all"
  | "design"
  | "production_ready"
  | "production";

function isFulfillmentWorkstation(ws: { name?: string }): boolean {
  return ws.name?.trim().toLowerCase() === "fulfillment";
}

function isDesignOnlyRow(
  project: Project,
  designStationIds: Set<string>,
): boolean {
  if (designStationIds.size === 0) {
    return (project.workstations ?? []).length === 0;
  }
  const list = project.workstations ?? [];
  if (list.length === 0) return true;
  return list.every(
    (w) => designStationIds.has(w.id) || isFulfillmentWorkstation(w),
  );
}

function isProductionProjectForDisplay(
  project: Project,
  designStationIds: Set<string>,
): boolean {
  if (designStationIds.size === 0) return false;
  const list = project.workstations ?? [];
  if (list.length === 0) return false;
  return list.some(
    (w) => !designStationIds.has(w.id) && !isFulfillmentWorkstation(w),
  );
}

export interface ProjectRowActionsMenuProps {
  project: Project;
  projectsTab: ProjectsScreenTab;
  designStationIds: Set<string>;
  isAdmin: boolean;
  isAdminOrManager: boolean;
  isTeamLead: boolean;
  canPause: boolean;
  onEditDetails: (p: Project) => void;
  onEditQuantities: (p: Project) => void;
  onDelete: (p: Project) => void;
  onMarkDesignComplete: (p: Project) => void;
  onMarkProductionReady: (p: Project) => void;
  onMoveToProduction: (p: Project) => void;
  onMarkDelivered: (p: Project) => void;
  onPause: (p: Project) => void;
  onResume: (p: Project) => void;
  onArchive: (p: Project) => void;
}

export function ProjectRowActionsMenu({
  project,
  projectsTab,
  designStationIds,
  isAdmin,
  isAdminOrManager,
  isTeamLead,
  canPause,
  onEditDetails,
  onEditQuantities,
  onDelete,
  onMarkDesignComplete,
  onMarkProductionReady,
  onMoveToProduction,
  onMarkDelivered,
  onPause,
  onResume,
  onArchive,
}: ProjectRowActionsMenuProps) {
  const navigate = useNavigate();

  const designOnly = isDesignOnlyRow(project, designStationIds);
  const hasProduction = isProductionProjectForDisplay(project, designStationIds);
  const terminal =
    project.status === "Delivered" || project.status === "Archived";

  const showEditDetails = isAdmin && !terminal;

  const showEditQuantities =
    (isAdminOrManager || isTeamLead) &&
    !terminal &&
    (projectsTab === "all" ||
      projectsTab === "design" ||
      projectsTab === "production_ready" ||
      projectsTab === "production");

  const showDelete = isAdmin;

  const showMarkDesignComplete =
    isAdminOrManager &&
    designStationIds.size > 0 &&
    designOnly &&
    !project.productionRequired &&
    (projectsTab === "all" || projectsTab === "design") &&
    !terminal;

  const showMarkProductionReady =
    designStationIds.size > 0 &&
    designOnly &&
    !project.productionRequired &&
    (projectsTab === "all" || projectsTab === "design") &&
    !terminal &&
    project.status !== "Production done";

  const showMoveToProduction =
    designStationIds.size > 0 &&
    designOnly &&
    project.productionRequired === true &&
    !terminal &&
    (projectsTab === "all" || projectsTab === "production_ready");

  const showMarkDelivered =
    isAdminOrManager &&
    project.status === "Completed" &&
    hasProduction &&
    (projectsTab === "all" || projectsTab === "production");

  const hasStations = (project.workstations?.length ?? 0) > 0;
  const showPause =
    canPause &&
    hasStations &&
    project.status !== "On Hold" &&
    project.status !== "Production done" &&
    project.status !== "Completed" &&
    project.status !== "Delivered" &&
    project.status !== "Archived";
  const showResume = isAdminOrManager && project.status === "On Hold";
  const showArchive = isAdminOrManager && project.status !== "Archived";

  const hasPrimary =
    showEditDetails ||
    showEditQuantities ||
    showMarkDesignComplete ||
    showMarkProductionReady ||
    showMoveToProduction ||
    showMarkDelivered;
  const hasLifecycle = showPause || showResume || showArchive;
  const hasAny = hasPrimary || hasLifecycle || showDelete;

  if (!hasAny) {
    return (
      <Text
        fontSize="12px"
        color="#94A3B8"
        onClick={(e) => e.stopPropagation()}>
        —
      </Text>
    );
  }

  const itemStyles = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    px: "13px",
    py: "11px",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: 400,
    color: "#102A3C",
    lineHeight: "20px",
    whiteSpace: "nowrap" as const,
    cursor: "pointer",
    _hover: { bg: "#111723", color: "#D6EAF5", "& img": { filter: "brightness(0) invert(1)" } },
  };

  const dangerItemStyles = {
    ...itemStyles,
    color: "#DC2626",
    _hover: { bg: "#FEF2F2", color: "#DC2626" },
  };

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Box
          as="button"
          display="inline-flex"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}>
          <img
            src={actionsIcon}
            alt=""
            width={20}
            height={20}
            style={{ display: "block", cursor: "pointer" }}
          />
        </Box>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content
            bg="white"
            border="1px solid #E5E5E5"
            borderRadius="12px"
            boxShadow="0px 4px 16px rgba(0,0,0,0.12)"
            minW="260px"
            p="8px"
            zIndex={9999}
            onClick={(e) => e.stopPropagation()}>
            <Menu.Item
              value="view"
              {...itemStyles}
              onClick={() => navigate(`/projects/${project.id}`)}>
              <Eye size={16} />
              View Project
            </Menu.Item>

            {showEditDetails && (
              <Menu.Item
                value="edit-details"
                {...itemStyles}
                onClick={() => onEditDetails(project)}>
                <Pencil size={16} />
                Edit Project Details
              </Menu.Item>
            )}
            {showEditQuantities && (
              <Menu.Item
                value="edit-quantities"
                {...itemStyles}
                onClick={() => onEditQuantities(project)}>
                <Pencil size={16} />
                Edit Project Quantities
              </Menu.Item>
            )}
            {showMarkDesignComplete && (
              <Menu.Item
                value="mark-design-complete"
                {...itemStyles}
                onClick={() => onMarkDesignComplete(project)}>
                <Image src={doubleTick} alt="" w={4} h={4} />
                Mark Design Complete
              </Menu.Item>
            )}
            {showMarkProductionReady && (
              <Menu.Item
                value="mark-production-ready"
                {...itemStyles}
                onClick={() => onMarkProductionReady(project)}>
                <Image src={doubleTick} alt="" w={4} h={4} />
                {projectsTab === "design"
                  ? "Mark Design Completed"
                  : "Mark as Production Ready"}
              </Menu.Item>
            )}
            {showMoveToProduction && (
              <Menu.Item
                value="move-to-production"
                {...itemStyles}
                onClick={() => onMoveToProduction(project)}>
                <Image src={moveToProductionIcon} alt="" w={4} h={4} />
                Move to Production
              </Menu.Item>
            )}
            {showMarkDelivered && (
              <Menu.Item
                value="mark-delivered"
                {...itemStyles}
                onClick={() => onMarkDelivered(project)}>
                <CircleCheck size={16} />
                Mark as Delivered
              </Menu.Item>
            )}
            {showPause && (
              <Menu.Item
                value="pause"
                {...itemStyles}
                onClick={() => onPause(project)}>
                <Image src={pauseIcon} alt="" w={4} h={4} />
                {isAdminOrManager ? "Pause Project" : "Request Pause"}
              </Menu.Item>
            )}
            {showResume && (
              <Menu.Item
                value="resume"
                {...itemStyles}
                onClick={() => onResume(project)}>
                <Image src={resumeIcon} alt="" w={4} h={4} />
                Resume Project
              </Menu.Item>
            )}
            {showArchive && (
              <Menu.Item
                value="archive"
                {...itemStyles}
                onClick={() => onArchive(project)}>
                <Image src={archiveIcon} alt="" w={4} h={4} />
                Archive Project
              </Menu.Item>
            )}
            {showDelete && (
              <Menu.Item
                value="delete"
                {...dangerItemStyles}
                onClick={() => onDelete(project)}>
                <Trash2 size={16} />
                Delete
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}
