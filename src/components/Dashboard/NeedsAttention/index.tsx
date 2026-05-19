import { Box, Flex, Text } from "@chakra-ui/react";
import type { PeriodReportResponse } from "../../../api/projects";

function joinNames(names: string[], max = 4) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return rest > 0 ? `${shown.join(", ")} +${rest} more` : shown.join(", ");
}

interface NeedsAttentionPanelProps {
  report: PeriodReportResponse["report"] | undefined;
  isLoading?: boolean;
}

export const NeedsAttentionPanel = ({
  report,
  isLoading,
}: NeedsAttentionPanelProps) => {
  const items = report?.needsAttention ? [
    {
      key: "overdue",
      count: report.needsAttention.overdueInPeriod.count,
      keyword: "overdue",
      suffix: "in period",
      keywordColor: "#DC3A3A",
      names: joinNames(report.needsAttention.overdueInPeriod.projects),
    },
    {
      key: "approval",
      count: report.needsAttention.designsAwaitingApproval48h.count,
      keyword: "awaiting approval",
      suffix: "for 48h+",
      keywordColor: "#C98A00",
      names: joinNames(report.needsAttention.designsAwaitingApproval48h.projects),
    },
    {
      key: "idle",
      count: report.needsAttention.idleProjects3Days.count,
      keyword: "idle",
      suffix: "3+ days",
      keywordColor: "#C98A00",
      names: joinNames(
        report.needsAttention.idleProjects3Days.projects.map(
          (p) => `${p.name} (${p.idleDays}d)`,
        ),
      ),
    },
    {
      key: "unacked",
      count: report.needsAttention.transfersNotAcknowledged24h.count,
      keyword: "not acknowledged",
      suffix: "after 24h",
      keywordColor: "#C98A00",
      names: "Receiving workstations have not confirmed receipt",
    },
  ] : [];

  if (isLoading) {
    return (
      <Box
        border="1px solid"
        borderColor="#D2D9E480"
        borderRadius="12px"
        p={5}
        bg="white"
        h="100%"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <Flex direction="column" align="center" gap={2}>
          <Box
            w="20px"
            h="20px"
            border="2px solid"
            borderColor="#E2E8F0"
            borderTopColor="#1447E6"
            borderRadius="full"
            animation="spin 0.8s linear infinite"
          />
          <Text fontSize="13px" color="#8896A5">Loading…</Text>
        </Flex>
      </Box>
    );
  }

  return (
    <Box
      border="1px solid"
      borderColor="#D2D9E480"
      borderRadius="12px"
      p={5}
      bg="white"
      h="100%"
      display="flex"
      flexDirection="column"
    >
      <Flex justify="space-between" align="center" mb={5}>
        <Text
          fontSize="13px"
          fontWeight={600}
          color="#5E7490"
          letterSpacing="0.08em"
        >
          NEEDS ATTENTION
        </Text>
      </Flex>

      <Flex flexDirection="column" gap={5} flex="1">
        {items.length === 0 ? (
          <Text fontSize="14px" color="#5E7490">No items need attention.</Text>
        ) : (
          items.map((item) => (
            <Box
              key={item.key}
              borderBottom="1px solid"
              borderColor="#E7EBF0"
              _last={{ borderBottom: "none" }}
              pb={3}
            >
              <Text
                fontSize="16px"
                fontWeight={600}
                color="#223E58"
                lineHeight="1.4"
              >
                {item.key === "unacked" ? (
                  <>
                    {item.count}{" transfers "}
                    <Text as="span" color={item.keywordColor}>{item.keyword}</Text>
                    {" "}{item.suffix}
                  </>
                ) : (
                  <>
                    {item.count}{" "}{item.count === 1 ? "project" : "projects"}{" "}
                    <Text as="span" color={item.keywordColor}>{item.keyword}</Text>
                    {item.suffix ? ` ${item.suffix}` : ""}
                  </>
                )}
              </Text>
              {item.names && (
                <Text fontSize="14px" color="#5E7490" mt={1} lineHeight="1.7" lineClamp={2}>
                  {item.names}
                </Text>
              )}
            </Box>
          ))
        )}
      </Flex>
    </Box>
  );
};