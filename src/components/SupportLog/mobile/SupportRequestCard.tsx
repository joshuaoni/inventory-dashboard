import { Box, Flex, Text } from "@chakra-ui/react";
import type { IssueRecord } from "../types";
import { getPriorityStyle } from "../Content/columns";
import { SupportActionMenu } from "../Content/ActionMenu";
import userIcon from "../../../assets/icons/user-circle2.svg";
import officeIcon from "../../../assets/icons/office.svg";
import categoryIcon from "../../../assets/icons/category.svg";

interface SupportRequestCardProps {
  item: IssueRecord;
  activeTab: string;
  isStaff: boolean;
  onViewDetails: (action?: string) => void;
}

export function SupportRequestCard({
  item,
  activeTab,
  isStaff,
  onViewDetails,
}: SupportRequestCardProps) {
  const isFeatureTab = activeTab === "Feature Request";
  const priorityStyle = getPriorityStyle(item.priority);

  return (
    <Box
      bg="white"
      border="2px solid #E7EBF0"
      borderRadius="17px"
      p="24px"
      mb={4}
      position="relative"
    >
      <Flex justify="space-between" align="center" mb={3}>
        <Flex gap={2}>
          {/* Priority Badge */}
          <Box
            bg={priorityStyle.bg}
            color={priorityStyle.color}
            px={2.5}
            py={1}
            borderRadius="8px"
            fontSize="12px"
            fontWeight={400}
          >
            {item.priority}
          </Box>
          {/* Status Badge */}
          <Box
            bg="#F3F5F8"
            color="#5E7490"
            px={2.5}
            py={1}
            borderRadius="8px"
            fontSize="12px"
            fontWeight={400}
          >
            {item.status}
          </Box>
        </Flex>
        {/* Dropdown action menu */}
        <SupportActionMenu
          activeTab={activeTab}
          isStaff={isStaff}
          item={item}
          onViewDetails={onViewDetails}
        />
      </Flex>

      {/* Card Title */}
      <Text
        fontSize="20px"
        fontWeight={600}
        color="#102A3C"
        letterSpacing="-0.4px"
        mb={3}
      >
        {item.title}
      </Text>

      {/* Details Row 1 */}
      <Flex align="center" gap={3} mb={3} wrap="wrap" color="#718096" fontSize="13px">
        <Flex align="center" gap={1.5}>
          <img src={categoryIcon} alt="category" width={16} height={16} />
          <Text fontWeight={500} color="#3C5470">
            {isFeatureTab ? "Use Case" : "Category"}:
          </Text>
          <Text color="#102A3C" fontWeight={600}>
            {isFeatureTab ? (item.useCaseImpact || "N/A") : (item.category || "N/A")}
          </Text>
        </Flex>
        {!isFeatureTab && (
          <>
            <Box w="1px" h="12px" bg="#D1D5DB" />
            <Flex align="center" gap={1.5}>
              <img src={officeIcon} alt="office" width={16} height={16} />
              <Text fontWeight={500} color="#3C5470">
                Work Station:
              </Text>
              <Text color="#102A3C" fontWeight={600}>
                {item.workstations || "N/A"}
              </Text>
            </Flex>
          </>
        )}
      </Flex>

      {/* Details Row 2 */}
      <Flex align="center" gap={1.5} color="#718096" fontSize="13px">
        <img src={userIcon} alt="user" width={16} height={16} />
        <Text fontWeight={500} color="#3C5470">
          {isFeatureTab ? "Requested By" : "Assigned By"}:
        </Text>
        <Text color="#1A56C4" fontWeight={600}>
          {isFeatureTab
            ? (item.raisedBy || "N/A")
            : (item.assignedByName || item.raisedBy || "N/A")}
        </Text>
      </Flex>
    </Box>
  );
}
