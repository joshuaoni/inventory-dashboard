import { useState, useRef, useEffect } from "react";
import { Box, Text, Flex, Button, Textarea, Portal } from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from "../../ui/Meta4ERPTable";
import type { Project, Workstation } from "../../../store/projectStore";
import { useProjectStore } from "../../../store";
import { useAuthStore } from "../../../store/authStore";
import type { TransferApiResponse } from "../../../api/transfers";
import { requestPauseProject, resumeProject } from "../../../api/projects";
import { projectKeys } from "../../../queries/projects";
import { formatDateOnly } from "../../../utils/dateFormat";
import actionsIcon from "../../../assets/icons/actions-icon.svg";

interface WorkstationProjectsTableProps {
  data: Project[];
  incomingTransfers?: TransferApiResponse[];
  outgoingTransfers?: TransferApiResponse[];
  activeTab?: string;
  workstationId?: string;
  /** Pre-computed bucket label per project id from backend — used on All tab to avoid re-deriving status */
  projectBucketMap?: Map<string, string>;
  /** When true, In Progress rows show a "Submit design" action that calls onOpenSubmitDesign(projectId) */
  isDesignWorkstation?: boolean;
  /** Open submit design popup with the given project (from row action). */
  onOpenSubmitDesign?: (projectId: string) => void;
  /** Completed tab: admin/manager opens deliver flow (parent hosts modal). */
  onRequestDeliver?: (project: Project) => void;
  onSelectionChange?: (ids: string[]) => void;
  isFulfillmentWorkstation?: boolean;
}

// 3-dots menu icon component

const getColumns = (
  isStaff: boolean,
  activeTab?: string,
  outgoingTransfers?: TransferApiResponse[],
  workstationId?: string,
  incomingTransfers?: TransferApiResponse[],
  hideQuantityColumn?: boolean,
  isDesignWorkstation?: boolean,
  projectBucketMap?: Map<string, string>,
  isFulfillmentWorkstation?: boolean,
): TableColumn<Project>[] => {
  // Exclude "start at station" self-transfers (fromStation === toStation) - they are not real transfers out.
  // Dashboard outgoing transfers omit fromStation (implied as the current station), and use { id, name } shape
  // instead of { _id, name }, so we extract both .id and ._id.
  const getStationIdFromField = (s: any): string | undefined => {
    if (!s) return undefined;
    if (typeof s === "string") return s;
    return s._id ?? s.id; // handle both TransferApiResponse ({ _id }) and dashboard ({ id }) shapes
  };

  const isRealOutgoingTransfer = (t: TransferApiResponse): boolean => {
    const fromId = getStationIdFromField(t.fromStation);
    const toId = getStationIdFromField(t.toStation);
    if (!fromId && toId) return true; // dashboard outgoing: fromStation omitted, toStation present
    return !!fromId && !!toId && fromId !== toId;
  };

  const transferMatchesProject = (
    t: TransferApiResponse,
    projectId: string,
    projectName?: string,
  ): boolean => {
    const tAny = t as any;
    if (tAny.projectId) return tAny.projectId === projectId;
    if (!t.project) return false;
    const val =
      typeof t.project === "string"
        ? t.project
        : (t.project as any)?._id?.toString?.();
    if (!val) return false;
    if (val === projectId) return true;
    if (projectName) return val === projectName;
    return false;
  };

  // For Incoming tab: show quantity that is actually incoming to this station.
  const getIncomingQuantity = (project: Project): number => {
    const projectId = project.id;
    if (!incomingTransfers || !workstationId) return 0;
    const sum = incomingTransfers
      .filter((t) => {
        const isIncomingStatus =
          t.status === "PENDING" ||
          t.status === "IN_TRANSIT" ||
          t.status === "PAUSED";
        return (
          transferMatchesProject(t, projectId, project.name) && isIncomingStatus
        );
      })
      .reduce((sum, t) => sum + (t.quantity ?? 0), 0);
    if (sum > 0) return sum;
    const stationEntry = project.workstations.find(
      (w) => w.id === workstationId,
    );
    if (stationEntry?.quantity && stationEntry.quantity > 0)
      return stationEntry.quantity;
    if (
      typeof project.quantityAtStation === "number" &&
      project.quantityAtStation > 0
    )
      return project.quantityAtStation;
    if (project.quantity && project.quantity > 0) return project.quantity;
    return getTransferredQuantity(projectId, project.name);
  };

  // For Transferred tab: sum quantity transferred out (real transfers to other stations only)
  const getTransferredQuantity = (
    projectId: string,
    projectName?: string,
  ): number => {
    if (!outgoingTransfers || !workstationId) return 0;
    return outgoingTransfers
      .filter(
        (t) =>
          isRealOutgoingTransfer(t) &&
          transferMatchesProject(t, projectId, projectName),
      )
      .reduce((sum, t) => sum + (t.quantity ?? 0), 0);
  };

  // For Transferred tab: list of destinations (station name + quantity) for this project
  const getTransferredTo = (
    projectId: string,
    projectName?: string,
  ): { name: string; quantity: number }[] => {
    if (!outgoingTransfers) return [];
    return outgoingTransfers
      .filter(
        (t) =>
          isRealOutgoingTransfer(t) &&
          transferMatchesProject(t, projectId, projectName),
      )
      .map((t) => {
        const toName =
          typeof t.toStation === "string"
            ? "Station"
            : (t.toStation?.name ?? "Station");
        return { name: toName, quantity: t.quantity ?? 0 };
      });
  };

  const columns: TableColumn<Project>[] = [
    {
      key: "name",
      label: "Project Name",
      render: (item) =>
        isStaff ? (
          <Text color="#111723">{item.name}</Text>
        ) : (
          <Link
            to={`/projects/${item.id}`}
            style={{ textDecoration: "none" }}
            onClick={(e) => e.stopPropagation()}>
            <Text
              as="span"
              cursor="pointer"
              color="#111723"
              _hover={{ textDecoration: "underline" }}>
              {item.name}
            </Text>
          </Link>
        ),
    },
    ...(!isFulfillmentWorkstation ? [{
      key: "id" as const,
      label: "Assigned to",
      render: (item: Project) => {
        if (!workstationId) return <Text color="#4A5565">—</Text>;
        const ws = item.workstations?.find(
          (w: Workstation) => String(w.id) === String(workstationId),
        );
        const names = ws?.assignedTo?.length ? ws.assignedTo.join(", ") : null;
        return (
          <Text color="#4A5565" fontSize="sm">
            {names ?? "—"}
          </Text>
        );
      },
    }] : []),
    ...(hideQuantityColumn
      ? []
      : [
          {
            key: "quantity" as const,
            label:
              activeTab === "Transferred" ||
              (isDesignWorkstation &&
                activeTab === "In Review")
                ? "Transferred"
                : activeTab === "Incoming"
                  ? "Incoming"
                  : "Quantity",
            render: (item: Project) => {
              const bucket =
                activeTab !== "All"
                  ? activeTab
                  : (projectBucketMap?.get(item.id) ?? "");
              let qty: number;
              if (
                activeTab === "Transferred" ||
                (isDesignWorkstation &&
                  activeTab === "In Review")
              ) {
                qty = getTransferredQuantity(item.id, item.name);
              } else if (
                (bucket === "Transferred" ||
                  bucket === "In Review") &&
                typeof item.quantityAtStation === "number"
              ) {
                qty = item.quantityAtStation;
              } else {
                qty = getIncomingQuantity(item);
              }
              return <Text>{qty}</Text>;
            },
          },
        ]),
    ...(!isDesignWorkstation && !isFulfillmentWorkstation
      ? [
          {
            key: "quantityOrdered" as const,
            label: "Qty Transferred",
            render: (item: Project) => (
              <Text>{getTransferredQuantity(item.id, item.name)}</Text>
            ),
          },
        ]
      : []),
    {
      key: "dateStarted" as const,
      label: "Start Date",
      render: (item: Project) => (
        <Text color="#4A5565">{item.dateStarted ? formatDateOnly(item.dateStarted) : "—"}</Text>
      ),
    },
    {
      key: "deadline" as const,
      label: "End Date",
      render: (item: Project) => (
        <Text color="#4A5565">{item.deadline || "—"}</Text>
      ),
    },
  ];

  // Transferred to column: Transferred tab, or design IN_REVIEW
  if (
    activeTab === "Transferred" ||
    (isDesignWorkstation && activeTab === "In Review")
  ) {
    columns.push({
      key: "id",
      label: "Transferred to",
      render: (item) => {
        const destinations = getTransferredTo(item.id, item.name);
        if (destinations.length === 0) return <Text color="#4A5565">—</Text>;
        const text = destinations
          .map((d) => (d.quantity > 0 ? `${d.name} (${d.quantity})` : d.name))
          .join(", ");
        return <Text color="#4A5565">{text}</Text>;
      },
    });
  }

  // Status column
  if (activeTab === "All") {
    columns.push({
      key: "status",
      label: "Status",
      render: (item) => {
        const label = projectBucketMap?.get(item.id) ?? "";
        if (label === "Transferred") {
          return (
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="sm"
              borderRadius="full"
              bg="#ECFDF5"
              color="#059669">
              Completed
            </Box>
          );
        }
        if (label === "Incoming") {
          return (
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="sm"
              borderRadius="full"
              bg="#E8EEF2"
              color="#3E5A6B">
              Incoming
            </Box>
          );
        }
        if (item.status === "On Hold") {
          return (
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="sm"
              borderRadius="full"
              bg="#FEF2F2"
              color="#EF4444">
              Paused
            </Box>
          );
        }
        if (label === "In Progress" || item.status === "In Progress") {
          return (
            <Box bg="#FFFAED" w="fit-content" borderRadius={4} px={2}>
              <Text color="#E4A614">In Progress</Text>
            </Box>
          );
        }
        if (label === "Not Submitted") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#F1F5F9" color="#64748B">
              Not Submitted
            </Box>
          );
        }
        if (label === "In Review") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#F3F0FF" color="#6D28D9">
              In Review
            </Box>
          );
        }
        if (label === "Accepted") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#ECFDF5" color="#059669">
              Accepted
            </Box>
          );
        }
        if (label === "Rejected") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#FEF2F2" color="#EF4444">
              Rejected
            </Box>
          );
        }
        if (label) {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#F1F5F9" color="#64748B">
              {label}
            </Box>
          );
        }
        return <Text color="#4A5565">—</Text>;
      },
    });
  } else if (activeTab === "Paused") {
    columns.push({
      key: "status",
      label: "Status",
      render: () => (
        <Box
          as="span"
          px={2}
          py={0.5}
          fontSize="sm"
          borderRadius="full"
          bg="#FEF2F2"
          color="#EF4444">
          Paused
        </Box>
      ),
    });
  } else if (activeTab === "Pending Delivery") {
    columns.push({
      key: "status",
      label: "Status",
      render: (item) => {
        const bucket = projectBucketMap?.get(item.id) ?? "";
        if (bucket === "Completed") {
          return (
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="sm"
              fontWeight={600}
              borderRadius="full"
              bg="#ECFDF5"
              color="#059669">
              Ready to deliver
            </Box>
          );
        }
        if (bucket === "Incoming") {
          return (
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="sm"
              borderRadius="full"
              bg="#E8EEF2"
              color="#3E5A6B">
              Incoming
            </Box>
          );
        }
        if (bucket === "Paused") {
          return (
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="sm"
              borderRadius="full"
              bg="#FEF2F2"
              color="#EF4444">
              Paused
            </Box>
          );
        }
        if (bucket === "Transferred") {
          return (
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="sm"
              fontWeight={600}
              borderRadius="full"
              bg="#F3F4F6"
              color="#6B7280">
              Partial — awaiting more
            </Box>
          );
        }
        return (
          <Box
            as="span"
            px={2}
            py={0.5}
            fontSize="sm"
            fontWeight={600}
            borderRadius="full"
            bg="#F0FDF4"
            color="#16A34A">
            In Progress
          </Box>
        );
      },
    });
  }

  return columns;
};

const DeliverActionMenu = ({
  project,
  onDeliver,
}: {
  project: Project;
  onDeliver: (project: Project) => void;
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
      setPos({ top: rect.bottom + 4, left: rect.left - 120 });
    }
    setOpen((v) => !v);
  };

  return (
    <>
      <Box ref={triggerRef} onClick={toggle}>
        <img
          src={actionsIcon}
          alt=""
          width={20}
          height={20}
          style={{ display: "block", cursor: "pointer" }}
        />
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
            minW="160px"
            py={1}>
            <Box
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: "#ECFDF5" }}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                setOpen(false);
                onDeliver(project);
              }}>
              <Text fontSize="13px" color="#059669">
                Mark as delivered
              </Text>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
};

// Action menu for "Incoming" rows – offers Start Job + Pause for admin/manager/team lead
const IncomingActionMenu = ({
  project,
  onStartJob,
  onPause,
  canPause,
  isDirectPause,
}: {
  project: Project;
  onStartJob: (project: Project, triggerEl: HTMLElement | null) => void;
  onPause: (project: Project) => void;
  canPause: boolean;
  isDirectPause: boolean;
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
      setPos({ top: rect.bottom + 4, left: rect.left - 120 });
    }
    setOpen((v) => !v);
  };

  const handleStartJob = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
    onStartJob(project, triggerRef.current);
  };

  return (
    <>
      <Box ref={triggerRef} onClick={toggle}>
        <img
          src={actionsIcon}
          alt=""
          width={20}
          height={20}
          style={{ display: "block", cursor: "pointer" }}
        />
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
            minW="160px"
            py={1}>
            <Box
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: "#F7F8FA" }}
              onClick={handleStartJob}>
              <Text fontSize="13px" color="#111723">
                Start Job
              </Text>
            </Box>
            {canPause && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: "#FEF3C7" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onPause(project);
                }}>
                <Text fontSize="13px" color="#92400E">
                  {isDirectPause ? "Pause project" : "Request pause"}
                </Text>
              </Box>
            )}
          </Box>
        </Portal>
      )}
    </>
  );
};

// Action menu for "In Progress" rows – offers Transfer (unless design station) + Pause/Resume; optionally Submit design on design workstations
const InProgressActionMenu = ({
  project,
  onTransfer,
  canPause,
  canResume,
  isDirectPause,
  onPause,
  onResume,
  onSubmitDesign,
  showTransfer = true,
}: {
  project: Project;
  onTransfer: () => void;
  canPause: boolean;
  canResume: boolean;
  isDirectPause: boolean;
  onPause: (project: Project) => void;
  onResume?: (project: Project) => void;
  onSubmitDesign?: (projectId: string) => void;
  /** When false, Transfer option is hidden (e.g. for design workstations) */
  showTransfer?: boolean;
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
      setPos({ top: rect.bottom + 4, left: rect.left - 120 });
    }
    setOpen((v) => !v);
  };

  if (!canPause && !onSubmitDesign) {
    return (
      <Box
        ref={triggerRef}
        onClick={(e: React.MouseEvent) => {
          e.stopPropagation();
          onTransfer();
        }}>
        <img
          src={actionsIcon}
          alt=""
          width={20}
          height={20}
          style={{ display: "block", cursor: "pointer" }}
        />
      </Box>
    );
  }

  if (!showTransfer && !canPause && !canResume && onSubmitDesign) {
    return (
      <>
        <Box ref={triggerRef} onClick={toggle}>
          <img
            src={actionsIcon}
            alt=""
            width={20}
            height={20}
            style={{ display: "block", cursor: "pointer" }}
          />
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
              minW="160px"
              py={1}>
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: "#F7F8FA" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onSubmitDesign(project.id);
                }}>
                <Text fontSize="13px" color="#111723">
                  Submit design
                </Text>
              </Box>
            </Box>
          </Portal>
        )}
      </>
    );
  }

  return (
    <>
      <Box ref={triggerRef} onClick={toggle}>
        <img
          src={actionsIcon}
          alt=""
          width={20}
          height={20}
          style={{ display: "block", cursor: "pointer" }}
        />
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
            minW="160px"
            py={1}>
            {showTransfer && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: "#F7F8FA" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onTransfer();
                }}>
                <Text fontSize="13px" color="#111723">
                  Transfer
                </Text>
              </Box>
            )}
            {onSubmitDesign && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: "#F7F8FA" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onSubmitDesign(project.id);
                }}>
                <Text fontSize="13px" color="#111723">
                  Submit design
                </Text>
              </Box>
            )}
            {(canResume || (canPause && project.status !== "On Hold")) && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: canResume ? "#E8F5E9" : "#FEF3C7" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  if (canResume && onResume) {
                    onResume(project);
                  } else {
                    onPause(project);
                  }
                }}>
                <Text fontSize="13px" color={canResume ? "#2E7D32" : "#92400E"}>
                  {canResume
                    ? "Resume Project"
                    : isDirectPause
                      ? "Pause Project"
                      : "Request Pause"}
                </Text>
              </Box>
            )}
          </Box>
        </Portal>
      )}
    </>
  );
};

// Modal for pause reason – handles both direct pause (admin/manager) and pause request (team lead)
const PauseReasonModal = ({
  project,
  workstationId,
  isDirectPause,
  onClose,
  onSuccess,
}: {
  project: Project;
  workstationId: string;
  isDirectPause: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { token } = useAuthStore();

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const t = token ?? undefined;
      await requestPauseProject(
        project.id,
        workstationId,
        reason || undefined,
        t,
      );
      // Backend pauses immediately for admin/manager; no approve-pause needed
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to pause project");
    } finally {
      setLoading(false);
    }
  };

  const title = isDirectPause ? "Pause Project" : "Request Pause";
  const description = isDirectPause
    ? `This will immediately pause <strong>${project.name}</strong>.`
    : `Request to pause <strong>${project.name}</strong>. An admin or manager must approve before the project is paused.`;
  const buttonLabel = isDirectPause ? "Pause Project" : "Request Pause";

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
            {title}
          </Text>
          <Text
            fontSize="13px"
            color="#4A5565"
            mb={4}
            dangerouslySetInnerHTML={{ __html: description }}
          />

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
              bg={isDirectPause ? "#E07070" : "#E8A838"}
              color="white"
              _hover={{ bg: isDirectPause ? "#C55" : "#D09730" }}
              onClick={handleSubmit}
              disabled={loading}>
              {loading ? "Processing…" : buttonLabel}
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

export const WorkstationProjectsTable = ({
  data,
  incomingTransfers = [],
  outgoingTransfers = [],
  activeTab = "All",
  workstationId,
  projectBucketMap,
  isDesignWorkstation = false,
  isFulfillmentWorkstation = false,
  onOpenSubmitDesign,
  onRequestDeliver,
  onSelectionChange,
}: WorkstationProjectsTableProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    openStartJobPopup,
    openTransferOrder,
    setProjectForTransfer,
    openSuccessPopup,
  } = useProjectStore();
  const { currentUserProfile, token } = useAuthStore();

  const isStaff = currentUserProfile?.role === "STAFF";
  const role = currentUserProfile?.role;
  const isAdminOrManager = role === "ADMIN" || role === "MANAGER";
  const isTeamLead =
    isStaff && (currentUserProfile?.leadingStations?.length ?? 0) > 0;
  const canPause = isAdminOrManager || isTeamLead;

  const [pauseTarget, setPauseTarget] = useState<Project | null>(null);

  const handleSelectionChange = (selectedIds: string[]) => {
    onSelectionChange?.(selectedIds);
  };

  const shouldShowStartJob =
    activeTab === "Incoming" ||
    (isDesignWorkstation &&
      (activeTab === "Not Submitted" ||
        activeTab === "Not Started Designs" ||
        activeTab === "Incoming Designs"));
  const shouldShowTransfer =
    activeTab === "In Progress" ||
    activeTab === "Paused" ||
    (isDesignWorkstation &&
      (activeTab === "In Progress" ||
        activeTab === "In Progress Designs" ||
        activeTab === "Rejected" ||
        activeTab === "Rejected Designs"));

  const actions: TableAction<Project>[] = [];

  const getRowStatus = (project: Project): string => {
    if (!workstationId) {
      if (
        activeTab === "Transferred" ||
        (isDesignWorkstation && activeTab === "In Review")
      )
        return activeTab;
      return activeTab || "";
    }
    if (activeTab && activeTab !== "All") return activeTab;

    // Trust the backend bucket if available
    if (projectBucketMap) return projectBucketMap.get(project.id) ?? "";

    const projectId = project.id;
    const quantityAtStation = project.quantity ?? 0;

    const isRealOutgoing = (t: TransferApiResponse): boolean => {
      const getStId = (s: any): string | undefined => {
        if (!s) return undefined;
        if (typeof s === "string") return s;
        return s._id ?? s.id;
      };
      const fromId = getStId(t.fromStation);
      const toId = getStId(t.toStation);
      if (!fromId && toId) return true;
      return !!fromId && !!toId && fromId !== toId;
    };

    const matchesProject = (t: TransferApiResponse): boolean => {
      const tAny = t as any;
      if (tAny.projectId) return tAny.projectId === projectId;
      if (!t.project) return false;
      const pid =
        typeof t.project === "string" ? t.project : (t.project as any)._id;
      return pid === projectId;
    };

    const hasIncomingPending =
      incomingTransfers?.some(
        (t) =>
          matchesProject(t) &&
          (t.status === "PENDING" ||
            t.status === "IN_TRANSIT" ||
            t.status === "PAUSED"),
      ) ?? false;

    const hasReceived =
      incomingTransfers?.some(
        (t) =>
          matchesProject(t) &&
          (t.status === "RECEIVED" || t.status === "COMPLETED"),
      ) ?? false;

    const hasRealOutgoing =
      outgoingTransfers?.some((t) => isRealOutgoing(t) && matchesProject(t)) ??
      false;

    if (hasIncomingPending) return "Incoming";
    if (!hasReceived && quantityAtStation > 0 && !hasRealOutgoing)
      return "Incoming";
    if (quantityAtStation > 0) return "In Progress";

    const isAssignedToThisStation =
      project.workstations?.some(
        (ws) => String(ws.id) === String(workstationId),
      ) ?? false;
    if (
      isAssignedToThisStation &&
      quantityAtStation === 0 &&
      !hasIncomingPending &&
      !hasRealOutgoing &&
      !hasReceived
    ) {
      return "In Progress";
    }

    if (hasRealOutgoing || hasReceived) return "Transferred";
    return "";
  };

  const handleIncomingStartJob = (
    item: Project,
    triggerEl: HTMLElement | null,
  ) => {
    const syntheticEvent = triggerEl
      ? ({ currentTarget: triggerEl } as unknown as React.MouseEvent)
      : undefined;
    if (syntheticEvent) {
      // Always pass 'Incoming' so Start Job does receive/start at station, not open Transfer Order
      // (on "All" tab activeTab is 'All', which would wrongly open the transfer form)
      openStartJobPopup(
        item,
        syntheticEvent,
        "Incoming",
        incomingTransfers,
        workstationId,
      );
    }
  };

  if (shouldShowStartJob) {
    actions.push({
      tooltip: "Actions",
      render: (item) => (
        <IncomingActionMenu
          project={item}
          onStartJob={handleIncomingStartJob}
          onPause={(p) => setPauseTarget(p)}
          canPause={canPause}
          isDirectPause={isAdminOrManager}
        />
      ),
    });
  }

  const handleTransferOrBlock = (item: Project) => {
    if (item.status === "On Hold") {
      openSuccessPopup(
        "Project currently paused",
        "Resume the project first to transfer.",
      );
      return;
    }
    setProjectForTransfer(item);
    openTransferOrder();
  };

  const handleResume = async (p: Project) => {
    try {
      await resumeProject(p.id, token ?? undefined);
      openSuccessPopup("Project resumed successfully.");
      queryClient.invalidateQueries({ queryKey: projectKeys.byStationRoot() });
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    } catch (err: unknown) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to resume project",
      );
    }
  };

  if (shouldShowTransfer) {
    actions.push({
      render: (item) => (
        <InProgressActionMenu
          project={item}
          canPause={canPause}
          canResume={isAdminOrManager && item.status === "On Hold"}
          isDirectPause={isAdminOrManager}
          onTransfer={() => handleTransferOrBlock(item)}
          onPause={(p) => setPauseTarget(p)}
          onResume={handleResume}
          onSubmitDesign={isDesignWorkstation ? onOpenSubmitDesign : undefined}
          showTransfer={!isDesignWorkstation}
        />
      ),
      tooltip: "Actions",
    });
  }

  if (
    (activeTab === "Completed" || activeTab === "Pending Delivery") &&
    isAdminOrManager &&
    onRequestDeliver
  ) {
    actions.push({
      tooltip: "Deliver",
      render: (item) => {
        const bucket = projectBucketMap?.get(item.id);
        if (activeTab === "Pending Delivery" && bucket !== "Completed")
          return (
            <Text color="#4A5565" fontSize="13px">
              —
            </Text>
          );
        return (
          <DeliverActionMenu project={item} onDeliver={onRequestDeliver} />
        );
      },
    });
  }

  if (activeTab === "All") {
    actions.push({
      render: (item) => {
        const status = getRowStatus(item);
        const isDesignIncomingLike =
          isDesignWorkstation &&
          (status === "Incoming" ||
            status === "Not Started" ||
            status === "Not Submitted");
        if (status === "Incoming" || isDesignIncomingLike) {
          return (
            <IncomingActionMenu
              project={item}
              onStartJob={handleIncomingStartJob}
              onPause={(p) => setPauseTarget(p)}
              canPause={canPause}
              isDirectPause={isAdminOrManager}
            />
          );
        }
        const isInProgressLike =
          status === "In Progress" ||
          status === "In Progress" ||
          (isDesignWorkstation && status === "Rejected");
        if (isInProgressLike && (canPause || isDesignWorkstation)) {
          return (
            <InProgressActionMenu
              project={item}
              canPause={canPause}
              canResume={isAdminOrManager && item.status === "On Hold"}
              isDirectPause={isAdminOrManager}
              onTransfer={() => handleTransferOrBlock(item)}
              onPause={(p) => setPauseTarget(p)}
              onResume={handleResume}
              onSubmitDesign={
                isDesignWorkstation ? onOpenSubmitDesign : undefined
              }
              showTransfer={!isDesignWorkstation}
            />
          );
        }
        return (
          <Box
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              if (isInProgressLike) {
                handleTransferOrBlock(item);
              }
            }}>
            <img
              src={actionsIcon}
              alt=""
              width={20}
              height={20}
              style={{ display: "block", cursor: "pointer" }}
            />
          </Box>
        );
      },
      tooltip: "Actions",
    });
  }

  return (
    <Box>
      <Meta4ERPTable
        data={data}
        columns={getColumns(
          isStaff,
          activeTab,
          outgoingTransfers,
          workstationId,
          incomingTransfers,
          isDesignWorkstation,
          isDesignWorkstation,
          projectBucketMap,
          isFulfillmentWorkstation,
        )}
        showCheckboxes={!isStaff}
        onSelectionChange={handleSelectionChange}
        actions={actions}
        pageSize={10}
        onRowClick={(item) => {
          navigate(`/projects/${item.id}`);
        }}
      />

      {pauseTarget && workstationId && (
        <PauseReasonModal
          project={pauseTarget}
          workstationId={workstationId}
          isDirectPause={isAdminOrManager}
          onClose={() => setPauseTarget(null)}
          onSuccess={() => {
            openSuccessPopup(
              isAdminOrManager
                ? "Project paused successfully."
                : "Request sent successfully.",
            );
            queryClient.invalidateQueries({
              queryKey: projectKeys.byStationRoot(),
            });
            queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
          }}
        />
      )}
    </Box>
  );
};
