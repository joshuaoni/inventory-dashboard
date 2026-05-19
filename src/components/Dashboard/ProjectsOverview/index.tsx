import { useMemo } from "react";
import { Box, Flex, Text, useBreakpointValue } from "@chakra-ui/react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { DateRangePicker } from "../Header/DateRangePicker";
import { PROJECT_STATUS_BARS } from "../dashboardTypes";
import { formatNumber } from "../../../utils/numberFormat";
import type { ProjectApiResponse } from "../../../api/projects";
import type { DateRange } from "../dashboardTypes";

interface ProjectsOverviewSectionProps {
  projects: ProjectApiResponse[];
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
}

function mapStatus(raw: string): string {
  const s = raw.toUpperCase();
  if (s === "NOT_STARTED") return "NOT_STARTED";
  if (s === "ACTIVE" || s === "PENDING") return "IN_PROGRESS";
  if (s === "DESIGN_COMPLETED" || s === "DESIGN_DONE")
    return "DESIGN_COMPLETED";
  if (s === "PRODUCTION_READY") return "PRODUCTION_READY";
  if (s === "PRODUCTION_DONE") return "PRODUCTION_DONE";
  if (s === "COMPLETED") return "COMPLETED";
  if (s === "DELIVERED") return "DELIVERED";
  return "IN_PROGRESS";
}

const LINE_H = 13;

function wrapLabel(text: string, maxChars = 12): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface OverviewTooltipPayload {
  value: number;
  payload: { label: string; color: string; count: number };
}

const ChartTooltip = ({ active, payload }: {
  active?: boolean;
  payload?: OverviewTooltipPayload[];
}) => {
  if (!active || !payload?.length) return null;
  const { label, color } = payload[0].payload;
  const value = payload[0].value;
  return (
    <Box
      bg="white"
      border="1px solid #E2E8F0"
      borderRadius="10px"
      p={3}
      boxShadow="0 4px 16px rgba(0,0,0,0.10)"
      minW="150px"
    >
      <Text fontSize="13px" fontWeight={700} color="#111723" mb={2}>
        {label}
      </Text>
      <Flex align="center" justify="space-between" gap={4}>
        <Flex align="center" gap="6px">
          <Box w="8px" h="8px" borderRadius="full" bg={color} flexShrink={0} />
          <Text fontSize="12px" color="#4A5565">Projects</Text>
        </Flex>
        <Text fontSize="12px" fontWeight={600} color="#111723">
          {formatNumber(value)}
        </Text>
      </Flex>
    </Box>
  );
};

const XAxisTick = (props: {
  x?: number;
  y?: number;
  payload?: { value: string };
}) => {
  const { x = 0, y = 0, payload } = props;
  const lines = wrapLabel(payload?.value ?? "");
  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="middle" style={{ fontSize: "11px", fill: "#6B7A8A" }}>
        {lines.map((line, i) => (
          <tspan key={i} x={0} dy={i === 0 ? 12 : LINE_H}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
};

const YAxisTick = (props: { x?: number; y?: number; payload?: { value: number } }) => {
  const { x = 0, y = 0, payload } = props;
  return (
    <g transform={`translate(${x},${y})`}>
      <text dx={-4} textAnchor="end" dominantBaseline="middle" style={{ fontSize: "11px", fill: "#6B7A8A" }}>
        {formatNumber(payload?.value ?? 0)}
      </text>
    </g>
  );
};

export const ProjectsOverviewSection = ({
  projects,
  dateRange,
  onDateRangeChange,
}: ProjectsOverviewSectionProps) => {
  const limit = useBreakpointValue({ base: 4, lg: PROJECT_STATUS_BARS.length }) ?? PROJECT_STATUS_BARS.length;

  const chartData = useMemo(() => {
    const filtered = projects.filter((p) => {
      const created = p.createdAt ? new Date(p.createdAt) : null;
      if (!created) return true;
      return created >= dateRange.startDate && created <= dateRange.endDate;
    });

    const counts: Record<string, number> = {};
    PROJECT_STATUS_BARS.forEach((bar) => (counts[bar.key] = 0));
    filtered.forEach((p) => {
      const key = p.productionRequired ? "PRODUCTION_READY" : mapStatus(p.status ?? "");
      if (key in counts) counts[key]++;
    });

    return PROJECT_STATUS_BARS.slice(0, limit).map((bar) => ({
      label: bar.label,
      key: bar.key,
      count: counts[bar.key],
      color: bar.color,
    }));
  }, [projects, dateRange, limit]);

  const yAxisMax = useMemo(() => {
    if (chartData.length === 0) return 10;
    const max = Math.max(...chartData.map((d) => d.count));
    return Math.ceil(max * 1.1) || 10;
  }, [chartData]);

  return (
    <Box
      border="1px solid"
      borderColor="#E7EBF0"
      borderRadius="12px"
      py={5}
      bg="white"
    >
      <Flex justify="space-between" align="center" mb={10} px={5}>
        <Text fontSize="16px" fontWeight={600} color="#111723">
          Projects Overview
        </Text>
        <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
      </Flex>

      {/* Chart + labels share one scrollable container so they move together */}
      <Box
        overflowX="auto"
        px={5}
        className="chart-scroll"
      >
        <Box minW={`${Math.max(320, chartData.length * 90)}px`}>
          <Box h="300px">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
                barCategoryGap={0}
              >
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={<XAxisTick />}
                  height={44}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={<YAxisTick />}
                  width={36}
                  domain={[0, yAxisMax]}
                />
                <Tooltip
                  cursor={false}
                  content={<ChartTooltip />}
                />
                <Bar
                  dataKey="count"
                  shape={(rawProps: object) => {
                    const { x, y, width, height, fill } = rawProps as {
                      x: number; y: number; width: number; height: number; fill: string;
                    };
                    const gap = 2;
                    const bx = x + gap;
                    const bw = Math.max(0, width - gap * 2);
                    const r = Math.min(8, bw / 2, height / 2);
                    return (
                      <rect x={bx} y={y} width={bw} height={height} fill={fill} rx={r} ry={r} />
                    );
                  }}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Box>

          {/* Count labels — same width container as chart so columns align */}
          <Flex
            justify="space-around"
            borderTop="1px solid #E7EBF0"
            pt={4}
            pb={2}
            mt={3}
            pl="36px"
          >
            {chartData.map((entry) => (
              <Box key={entry.key} textAlign="center" flex={1}>
                <Text
                  fontSize={{ base: "15px", md: "22px" }}
                  fontWeight={600}
                  lineHeight="1"
                  color="#102A3C"
                  mb={1}
                >
                  {formatNumber(entry.count)}
                </Text>
                <Text fontSize="11px" color="#8C9BB0" lineHeight="1.3">
                  {entry.label}
                </Text>
              </Box>
            ))}
          </Flex>
        </Box>
      </Box>
    </Box>
  );
};
