import { useEffect, useMemo, useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { Meta4Loader } from "../ui/Meta4Loader";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../../store/authStore";
import { useWorkstationStore } from "../../store/workstationStore";
import { usePersonnelStore } from "../../store/personnelStore";
import { useProjectStore } from "../../store";
import {
  activityTableActivityParts,
  fetchActivityLogs,
  type ActivityLog,
} from "../../api/logs";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { SearchIcon } from "../ui/icons/SearchIcon";
import { Filter } from "../ui";
import { FilterLogs, type AppliedFilters } from "./FilterLogs";
import { Pagination } from "./Pagination";
import { BreadCrumb } from "../ui/Breadcrumb";

const RESOURCE_LABELS: Record<string, string> = {
  auth: "Authentication",
  project: "Project",
  station: "Workstation",
  transfer: "Transfer",
  user: "Users",
  category: "Category",
  department: "Department",
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const period = hours >= 12 ? "p.m." : "a.m.";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${period}`;
}

function formatDateLabel(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const logDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (logDay.getTime() === today.getTime()) return "Today";
  if (logDay.getTime() === yesterday.getTime()) return "Yesterday";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

let debounceTimer: ReturnType<typeof setTimeout>;

interface LogEntryProps {
  log: ActivityLog;
  entityNames: Record<string, string>;
}

function LogEntry({ log, entityNames }: LogEntryProps) {
  const activity = activityTableActivityParts(log, entityNames);
  const segments = activity.segments ?? [{ id: 'activity-text', text: activity.text }];

  const resourceLabel =
    RESOURCE_LABELS[log.resource?.toLowerCase()] ?? log.resource;
  const comment =
    typeof log.metadata?.comment === "string" && log.metadata.comment
      ? log.metadata.comment
      : null;

  return (
    <Box py="1rem" my="1rem" borderBottom="1px solid #D1D5DC">
      <Flex justifyContent="space-between" width={{ base: "95%", md: "100%" }}>
        <Box color="#102A3C">
          <Text>
            {activity.actor && (
              <Box as="span" fontWeight={600}>
                {activity.actor}{" "}
              </Box>
            )}
            {segments.map((segment) => (
              <Box
                key={`${log._id ?? log.id}-segment-${segment.id ?? segment.text}`}
                as="span"
                fontWeight={segment.bold ? 600 : 400}>
                {segment.text}
              </Box>
            ))}
            {/* Keep the old rendering fallback removed; the formatter now handles full text + bold sections */}
          </Text>
          <Flex color="#5E7490" fontSize="14px" gap={2} alignItems="center">
            <Text>{formatTime(log.createdAt)}</Text>
            {resourceLabel && (
              <>
                <Text>•</Text>
                <Text textTransform="capitalize">{resourceLabel}</Text>
              </>
            )}
          </Flex>
        </Box>

        <Text color="#3C5470" whiteSpace="nowrap" ml={4} fontSize="14px">
          {formatDateLabel(log.createdAt)}
        </Text>
      </Flex>

      {/* Comment box — rendered only when the backend provides a comment on the log */}
      {comment && (
        <Box
          backgroundColor="#F8F8F8"
          border="1px solid #D1D5DB"
          borderRadius="8px"
          maxW="513px"
          p="16px"
          mt="16px"
        >
          <Text color="#111723" fontSize="14px">
            {comment}
          </Text>
        </Box>
      )}
    </Box>
  );
}

const EMPTY_FILTERS: AppliedFilters = { actions: [] };

export const NewActivityLogs = () => {
  const token = useAuthStore((s) => s.token);
  const { workstations } = useWorkstationStore();
  const { personnels, fetchPersonnels } = usePersonnelStore();
  const { projects } = useProjectStore();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] =
    useState<AppliedFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (token && personnels.length === 0) fetchPersonnels(token);
  }, [token, personnels.length, fetchPersonnels]);

  const activeFilterCount =
    appliedFilters.actions.length +
    (appliedFilters.from ? 1 : 0) +
    (appliedFilters.to ? 1 : 0);

  const entityNames = useMemo(() => {
    const map: Record<string, string> = {};
    workstations.forEach((ws) => {
      map[ws.id] = ws.name;
    });
    projects.forEach((p) => {
      map[p.id] = p.name;
    });
    return map;
  }, [workstations, projects]);

  // Resolve typed name → userId so the backend can filter logs by employee.
  // If no personnel name matches, fall back to the generic text search param.
  const matchedUserId = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return undefined;
    return personnels.find((p) => p.name.toLowerCase().includes(q))?.id;
  }, [debouncedSearch, personnels]);

  // Send single action to backend; if multiple selected fetch without action filter
  // and filter client-side so all selected types are shown.
  const queryParams = {
    page,
    limit: 15,
    // Filter-panel userId takes precedence; otherwise use name-resolved userId;
    // otherwise fall back to raw text search.
    ...(appliedFilters.userId
      ? { userId: appliedFilters.userId }
      : matchedUserId
        ? { userId: matchedUserId }
        : debouncedSearch && { search: debouncedSearch }),
    ...(appliedFilters.actions.length === 1 && {
      action: appliedFilters.actions[0],
    }),
    ...(appliedFilters.from && { from: appliedFilters.from }),
    ...(appliedFilters.to && { to: appliedFilters.to }),
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ["activity-logs-feed", token, queryParams],
    queryFn: () => fetchActivityLogs(queryParams, token ?? undefined),
    enabled: !!token,
  });

  const logs = useMemo(() => {
    const raw = data?.logs ?? [];
    if (appliedFilters.actions.length > 1) {
      return raw.filter((log) => appliedFilters.actions.includes(log.action));
    }
    return raw;
  }, [data, appliedFilters.actions]);

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setSearch(val);
    setPage(1);
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => setDebouncedSearch(val), 400);
  }

  function handleApplyFilters(filters: AppliedFilters) {
    setAppliedFilters(filters);
    setPage(1);
  }

  return (
    <Box>
      <Flex display={{ base: "none", md: "flex" }} mb="24px">
        <BreadCrumb segments={[{ label: "Activity Logs" }]} />
      </Flex>
      <Flex
        alignItems={{ base: "start", md: "center" }}
        justifyContent="space-between"
        direction={{ base: "column", md: "row" }}
        gap={{ base: "15px", md: "0" }}
        pt={{ base: "20px", md: "0" }}
      >
        <Text fontWeight={600} color="#102A3C" fontSize="28px">
          Activity Logs
        </Text>
        <Flex alignItems="center" gap="8px" w={{ base: "100%", md: "auto" }}>
          <Meta4ERPInputField
            placeholder={`Search using project name or employee name`}
            icon={SearchIcon}
            value={search}
            border="1px solid #D2D9E4"
            onChange={handleSearchChange}
            width={{ base: "100%", md: "360px" }}
          />
          <Box position="relative" display="inline-flex">
            <Filter onClick={() => setIsFilterOpen(true)} />
            {activeFilterCount > 0 && (
              <Box
                position="absolute"
                top="-6px"
                right="-6px"
                bg="#1447E6"
                color="white"
                borderRadius="full"
                fontSize="10px"
                fontWeight={600}
                minW="18px"
                h="18px"
                display="flex"
                alignItems="center"
                justifyContent="center"
                px="4px"
              >
                {activeFilterCount}
              </Box>
            )}
          </Box>
        </Flex>
      </Flex>

      {isLoading && (
        <Flex justifyContent="center" py="48px">
          <Meta4Loader size={60} />
        </Flex>
      )}

      {error && !isLoading && (
        <Text color="red.500" mt="24px" fontSize="14px">
          Failed to load activity logs. Please try again.
        </Text>
      )}

      {!isLoading && !error && logs.length === 0 && (
        <Text color="#5E7490" mt="24px" fontSize="14px">
          No activity logs found.
        </Text>
      )}

      {!isLoading &&
        logs.map((log, idx) => (
  <LogEntry 
    key={log.id || log._id || `fallback-${idx}`} 
    log={log} 
    entityNames={entityNames} 
  />
))}

      <FilterLogs
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={handleApplyFilters}
        currentFilters={appliedFilters}
      />

      <Pagination
        currentPage={page}
        totalPages={data?.pagination.totalPages ?? 1}
        onPageChange={setPage}
      />
    </Box>
  );
};
