import { useMemo } from "react";
import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { Link } from "react-router-dom";
import incomingIcon from "../../assets/dashboard/icons/incoming.svg";
import approvedIcon from "../../assets/dashboard/icons/approved.svg";
import rejectedIcon from "../../assets/dashboard/icons/rejected.svg";
import progressIcon from "../../assets/dashboard/icons/progress.svg";
import inreviewIcon from "../../assets/dashboard/icons/inreview.svg";
import type { DesignReviewApiResponse } from "../../api/designReviews";
import type { WorkstationData } from "../../store/workstationStore";
import { formatNumber } from "../../utils/numberFormat";
import type { ApprovalSummaryItem } from "./dashboardTypes";

const APPROVAL_CONFIG: Array<{
  key: string;
  label: string;
  color: string;
  icon: string;
}> = [
  { key: "incoming", label: "Incoming", color: "#38B2AC", icon: incomingIcon },
  { key: "approved", label: "Approved", color: "#5CB882", icon: approvedIcon },
  { key: "rejected", label: "Rejected", color: "#E07070", icon: rejectedIcon },
  {
    key: "inProgress",
    label: "In Progress",
    color: "#1447E6",
    icon: progressIcon,
  },
  { key: "inReview", label: "In Review", color: "#E8A838", icon: inreviewIcon },
];

interface ApprovalSummaryPanelProps {
  designReviews: DesignReviewApiResponse[];
  workstations: WorkstationData[];
}

export const ApprovalSummaryPanel = ({
  designReviews,
  workstations,
}: ApprovalSummaryPanelProps) => {
  const counts = useMemo(() => {
    const inReview = designReviews.filter(
      (r) => r.status === "IN_REVIEW",
    ).length;
    const approved = designReviews.filter(
      (r) => r.status === "ACCEPTED",
    ).length;
    const rejected = designReviews.filter(
      (r) => r.status === "REJECTED",
    ).length;

    const incomingSum = workstations.reduce((sum, ws) => sum + ws.incoming, 0);
    const inProgressSum = workstations.reduce(
      (sum, ws) => sum + ws.inProgress,
      0,
    );

    const uniqueProjects = new Set(
      designReviews.map((r) =>
        typeof r.project === "string" ? r.project : (r.project?._id ?? ""),
      ),
    ).size;

    return {
      total: uniqueProjects || designReviews.length,
      incoming: incomingSum,
      approved,
      rejected,
      inProgress: inProgressSum,
      inReview,
    };
  }, [designReviews, workstations]);

  const summaryItems: ApprovalSummaryItem[] = APPROVAL_CONFIG.map((cfg) => ({
    label: cfg.label,
    count: counts[cfg.key as keyof typeof counts] as number,
    color: cfg.color,
  }));

  const donutData = summaryItems
    .filter((item) => item.count > 0)
    .map((item) => ({
      name: item.label,
      value: item.count,
      color: item.color,
    }));
  const donutFallback = [{ name: "No data", value: 1, color: "#E2E8F0" }];

  return (
    <Box
      border="1px solid"
      borderColor="#D2D9E4"
      borderRadius="12px"
      p={5}
      bg="white"
      h="100%"
    >
      <Flex justify="space-between" align="center" mb={3}>
        <Text fontSize="17px" fontWeight={600} color="#102A3C" width="65%">
          Approval Summary{" "}
          <Text as="span" color="#6B7A8A" fontWeight={400}>
            (Design)
          </Text>
        </Text>
        <Link
          to="/pending-requests"
          style={{
            textDecoration: "none",
            borderWidth: "2px",
            borderStyle: "solid",
            borderColor: "#E7EBFO",
            color: "#3C5470",
            display: "block",
            padding: "6px 12px",
            borderRadius: "8px",
            fontSize: "13px",
            width: "max-content",
            fontWeight: 500
          }}
        >
          See All
        </Link>
      </Flex>

      {/* Semi-circle donut
          Absolute pixel radii ensure top-gap = h - outerRadius = 6px,
          constant regardless of panel width. cy="50%" of 2×h keeps the
          arc centre exactly at the clip boundary for a clean straight edge. */}
      <Box position="relative" h="128px" overflow="hidden" my={2}>
        <ResponsiveContainer width="100%" height={256}>
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie
              data={donutData.length > 0 ? donutData : donutFallback}
              cx="50%"
              cy="50%"
              startAngle={180}
              endAngle={0}
              innerRadius={100}
              outerRadius={120}
              dataKey="value"
              stroke="none"
            >
              {(donutData.length > 0 ? donutData : donutFallback).map(
                (entry, i) => (
                  <Cell key={i} fill={entry.color as string} />
                ),
              )}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [value, name]}
              contentStyle={{
                fontSize: 12,
                borderRadius: 8,
                border: "1px solid #E2E8F0",
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center text sits inside the donut hole near the bottom */}
        <Box
          position="absolute"
          bottom="6px"
          left="50%"
          transform="translateX(-50%)"
          textAlign="center"
          whiteSpace="nowrap"
        >
          <Text fontSize="30px" fontWeight={700} color="#111723" lineHeight="1">
            {formatNumber(counts.total)}
          </Text>
          <Text fontSize="11px" color="#6B7A8A" mt="3px">
            Total Projects
          </Text>
        </Box>
      </Box>

      {/* Approval list */}
      <Flex flexDirection="column" gap="1px" mt={6}>
        {APPROVAL_CONFIG.map((cfg) => {
          const count = counts[cfg.key as keyof typeof counts] as number;
          return (
            <Flex
              key={cfg.key}
              align="center"
              justify="space-between"
              py="9px"
              borderBottom="1px solid"
              borderColor="#E7EBF0"
              _first={{ borderTop: "1px solid #E7EBF0" }}
            >
              <Flex align="center" gap={2}>
                <Image
                  src={cfg.icon}
                  alt={cfg.label}
                  boxSize="16px"
                  width={5}
                  height={5}
                />
                <Text fontSize="14px" color="#4A5565">
                  {cfg.label}
                </Text>
              </Flex>
              <Text fontSize="14px" fontWeight={600} color="#111723">
                {formatNumber(count)}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    </Box>
  );
};
