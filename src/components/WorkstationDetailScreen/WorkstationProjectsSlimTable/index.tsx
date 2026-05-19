import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Box, Flex, Text, Spinner } from "@chakra-ui/react";
import { useAuthStore } from "../../../store/authStore";
import { queryKeys } from "../../../queries/queryKeys";
import {
  fetchStationProjectsTable,
  type StationProjectTableRow,
  type StationProjectTableStatus,
  type StationTableType,
} from "../../../api/workstations";
import {
  Meta4ERPTable,
  type TableColumn,
} from "../../ui/Meta4ERPTable";

interface WorkstationProjectsSlimTableProps {
  stationId: string;
  stationType: StationTableType;
}

const ALL_STATUSES: StationProjectTableStatus[] = [
  "PENDING",
  "IN_TRANSIT",
  "RECEIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "TRANSFERRED",
];

const STATUS_COLORS: Record<StationProjectTableStatus, { bg: string; color: string }> = {
  PENDING: { bg: "#FEF3C7", color: "#92400E" },
  IN_TRANSIT: { bg: "#DBEAFE", color: "#1E40AF" },
  RECEIVED: { bg: "#E0E7FF", color: "#3730A3" },
  IN_PROGRESS: { bg: "#DBEAFE", color: "#1E40AF" },
  COMPLETED: { bg: "#D1FAE5", color: "#065F46" },
  TRANSFERRED: { bg: "#E5E7EB", color: "#374151" },
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatAssignees(rows: StationProjectTableRow["assignedTo"]): string {
  if (!rows.length) return "Unassigned";
  return rows
    .map((u) => `${u.firstName} ${u.lastName}`.trim())
    .filter(Boolean)
    .join(", ");
}

export function WorkstationProjectsSlimTable({
  stationId,
  stationType,
}: WorkstationProjectsSlimTableProps) {
  const token = useAuthStore((s) => s.token);
  const [statusFilter, setStatusFilter] = useState<StationProjectTableStatus | "ALL">("ALL");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.workstations.projectsTable(stationId, stationType, token),
    queryFn: () => fetchStationProjectsTable(stationId, stationType, token ?? undefined),
    enabled: !!stationId && !!stationType && !!token,
  });

  const projects = data?.projects ?? [];

  const counts = useMemo(() => {
    const map = new Map<StationProjectTableStatus | "ALL", number>();
    map.set("ALL", projects.length);
    for (const status of ALL_STATUSES) map.set(status, 0);
    for (const p of projects) {
      if (p.status) map.set(p.status, (map.get(p.status) ?? 0) + 1);
    }
    return map;
  }, [projects]);

  const filtered = useMemo(() => {
    if (statusFilter === "ALL") return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  const columns: TableColumn<StationProjectTableRow>[] = [
    {
      key: "projectName",
      label: "Project Name",
      render: (p) => (
        <Box>
          <Text fontWeight={600} fontSize="14px" color="#111723">
            {p.projectName}
          </Text>
          <Text fontSize="12px" color="#6B7280">
            {p.projectCode}
          </Text>
        </Box>
      ),
    },
    {
      key: "assignedTo",
      label: "Assigned to",
      render: (p) => (
        <Text fontSize="14px" color={p.assignedTo.length ? "#111723" : "#9CA3AF"}>
          {formatAssignees(p.assignedTo)}
        </Text>
      ),
    },
    {
      key: "quantity",
      label: "Quantity",
      align: "right",
      render: (p) => (
        <Text fontSize="14px" color="#111723">
          {p.quantity}
        </Text>
      ),
    },
    {
      key: "quantityTransferred",
      label: "Qty Transferred",
      align: "right",
      render: (p) => (
        <Text fontSize="14px" color="#111723">
          {p.quantityTransferred}
        </Text>
      ),
    },
    {
      key: "startDate",
      label: "Start Date",
      render: (p) => <Text fontSize="14px">{formatDate(p.startDate)}</Text>,
    },
    {
      key: "endDate",
      label: "End Date",
      render: (p) => <Text fontSize="14px">{formatDate(p.endDate)}</Text>,
    },
    {
      key: "status",
      label: "Status",
      render: (p) => {
        if (!p.status) {
          return (
            <Text fontSize="12px" color="#9CA3AF">
              —
            </Text>
          );
        }
        const { bg, color } = STATUS_COLORS[p.status];
        return (
          <Box
            as="span"
            display="inline-block"
            px={2}
            py={0.5}
            borderRadius="md"
            bg={bg}
            color={color}
            fontSize="12px"
            fontWeight={600}>
            {p.status.replace(/_/g, " ")}
          </Box>
        );
      },
    },
  ];

  return (
    <Box px={{ base: 4, md: 5 }} py={4}>
      <Flex gap={2} flexWrap="wrap" mb={4} alignItems="center">
        <FilterChip
          label={`All (${counts.get("ALL") ?? 0})`}
          active={statusFilter === "ALL"}
          onClick={() => setStatusFilter("ALL")}
        />
        {ALL_STATUSES.map((s) => (
          <FilterChip
            key={s}
            label={`${s.replace(/_/g, " ")} (${counts.get(s) ?? 0})`}
            active={statusFilter === s}
            onClick={() => setStatusFilter(s)}
          />
        ))}
      </Flex>

      {isLoading ? (
        <Flex py={10} justifyContent="center">
          <Spinner />
        </Flex>
      ) : isError ? (
        <Text color="red.500">
          {error instanceof Error ? error.message : "Failed to load projects"}
        </Text>
      ) : (
        <Meta4ERPTable
          data={filtered}
          columns={columns}
          idKey="id"
          pageSize={20}
          emptyState={
            <Flex py={10} justifyContent="center">
              <Text color="#6B7280">No projects match this filter.</Text>
            </Flex>
          }
        />
      )}
    </Box>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Box
      as="button"
      onClick={onClick}
      px={3}
      py={1.5}
      borderRadius="full"
      fontSize="13px"
      fontWeight={500}
      borderWidth="1px"
      borderColor={active ? "#2563EB" : "#E5E7EB"}
      bg={active ? "#2563EB" : "white"}
      color={active ? "white" : "#374151"}
      cursor="pointer"
      _hover={{ borderColor: active ? "#1D4ED8" : "#9CA3AF" }}>
      {label}
    </Box>
  );
}
