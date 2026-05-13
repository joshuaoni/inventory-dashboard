import { useMemo } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { DateRangePicker } from "./DateRangePicker";
import { PROJECT_STATUS_BARS } from "./dashboardTypes";
import { formatNumber } from "../../utils/numberFormat";
import type { ProjectApiResponse } from "../../api/projects";
import type { DateRange } from "./dashboardTypes";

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

const XAxisTick = (props: {
  x?: number;
  y?: number;
  payload?: { value: string };
}) => {
  const { x = 0, y = 0, payload } = props;
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        dy={12}
        textAnchor="middle"
        style={{ fontSize: "12px", fill: "#6B7A8A" }}
      >
        {payload?.value}
      </text>
    </g>
  );
};

export const ProjectsOverviewSection = ({
  projects,
  dateRange,
  onDateRangeChange,
}: ProjectsOverviewSectionProps) => {
  const chartData = useMemo(() => {
    const filtered = projects.filter((p) => {
      const created = p.createdAt ? new Date(p.createdAt) : null;
      if (!created) return true;
      return created >= dateRange.startDate && created <= dateRange.endDate;
    });

    const counts: Record<string, number> = {};
    PROJECT_STATUS_BARS.forEach((bar) => (counts[bar.key] = 0));
    filtered.forEach((p) => {
      const key = mapStatus(p.status ?? "");
      if (key in counts) counts[key]++;
    });

    return PROJECT_STATUS_BARS.map((bar) => ({
      label: bar.label,
      key: bar.key,
      count: counts[bar.key],
      color: bar.color,
    }));
  }, [projects, dateRange]);

  return (
    <Box
      border="1px solid"
      borderColor="#E7EBFO"
      borderRadius="12px"
      py={5}
      bg="white"
    >
      <Flex justify="space-between" align="center" mb={10} px={5}>
        <Text fontSize="15px" color="#5E7490">
          Projects Overview
        </Text>
        <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
      </Flex>

      <Box h="300px" px={5}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
            barCategoryGap={0}
          >
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={<XAxisTick />}
            />
            <YAxis
              allowDecimals={false}
              fontSize={1}
              tick={{ fill: "#6B7A8A" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={false}
              contentStyle={{
                fontSize: 12,
                borderRadius: 8,
                border: "1px solid #E2E8F0",
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              }}
              formatter={(val) => [formatNumber(Number(val ?? 0)), "Projects"]}
            />
            <Bar
              dataKey="count"
              shape={(props: {
                x: number;
                y: number;
                width: number;
                height: number;
                fill: string;
              }) => {
                const { x, y, width, height, fill } = props;
                const gap = 4;
                const bx = x + gap;
                const bw = Math.max(0, width - gap * 2);
                const r = Math.min(8, bw / 2, height / 2);
                return (
                  <rect
                    x={bx}
                    y={y}
                    width={bw}
                    height={height}
                    fill={fill}
                    rx={r}
                    ry={r}
                  />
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

      {/* Count labels below chart */}
      <Flex
        justify="space-around"
        flexWrap="wrap"
        gap={2}
        borderTop="1px solid #E7EBF0"
        paddingTop={8}
        paddingBottom={2}
        marginTop={10}
      >
        {chartData.map((entry) => (
          <Box key={entry.key} textAlign="center" minW="60px">
            <Text
              fontSize={{ base: "15px", md: "25px" }}
              fontWeight={600}
              lineHeight="1"
              color="#102A3C"
              marginBottom={2}
            >
              {formatNumber(entry.count)}
            </Text>
            <Text fontSize="11px" color="#8C9BB0" mt="3px" lineHeight="1.3">
              {entry.label}
            </Text>
          </Box>
        ))}
      </Flex>
    </Box>
  );
};
