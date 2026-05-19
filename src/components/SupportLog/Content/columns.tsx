import { Box } from "@chakra-ui/react";
import type { IssueRecord } from "../types";
import type { TableColumn } from "../../ui/Meta4ERPTable";

export const getPriorityStyle = (priority: string) => {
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

const workstationCell = (): TableColumn<IssueRecord> => ({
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

const priorityCell = (): TableColumn<IssueRecord> => ({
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

export function buildColumns(
  activeTab: string,
  isStaff: boolean,
): TableColumn<IssueRecord>[] {
  const isAssignedTab = activeTab === "Assigned Issues";
  const isFeatureTab = activeTab === "Feature Request";
  const isRaisedTab = activeTab === "Raised Issues";
  const isClosedTab = activeTab === "Closed Issues";
  const isReportedTab = activeTab === "Reported Issues";

  const cols: TableColumn<IssueRecord>[] = [];

  if (isAssignedTab) {
    cols.push({ key: "category", label: "Category" });
    cols.push({ key: "status", label: "Status" });
    cols.push({ key: "assignedByName", label: "Assigned By" });
    cols.push({ key: "type", label: "Issue Type" });
    cols.push(workstationCell());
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

  cols.push(priorityCell());
  return cols;
}
