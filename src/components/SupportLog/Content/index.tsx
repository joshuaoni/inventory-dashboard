import { useState } from "react";
import { Box, Flex } from "@chakra-ui/react";
import { Search } from "lucide-react";
import { Meta4ERPTable, type TableColumn } from "../../ui/Meta4ERPTable";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { SupportFilterModal } from "../../SupportDesk/SupportFilterModal";
import type { IssueRecord, IssuePriority } from "../types";
import { Filter } from '../../ui';
import { useAuthStore } from "../../../store/authStore";
import { SupportActionMenu } from "./ActionMenu";
import { SupportDetailsModal } from "../../SupportDesk/SupportDetailsModal";

export const MOCK_DATA: IssueRecord[] = [
  { id: "1", title: "Electrical", category: "Electrical", type: "Operational", useCaseImpact: "Electrical", raisedBy: "Dunamis Ike", adminName: "Dunamis Ike", status: "Submitted", priority: "Critical", workstations: "Printing (125)" },
  { id: "2", title: "Environmental", category: "Environmental", type: "ERP Related", useCaseImpact: "Environmental", raisedBy: "Jameson Quadri", adminName: "Jameson Quadri", status: "Assigned", priority: "High", workstations: "Printing (125)" },
  { id: "3", title: "Aerospace", category: "Aerospace", type: "Operational", useCaseImpact: "Aerospace", raisedBy: "Chiamaka", adminName: "Chiamaka", status: "Rejected", priority: "Medium", workstations: "Sanding (43)" },
  { id: "4", title: "Resin", category: "Resin", type: "Operational", useCaseImpact: "Resin", raisedBy: "Ifeanyi", adminName: "Ifeanyi", status: "Closed", priority: "Low", workstations: "Sanding (43)" },
  { id: "5", title: "Industrial", category: "Industrial", type: "Operational", useCaseImpact: "Industrial", raisedBy: "Temidayo", adminName: "Temidayo", status: "Submitted", priority: "Medium", workstations: "Sanding (43)" },
  { id: "6", title: "Chemical", category: "Chemical", type: "ERP Related", useCaseImpact: "Chemical", raisedBy: "Ngozi", adminName: "Ngozi", status: "Rejected", priority: "Medium", workstations: "Sanding (43)" },
  { id: "7", title: "Software", category: "Software", type: "Closed", useCaseImpact: "Software", raisedBy: "Olamide", adminName: "Olamide", status: "Closed", priority: "High", workstations: "Coating (75)" },
  { id: "8", title: "Biomedical", category: "Biomedical", type: "ERP Related", useCaseImpact: "Biomedical", raisedBy: "Samuel James", adminName: "Samuel James", status: "Assigned", priority: "Medium", workstations: "Sanding (43)" },
  { id: "9", title: "Civil", category: "Civil", type: "ERP Related", useCaseImpact: "Civil", raisedBy: "Toluwa", adminName: "Toluwa", status: "Rejected", priority: "High", workstations: "Sanding (43)" },
  { id: "10", title: "Electrical", category: "Electrical", type: "Operational", useCaseImpact: "Electrical", raisedBy: "Efe", adminName: "Efe", status: "Closed", priority: "Critical", workstations: "Sanding (43)" },
  { id: "11", title: "Mechanical", category: "Mechanical", type: "ERP Related", useCaseImpact: "Mechanical", raisedBy: "Yetunde", adminName: "Yetunde", status: "Assigned", priority: "High", workstations: "Sanding (43)" },
];

const getPriorityStyle = (priority: IssuePriority) => {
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

interface SupportLogContentProps {
  activeTab: string;
}

export function SupportLogContent({ activeTab }: SupportLogContentProps) {
  const { currentUserProfile } = useAuthStore();
  const isStaff = currentUserProfile?.role === "STAFF";
  // const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingItem, setViewingItem] = useState<IssueRecord | null>(null);
  const [initialAction, setInitialAction] = useState<string>("");
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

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

  let searchPlaceholder = "Search using 'Issue Title'";
  if (isFeatureTab) searchPlaceholder = "Search using 'Feature Name'";
  if (isAssignedTab || isRaisedTab) searchPlaceholder = "Search using 'Issue Title'";

  return (
    <Box p={{ base: 4, md: 5 }}>
      {/* Toolbar */}
      <Flex mb={6} justifyContent="space-between" alignItems="center" gap={4}>
        <Flex gap={2}>
          <Meta4ERPInputField
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={Search}
            width="300px"
            height="40px"
            bg="#FFFFFF"
            borderColor="#D1D5DC"
            fontSize="14px"
            placeholderColor="#7890A2"
          />
          <Filter onClick={() => setIsFilterModalOpen(true)} />
        </Flex>
      </Flex>

      {/* Table */}
      <Meta4ERPTable
        data={MOCK_DATA}
        columns={columns}
        showCheckboxes={true}
        // onSelectionChange={setSelectedIds}
        stickyHeader={true}
        maxHeight="calc(100vh - 240px)"
        actions={[
          {
            render: (item) => (
              <SupportActionMenu 
                activeTab={activeTab} 
                isStaff={isStaff} 
                onViewDetails={(action) => handleViewDetails(item, action)}
              />
            ),
          },
        ]}
      />

      <SupportDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setInitialAction("");
        }}
        item={viewingItem}
        isFeatureRequest={isFeatureTab}
        isClosed={isClosedTab}
        isFeature={isFeatureTab}
        isStaff={isStaff}
        isRaised={isRaisedTab}
        initialAction={initialAction}
      />
      <SupportFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(filters) => console.log("Filters applied:", filters)}
      />
    </Box>
  );
}
