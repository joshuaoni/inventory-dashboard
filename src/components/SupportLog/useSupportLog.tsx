import React, { useState, useMemo, useEffect, createContext, useContext } from "react";
import { Box } from "@chakra-ui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../store/authStore";
import { usePortalMenu } from "../SupportDesk/usePortalMenu";
import type { SupportRequestType } from "../SupportDesk/SupportRequestModal";
import { fetchSupportRequests, type FetchRequestsParams } from "../../api/support";
import type { IssueRecord, IssuePriority } from "./types";
import type { TableColumn } from "../ui/Meta4ERPTable";

export const getPriorityStyle = (priority: IssuePriority) => {
  switch (priority) {
    case "Critical":
      return { bg: "#FEF0F0", color: "#E53E3E" };
    case "High":
      return { bg: "#FEF0F0", color: "#E4A614" };
    case "Medium":
      return { bg: "#EEF5FF", color: "#1A56C4" };
    case "Low":
      return { bg: "#E8F4F8", color: "#0E6285" };
    default:
      return { bg: "#F7FAFC", color: "#4A5568" };
  }
};

function useSupportLogInternal() {
  const { currentUserProfile, token } = useAuthStore();
  const queryClient = useQueryClient();
  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: ["supportRequests"] });
    queryClient.invalidateQueries({ queryKey: ["supportRequestsCount"] });
  };
  const isStaff = currentUserProfile?.role === "STAFF";

  const title = isStaff ? "Issue Log" : "Admin Review";
  const tabs = isStaff
    ? ["Raised Issues", "Feature Request", "Assigned Issues"]
    : ["Reported Issues", "Feature Request", "Assigned Issues", "Closed Issues"];

  const [activeTab, setActiveTab] = useState(isStaff ? "Raised Issues" : "Reported Issues");

  // State from useSupportLogContent
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingItem, setViewingItem] = useState<IssueRecord | null>(null);
  const [initialAction, setInitialAction] = useState<string>("");
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<{
    date?: string;
    issueType?: string;
    status?: string;
    priority?: string;
  } | null>(null);

  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [activeTab, appliedFilters]);

  // Tab flag derivations
  const isFeatureTab = activeTab === "Feature Request";
  const isAssignedTab = activeTab === "Assigned Issues";
  const isRaisedTab = activeTab === "Raised Issues";
  const isClosedTab = activeTab === "Closed Issues";
  const isReportedTab = activeTab === "Reported Issues";

  const handleViewDetails = (item: IssueRecord, action: string = "") => {
    setViewingItem(item);
    setInitialAction(action);
    setIsDetailsModalOpen(true);
  };

  const closeDetailsModal = () => {
    setIsDetailsModalOpen(false);
    setInitialAction("");
  };

  let searchPlaceholder = "Search using 'Issue Title'";
  if (isFeatureTab) searchPlaceholder = "Search using 'Feature Name'";

  // Column definitions
  const columns = useMemo<TableColumn<IssueRecord>[]>(() => {
    const cols: TableColumn<IssueRecord>[] = [];

    if (isAssignedTab) {
      cols.push({ key: "category", label: "Category" });
      cols.push({ key: "status", label: "Status" });
      cols.push({ key: "assignedByName", label: "Assigned By" });
      cols.push({ key: "type", label: "Issue Type" });
    } else if (isFeatureTab) {
      if (isStaff) {
        cols.push({ key: "title", label: "Issue Title" });
        cols.push({ key: "useCaseImpact", label: "Use Case/Impact" });
      } else {
        cols.push({ key: "title", label: "Feature Name" });
        cols.push({ key: "raisedBy", label: "Requested By" });
      }
      cols.push({ key: "status", label: "Status" });
    } else if (isRaisedTab) {
      cols.push({ key: "title", label: "Issue Title" });
      cols.push({ key: "type", label: "Issue Type" });
      cols.push({ key: "category", label: "Category" });
      cols.push({ key: "resolverName", label: "Assigned To" });
      cols.push({ key: "status", label: "Status" });
    } else if (isClosedTab) {
      cols.push({ key: "title", label: "Issue Title" });
      cols.push({ key: "raisedBy", label: "Raised By" });
      cols.push({ key: "type", label: "Issue Type" });
      cols.push({ key: "status", label: "Status" });
    } else if (isReportedTab) {
      cols.push({ key: "title", label: "Issue Title" });
      cols.push({ key: "type", label: "Issue Type" });
      cols.push({ key: "category", label: "Category" });
      cols.push({ key: "raisedBy", label: "Raised By" });
      cols.push({ key: "status", label: "Status" });
    }

    if (isAssignedTab) {
      cols.push({
        key: "workstations",
        label: "Workstations",
        render: (item) => (
          <Box
            bg="#E9EEF9"
            color="#4A5565"
            px={3}
            py={1}
            borderRadius="full"
            fontSize="12px"
            fontWeight={600}
            display="inline-block"
          >
            {item.workstations || "N/A"}
          </Box>
        ),
      });
    }

    cols.push({
      key: "priority",
      label: "Priority Level",
      render: (item) => {
        const style = getPriorityStyle(item.priority);
        return (
          <Box
            bg={style.bg}
            color={style.color}
            px={3}
            py={1}
            borderRadius="8px"
            fontSize="16px"
            fontWeight={400}
            letterSpacing="-1px"
            textAlign="center"
            display="inline-block"
            minW="80px"
          >
            {item.priority}
          </Box>
        );
      },
    });

    return cols;
  }, [isAssignedTab, isFeatureTab, isRaisedTab, isClosedTab, isReportedTab, isStaff]);

  // Query parameters builder for the active tab grid
  const activeQueryParams = useMemo(() => {
    const params: FetchRequestsParams = {};
    if (isFeatureTab) {
      params.type = "FEATURE";
      if (isStaff && currentUserProfile?.id) {
        params.reporterId = currentUserProfile.id;
      }
    } else {
      params.type = "ISSUE";
      if (isAssignedTab) {
        params.issueStatus = "ASSIGNED,IN_PROGRESS";
        if (currentUserProfile?.id) {
          params.resolverId = currentUserProfile.id;
        }
      } else if (isStaff) {
        if (isRaisedTab && currentUserProfile?.id) {
          params.reporterId = currentUserProfile.id;
        }
      } else {
        if (isClosedTab) {
          params.issueStatus = "CLOSED,PENDING_CLOSURE";
        } else if (isReportedTab) {
          params.issueStatus = "SUBMITTED";
        }
      }
    }

    if (appliedFilters) {
      if (appliedFilters.priority && appliedFilters.priority !== "All") {
        params.priority = appliedFilters.priority.toUpperCase();
      }
      if (appliedFilters.status && appliedFilters.status !== "All") {
        const val = appliedFilters.status.toUpperCase().replace(" ", "_");
        if (isFeatureTab) {
          params.featureStatus = val;
        } else {
          params.issueStatus = val;
        }
      }
    }

    params.page = page;
    params.limit = 10;
    return params;
  }, [
    isFeatureTab,
    isAssignedTab,
    isRaisedTab,
    isClosedTab,
    isReportedTab,
    isStaff,
    currentUserProfile?.id,
    appliedFilters,
    page,
  ]);

  // Query 1: Fetch active tab support requests
  const { data: activeData, isLoading: isActiveLoading } = useQuery({
    queryKey: ["supportRequests", activeQueryParams, token],
    queryFn: () => fetchSupportRequests(activeQueryParams, token ?? undefined),
    enabled: !!token,
  });

  const activeTotal = activeData?.total ?? 0;

  // Query parameters for the lightweight global onboarding check (limit: 1, unfiltered by tabs)
  const countQueryParams = useMemo(() => {
    const params: FetchRequestsParams = {};
    if (isStaff && currentUserProfile?.id) {
      params.reporterId = currentUserProfile.id;
    }
    params.limit = 1;
    return params;
  }, [isStaff, currentUserProfile?.id]);

  // Query 2: Fetch global count check ONLY IF the active tab has resolved to total === 0!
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

  const requests = activeData?.requests ?? [];
  const total = activeTotal;
  const totalPages = Math.max(1, Math.ceil(total / 10));

  const filteredData = useMemo(() => {
    let result = requests;

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q)
      );
    }

    // Local filters (issueType, date)
    if (appliedFilters) {
      if (appliedFilters.issueType && appliedFilters.issueType !== "All") {
        if (appliedFilters.issueType === "erp_issue") {
          result = result.filter((r) => r.type === "ERP Related");
        } else if (appliedFilters.issueType === "operational_issue") {
          result = result.filter((r) => r.type === "Operational");
        }
      }

      if (appliedFilters.date) {
        const filterDate = appliedFilters.date;
        result = result.filter((r) => r.createdAt && r.createdAt.startsWith(filterDate));
      }
    }

    return result;
  }, [requests, searchQuery, appliedFilters]);

  // Onboarding action menu and modal
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportModalType, setSupportModalType] = useState<SupportRequestType>("issue");

  const { menuOpen, menuPos, triggerRef, menuRef, toggleMenu } = usePortalMenu({
    leftOffset: -65,
  });

  const handleAction = (label: string) => {
    if (label === "Report an issue") {
      setSupportModalType("issue");
      setSupportModalOpen(true);
    } else if (label === "Suggest a feature") {
      setSupportModalType("feature");
      setSupportModalOpen(true);
    }
  };

  const closeSupportModal = () => setSupportModalOpen(false);

  return {
    isStaff,
    title,
    tabs,
    activeTab,
    setActiveTab,
    supportModalOpen,
    setSupportModalOpen,
    supportModalType,
    closeSupportModal,
    handleAction,
    showWelcome,
    isLoading: isActiveLoading || (activeTotal === 0 && isCountLoading),
    // Portal menu
    menuOpen,
    menuPos,
    triggerRef,
    menuRef,
    toggleMenu,
    // Content state
    isFilterModalOpen,
    setIsFilterModalOpen,
    searchQuery,
    setSearchQuery,
    searchPlaceholder,
    viewingItem,
    initialAction,
    isDetailsModalOpen,
    closeDetailsModal,
    handleViewDetails,
    isFeatureTab,
    isClosedTab,
    isRaisedTab,
    isAssignedTab,
    columns,
    data: filteredData,
    appliedFilters,
    setAppliedFilters,
    page,
    totalPages,
    setPage,
    refetch,
  };
}

export const SupportLogContext = createContext<ReturnType<typeof useSupportLogInternal> | null>(null);

export function SupportLogProvider({ children }: { children: React.ReactNode }) {
  const state = useSupportLogInternal();
  return (
    <SupportLogContext.Provider value={state}>
      {children}
    </SupportLogContext.Provider>
  );
}

export function useSupportLog() {
  const context = useContext(SupportLogContext);
  if (!context) {
    throw new Error("useSupportLog must be used within a SupportLogProvider");
  }
  return context;
}
