import { useState } from "react";
import { Box } from "@chakra-ui/react";
import { useAuthStore } from "../../../store/authStore";
import { SUPPORT_MOCK_DATA } from "../../../api/support";
import type { IssueRecord, IssuePriority } from "../types";
import type { TableColumn } from "../../ui/Meta4ERPTable";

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

interface UseSupportLogContentOptions {
  activeTab: string;
}

export function useSupportLogContent({ activeTab }: UseSupportLogContentOptions) {
  const { currentUserProfile } = useAuthStore();
  const isStaff = currentUserProfile?.role === "STAFF";

  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingItem, setViewingItem] = useState<IssueRecord | null>(null);
  const [initialAction, setInitialAction] = useState<string>("");
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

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
  const columns: TableColumn<IssueRecord>[] = [];

  if (isAssignedTab) {
    columns.push({ key: "category", label: "Category" });
    columns.push({ key: "status", label: "Status" });
    columns.push({ key: "adminName", label: "Assigned By" });
    columns.push({ key: "type", label: "Issue Type" });
  } else if (isFeatureTab) {
    if (isStaff) {
      columns.push({ key: "title", label: "Issue Title" });
      columns.push({ key: "useCaseImpact", label: "Use Case/Impact" });
    } else {
      columns.push({ key: "title", label: "Feature Name" });
      columns.push({ key: "raisedBy", label: "Requested By" });
    }
    columns.push({ key: "status", label: "Status" });
  } else if (isRaisedTab) {
    columns.push({ key: "title", label: "Issue Title" });
    columns.push({ key: "type", label: "Issue Type" });
    columns.push({ key: "category", label: "Category" });
    columns.push({ key: "adminName", label: "Assigned To" });
    columns.push({ key: "status", label: "Status" });
  } else if (isClosedTab) {
    columns.push({ key: "title", label: "Issue Title" });
    columns.push({ key: "raisedBy", label: "Raised By" });
    columns.push({ key: "type", label: "Issue Type" });
    columns.push({ key: "status", label: "Status" });
  } else if (isReportedTab) {
    columns.push({ key: "title", label: "Issue Title" });
    columns.push({ key: "type", label: "Issue Type" });
    columns.push({ key: "category", label: "Category" });
    columns.push({ key: "raisedBy", label: "Raised By" });
    columns.push({ key: "status", label: "Status" });
  }

  if (isAssignedTab) {
    columns.push({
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

  columns.push({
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

  return {
    isStaff,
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
    isAssignedTab,
    isRaisedTab,
    isClosedTab,
    isReportedTab,
    columns,
    data: SUPPORT_MOCK_DATA,
  };
}
