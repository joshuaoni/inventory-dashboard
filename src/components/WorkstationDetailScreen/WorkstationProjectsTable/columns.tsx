import { useState } from "react";
import { Box, Flex, Text, Portal } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import type { TableColumn } from "../../ui/Meta4ERPTable";
import type { Project, Workstation } from "../../../store/projectStore";
import type { TransferApiResponse } from "../../../api/transfers";
import { formatDateOnly } from "../../../utils/dateFormat";
import expandIcon from "../../../assets/icons/expand-icon.svg";
import arrowExpandIcon from "../../../assets/icons/arrow-expand-01.svg";

function CommentCell({ comment }: { comment: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Flex align="center" justify="space-between" w="100%">
        <Text fontSize="14px" color="#4A5565" overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap" flex={1} mr={2}>
          {comment}
        </Text>
        <button
          type="button"
          aria-label="View full comment"
          style={{ flexShrink: 0, padding: 4, lineHeight: 0, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
          onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        >
          <img src={expandIcon} alt="" width={18} height={18} style={{ display: 'block' }} />
        </button>
      </Flex>
      {open && (
        <Portal>
          <Box
            position="fixed" top={0} left={0} right={0} bottom={0}
            bg="rgba(0,0,0,0.35)" zIndex={10000}
            display="flex" alignItems="center" justifyContent="center" p={4}
            onClick={() => setOpen(false)}
          >
            <Box
              bg="white" borderRadius="12px" p={6}
              maxW={{ base: 'calc(100vw - 32px)', sm: '480px' }}
              w="100%" maxH="min(70vh, 480px)" display="flex" flexDirection="column"
              boxShadow="0 8px 30px rgba(0,0,0,0.15)"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            >
              <Flex align="center" gap={3} flex="1" minH={0} overflowY="auto">
                <Text fontSize="14px" color="#4A5565" whiteSpace="pre-wrap" flex="1">{comment}</Text>
                <button
                  type="button"
                  aria-label="Close"
                  style={{ flexShrink: 0, padding: 4, lineHeight: 0, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
                  onClick={() => setOpen(false)}
                >
                  <img src={arrowExpandIcon} alt="Close" width={20} height={20} style={{ display: 'block' }} />
                </button>
              </Flex>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
}

export const getColumns = (
  isStaff: boolean,
  activeTab?: string,
  outgoingTransfers?: TransferApiResponse[],
  workstationId?: string,
  incomingTransfers?: TransferApiResponse[],
  hideQuantityColumn?: boolean,
  isDesignWorkstation?: boolean,
  projectBucketMap?: Map<string, string>,
  isFulfillmentWorkstation?: boolean,
  pipelineQuantityByProject?: Map<string, { remaining: number; transferred: number; inTransit: number }>,
): TableColumn<Project>[] => {
  const getStationIdFromField = (s: any): string | undefined => {
    if (!s) return undefined;
    if (typeof s === "string") return s;
    return s._id ?? s.id;
  };

  const isRealOutgoingTransfer = (t: TransferApiResponse): boolean => {
    const fromId = getStationIdFromField(t.fromStation);
    const toId = getStationIdFromField(t.toStation);
    if (!fromId && toId) return true;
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
            label: pipelineQuantityByProject
              ? "Qty"
              : activeTab === "Transferred" ||
                  (isDesignWorkstation && activeTab === "In Review")
                ? "Transferred"
                : activeTab === "Incoming"
                  ? "Incoming"
                  : "Quantity",
            render: (item: Project) => {
              if (pipelineQuantityByProject) {
                const quantities = pipelineQuantityByProject.get(item.id);
                const isIncoming =
                  activeTab === "Incoming" ||
                  (activeTab === "All" && projectBucketMap?.get(item.id) === "Incoming");
                const qty = isIncoming && (quantities?.inTransit ?? 0) > 0
                  ? quantities?.inTransit ?? 0
                  : quantities?.remaining ?? 0;
                return <Text>{qty}</Text>;
              }
              const bucket =
                activeTab !== "All"
                  ? activeTab
                  : (projectBucketMap?.get(item.id) ?? "");
              let qty: number;
              if (
                activeTab === "Transferred" ||
                (isDesignWorkstation && activeTab === "In Review")
              ) {
                qty = getTransferredQuantity(item.id, item.name);
              } else if (
                (bucket === "Transferred" || bucket === "In Review") &&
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
              <Text>
                {pipelineQuantityByProject
                  ? (pipelineQuantityByProject.get(item.id)?.transferred ?? 0)
                  : getTransferredQuantity(item.id, item.name)}
              </Text>
            ),
          },
        ]
      : []),
    {
      key: "dateStarted" as const,
      label: "Start Date",
      render: (item: Project) => {
        const ws = item.workstations?.find((w) => String(w.id) === String(workstationId));
        const date = ws?.startDate || item.dateStarted;
        return <Text color="#4A5565">{date ? formatDateOnly(date) : "—"}</Text>;
      },
    },
    {
      key: "deadline" as const,
      label: "End Date",
      render: (item: Project) => {
        const ws = item.workstations?.find((w) => String(w.id) === String(workstationId));
        const date = ws?.dueDate || item.deadline;
        return <Text color="#4A5565">{date ? formatDateOnly(date) : "—"}</Text>;
      },
    },
  ];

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

  if (activeTab === "All") {
    columns.push({
      key: "status",
      label: "Status",
      render: (item) => {
        const label = projectBucketMap?.get(item.id) ?? "";
        if (label === "Transferred") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#ECFDF5" color="#059669">
              Completed
            </Box>
          );
        }
        if (label === "Incoming") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#E8EEF2" color="#3E5A6B">
              Incoming
            </Box>
          );
        }
        if (item.status === "On Hold") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#FEF2F2" color="#EF4444">
              On Hold
            </Box>
          );
        }
        if (label === "In Progress" || (!isDesignWorkstation && item.status === "In Progress")) {
          return (
            <Box bg="#FFFAED" w="fit-content" borderRadius={4} px={2}>
              <Text color="#E4A614">In Progress</Text>
            </Box>
          );
        }
        if (label === "In Review") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#FFFAED" color="#E4A614">
              In Review
            </Box>
          );
        }
        if (label === "Accepted" || label === "Approved") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#ECFAF2" color="#18AD6E">
              {label}
            </Box>
          );
        }
        if (label === "Rejected") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#FEF0F0" color="#A02020">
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
  } else if (activeTab === "Rejected Designs" || activeTab === "Rejected") {
    columns.push({
      key: "id",
      label: "Comments",
      cellProps: { overflow: 'visible' },
      render: (item) => {
        const ws = item.workstations?.find((w) => String(w.id) === String(workstationId));
        const comment = ws?.reviewComment;
        if (!comment) return <Text fontSize="14px" color="#4A5565">—</Text>;
        return <CommentCell comment={comment} />;
      },
    });
  } else if (activeTab === "Paused") {
    columns.push({
      key: "status",
      label: "Status",
      render: () => (
        <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#FEF2F2" color="#EF4444">
          On Hold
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
            <Box as="span" px={2} py={0.5} fontSize="sm" fontWeight={600} borderRadius="full" bg="#ECFDF5" color="#059669">
              Ready to deliver
            </Box>
          );
        }
        if (bucket === "Incoming") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#E8EEF2" color="#3E5A6B">
              Incoming
            </Box>
          );
        }
        if (bucket === "Paused") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" borderRadius="full" bg="#FEF2F2" color="#EF4444">
              On Hold
            </Box>
          );
        }
        if (bucket === "Transferred") {
          return (
            <Box as="span" px={2} py={0.5} fontSize="sm" fontWeight={600} borderRadius="full" bg="#F3F4F6" color="#6B7280">
              Partial — awaiting more
            </Box>
          );
        }
        return (
          <Box as="span" px={2} py={0.5} fontSize="sm" fontWeight={600} borderRadius="full" bg="#F0FDF4" color="#16A34A">
            In Progress
          </Box>
        );
      },
    });
  }

  return columns;
};
