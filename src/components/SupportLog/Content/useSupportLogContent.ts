import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../../store/authStore";
import { fetchSupportRequests, type FetchRequestsParams } from "../../../api/support";
import { buildColumns } from "./columns";
import type { IssueRecord } from "../types";

export function useSupportLogContent(activeTab: string) {
  const { currentUserProfile, token } = useAuthStore();
  const queryClient = useQueryClient();
  const isStaff = currentUserProfile?.role === "STAFF";

  const isFeatureTab = activeTab === "Feature Request";
  const isAssignedTab = activeTab === "Assigned Issues";
  const isRaisedTab = activeTab === "Raised Issues";
  const isClosedTab = activeTab === "Closed Issues";
  const isReportedTab = activeTab === "Reported Issues";

  // Filter / search 
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<{
    date?: string;
    issueType?: string;
    status?: string;
    priority?: string;
  } | null>(null);

  // Pagination 
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [activeTab, appliedFilters]);

  // Detail modal
  const [viewingItem, setViewingItem] = useState<IssueRecord | null>(null);
  const [initialAction, setInitialAction] = useState<string>("");
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const handleViewDetails = (item: IssueRecord, action = "") => {
    setViewingItem(item);
    setInitialAction(action);
    setIsDetailsModalOpen(true);
  };

  const closeDetailsModal = () => {
    setIsDetailsModalOpen(false);
    setInitialAction("");
  };

  const refetch = () => {
    void queryClient.invalidateQueries({ queryKey: ["supportRequests"] });
    void queryClient.invalidateQueries({ queryKey: ["supportRequestsCount"] });
  };

  // Query params
  const activeQueryParams = useMemo<FetchRequestsParams>(() => {
    const params: FetchRequestsParams = {};

    if (isFeatureTab) {
      params.type = "FEATURE";
      if (isStaff && currentUserProfile?.id) params.reporterId = currentUserProfile.id;
    } else {
      params.type = "ISSUE";
      if (isAssignedTab) {
        params.issueStatus = "ASSIGNED,IN_PROGRESS";
        if (currentUserProfile?.id) params.resolverId = currentUserProfile.id;
      } else if (isStaff) {
        if (isRaisedTab && currentUserProfile?.id) params.reporterId = currentUserProfile.id;
      } else {
        if (isClosedTab) params.issueStatus = "CLOSED,PENDING_CLOSURE";
        else if (isReportedTab) params.issueStatus = "ASSIGNED,IN_PROGRESS,SUBMITTED,REJECTED";
      }
    }

    if (appliedFilters) {
      if (appliedFilters.priority && appliedFilters.priority !== "All") {
        params.priority = appliedFilters.priority.toUpperCase();
      }
      if (appliedFilters.status && appliedFilters.status !== "All") {
        const val = appliedFilters.status.toUpperCase().replace(" ", "_");
        if (isFeatureTab) params.featureStatus = val;
        else params.issueStatus = val;
      }
    }

    params.page = page;
    params.limit = 10;
    return params;
  }, [
    isFeatureTab, isAssignedTab, isRaisedTab, isClosedTab, isReportedTab,
    isStaff, currentUserProfile?.id, appliedFilters, page,
  ]);

  const countQueryParams = useMemo<FetchRequestsParams>(() => {
    const params: FetchRequestsParams = {};
    if (isStaff && currentUserProfile?.id) params.reporterId = currentUserProfile.id;
    params.limit = 1;
    return params;
  }, [isStaff, currentUserProfile?.id]);

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: activeData, isLoading: isActiveLoading } = useQuery({
    queryKey: ["supportRequests", activeQueryParams, token],
    queryFn: () => fetchSupportRequests(activeQueryParams, token ?? undefined),
    enabled: !!token,
  });

  const activeTotal = activeData?.total ?? 0;

  const { data: countData, isLoading: isCountLoading } = useQuery({
    queryKey: ["supportRequestsCount", countQueryParams, token],
    queryFn: () => fetchSupportRequests(countQueryParams, token ?? undefined),
    enabled: !!token && !isActiveLoading && activeTotal === 0,
  });

  const showWelcome =
    !isActiveLoading &&
    activeTotal === 0 &&
    !isCountLoading &&
    (countData?.total ?? 0) === 0;

  const isLoading = isActiveLoading || (activeTotal === 0 && isCountLoading);
  const totalPages = Math.max(1, Math.ceil(activeTotal / 10));

  // Client-side search + local filter 
  const filteredData = useMemo(() => {
    let result = activeData?.requests ?? [];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q),
      );
    }

    if (appliedFilters) {
      if (appliedFilters.issueType && appliedFilters.issueType !== "All") {
        if (appliedFilters.issueType === "erp_issue")
          result = result.filter((r) => r.type === "ERP Related");
        else if (appliedFilters.issueType === "operational_issue")
          result = result.filter((r) => r.type === "Operational");
      }
      if (appliedFilters.date) {
        const filterDate = appliedFilters.date;
        result = result.filter((r) => r.createdAt?.startsWith(filterDate));
      }
    }

    return result;
  }, [activeData?.requests, searchQuery, appliedFilters]);

  // Columns 
  const columns = useMemo(
    () => buildColumns(activeTab, isStaff),
    [activeTab, isStaff],
  );

  // Search placeholder 
  const searchPlaceholder = isFeatureTab
    ? "Search using 'Feature Name'"
    : "Search using 'Issue Title'";

  return {
    // role
    isStaff,
    // tab flags (needed by Content to pass correct props to modal)
    isFeatureTab,
    isAssignedTab,
    isRaisedTab,
    isClosedTab,
    // data
    data: filteredData,
    columns,
    isLoading,
    showWelcome,
    // search
    searchQuery,
    setSearchQuery,
    searchPlaceholder,
    // filter
    isFilterModalOpen,
    setIsFilterModalOpen,
    appliedFilters,
    setAppliedFilters,
    // pagination
    page,
    totalPages,
    setPage,
    // detail modal
    viewingItem,
    initialAction,
    isDetailsModalOpen,
    handleViewDetails,
    closeDetailsModal,
    refetch,
  };
}
