import {
  Box,
  Flex,
  Text,
  useMediaQuery,
  Button,
  Textarea,
  Portal,
  Image,
} from "@chakra-ui/react";
import { Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from "../ui/Meta4ERPTable";
import type { Project, Workstation } from "../../store/projectStore";
import { useState, useEffect, useMemo, useCallback } from "react";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { useProjectStore } from "../../store";
import { useAuthStore } from "../../store/authStore";
import { Checkbox } from "@chakra-ui/react";
import {
  requestPauseProject,
  resumeProject,
  deliverProject,
  archiveProject,
  addProductionStationsToProject,
  markProjectProductionReady,
  markDesignProcessComplete,
  updateProject,
  updateProjectQuantities,
} from "../../api/projects";
import { EditProjectModal } from "./EditProjectModal";
import { useWorkstationStore } from "../../store/workstationStore";
import { usePersonnelStore } from "../../store/personnelStore";
import { SelectDate } from "../NewProjectPopup/SelectDate";
import { assignStaffToStation } from "../../api/workstations";
import expandIcon from "../../assets/icons/expand-icon.svg";
import { routerLinkBlockStyle } from "../RouterLinkChakra";
import {
  EditQuantityModal,
  type EditQuantitySection,
  type EditQuantityValue,
} from "./EditQuantityModal";
import emptyProjectImg from "../../assets/empty-project-2.png";
import {
  ProjectRowActionsMenu,
  type ProjectsScreenTab,
} from "./ProjectRowActionsMenu";
import { ConfirmPauseProject } from "./ConfirmPauseProject";
import { ConfirmMarkProductionReady } from "./ConfirmMarkProductionReady";
import { ConfirmMarkDesignComplete } from "./ConfirmMarkDesignComplete";
import { ConfirmArchiveProject } from "./ConfirmArchiveProject";
import { ConfirmResumeProject } from "./ConfirmResumeProject";

interface ProjectsTableProps {
  data: Project[];
  /** Current tab on the projects screen; controls which actions appear per row. */
  projectsTab?: ProjectsScreenTab;
  /** When true, fetch design station ids for row actions (e.g. mark design completed / production ready). */
  showReadyForProduction?: boolean;
  /** When true, show only "Move to production" (Production ready tab – already marked ready). */
  showAddProductionWorkstationsOnly?: boolean;
  /** When set with showOnlyProductionWorkstations, workstations column shows only production (non-design) stations. */
  designStationIds?: Set<string>;
  /** When true and designStationIds is set, filter displayed workstations to production only (e.g. on Production tab). */
  showOnlyProductionWorkstations?: boolean;
  /** When true, hide the Quantity column (e.g. for Design tab where quantity is not used). */
  hideQuantityColumn?: boolean;
  /** When set, replaces the Workstations column with an Assigned Workstation column filtered to this user's stations. */
  assignedToId?: string;
  onSelectionChange?: (ids: string[]) => void;
}

const STATUS_COLORS: Record<string, string> = {
  "Not Started": "#3E5A6B",
  "In Progress": "#F59E0B",
  "Design Completed": "#6D28D9",
  "Production Ready": "#0891B2",
  "Production done": "#1A56C4",
  Completed: "#0E6285",
  "On Hold": "#EF4444",
  Delivered: "#18AD6E",
  Archived: "#6B7280",
};

function isFulfillmentWorkstation(ws: { name?: string }): boolean {
  return ws.name?.trim().toLowerCase() === "fulfillment";
}

function buildEditQuantitySectionsFromProject(
  project: Project,
): EditQuantitySection[] {
  return (project.workstations ?? []).map((ws) => ({
    id: ws.id,
    name: ws.name,
    currentQuantity: ws.incomingQuantity ?? ws.quantity ?? 0,
  }));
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

  const NAME_LIMIT = 12;
  const chip = (ws: Workstation) => {
    const truncatedName =
      ws.name.length > NAME_LIMIT
        ? `${ws.name.slice(0, NAME_LIMIT)}…`
        : ws.name;
    const rawQty = ws.quantity ?? 0;
    const displayQty = rawQty >= 100 ? "99+" : rawQty;
    const qty = hideQuantityColumn ? "" : ` (${displayQty})`;
    return (
      <Box
        key={ws.id}
        as="span"
        display="inline-block"
        w="fit-content"
        px={px}
        py={py}
        bg="#E7EBF0"
        color="#223E58"
        fontSize={fontSize}
        textAlign="center"
        lineHeight="1.25"
        borderRadius={borderRadius}
        whiteSpace="nowrap">
        {truncatedName}
        {qty}
      </Box>
    );
  };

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
    assignedToId?: string;
  } = {},
): TableColumn<Project>[] => {
  const {
    designStationIds,
    showOnlyProductionWorkstations,
    hideQuantityColumn = false,
    onOpenAllWorkstations,
    assignedToId,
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
              <Text color="#3C5470" _hover={{ textDecoration: "underline" }}>
                {item.name}
              </Text>
              {item.projectTag === "PROTOTYPE" && (
                <Box
                  as="span"
                  px={2}
                  py={0.5}
                  borderRadius="12px"
                  bg="#EDF4FF"
                  color="#084278"
                  fontSize="12px"
                  fontWeight={600}>
                  PT
                </Box>
              )}
              {item.projectTag === "MASS_PRODUCTION" && (
                <Box
                  as="span"
                  px={2}
                  py={0.5}
                  borderRadius="12px"
                  bg="#EDF4FF"
                  color="#347FF4"
                  fontSize="12px"
                  fontWeight={600}>
                  MP
                </Box>
              )}
            </Flex>
            {/* <Text fontSize="xs" color="#4A5565" mt={0.5}>
              {item.idTag}
            </Text> */}
          </Box>
        </Link>
      ),
    },
    assignedToId
      ? {
          key: "workstations" as const,
          label: "Assigned Workstation",
          maxWidth: "280px",
          width: "20%",
          cellProps: {
            overflow: "visible",
            whiteSpace: "normal",
            verticalAlign: "middle",
          },
          render: (item: Project) => {
            const mine = (item.workstations ?? []).filter((ws) =>
              ws.assignedToIds?.includes(assignedToId),
            );
            if (mine.length === 0)
              return (
                <Text fontSize="sm" color="#8C9BB0">
                  —
                </Text>
              );
            return (
              <Flex gap={1.5} flexWrap="wrap">
                {mine.map((ws) => (
                  <Box
                    key={ws.id}
                    as="span"
                    display="inline-block"
                    px={2}
                    py={1}
                    bg="#E7EBF0"
                    color="#223E58"
                    fontSize="sm"
                    borderRadius="6px"
                    whiteSpace="nowrap">
                    {ws.name.length > 16 ? `${ws.name.slice(0, 16)}…` : ws.name}
                  </Box>
                ))}
              </Flex>
            );
          },
        }
      : {
          key: "workstations" as const,
          label: "Workstations",
          maxWidth: "320px",
          width: "20%",
          cellProps: {
            overflow: "visible",
            whiteSpace: "normal",
            verticalAlign: "middle",
          },
          render: (item: Project) => {
            const allWs = item.workstations ?? [];
            if (allWs.length === 0) return null;
            const list = getDisplayedWorkstations(item, {
              designStationIds,
              showOnlyProductionWorkstations,
            });
            const visible = getWorkstationsPreview(list);
            return (
              <Flex align="center" gap={1.5} w="100%" minW={0} overflow="hidden">
                <Box flex="1" minW={0} overflow="hidden">
                  {list.length > 0 && (
                    <WorkstationChipsStackedColumns
                      workstations={visible}
                      hideQuantityColumn={hideQuantityColumn}
                      density="table"
                    />
                  )}
                </Box>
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
    ...(hideQuantityColumn
      ? []
      : [
          {
            key: "quantityOrdered" as const,
            label: "Qty ordered",
            width: "72px",
            align: "center" as const,
            render: (item: Project) => (
              <Text fontSize="sm" color="#111723">
                {item.quantityOrdered ?? item.quantity ?? 0}
              </Text>
            ),
          },
          {
            key: "quantityProduced" as const,
            label: "Qty produced",
            width: "72px",
            align: "center" as const,
            render: (item: Project) => (
              <Text fontSize="sm" color="#111723">
                {item.quantityProduced ?? 0}
              </Text>
            ),
          },
          {
            key: "quantityDelivered" as const,
            label: "Qty delivered",
            width: "72px",
            align: "center" as const,
            render: (item: Project) => (
              <Text fontSize="sm" color="#111723">
                {item.quantityDelivered ?? 0}
              </Text>
            ),
          },
        ]),
    {
      key: "status",
      label: "Status",
      cellProps: { textAlign: "center" },
      render: (item) => (
        <Box
          as="span"
          display="inline-block"
          px={2}
          py={1}
          borderRadius="8px"
          bg={`${STATUS_COLORS[item.status]}20`}
          color={STATUS_COLORS[item.status]}
          lineHeight={1}
          fontSize="14px"
          whiteSpace="nowrap">
          {item.status}
        </Box>
      ),
    },
  ];
  return columns;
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
        alignItems={{ base: "flex-end", sm: "center" }}
        justifyContent="center"
        p={{ base: 0, sm: 4 }}
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius={{ base: "16px 16px 0 0", sm: "12px" }}
          p={6}
          maxW={{ base: "100%", sm: "520px" }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}>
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
        inset={0}
        bg="rgba(0,0,0,0.5)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius="22px"
          border="1px solid #B5C0CF"
          w="100%"
          maxW={{ base: "calc(100vw - 32px)", md: "860px" }}
          maxH="min(85vh, 640px)"
          display="flex"
          flexDirection="column"
          boxShadow="0px 4px 6px rgba(0,0,0,0.07), 0px 10px 15px rgba(0,0,0,0.1)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto">
          {/* Header */}
          <Box px={6} pt={6} pb={4} flexShrink={0}>
            <Flex justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Text
                  fontSize="28px"
                  fontWeight={600}
                  color="#102A3C"
                  letterSpacing="-0.02em"
                  lineHeight="1.2">
                  All Workstations
                </Text>
                <Text fontSize="16px" color="#5E7490" mt="4px">
                  {project.name}
                </Text>
              </Box>
              <Box
                as="button"
                onClick={onClose}
                w="40px"
                h="40px"
                display="flex"
                alignItems="center"
                justifyContent="center"
                borderRadius="50%"
                bg="#111723"
                cursor="pointer"
                flexShrink={0}
                _hover={{ bg: "#1E2A3B" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M12 4L4 12M4 4l8 8"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </Box>
            </Flex>
          </Box>

          {/* Divider */}
          <Box h="1px" bg="#E7EBF0" flexShrink={0} />

          {/* Scrollable grid */}
          <Box flex="1" minH={0} overflowY="auto" p={6}>
            <Box
              display="grid"
              gridTemplateColumns={{
                base: "1fr",
                sm: "1fr 1fr",
                md: "1fr 1fr 1fr",
              }}
              gap="10px">
              {list.map((ws) => (
                <Box
                  key={ws.id}
                  borderRadius="10px"
                  border="1px solid #E7EBF0"
                  overflow="hidden">
                  <Box
                    bg="#F4F7F9"
                    px="16px"
                    py="12px"
                    borderBottom="1px solid #E7EBF0">
                    <Text fontSize="16px" fontWeight={600} color="#102A3C">
                      {ws.name}
                    </Text>
                  </Box>
                  {!hideQuantityColumn && (
                    <Box px="16px" py="12px">
                      <Text fontSize="14px">
                        <Text as="span" color="#3C5470">
                          Quantity Produced:{" "}
                        </Text>
                        <Text as="span" color="#102A3C" fontWeight={500}>
                          {ws.quantity ?? 0}
                        </Text>
                      </Text>
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          </Box>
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
  assignedToId,
  onSelectionChange: onSelectionChangeProp,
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
  const {
    updateProject,
    deleteProjects,
    fetchProjects,
    openSuccessPopup,
    openNewProject,
  } = useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [confirmPauseTarget, setConfirmPauseTarget] = useState<Project | null>(
    null,
  );
  const [confirmProductionReadyTarget, setConfirmProductionReadyTarget] =
    useState<Project | null>(null);
  const [confirmArchiveTarget, setConfirmArchiveTarget] =
    useState<Project | null>(null);
  const [confirmResumeTarget, setConfirmResumeTarget] =
    useState<Project | null>(null);
  const [confirmMarkDesignCompleteTarget, setConfirmMarkDesignCompleteTarget] =
    useState<Project | null>(null);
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

  const handleResumeProject = async (p: Project) => {
    if (!token) return;
    try {
      await resumeProject(p.id, token);
      openSuccessPopup("Project resumed.");
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to resume project",
      );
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
    if (!token) return;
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

  const handleMarkDesignComplete = async (p: Project) => {
    if (!token) return;
    try {
      await markDesignProcessComplete(p.id, token);
      openSuccessPopup("Design phase marked as complete.");
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to mark design complete.",
      );
    }
  };

  const handleMarkProductionReady = async (p: Project) => {
    if (!token) return;
    const designTab = projectsTab === "design";
    try {
      await markProjectProductionReady(p.id, token);
      openSuccessPopup(
        designTab
          ? "Project marked as design completed."
          : "Project marked as production ready.",
      );
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        "Error",
        err instanceof Error
          ? err.message
          : designTab
            ? "Failed to mark project as design completed"
            : "Failed to mark as production ready",
      );
    }
  };

  const handleEditQuantityUpdate = useCallback(
    async (values: EditQuantityValue[]) => {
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
    onSelectionChangeProp?.(selectedIds);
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
      onEditDetails={(proj) => setEditProject(proj)}
      onEditQuantities={(proj) => setQuantityEditProject(proj)}
      onDelete={(proj) => setDeleteConfirmIds([proj.id])}
      onMarkDesignComplete={(proj) => setConfirmMarkDesignCompleteTarget(proj)}
      onMarkProductionReady={(proj) => setConfirmProductionReadyTarget(proj)}
      onMoveToProduction={(proj) => setReadyForProductionTarget(proj)}
      onMarkDelivered={handleDeliverProject}
      onPause={(proj) => setConfirmPauseTarget(proj)}
      onResume={(proj) => setConfirmResumeTarget(proj)}
      onArchive={(proj) => setConfirmArchiveTarget(proj)}
    />
  );

  const tableActions: TableAction<Project>[] = [
    {
      tooltip: "Actions",
      render: (item) => renderActionsForProject(item),
    },
  ];

  return (
    <Box>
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
                          bg="#EDF4FF"
                          color="#084278"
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
                      borderRadius="8px"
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
          stickyHeader
          maxHeight="600px"
          data={data}
          columns={getColumns({
            designStationIds: showOnlyProductionWorkstations
              ? designStationIds
              : undefined,
            showOnlyProductionWorkstations,
            hideQuantityColumn,
            onOpenAllWorkstations: setAllWorkstationsProject,
            assignedToId,
          })}
          actions={tableActions}
          showCheckboxes
          onSelectionChange={handleSelectionChange}
          onRowClick={(item) => navigate(`/projects/${item.id}`)}
          pageSize={15}
          emptyState={
            <Flex
              minH="60vh"
              direction="column"
              alignItems="center"
              justifyContent={"center"}
              gap={4}
              py={6}>
              <Image src={emptyProjectImg} alt="No projects" w="160px" />
              <Text color="#102A3C" fontSize="32px">
                No Data Found
              </Text>
              <Button
                bg="#111723"
                color="white"
                borderRadius="8px"
                fontSize="14px"
                fontWeight={500}
                px={6}
                h="40px"
                _hover={{ bg: "#1E2A3B" }}
                onClick={openNewProject}>
                <Plus /> Create New
              </Button>
            </Flex>
          }
        />
      )}

      {allWorkstationsProject && (
        <AllWorkstationsModal
          project={allWorkstationsProject}
          hideQuantityColumn={hideQuantityColumn}
          onClose={() => setAllWorkstationsProject(null)}
        />
      )}

      {editProject && (
        <EditProjectModal
          project={editProject}
          onClose={() => setEditProject(null)}
        />
      )}

      {confirmProductionReadyTarget && (
        <ConfirmMarkProductionReady
          projectName={confirmProductionReadyTarget.name}
          onCancel={() => setConfirmProductionReadyTarget(null)}
          onConfirm={async () => {
            await handleMarkProductionReady(confirmProductionReadyTarget);
            setConfirmProductionReadyTarget(null);
          }}
        />
      )}

      {confirmArchiveTarget && (
        <ConfirmArchiveProject
          projectName={confirmArchiveTarget.name}
          onCancel={() => setConfirmArchiveTarget(null)}
          onConfirm={async () => {
            await handleArchiveProject(confirmArchiveTarget);
            setConfirmArchiveTarget(null);
          }}
        />
      )}

      {confirmResumeTarget && (
        <ConfirmResumeProject
          projectName={confirmResumeTarget.name}
          onCancel={() => setConfirmResumeTarget(null)}
          onConfirm={async () => {
            await handleResumeProject(confirmResumeTarget);
            setConfirmResumeTarget(null);
          }}
        />
      )}

      {confirmMarkDesignCompleteTarget && (
        <ConfirmMarkDesignComplete
          onCancel={() => setConfirmMarkDesignCompleteTarget(null)}
          onConfirm={async () => {
            await handleMarkDesignComplete(confirmMarkDesignCompleteTarget);
            setConfirmMarkDesignCompleteTarget(null);
          }}
        />
      )}

      {confirmPauseTarget && (
        <ConfirmPauseProject
          projectName={confirmPauseTarget.name}
          onCancel={() => setConfirmPauseTarget(null)}
          onConfirm={() => {
            setPauseTarget(confirmPauseTarget);
            setConfirmPauseTarget(null);
          }}
        />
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
        <EditQuantityModal
          key={quantityEditProject.id}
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
