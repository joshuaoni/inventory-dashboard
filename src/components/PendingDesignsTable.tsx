import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTableSearch } from "../hooks/useTableSearch";
import { Box, Flex, Text, Link, Portal } from "@chakra-ui/react";
import { Meta4Loader } from "./ui/Meta4Loader";
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from "./ui/Meta4ERPTable";
import { TableActionMenu } from "./ui/TableActionMenu";
import { TableToolbar } from "./ui/TableToolbar";
import { StationFilterModal } from "./StationFilterModal";
import { ApproveWithStationModal } from "./Approvals/ApproveWithStationModal";
import { RejectReasonModal } from "./Approvals/RejectReasonModal";
import { formatDate } from "../utils/dateFormat";
import { Eye, CheckCircle, XCircle } from "lucide-react";
import expandIcon from "../assets/icons/expand-icon.svg";
import arrowExpandIcon from "../assets/icons/arrow-expand-01.svg";
import {
  getDesignReviewRowId,
  type DesignReviewApiResponse,
} from "../api/designReviews";

export type PendingDesignsWorkstationOption = {
  id: string;
  name: string;
  category?: string;
};

interface PendingDesignsTableProps {
  reviews: DesignReviewApiResponse[];
  isLoading?: boolean;
  onApprove: (
    review: DesignReviewApiResponse,
    toStationId?: string,
    reassignToUserId?: string,
  ) => void;
  onReject: (
    review: DesignReviewApiResponse,
    reason?: string,
    reassignToUserId?: string,
  ) => void;
  actingReviewId: string | null;
  workstations: PendingDesignsWorkstationOption[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: (review: DesignReviewApiResponse) => void;
  actingMarkCompleteProjectId?: string | null;
}

function getProjectName(r: DesignReviewApiResponse): string {
  const p = r.project;
  if (typeof p === "object" && p?.projectName) return p.projectName;
  if (typeof p === "object" && p?.projectCode) return p.projectCode;
  return typeof p === "string" ? p : "—";
}

function getProjectId(r: DesignReviewApiResponse): string | undefined {
  const p = r.project;
  if (!p) return undefined;
  if (typeof p === "string") return p;
  return p.id ?? p._id;
}

function getStationName(
  station: DesignReviewApiResponse["station"] | undefined,
): string {
  if (!station) return "—";
  if (typeof station === "object") {
    const s = station as { name?: string; _id?: string; id?: string };
    if (s?.name) return s.name;
    if (s?.id) return s.id;
    if (s?._id) return s._id;
    return "—";
  }
  return typeof station === "string" ? station : "—";
}

function getStationId(
  station:
    | DesignReviewApiResponse["station"]
    | DesignReviewApiResponse["requestedToStation"]
    | undefined,
): string | undefined {
  if (!station) return undefined;
  if (typeof station === "string") return station;
  const s = station as { _id?: string; id?: string };
  return s?.id ?? s?._id;
}

function getSubmittedByName(r: DesignReviewApiResponse): string {
  const u = r.submittedBy;
  if (!u || typeof u === "string") return "—";
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : (u.email ?? "—");
}

function CommentModal({
  comment,
  onClose,
}: {
  comment: string;
  onClose: () => void;
}) {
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
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: "calc(100vw - 32px)", sm: "480px" }}
          w="100%"
          maxH="min(70vh, 480px)"
          display="flex"
          flexDirection="column"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Flex align="center" gap={3} flex="1" minH={0} overflowY="auto">
            <Text
              fontSize="14px"
              color="#4A5565"
              whiteSpace="pre-wrap"
              flex="1"
            >
              {comment}
            </Text>
            <button
              type="button"
              aria-label="Close"
              style={{
                flexShrink: 0,
                padding: 4,
                lineHeight: 0,
                borderRadius: 6,
                background: "transparent",
                border: "none",
                cursor: "pointer",
              }}
              onClick={onClose}
            >
              <img
                src={arrowExpandIcon}
                alt="Close"
                width={20}
                height={20}
                style={{ display: "block" }}
              />
            </button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
}

export function PendingDesignsTable({
  reviews,
  isLoading,
  onApprove,
  onReject,
  actingReviewId,
  personnels = [],
  actingMarkCompleteProjectId = null,
}: PendingDesignsTableProps) {
  const navigate = useNavigate();
  const {
    search,
    setSearch,
    filtered: searchedReviews,
  } = useTableSearch(reviews, (r) => [
    getProjectName(r),
    getSubmittedByName(r),
  ]);
  const [filterStation, setFilterStation] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [expandedComment, setExpandedComment] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<DesignReviewApiResponse | null>(null);
  const [acceptTarget, setAcceptTarget] =
    useState<DesignReviewApiResponse | null>(null);

  const stationOptions = useMemo(() => {
    const names = new Set(
      reviews.map((r) => getStationName(r.station)).filter((n) => n !== "—"),
    );
    return [
      { label: "All stations", value: "" },
      ...Array.from(names).map((n) => ({ label: n, value: n })),
    ];
  }, [reviews]);

  const filteredReviews = useMemo(
    () =>
      filterStation
        ? searchedReviews.filter(
            (r) => getStationName(r.station) === filterStation,
          )
        : searchedReviews,
    [searchedReviews, filterStation],
  );

  const prevActingReviewId = useRef<string | null>(null);
  useEffect(() => {
    if (prevActingReviewId.current !== null && actingReviewId === null) {
      setAcceptTarget(null);
      setRejectTarget(null);
    }
    prevActingReviewId.current = actingReviewId;
  }, [actingReviewId]);

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={10}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Meta4Loader size={40} />
          <Text fontSize="14px" color="#4A5565">
            Loading pending designs...
          </Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<DesignReviewApiResponse>[] = [
    {
      key: "project",
      label: "Project Name",
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {getProjectName(item)}
        </Text>
      ),
    },
    {
      key: "station",
      label: "Workstation",
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {getStationName(item.station)}
        </Text>
      ),
    },
    {
      key: "submittedBy",
      label: "Submitted By",
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {getSubmittedByName(item)}
        </Text>
      ),
    },
    {
      key: "submittedAt",
      label: "Date Submitted",
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {formatDate(item.submittedAt)}
        </Text>
      ),
    },
    {
      key: "link",
      label: "Design Link",
      render: (item) =>
        item.link ? (
          <Link
            href={
              item?.link.startsWith("https")
                ? item.link
                : `https://${item.link}`
            }
            target="_blank"
            rel="noopener noreferrer"
            fontSize="14px"
            color="#1447E6"
            _hover={{ textDecoration: "underline" }}
          >
            Click here
          </Link>
        ) : (
          <Text fontSize="14px" color="#4A5565">
            —
          </Text>
        ),
    },
    {
      key: "comment",
      label: "Comments",
      cellProps: { overflow: "visible" },
      render: (item) => {
        const text = item.comment || "";
        if (!text)
          return (
            <Text fontSize="14px" color="#4A5565">
              —
            </Text>
          );
        return (
          <Flex align="center" justify="space-between" w="100%">
            <Text
              fontSize="14px"
              color="#4A5565"
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
              flex={1}
              mr={2}
            >
              {text}
            </Text>
            <button
              type="button"
              aria-label="View full comment"
              title="View full comment"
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
              onClick={(e) => {
                e.stopPropagation();
                setExpandedComment(text);
              }}
            >
              <img
                src={expandIcon}
                alt=""
                width={18}
                height={18}
                style={{ display: "block" }}
              />
            </button>
          </Flex>
        );
      },
    },
  ];

  const actions: TableAction<DesignReviewApiResponse>[] = [
    {
      render: (item) => {
        const id = getDesignReviewRowId(item);
        const isActing = actingReviewId === id;
        const projectId = getProjectId(item);
        return (
          <TableActionMenu
            disabled={isActing}
            items={[
              {
                icon: <Eye size={18} />,
                label: "View",
                iconColor: "#4A5565",
                onClick: (e) => {
                  e.stopPropagation();
                  if (projectId) navigate(`/projects/${projectId}`);
                },
              },
              {
                icon: <CheckCircle size={16} />,
                label: "Approve Request",
                iconColor: "#4A5565",
                onClick: (e) => {
                  e.stopPropagation();
                  setAcceptTarget(item);
                },
              },
              {
                icon: <XCircle size={16} />,
                label: "Reject Request",
                iconColor: "#E07070",
                onClick: (e) => {
                  e.stopPropagation();
                  setRejectTarget(item);
                },
              },
            ]}
          />
        );
      },
      onClick: () => {},
    },
  ];

  return (
    <>
      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by project name or workstation"
        selectedCount={0}
        totalCount={0}
        onOpenFilter={() => setIsFilterOpen(true)}
        filterActiveCount={filterStation ? 1 : 0}
        bulkActions={[]}
      />
      <Meta4ERPTable<DesignReviewApiResponse>
        data={filteredReviews}
        columns={columns}
        actions={actions}
        showRowNumbers
        idKey="_id"
        emptyState={
          <Box py={4}>
            <Text fontSize="14px" color="#4A5565" textAlign="center">
              No pending design reviews.
            </Text>
          </Box>
        }
      />

      {rejectTarget &&
        (() => {
          const stationId = getStationId(rejectTarget.station);
          return (
            <RejectReasonModal
              projectName={getProjectName(rejectTarget)}
              personnels={personnels}
              workstationId={stationId}
              isSubmitting={!!actingReviewId}
              onClose={() => setRejectTarget(null)}
              onConfirm={(reason, reassignToUserId) =>
                onReject(rejectTarget, reason, reassignToUserId)
              }
            />
          );
        })()}

      {acceptTarget &&
        (() => {
          const requestedStationId = getStationId(
            acceptTarget.requestedToStation,
          );
          if (!acceptTarget.stationProgress) {
            console.warn(
              "[PendingDesignsTable] stationProgress missing on review",
              acceptTarget._id ?? acceptTarget.id,
              "— API may not be returning /with-progress endpoint data",
            );
          }
          const allPending =
            acceptTarget.stationProgress?.pendingStations ?? [];
          const pendingStations = (
            allPending.length > 1
              ? allPending.filter((s) => s.designStatus !== "IN_REVIEW")
              : allPending
          ).map((s) => ({ id: s.id, name: s.name }));
          return (
            <ApproveWithStationModal
              key={getDesignReviewRowId(acceptTarget)}
              title="Accept design review"
              subtitle="Review the design and choose a design workstation to send to. Click Accept to approve and create the transfer."
              designLink={acceptTarget.link}
              projectName={
                typeof acceptTarget.project === "object"
                  ? acceptTarget.project.projectName
                  : undefined
              }
              workstations={pendingStations}
              personnels={personnels}
              defaultStationId={requestedStationId}
              isSubmitting={!!actingReviewId}
              onClose={() => setAcceptTarget(null)}
              onAccept={(toStationId, reassignToUserId) =>
                onApprove(acceptTarget, toStationId, reassignToUserId)
              }
              isMarkingComplete={
                !!getProjectId(acceptTarget) &&
                actingMarkCompleteProjectId === getProjectId(acceptTarget)
              }
            />
          );
        })()}

      <StationFilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        currentStation={filterStation}
        stationOptions={stationOptions
          .filter((o) => o.value)
          .map((o) => o.value)}
        onApply={(station) => setFilterStation(station)}
      />

      {expandedComment && (
        <CommentModal
          comment={expandedComment}
          onClose={() => setExpandedComment(null)}
        />
      )}
    </>
  );
}
