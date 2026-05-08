import { Box, Flex, Text } from "@chakra-ui/react";
import type { ProjectDisplayStatus } from "../../../utils/projectStatus";

const STATUS_STYLES: Record<
  string,
  { dot: string; bg: string; textColor: string }
> = {
  "Not Started": { dot: "#7890A2", bg: "#E8EEF2", textColor: "#3E5A6B" },
  "In Progress": { dot: "#3B82F6", bg: "#EBF5FF", textColor: "#1D4ED8" },
  "Production done": { dot: "#8B5CF6", bg: "#F0EEFF", textColor: "#5B21B6" },
  Completed: { dot: "#22C55E", bg: "#E6F9EE", textColor: "#15803D" },
  Delivered: { dot: "#F59E0B", bg: "#FEF3E2", textColor: "#B45309" },
  "On Hold": { dot: "#EF4444", bg: "#FEE2E2", textColor: "#B91C1C" },
  Archived: { dot: "#94A3B8", bg: "#F1F5F9", textColor: "#64748B" },
};

interface StatusBadgeProps {
  status: ProjectDisplayStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const badge = STATUS_STYLES[status];
  if (!badge) {
    return (
      <Text fontSize="16px" color="#4A5565">
        {status || "—"}
      </Text>
    );
  }
  return (
    <Flex
      display="inline-flex"
      alignItems="center"
      gap="10px"
      px="9px"
      py="2px"
      borderRadius="8px"
      bg={badge.bg}>
      <Box w="8px" h="8px" borderRadius="50%" bg={badge.dot} flexShrink={0} />
      <Text
        fontSize="16px"
        fontWeight={400}
        color={badge.textColor}
        letterSpacing="-0.5px">
        {status}
      </Text>
    </Flex>
  );
}
