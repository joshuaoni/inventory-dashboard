import {
  Box,
  Flex,
  Text,
  useMediaQuery,
  Button,
  Textarea,
  Portal,
  Input,
} from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from "../ui/Meta4ERPTable";
import type { Project, Workstation } from "../../store/projectStore";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { useProjectStore } from "../../store";
import { useAuthStore } from "../../store/authStore";
import { Checkbox } from "@chakra-ui/react";
import {
  resumeProject,
  requestPauseProject,
  deliverProject,
  archiveProject,
  addProductionStationsToProject,
  markProjectProductionReady,
  updateProject,
  updateProjectQuantities,
  type ProjectComponentOption,
} from "../../api/projects";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import {
  COMPONENT_OPTIONS,
  PROJECT_TAG_OPTIONS,
} from "../NewProjectPopup/ProjectDetailsForm";
import { useWorkstationStore } from "../../store/workstationStore";
import { usePersonnelStore } from "../../store/personnelStore";
import { formatDate } from "../../utils/dateFormat";
import { SelectDate } from "../NewProjectPopup/SelectDate";
import { assignStaffToStation } from "../../api/workstations";
import expandIcon from "../../assets/icons/expand-icon.svg";
import { routerLinkBlockStyle } from "../RouterLinkChakra";
import { EditProjectQuantityModal } from "../ProjectOverview/EditProjectQuantityModal";
import type {
  EditProjectQuantitySection,
  EditProjectQuantityValues,
} from "../NewProjectPopup/EditProjectQuantityPopup";

/** Parent projects screen tab — row actions are filtered by tab + project state. */
export type ProjectsScreenTab =
  | "all"
  | "design"
  | "production_ready"
  | "production";

interface ProjectsTableProps {
  data: Project[];
  /** Current tab on the projects screen; controls which actions appear per row. */
  projectsTab?: ProjectsScreenTab;
  /** When true, design projects show "Mark as production ready" in the action menu. */
  showReadyForProduction?: boolean;
  /** When true, show only "Move to production" (Production ready tab – already marked ready). */
  showAddProductionWorkstationsOnly?: boolean;
  /** When set with showOnlyProductionWorkstations, workstations column shows only production (non-design) stations. */
  designStationIds?: Set<string>;
  /** When true and designStationIds is set, filter displayed workstations to production only (e.g. on Production tab). */
  showOnlyProductionWorkstations?: boolean;
  /** When true, hide the Quantity column (e.g. for Design tab where quantity is not used). */
  hideQuantityColumn?: boolean;
  /** When true and designStationIds is set, hide zero-quantity workstations for production projects. */
  hideZeroQuantityWorkstationsForProductionProjects?: boolean;
}

const ThreeDotsIcon = () => (
  <Box
    as="svg"
    width="20px"
    height="20px"
    fill="none"
    cursor="pointer"
    display="flex"
    alignItems="center"
    justifyContent="center"
    _hover={{ opacity: 0.7 }}>
    <circle cx="12" cy="5" r="2" fill="#4A5565" />
    <circle cx="12" cy="12" r="2" fill="#4A5565" />
    <circle cx="12" cy="19" r="2" fill="#4A5565" />
  </Box>
);

const STATUS_COLORS: Record<string, string> = {
  "In Progress": "#F59E0B",
  "Production done": "#0F766E",
  Completed: "#111723",
  "On Hold": "#EF4444",
  Delivered: "#059669",
  Archived: "#6B7280",
};

function isFulfillmentWorkstation(ws: { name?: string }): boolean {
  return ws.name?.trim().toLowerCase() === "fulfillment";
}

/** Same shape as Project Overview → EditProjectQuantityModal. */
function buildEditQuantitySectionsFromProject(
  project: Project,
): EditProjectQuantitySection[] {
  return (project.workstations ?? []).map((ws) => ({
    id: ws.id,
    name: ws.name,
    incomingQuantity: ws.incomingQuantity ?? ws.quantity ?? 0,
  }));
}

/** Matches Production tab: project has at least one non-design, non-fulfillment workstation. */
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

function getDisplayedWorkstations(
  item: Project,
  options: {
    designStationIds?: Set<string>;
    showOnlyProductionWorkstations?: boolean;
  },
): Project["workstations"] {
  const { designStationIds, showOnlyProductionWorkstations } = options;
  const rawList = item.workstations?.length ? item.workstations : [];
  const filterToProduction = Boolean(
    showOnlyProductionWorkstations && designStationIds,
  );
  let list =
    filterToProduction && designStationIds
      ? rawList.filter((ws) => !designStationIds.has(ws.id))
      : rawList;
  // Workstations column: only stations with quantity > 0 (same value shown in chip parens).
  list = list.filter((ws) => (ws.quantity ?? 0) > 0);
  return list;
}

/** At most 2 stations with quantity in the cell (expand shows full list). All tabs including design. */
function getWorkstationsPreview(list: Workstation[]): Workstation[] {
  if (list.length > 2) return list.slice(0, 2);
  return list;
}

/** Preview shows at most 2 chips, stacked in one column. */
function splitPreviewIntoColumns(visible: Workstation[]): Workstation[][] {
  if (visible.length === 0) return [];
  return [visible];
}

function WorkstationChipsStackedColumns({
  workstations,
  hideQuantityColumn,
  density,
}: {
  workstations: Workstation[];
  hideQuantityColumn: boolean;
  density: "table" | "mobile";
}) {
  const gapY = density === "table" ? 1.5 : 1;
  const gapX = density === "table" ? 2 : 1.5;
  const cols = splitPreviewIntoColumns(workstations);
  const px = density === "table" ? 2 : 1.5;
  const py = density === "table" ? 1 : 0.5;
  const fontSize = density === "table" ? "sm" : "xs";
  const borderRadius = density === "table" ? "6px" : "6px";

  const chip = (ws: Workstation) => (
    <Box
      key={ws.id}
      as="span"
      display="inline-block"
      w="fit-content"
      maxW="100%"
      px={px}
      py={py}
      bg="#E9EEF9"
      color="#101828"
      fontSize={fontSize}
      fontWeight={500}
      textAlign="center"
      lineHeight="1.25"
      borderRadius={borderRadius}
      whiteSpace="normal"
      wordBreak="break-word"
      overflow="visible"
      textOverflow="clip">
      {ws.name}
      {hideQuantityColumn ? "" : ` (${ws.quantity ?? 0})`}
    </Box>
  );

  return (
    <Flex
      align="center"
      gap={gapX}
      w="fit-content"
      maxW="100%"
      minW={0}
      flexWrap="wrap"
      overflow="visible">
      {cols.map((col, idx) => (
        <Flex key={idx} direction="column" gap={gapY} alignItems="flex-start">
          {col.map(chip)}
        </Flex>
      ))}
    </Flex>
  );
}

const getColumns = (
  options: {
    designStationIds?: Set<string>;
    showOnlyProductionWorkstations?: boolean;
    hideQuantityColumn?: boolean;
    onOpenAllWorkstations?: (project: Project) => void;
  } = {},
): TableColumn<Project>[] => {
  const {
    designStationIds,
    showOnlyProductionWorkstations,
    hideQuantityColumn = false,
    onOpenAllWorkstations,
  } = options;

  const columns: TableColumn<Project>[] = [
    {
      key: "name",
      label: "Project",
      render: (item) => (
        <Link
          to={`/projects/${item.id}`}
          style={routerLinkBlockStyle}
          onClick={(e) => e.stopPropagation()}>
          <Box cursor="pointer">
            <Flex alignItems="center" gap={2} flexWrap="wrap">
              <Text
                color="#111723"
                fontWeight={500}
                _hover={{ textDecoration: "underline" }}>
                {item.name}
              </Text>
              {item.projectTag === "PROTOTYPE" && (
                <Box
                  as="span"
                  px={2}
                  py={0.5}
                  borderRadius="6px"
                  bg="#E0F2F1"
                  color="#0D9488"
                  fontSize="xs"
                  fontWeight={600}>
                  PT
                </Box>
              )}
              {item.projectTag === "MASS_PRODUCTION" && (
                <Box
                  as="span"
                  px={2}
                  py={0.5}
                  borderRadius="6px"
                  bg="#DBEAFE"
                  color="#1D4ED8"
                  fontSize="xs"
                  fontWeight={600}>
                  MP
                </Box>
              )}
            </Flex>
            <Text fontSize="xs" color="#4A5565" mt={0.5}>
              {item.idTag}
            </Text>
          </Box>
        </Link>
      ),
    },
    ...(hideQuantityColumn
      ? []
      : [
          {
            key: "quantityOrdered" as const,
            label: "Qty ordered",
            render: (item: Project) => (
              <Text fontSize="sm" color="#111723">
                {item.quantityOrdered ?? item.quantity ?? 0}
              </Text>
            ),
          },
          {
            key: "quantityProduced" as const,
            label: "Qty produced",
            render: (item: Project) => (
              <Text fontSize="sm" color="#111723">
                {item.quantityProduced ?? 0}
              </Text>
            ),
          },
          {
            key: "quantityDelivered" as const,
            label: "Qty delivered",
            render: (item: Project) => (
              <Text fontSize="sm" color="#111723">
                {item.quantityDelivered ?? 0}
              </Text>
            ),
          },
        ]),
    {
      key: "workstations",
      label: "Workstations",
      maxWidth: "320px",
      width: "20%",
      cellProps: {
        overflow: "visible",
        whiteSpace: "normal",
        verticalAlign: "middle",
      },
      render: (item) => {
        const allWs = item.workstations ?? [];
        if (allWs.length === 0) return null;
        const list = getDisplayedWorkstations(item, {
          designStationIds,
          showOnlyProductionWorkstations,
        });
        const visible = getWorkstationsPreview(list);
        return (
          <Flex
            align="center"
            justify="space-between"
            gap={1.5}
            w="100%"
            minW={0}
            maxW="100%"
            flexWrap="wrap"
            overflow="visible">
            {list.length > 0 ? (
              <WorkstationChipsStackedColumns
                workstations={visible}
                hideQuantityColumn={hideQuantityColumn}
                density="table"
              />
            ) : (
              <Box flex="1" minW={0} />
            )}
            {onOpenAllWorkstations ? (
              <button
                type="button"
                aria-label="View all workstations"
                title="View all workstations"
                style={{
                  flexShrink: 0,
                  padding: 4,
                  lineHeight: 0,
                  borderRadius: 6,
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "#F1F5F9";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  onOpenAllWorkstations(item);
                }}>
                <img
                  src={expandIcon}
                  alt=""
                  width={18}
                  height={18}
                  style={{ display: "block" }}
                />
              </button>
            ) : null}
          </Flex>
        );
      },
    },
    {
      key: "dateStarted",
      label: "Start Date",
      render: (item) => (
        <Text color="#111723" fontSize="sm">
          {item.rawStartDate ||
          item.dateStarted ||
          item.rawCreatedAt ||
          item.createdDate
            ? formatDate(
                item.rawStartDate ||
                  item.dateStarted ||
                  item.rawCreatedAt ||
                  item.createdDate,
              )
            : "—"}
        </Text>
      ),
    },
    {
      key: "deadline",
      label: "Due Date",
      render: (item) => {
        const isOverdue =
          item.rawDeadline && new Date(item.rawDeadline) < new Date();
        return (
          <Text
            color={isOverdue ? "red.500" : "#111723"}
            fontSize="sm"
            fontWeight={isOverdue ? 600 : undefined}>
            {item.deadline ?? "—"}
          </Text>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      render: (item) => (
        <Box
          as="span"
          px={2}
          py={1}
          borderRadius="full"
          bg={`${STATUS_COLORS[item.status]}20`}
          color={STATUS_COLORS[item.status]}
          fontSize="sm">
          {item.status}
        </Box>
      ),
    },
  ];
  return columns;
};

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

function ActionMenuRow({
  label,
  color = "#111723",
  hoverBg = "#F3F4F6",
  onPick,
}: {
  label: string;
  color?: string;
  hoverBg?: string;
  onPick: () => void;
}) {
  return (
    <Box
      px={3}
      py={2}
      cursor="pointer"
      _hover={{ bg: hoverBg }}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        onPick();
      }}>
      <Text fontSize="13px" color={color}>
        {label}
      </Text>
    </Box>
  );
}

/** Row ⋮ menu: contextual actions by tab + project state (pause/archive kept below workflow items). */
const ProjectRowActionsMenu = ({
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
  onMarkProductionReady,
  onMoveToProduction,
  onMarkDelivered,
  onPause,
  onResume,
  onArchive,
}: {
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
  onMarkProductionReady: (p: Project) => void;
  onMoveToProduction: (p: Project) => void;
  onMarkDelivered: (p: Project) => void;
  onPause: (p: Project) => void;
  onResume: (p: Project) => void;
  onArchive: (p: Project) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = 220;
      const left = Math.min(rect.left - 40, window.innerWidth - menuWidth - 8);
      setPos({ top: rect.bottom + 4, left: Math.max(8, left) });
    }
    setOpen((v) => !v);
  };

  const designOnly = isDesignOnlyRow(project, designStationIds);
  const hasProduction = isProductionProjectForDisplay(
    project,
    designStationIds,
  );
  const terminal =
    project.status === "Delivered" || project.status === "Archived";

  const showEditDetails = isAdmin;

  const showEditQuantities =
    (isAdminOrManager || isTeamLead) &&
    !terminal &&
    (projectsTab === "all" ||
      projectsTab === "design" ||
      projectsTab === "production_ready" ||
      projectsTab === "production");

  const showDelete = isAdmin && project.status !== "Archived";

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
  const showArchive = isAdminOrManager && project.status === "Delivered";

  const hasPrimary =
    showEditDetails ||
    showEditQuantities ||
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

  const close = () => setOpen(false);

  return (
    <>
      <Box
        ref={triggerRef}
        onClick={toggle}
        onPointerDown={(e) => e.stopPropagation()}>
        <ThreeDotsIcon />
      </Box>
      {open && pos && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${pos.top}px`}
            left={`${pos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="8px"
            boxShadow="0 4px 12px rgba(0,0,0,0.1)"
            zIndex={9999}
            minW="200px"
            py={1}
            onClick={(e) => e.stopPropagation()}>
            {showEditDetails && (
              <ActionMenuRow
                label="Edit project details"
                onPick={() => {
                  close();
                  onEditDetails(project);
                }}
              />
            )}
            {showEditQuantities && (
              <ActionMenuRow
                label="Edit project quantities"
                onPick={() => {
                  close();
                  onEditQuantities(project);
                }}
              />
            )}
            {showMarkProductionReady && (
              <ActionMenuRow
                label="Mark as production-ready"
                color="#1447E6"
                hoverBg="#E3F2FD"
                onPick={() => {
                  close();
                  onMarkProductionReady(project);
                }}
              />
            )}
            {showMoveToProduction && (
              <ActionMenuRow
                label="Move to production"
                color="#2E7D32"
                hoverBg="#E8F5E9"
                onPick={() => {
                  close();
                  onMoveToProduction(project);
                }}
              />
            )}
            {showMarkDelivered && (
              <ActionMenuRow
                label="Mark as delivered"
                color="#059669"
                hoverBg="#D1FAE5"
                onPick={() => {
                  close();
                  onMarkDelivered(project);
                }}
              />
            )}
            {hasLifecycle && hasPrimary && (
              <Box borderTop="1px solid #E5E7EB" my={1} />
            )}
            {showPause && (
              <ActionMenuRow
                label={isAdminOrManager ? "Pause project" : "Request pause"}
                color="#92400E"
                hoverBg="#FEF3C7"
                onPick={() => {
                  close();
                  onPause(project);
                }}
              />
            )}
            {showResume && (
              <ActionMenuRow
                label="Resume project"
                color="#2E7D32"
                hoverBg="#E8F5E9"
                onPick={() => {
                  close();
                  onResume(project);
                }}
              />
            )}
            {showArchive && (
              <ActionMenuRow
                label="Archive"
                color="#6B7280"
                hoverBg="#F3F4F6"
                onPick={() => {
                  close();
                  onArchive(project);
                }}
              />
            )}
            {showDelete && (
              <>
                {(hasPrimary || hasLifecycle) && (
                  <Box borderTop="1px solid #E5E7EB" my={1} />
                )}
                <ActionMenuRow
                  label="Delete project"
                  color="#B91C1C"
                  hoverBg="#FEE2E2"
                  onPick={() => {
                    close();
                    onDelete(project);
                  }}
                />
              </>
            )}
          </Box>
        </Portal>
      )}
    </>
  );
};

// Modal: select production workstations then assign timeline (backend: PATCH add-production-stations)
export const ReadyForProductionModal = ({
  project,
  onClose,
  onSuccess,
}: {
  project: Project;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [quantityInput, setQuantityInput] = useState(
    project.quantity != null && project.quantity > 0
      ? String(project.quantity)
      : "",
  );
  const [workstationDates, setWorkstationDates] = useState<
    Record<string, { startDate: string; endDate: string }>
  >({});
  const [assignedStaff, setAssignedStaff] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { fetchPersonnels } = usePersonnelStore();
  const { fetchProjects, openSuccessPopup } = useProjectStore();

  const SPECIAL_STATIONS = ["omole-finished-store", "fulfillment"];
  const productionWorkstations = useMemo(
    () =>
      workstations.filter(
        (ws) =>
          ws.stationType !== "design" &&
          !SPECIAL_STATIONS.includes(ws.name?.trim().toLowerCase()),
      ),
    [workstations],
  );

  const selectedWorkstations = useMemo(
    () =>
      productionWorkstations
        .filter((ws) => selected[ws.id])
        .map((ws) => ({ id: ws.id, name: ws.name })),
    [productionWorkstations, selected],
  );

  const projectStartDate = project.rawStartDate?.slice(0, 10) ?? "";
  const projectEndDate =
    project.rawDeadline?.slice(0, 10) ?? project.deadline ?? "";

  const timelineValid = useMemo(() => {
    return selectedWorkstations.every((ws) => {
      const d = workstationDates[ws.id];
      if (!d?.startDate && !d?.endDate) return true;
      if (!d.startDate || !d.endDate) return true;
      if (d.endDate < d.startDate) return false;
      return true;
    });
  }, [selectedWorkstations, workstationDates]);

  useEffect(() => {
    if (token && workstations.length === 0) fetchWorkstations(token);
  }, [token, workstations.length, fetchWorkstations]);

  useEffect(() => {
    if (step === 1 && token) {
      void fetchPersonnels(token);
    }
  }, [step, token, fetchPersonnels]);

  const handleNext = () => {
    const selectedIds = selectedWorkstations.map((ws) => ws.id);
    if (selectedIds.length === 0) {
      setError("Select at least one production workstation.");
      return;
    }
    const qty = quantityInput.trim() ? parseInt(quantityInput.trim(), 10) : NaN;
    if (!Number.isInteger(qty) || qty <= 0) {
      setError("Enter a valid quantity before moving to production.");
      return;
    }
    setError("");
    setStep(1);
  };

  const handleSubmit = async () => {
    if (!timelineValid) return;
    const qty = quantityInput.trim() ? parseInt(quantityInput.trim(), 10) : NaN;
    if (!Number.isInteger(qty) || qty <= 0) {
      setError("Enter a valid quantity.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await updateProject(project.id, { quantity: qty }, token ?? undefined);
      const stationEntries = selectedWorkstations.map((ws, index) => {
        const d = workstationDates[ws.id];
        const userId = (assignedStaff[ws.id] ?? "").trim();
        return {
          station: ws.id,
          index,
          ...(d?.startDate ? { startDate: d.startDate } : {}),
          ...(d?.endDate ? { dueDate: d.endDate } : {}),
          ...(userId ? { assignedTo: [userId] } : {}),
        };
      });
      const stationResult = (await addProductionStationsToProject(
        project.id,
        stationEntries,
        token ?? undefined,
      )) as { addedCount?: number; message?: string; success?: boolean };
      // addedCount is only present when stations were actually added; its absence
      // means the backend returned a silent success with no changes (e.g. all
      // submitted stations were filtered out as non-production or already assigned).
      if (
        stationEntries.length > 0 &&
        typeof stationResult.addedCount !== "number"
      ) {
        setError(
          stationResult.message ??
            "No production workstations were added. The selected stations may not be valid production stations — please contact support.",
        );
        setLoading(false);
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      if (token && stationEntries.length > 0) {
        const assignPromises: Promise<unknown>[] = [];
        for (const entry of stationEntries) {
          const userIds = Array.isArray(entry.assignedTo)
            ? entry.assignedTo
            : entry.assignedTo
              ? [entry.assignedTo]
              : [];
          for (const userId of userIds) {
            if (userId) {
              assignPromises.push(
                assignStaffToStation(entry.station, userId, token).catch(
                  () => {},
                ),
              );
            }
          }
        }
        await Promise.all(assignPromises);
        await fetchPersonnels(token);
      }
      await fetchProjects(token ?? undefined, { force: true });
      openSuccessPopup("Project is now ready for production.");
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to move to production",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: "calc(100vw - 32px)", sm: "520px" }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto">
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Move to production
          </Text>

          {step === 0 && (
            <>
              <Text fontSize="13px" color="#4A5565" mb={4}>
                Move <strong>{project.name}</strong> to production. Next step:
                timeline and optional staff per workstation (same as create
                project).
              </Text>
              <Box mb={4}>
                <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
                  Quantity (required for production)
                </Text>
                <Meta4ERPInputField
                  type="number"
                  value={quantityInput}
                  onChange={(e) => setQuantityInput(e.target.value)}
                  placeholder="Enter quantity"
                />
              </Box>
              <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
                Select production workstations
              </Text>
              <Box
                display="grid"
                gridTemplateColumns="repeat(2, 1fr)"
                gap={2}
                mb={4}>
                {productionWorkstations.map((ws) => (
                  <Checkbox.Root
                    key={ws.id}
                    checked={selected[ws.id] ?? false}
                    onCheckedChange={(e) =>
                      setSelected((prev) => ({
                        ...prev,
                        [ws.id]: e.checked === true,
                      }))
                    }>
                    <Checkbox.HiddenInput />
                    <Checkbox.Control borderRadius="4px" />
                    <Checkbox.Label fontSize="13px" color="#111723">
                      {ws.name}
                    </Checkbox.Label>
                  </Checkbox.Root>
                ))}
              </Box>
              {productionWorkstations.length === 0 && (
                <Text fontSize="13px" color="#4A5565" mb={4}>
                  No production workstations found. Ensure workstations are
                  loaded.
                </Text>
              )}
            </>
          )}

          {step === 1 && (
            <SelectDate
              selectedWorkstations={selectedWorkstations}
              assignedStaff={assignedStaff}
              onAssignedStaffChange={setAssignedStaff}
              workstationDates={workstationDates}
              onWorkstationDatesChange={setWorkstationDates}
              projectStartDate={projectStartDate}
              projectEndDate={projectEndDate}
              staffOptional
            />
          )}

          {error && (
            <Text fontSize="12px" color="red.500" mb={3}>
              {error}
            </Text>
          )}
          <Flex gap={2} justifyContent="flex-end" mt={4}>
            <Button
              variant="ghost"
              size="sm"
              onClick={step === 0 ? onClose : () => setStep(0)}
              disabled={loading}>
              {step === 0 ? "Cancel" : "Back"}
            </Button>
            {step === 0 ? (
              <Meta4ERPButton
                width="auto"
                py="8px"
                onClick={handleNext}
                disabled={productionWorkstations.length === 0}>
                Next
              </Meta4ERPButton>
            ) : (
              <Meta4ERPButton
                width="auto"
                py="8px"
                onClick={handleSubmit}
                disabled={loading || !timelineValid}>
                {loading ? "Updating…" : "Move to production"}
              </Meta4ERPButton>
            )}
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

// Confirmation modal before deleting project(s)
const DeleteProjectConfirmModal = ({
  ids,
  projects,
  onClose,
  onConfirm,
  isDeleting,
}: {
  ids: string[];
  projects: Project[];
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
}) => {
  const count = ids.length;
  const names = ids
    .map((id) => projects.find((p) => p.id === id)?.name)
    .filter(Boolean) as string[];
  const summary =
    count === 0
      ? ""
      : count === 1
        ? names[0] || "this project"
        : `${count} projects`;

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: "calc(100vw - 32px)", sm: "440px" }}
          w="100%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto">
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Delete {count === 1 ? "project" : "projects"}?
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            This action cannot be undone. You are about to permanently delete{" "}
            <strong>{summary}</strong>. All related data will be removed.
          </Text>
          <Flex gap={2} justifyContent="flex-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              size="sm"
              bg="#EF4444"
              color="white"
              _hover={{ bg: "#DC2626" }}
              onClick={onConfirm}
              disabled={isDeleting}>
              {isDeleting
                ? "Deleting…"
                : `Delete ${count === 1 ? "project" : "projects"}`}
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

const AllWorkstationsModal = ({
  project,
  onClose,
  hideQuantityColumn,
}: {
  project: Project;
  onClose: () => void;
  hideQuantityColumn: boolean;
}) => {
  const list = project.workstations ?? [];
  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: "calc(100vw - 32px)", sm: "480px" }}
          w="100%"
          maxH="min(70vh, 560px)"
          display="flex"
          flexDirection="column"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto">
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            All workstations
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            {project.name}
            {project.idTag ? ` · ${project.idTag}` : ""}
          </Text>
          <Box flex="1" minH={0} overflowY="auto" pr={1}>
            <Flex direction="column" gap={2}>
              {list.map((ws) => (
                <Box
                  key={ws.id}
                  px={3}
                  py={2.5}
                  bg="#F8FAFC"
                  borderRadius="8px"
                  border="1px solid #E2E8F0">
                  <Text fontSize="sm" fontWeight={600} color="#101828">
                    {ws.name}
                  </Text>
                  {!hideQuantityColumn ? (
                    <Text fontSize="xs" color="#4A5565" mt={1}>
                      Quantity: {ws.quantity ?? 0}
                      {ws.inProgressQuantity != null &&
                      ws.inProgressQuantity > 0
                        ? ` · In progress: ${ws.inProgressQuantity}`
                        : ""}
                      {ws.incomingQuantity != null && ws.incomingQuantity > 0
                        ? ` · Incoming: ${ws.incomingQuantity}`
                        : ""}
                    </Text>
                  ) : null}
                  {ws.teamLeadName ? (
                    <Text fontSize="xs" color="#4A5565" mt={0.5}>
                      Team lead: {ws.teamLeadName}
                    </Text>
                  ) : null}
                  {ws.assignedTo && ws.assignedTo.length > 0 ? (
                    <Text fontSize="xs" color="#4A5565" mt={0.5}>
                      Assigned: {ws.assignedTo.join(", ")}
                    </Text>
                  ) : null}
                </Box>
              ))}
            </Flex>
          </Box>
          <Flex gap={2} justifyContent="flex-end" mt={4} flexShrink={0}>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

// Modal for pause reason (projects page – station picker when multiple, else first station)
const PauseProjectModal = ({
  project,
  onClose,
  onSuccess,
}: {
  project: Project;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { token } = useAuthStore();
  const stationId = project.workstations?.[0]?.id ?? null;

  const handleSubmit = async () => {
    if (!stationId) {
      setError("Project has no stations assigned.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await requestPauseProject(
        project.id,
        stationId,
        reason || undefined,
        token ?? undefined,
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to pause project");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: "calc(100vw - 32px)", sm: "440px" }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto">
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Pause project
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            This will pause <strong>{project.name}</strong>.
          </Text>
          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why should this project be paused?"
            fontSize="13px"
            borderColor="#E2E8F0"
            color="#111723"
            _focus={{ borderColor: "#3182CE" }}
            rows={3}
            mb={3}
          />
          {error && (
            <Text fontSize="12px" color="red.500" mb={3}>
              {error}
            </Text>
          )}
          <Flex gap={2} justifyContent="flex-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={loading}>
              Cancel
            </Button>
            <Button
              size="sm"
              bg="#E8A838"
              color="white"
              _hover={{ bg: "#D09730" }}
              onClick={handleSubmit}
              disabled={loading}>
              {loading ? "Processing…" : "Pause project"}
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

export const ProjectsTable = ({
  data,
  projectsTab = "all",
  showReadyForProduction = false,
  showAddProductionWorkstationsOnly = false,
  designStationIds: designStationIdsProp,
  showOnlyProductionWorkstations = false,
  hideQuantityColumn = false,
}: ProjectsTableProps) => {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.currentUserProfile);
  const queryClient = useQueryClient();
  const isAdmin = currentUser?.role === "ADMIN";
  const isAdminOrManager =
    currentUser?.role === "ADMIN" || currentUser?.role === "MANAGER";
  const isTeamLead =
    currentUser?.role === "STAFF" &&
    (currentUser?.leadingStations?.length ?? 0) > 0;
  const canPause = isAdminOrManager || isTeamLead;
  const { updateProject, deleteProjects, fetchProjects, openSuccessPopup } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editProjectType, setEditProjectType] = useState<"INTERNAL" | "CLIENT">(
    "INTERNAL",
  );
  const [editClientName, setEditClientName] = useState("");
  const [editClientDetails, setEditClientDetails] = useState("");
  const [editProjectTag, setEditProjectTag] = useState("");
  const [editComponents, setEditComponents] = useState<
    ProjectComponentOption[]
  >([]);
  const [editDeadline, setEditDeadline] = useState("");
  const [editWorkstationIds, setEditWorkstationIds] = useState<string[]>([]);
  const [, setIsResuming] = useState(false);
  const [pauseTarget, setPauseTarget] = useState<Project | null>(null);
  const [readyForProductionTarget, setReadyForProductionTarget] =
    useState<Project | null>(null);
  const [deleteConfirmIds, setDeleteConfirmIds] = useState<string[] | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [quantityEditProject, setQuantityEditProject] =
    useState<Project | null>(null);
  const [isUpdatingQuantity, setIsUpdatingQuantity] = useState(false);
  const [allWorkstationsProject, setAllWorkstationsProject] =
    useState<Project | null>(null);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  const designStationIds = useMemo(() => {
    if (designStationIdsProp) return designStationIdsProp;
    if (!showReadyForProduction && !showAddProductionWorkstationsOnly)
      return new Set<string>();
    return new Set(
      workstations
        .filter((ws) => ws.category?.toLowerCase().includes("design"))
        .map((ws) => ws.id),
    );
  }, [
    designStationIdsProp,
    showReadyForProduction,
    showAddProductionWorkstationsOnly,
    workstations,
  ]);

  useEffect(() => {
    if (
      (showReadyForProduction || showAddProductionWorkstationsOnly) &&
      token &&
      workstations.length === 0
    ) {
      fetchWorkstations(token);
    }
  }, [
    showReadyForProduction,
    showAddProductionWorkstationsOnly,
    token,
    workstations.length,
    fetchWorkstations,
  ]);

  const selectedProject =
    selectedIds.length === 1
      ? data.find((p) => p.id === selectedIds[0])
      : undefined;

  const handleResumeProject = async (p: Project) => {
    if (p.status !== "On Hold" || !token) return;
    setIsResuming(true);
    try {
      await resumeProject(p.id, token);
      openSuccessPopup("Project resumed successfully.");
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to resume project",
      );
    } finally {
      setIsResuming(false);
    }
  };

  const handleDeliverProject = async (p: Project) => {
    if (p.status !== "Completed" || !token) return;
    try {
      await deliverProject(
        p.id,
        p.quantityDelivered ?? p.quantity ?? p.quantityOrdered ?? 0,
        token,
      );
      openSuccessPopup("Project marked as delivered.");
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to mark as delivered",
      );
    }
  };

  const handleArchiveProject = async (p: Project) => {
    if (p.status !== "Delivered" || !token) return;
    try {
      await archiveProject(p.id, token);
      openSuccessPopup("Project archived.");
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to archive project",
      );
    }
  };

  const handleMarkProductionReady = async (p: Project) => {
    if (!token) return;
    try {
      await markProjectProductionReady(p.id, token);
      openSuccessPopup("Project marked as production ready.");
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error
          ? err.message
          : "Failed to mark as production ready",
      );
    }
  };

  const handleEditQuantityUpdate = useCallback(
    async (values: EditProjectQuantityValues[]) => {
      const p = quantityEditProject;
      if (!p || !token) return;
      setIsUpdatingQuantity(true);
      try {
        const byId = Object.fromEntries(
          values.map((v) => [v.sectionId, v.newQuantity.trim()]),
        );
        const getQty = (sectionId: string, fallback: number) => {
          const raw = byId[sectionId];
          if (raw === undefined || raw === "") return fallback;
          return Math.max(0, parseInt(raw, 10) || 0);
        };

        const wss = p.workstations ?? [];
        const productionStationIds =
          designStationIds.size > 0
            ? wss
                .filter(
                  (ws) =>
                    !designStationIds.has(ws.id) &&
                    !isFulfillmentWorkstation(ws),
                )
                .map((ws) => ws.id)
            : [];

        if (productionStationIds.length > 0) {
          const stationQuantities = productionStationIds.map((stationId) => {
            const ws = wss.find((w) => w.id === stationId);
            return {
              stationId,
              quantity: getQty(stationId, ws?.quantity ?? 0),
            };
          });
          await updateProjectQuantities(
            p.id,
            {
              totalQuantity: p.quantityOrdered ?? p.quantity ?? 0,
              stationQuantities,
            },
            token,
          );
        } else {
          const primary = wss[0];
          const q = primary
            ? getQty(primary.id, p.quantityOrdered ?? p.quantity ?? 0)
            : (p.quantityOrdered ?? p.quantity ?? 0);
          await updateProject(p.id, { quantity: q }, token);
        }

        openSuccessPopup("Quantities updated.");
        queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
        queryClient.invalidateQueries({ queryKey: ["projects-all"] });
        await fetchProjects(token);
        setQuantityEditProject(null);
      } catch (err) {
        openSuccessPopup(
          "Error",
          err instanceof Error ? err.message : "Failed to update quantities",
        );
      } finally {
        setIsUpdatingQuantity(false);
      }
    },
    [
      quantityEditProject,
      token,
      designStationIds,
      openSuccessPopup,
      queryClient,
      fetchProjects,
      updateProject,
    ],
  );

  const handleSelectionChange = (selectedIds: string[]) => {
    setSelectedIds(selectedIds);
  };

  const renderActionsForProject = (p: Project) => (
    <ProjectRowActionsMenu
      project={p}
      projectsTab={projectsTab}
      designStationIds={designStationIds}
      isAdmin={Boolean(isAdmin)}
      isAdminOrManager={isAdminOrManager}
      isTeamLead={isTeamLead}
      canPause={canPause}
      onEditDetails={(proj) => {
        setSelectedIds([proj.id]);
        setEditName(proj.name);
        setEditDescription(proj.description ?? "");
        setEditProjectType(proj.projectType ?? "INTERNAL");
        setEditClientName(proj.clientName ?? "");
        setEditClientDetails(proj.clientDetails ?? "");
        setEditProjectTag(proj.projectTag ?? "");
        setEditComponents((proj.components ?? []) as ProjectComponentOption[]);
        setEditDeadline(proj.rawDeadline ? proj.rawDeadline.slice(0, 10) : "");
        // Start empty — user can only add new workstations, not remove existing ones
        setEditWorkstationIds([]);
        if (token && workstations.length === 0) fetchWorkstations(token);
        setIsEditing(true);
      }}
      onEditQuantities={(proj) => setQuantityEditProject(proj)}
      onDelete={(proj) => setDeleteConfirmIds([proj.id])}
      onMarkProductionReady={handleMarkProductionReady}
      onMoveToProduction={(proj) => setReadyForProductionTarget(proj)}
      onMarkDelivered={handleDeliverProject}
      onPause={(proj) => setPauseTarget(proj)}
      onResume={handleResumeProject}
      onArchive={handleArchiveProject}
    />
  );

  const tableActions: TableAction<Project>[] = [
    {
      tooltip: "Actions",
      render: (item) => renderActionsForProject(item),
    },
  ];

  const handleSave = async () => {
    if (!selectedProject || !editName.trim()) {
      setIsEditing(false);
      return;
    }
    const payload: Parameters<typeof updateProject>[1] = {
      projectName: editName.trim(),
      description: editDescription.trim() || undefined,
      projectType: editProjectType,
      clientName: editClientName.trim() || undefined,
      clientDetails: editClientDetails.trim() || undefined,
      deadline: editDeadline || undefined,
      ...(editProjectTag === "PROTOTYPE" || editProjectTag === "MASS_PRODUCTION"
        ? { projectTag: editProjectTag }
        : {}),
      components: editComponents,
      ...(isDesignOnlyRow(selectedProject, designStationIds) && editWorkstationIds.length > 0
        ? {
            stations: [
              // Re-send existing with assignedTo preserved
              ...(selectedProject.workstations ?? [])
                .filter((ws) =>
                  workstations.some(
                    (w) => w.id === ws.id && w.category?.toLowerCase().includes("design"),
                  ),
                )
                .map((ws, i) => ({
                  station: ws.id,
                  index: i,
                  ...(ws.assignedToIds?.length ? { assignedTo: ws.assignedToIds } : {}),
                })),
              // Append newly selected
              ...editWorkstationIds.map((id, i) => ({
                station: id,
                index:
                  (selectedProject.workstations ?? []).filter((ws) =>
                    workstations.some(
                      (w) => w.id === ws.id && w.category?.toLowerCase().includes("design"),
                    ),
                  ).length + i,
              })),
            ],
          }
        : {}),
    };
    await updateProject(selectedProject.id, payload, token ?? undefined);
    openSuccessPopup("Project updated successfully.");
    queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
    queryClient.invalidateQueries({ queryKey: ["projects-all"] });
    await fetchProjects(token ?? undefined);
    setIsEditing(false);
    setSelectedIds([]);
  };

  return (
    <Box>
      {/* {selectedIds.length > 0 && (
        <Flex
          mb={4}
          flexDirection={isMobile ? "column" : "row"}
          alignItems={isMobile ? "stretch" : "center"}
          justifyContent="space-between"
          gap={3}
          border="1px solid #D1D5DC"
          borderRadius="8px"
          p={3}
          bg="#F8FAFF">
          <Text fontSize="14px" color="#4A5565">
            {selectedIds.length === 1 && selectedProject
              ? `1 project selected: ${selectedProject.name}`
              : `${selectedIds.length} projects selected`}
          </Text>
          {(isAdmin || selectedProjectOnHold) && (
            <Flex gap={3} flexWrap="wrap">
              {selectedProjectOnHold && isAdminOrManager && (
                <Meta4ERPButton
                  width={isMobile ? "100%" : "auto"}
                  py="8px"
                  bg="#5CB882"
                  _hover={{ bg: "#4AA872" }}
                  onClick={handleResume}
                  loading={isResuming}>
                  Resume project
                </Meta4ERPButton>
              )}
              {selectedIds.length === 1 && selectedProject && isAdmin && (
                <Meta4ERPButton
                  width={isMobile ? "100%" : "auto"}
                  py="8px"
                  onClick={openEdit}>
                  Edit project details
                </Meta4ERPButton>
              )}
              {isAdmin && (
                <Meta4ERPButton
                  width={isMobile ? "100%" : "auto"}
                  py="8px"
                  bg="#EF4444"
                  _hover={{ bg: "#DC2626" }}
                  onClick={() => setDeleteConfirmIds(selectedIds)}>
                  Delete {selectedIds.length > 1 ? "all" : "project"}
                </Meta4ERPButton>
              )}
            </Flex>
          )}
        </Flex>
      )} */}

      {isMobile ? (
        <Box display="flex" flexDirection="column" gap={3}>
          {data.map((item) => (
            <Link
              key={item.id}
              to={`/projects/${item.id}`}
              style={routerLinkBlockStyle}>
              <Box
                border="1px solid #E4E7EC"
                borderRadius="xl"
                p={4}
                bg="white"
                cursor="pointer"
                _hover={{ borderColor: "#1447E6", boxShadow: "sm" }}
                transition="all 0.2s">
                <Flex alignItems="flex-start" gap={3}>
                  <Box
                    mt={1}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}>
                    <Checkbox.Root
                      checked={selectedIds.includes(item.id)}
                      onCheckedChange={(e) => {
                        const checked = e.checked === true;
                        setSelectedIds((prev) =>
                          checked
                            ? prev.includes(item.id)
                              ? prev
                              : [...prev, item.id]
                            : prev.filter((s) => s !== item.id),
                        );
                      }}>
                      <Checkbox.HiddenInput />
                      <Checkbox.Control borderRadius="4px" />
                    </Checkbox.Root>
                  </Box>
                  <Box flex={1} minW={0}>
                    <Flex alignItems="center" gap={2} flexWrap="wrap" mb={0.5}>
                      <Text fontSize="16px" fontWeight={600} color="#111723">
                        {item.name}
                      </Text>
                      {item.projectTag === "PROTOTYPE" && (
                        <Box
                          as="span"
                          px={2}
                          py={0.5}
                          borderRadius="6px"
                          bg="#E0F2F1"
                          color="#0D9488"
                          fontSize="xs"
                          fontWeight={600}>
                          PT
                        </Box>
                      )}
                      {item.projectTag === "MASS_PRODUCTION" && (
                        <Box
                          as="span"
                          px={2}
                          py={0.5}
                          borderRadius="6px"
                          bg="#DBEAFE"
                          color="#1D4ED8"
                          fontSize="xs"
                          fontWeight={600}>
                          MP
                        </Box>
                      )}
                    </Flex>
                    <Text fontSize="xs" color="#4A5565" mb={1}>
                      {item.idTag}
                    </Text>
                    <Text fontSize="13px" color="#4A5565" mb={2}>
                      {hideQuantityColumn
                        ? null
                        : `Ordered: ${item.quantityOrdered ?? item.quantity ?? 0} · Produced: ${item.quantityProduced ?? 0} · Delivered: ${item.quantityDelivered ?? 0}`}
                      {!hideQuantityColumn && item.deadline ? " · " : null}
                      {item.deadline ? (
                        <Text
                          as="span"
                          ml={1}
                          color={
                            item.rawDeadline &&
                            new Date(item.rawDeadline) < new Date()
                              ? "red.500"
                              : "inherit"
                          }
                          fontWeight={
                            item.rawDeadline &&
                            new Date(item.rawDeadline) < new Date()
                              ? 600
                              : undefined
                          }>
                          · Due {item.deadline}
                        </Text>
                      ) : null}
                    </Text>
                    <Flex
                      align="center"
                      justify="space-between"
                      gap={1.5}
                      mb={2}
                      w="100%">
                      {(() => {
                        const wList = getDisplayedWorkstations(item, {
                          designStationIds,
                          showOnlyProductionWorkstations,
                        });
                        const visible = getWorkstationsPreview(wList);
                        return wList.length > 0 ? (
                          <WorkstationChipsStackedColumns
                            workstations={visible}
                            hideQuantityColumn={hideQuantityColumn}
                            density="mobile"
                          />
                        ) : (
                          <Box flex="1" minW={0} />
                        );
                      })()}
                      {(item.workstations ?? []).length > 0 ? (
                        <button
                          type="button"
                          aria-label="View all workstations"
                          title="View all workstations"
                          style={{
                            flexShrink: 0,
                            padding: 4,
                            lineHeight: 0,
                            borderRadius: 6,
                            background: "transparent",
                            border: "none",
                            cursor: "pointer",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = "#F1F5F9";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "transparent";
                          }}
                          onClick={(e: React.MouseEvent) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setAllWorkstationsProject(item);
                          }}>
                          <img
                            src={expandIcon}
                            alt=""
                            width={18}
                            height={18}
                            style={{ display: "block" }}
                          />
                        </button>
                      ) : null}
                    </Flex>
                    <Box
                      as="span"
                      px={2}
                      py={0.5}
                      borderRadius="full"
                      bg={`${STATUS_COLORS[item.status]}20`}
                      color={STATUS_COLORS[item.status]}
                      fontSize="xs">
                      {item.status}
                    </Box>
                  </Box>
                  <Box
                    flexShrink={0}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}>
                    {renderActionsForProject(item)}
                  </Box>
                </Flex>
              </Box>
            </Link>
          ))}
        </Box>
      ) : (
        <Meta4ERPTable
          data={data}
          columns={getColumns({
            designStationIds: showOnlyProductionWorkstations
              ? designStationIds
              : undefined,
            showOnlyProductionWorkstations,
            hideQuantityColumn,
            onOpenAllWorkstations: setAllWorkstationsProject,
          })}
          actions={tableActions}
          showCheckboxes
          onSelectionChange={handleSelectionChange}
          onRowClick={(item) => navigate(`/projects/${item.id}`)}
          pageSize={10}
        />
      )}

      {allWorkstationsProject && (
        <AllWorkstationsModal
          project={allWorkstationsProject}
          hideQuantityColumn={hideQuantityColumn}
          onClose={() => setAllWorkstationsProject(null)}
        />
      )}

      {isEditing && selectedProject && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bg="rgba(0,0,0,0.4)"
          zIndex={1500}
          display="flex"
          alignItems="center"
          justifyContent="center"
          p={4}
          overflowY="auto"
          onClick={() => setIsEditing(false)}>
          <Box
            bg="white"
            p={5}
            borderRadius="12px"
            border="1px solid #D1D5DC"
            minW={{ base: "280px", sm: "420px" }}
            maxW={{ base: "calc(100vw - 32px)", sm: "520px" }}
            w="100%"
            maxH="90vh"
            overflowY="auto"
            my="auto"
            onClick={(e) => e.stopPropagation()}>
            <Text fontSize="18px" fontWeight={500} mb={4} color="#111723">
              Edit project details
            </Text>
            <Flex flexDirection="column" gap={3}>
              <Meta4ERPInputField
                label="Project Name"
                type="text"
                placeholder="Project name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Description
                </Text>
                <Textarea
                  placeholder="Description"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  size="sm"
                  borderColor="#E2E8F0"
                  borderRadius="6px"
                  color="#111723"
                  minH="60px"
                />
              </Box>
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Project type
                </Text>
                <select
                  value={editProjectType}
                  onChange={(e) =>
                    setEditProjectType(e.target.value as "INTERNAL" | "CLIENT")
                  }
                  style={{
                    width: "100%",
                    height: "36px",
                    padding: "0 10px",
                    fontSize: "14px",
                    border: "1px solid #E2E8F0",
                    borderRadius: "6px",
                    backgroundColor: "white",
                  }}>
                  <option value="INTERNAL">Internal</option>
                  <option value="CLIENT">Client</option>
                </select>
              </Box>
              <Meta4ERPInputField
                label="Client name"
                type="text"
                placeholder="Client name"
                value={editClientName}
                onChange={(e) => setEditClientName(e.target.value)}
              />
              <Meta4ERPInputField
                label="Client details"
                type="text"
                placeholder="Client details"
                value={editClientDetails}
                onChange={(e) => setEditClientDetails(e.target.value)}
              />
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Project tag
                </Text>
                <Meta4ERPSelect
                  placeholder="Select project tag"
                  options={PROJECT_TAG_OPTIONS}
                  value={editProjectTag}
                  onChange={(v) =>
                    setEditProjectTag(
                      typeof v === "string" ? v : (v?.[0] ?? ""),
                    )
                  }
                />
              </Box>
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Components
                </Text>
                <Meta4ERPSelect
                  placeholder="Select components"
                  options={COMPONENT_OPTIONS}
                  value={editComponents}
                  onChange={(v) =>
                    setEditComponents(
                      (Array.isArray(v)
                        ? v
                        : v
                          ? [v]
                          : []) as ProjectComponentOption[],
                    )
                  }
                  multiple
                />
              </Box>
              {selectedProject &&
                isDesignOnlyRow(selectedProject, designStationIds) && (() => {
                  const existingDesignWs = (selectedProject.workstations ?? []).filter((ws) =>
                    workstations.some(
                      (w) => w.id === ws.id && w.category?.toLowerCase().includes("design"),
                    ),
                  );
                  const existingIds = new Set(existingDesignWs.map((ws) => ws.id));
                  const addableOptions = workstations
                    .filter(
                      (ws) =>
                        ws.category?.toLowerCase().includes("design") &&
                        !existingIds.has(ws.id),
                    )
                    .map((ws) => ({ value: ws.id, label: ws.name }));
                  return (
                    <Box>
                      <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                        Workstations
                      </Text>
                      {existingDesignWs.length > 0 && (
                        <Flex flexWrap="wrap" gap={1} mb={2}>
                          {existingDesignWs.map((ws) => (
                            <Box
                              key={ws.id}
                              px={2}
                              py={0.5}
                              bg="#EEF2FF"
                              borderRadius="4px"
                              fontSize="12px"
                              color="#4B5563"
                            >
                              {ws.name}
                            </Box>
                          ))}
                        </Flex>
                      )}
                      {addableOptions.length > 0 && (
                        <Meta4ERPSelect
                          placeholder="Add workstations"
                          options={addableOptions}
                          value={editWorkstationIds}
                          onChange={(v) =>
                            setEditWorkstationIds(Array.isArray(v) ? v : v ? [v] : [])
                          }
                          multiple
                        />
                      )}
                      {addableOptions.length === 0 && existingDesignWs.length > 0 && (
                        <Text fontSize="12px" color="#9CA3AF">All design workstations already added.</Text>
                      )}
                    </Box>
                  );
                })()}
              <Box>
                <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                  Due Date
                </Text>
                <Input
                  type="date"
                  size="sm"
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  borderColor="#E2E8F0"
                  borderRadius="6px"
                />
              </Box>
            </Flex>
            <Flex mt={5} justifyContent="flex-end" gap={3}>
              <Meta4ERPButton
                width="auto"
                py="8px"
                bg="white"
                color="#111723"
                _hover={{ bg: "#F5F5F5" }}
                onClick={() => setIsEditing(false)}>
                Cancel
              </Meta4ERPButton>
              <Meta4ERPButton width="auto" py="8px" onClick={handleSave}>
                Save
              </Meta4ERPButton>
            </Flex>
          </Box>
        </Box>
      )}

      {pauseTarget && (
        <PauseProjectModal
          project={pauseTarget}
          onClose={() => setPauseTarget(null)}
          onSuccess={async () => {
            openSuccessPopup(
              isAdminOrManager
                ? "Project paused successfully."
                : "Request sent successfully.",
            );
            queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
            queryClient.invalidateQueries({ queryKey: ["projects-all"] });
            await fetchProjects(token ?? undefined);
            setPauseTarget(null);
          }}
        />
      )}

      {readyForProductionTarget && (
        <ReadyForProductionModal
          project={readyForProductionTarget}
          onClose={() => setReadyForProductionTarget(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
            setReadyForProductionTarget(null);
          }}
        />
      )}

      {quantityEditProject && (
        <EditProjectQuantityModal
          key={quantityEditProject.id}
          isOpen
          onClose={() => {
            if (!isUpdatingQuantity) setQuantityEditProject(null);
          }}
          sections={buildEditQuantitySectionsFromProject(quantityEditProject)}
          onUpdate={handleEditQuantityUpdate}
          isUpdating={isUpdatingQuantity}
        />
      )}

      {deleteConfirmIds != null && deleteConfirmIds.length > 0 && (
        <DeleteProjectConfirmModal
          ids={deleteConfirmIds}
          projects={data}
          onClose={() => setDeleteConfirmIds(null)}
          onConfirm={async () => {
            setIsDeleting(true);
            try {
              await deleteProjects(deleteConfirmIds, token || undefined);
              setSelectedIds([]);
              setDeleteConfirmIds(null);
              queryClient.invalidateQueries({
                queryKey: ["projectsByStation"],
              });
              queryClient.invalidateQueries({ queryKey: ["projects-all"] });
              await fetchProjects(token ?? undefined);
            } catch {
              setDeleteConfirmIds(null);
            } finally {
              setIsDeleting(false);
            }
          }}
          isDeleting={isDeleting}
        />
      )}
    </Box>
  );
};
