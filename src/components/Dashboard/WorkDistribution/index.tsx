import { useMemo, useState, useRef, useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ChevronDown } from 'lucide-react';
import type { WorkstationData } from '../../../store/workstationStore';
import type { WorkDistributionSort } from '../dashboardTypes';
import { formatNumber } from '../../../utils/numberFormat';

const SORT_OPTIONS: { value: WorkDistributionSort; label: string }[] = [
  { value: 'most-active',  label: 'Most Active' },
  { value: 'least-active', label: 'Least Active' },
  { value: 'alphabetical', label: 'Alphabetical' },
];

const SERIES: { key: string; color: string }[] = [
  { key: 'Incoming',    color: '#5CB882' },
  { key: 'In Progress', color: '#1E3A5F' },
  { key: 'Transferred', color: '#6B8DE3' },
];

function tokenize(text: string): string[] {
  const tokens: string[] = [];
  let current = '';
  for (const char of text) {
    if (char === ' ') {
      if (current) { tokens.push(current); current = ''; }
    } else if (char === '-') {
      current += '-';
      tokens.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

function wrapLabel(text: string, maxChars = 14): string[] {
  if (text.length <= maxChars) return [text];
  const tokens = tokenize(text);
  const lines: string[] = [];
  let current = '';
  for (const token of tokens) {
    if (!current) {
      current = token;
    } else if (current.length + token.length <= maxChars) {
      current += token;
    } else {
      lines.push(current);
      current = token;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [text];
}

const LINE_H = 13;

const AVG_CHAR_PX = 6.5; // approximate width of one character at 11px

const XAxisTick = (props: {
  x?: number;
  y?: number;
  payload?: { value: string };
  width?: number;
  visibleTicksCount?: number;
}) => {
  const { x = 0, y = 0, payload, width = 0, visibleTicksCount = 1 } = props;
  const categoryWidth = visibleTicksCount > 0 ? width / visibleTicksCount : width;
  const maxChars = Math.max(6, Math.floor((categoryWidth * 0.85) / AVG_CHAR_PX));
  const lines = wrapLabel(payload?.value ?? '', maxChars);
  return (
    <g transform={`translate(${x},${y})`}>
      <text textAnchor="middle" style={{ fontSize: '11px', fill: '#6B7A8A' }}>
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
      <text dx={-4} textAnchor="end" dominantBaseline="middle" style={{ fontSize: '11px', fill: '#6B7A8A' }}>
        {formatNumber(payload?.value ?? 0)}
      </text>
    </g>
  );
};

interface TooltipItem { name: string; value: number; color: string; }

const ChartTooltip = ({ active, payload, label }: {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <Box
      bg="white"
      border="1px solid #E2E8F0"
      borderRadius="10px"
      p={3}
      boxShadow="0 4px 16px rgba(0,0,0,0.10)"
      minW="160px"
    >
      <Text fontSize="13px" fontWeight={700} color="#111723" mb={2}>
        {label}
      </Text>
      {payload.map((item) => (
        <Flex key={item.name} align="center" justify="space-between" gap={4} mb="6px" _last={{ mb: 0 }}>
          <Flex align="center" gap="6px">
            <Box w="8px" h="8px" borderRadius="full" bg={item.color} flexShrink={0} />
            <Text fontSize="12px" color="#4A5565">{item.name}</Text>
          </Flex>
          <Text fontSize="12px" fontWeight={600} color="#111723">
            {formatNumber(item.value)}
          </Text>
        </Flex>
      ))}
    </Box>
  );
};

interface WorkDistributionChartProps {
  workstations: WorkstationData[];
  title?: string;
}

export const WorkDistributionChart = ({ workstations, title = 'Production Work Distribution' }: WorkDistributionChartProps) => {
  const [sort, setSort] = useState<WorkDistributionSort>('most-active');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const chartData = useMemo(() => {
    const mapped = workstations.map((ws) => ({
      name: ws.name,
      Incoming:      ws.incoming,
      'In Progress': ws.inProgress,
      Transferred:   ws.completed,
      _total: ws.incoming + ws.inProgress + ws.completed,
    }));
    let sorted: typeof mapped;
    if (sort === 'most-active')  sorted = [...mapped].sort((a, b) => b._total - a._total);
    else if (sort === 'least-active') sorted = [...mapped].sort((a, b) => a._total - b._total);
    else sorted = [...mapped].sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [workstations, sort]);

  const yAxisMax = useMemo(() => {
    if (chartData.length === 0) return 10;
    const max = Math.max(...chartData.flatMap((d) => [d.Incoming, d['In Progress'], d.Transferred]));
    return Math.ceil(max * 1.1) || 10;
  }, [chartData]);

  const selectedLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label ?? 'Most Active';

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
      {/* Header */}
      <Flex justify="space-between" align="center" mb={4} borderBottom="1px solid" borderColor="#E7EBF0" pb={4}>
        <Text fontSize="16px" fontWeight={600} color="#111723">
          {title}
        </Text>

        <Box position="relative" ref={dropdownRef}>
          <Flex
            as="button"
            align="center"
            gap={1}
            px={3}
            py="7px"
            border="1px solid"
            borderColor="#D2D9E480"
            borderRadius="8px"
            bg="white"
            cursor="pointer"
            fontSize="13px"
            color="#111723"
            fontWeight={500}
            _hover={{ bg: '#F8F9FA' }}
            onClick={() => setDropdownOpen((o) => !o)}
          >
            <Text>{selectedLabel}</Text>
            <ChevronDown size={14} color="#6B7A8A" />
          </Flex>
          {dropdownOpen && (
            <Box
              position="absolute"
              top="calc(100% + 4px)"
              right={0}
              zIndex={100}
              bg="white"
              border="1px solid"
              borderColor="#D2D9E480"
              borderRadius="10px"
              boxShadow="0 4px 16px rgba(0,0,0,0.08)"
              minW="150px"
              py={1}
            >
              {SORT_OPTIONS.map((opt) => (
                <Flex
                  key={opt.value}
                  as="button"
                  w="100%"
                  px={4}
                  py="9px"
                  fontSize="13px"
                  color={sort === opt.value ? '#1447E6' : '#111723'}
                  fontWeight={sort === opt.value ? 600 : 400}
                  bg={sort === opt.value ? '#EBF3FF' : 'transparent'}
                  _hover={{ bg: '#F5F7FA' }}
                  cursor="pointer"
                  textAlign="left"
                  onClick={() => { setSort(opt.value); setDropdownOpen(false); }}
                >
                  {opt.label}
                </Flex>
              ))}
            </Box>
          )}
        </Box>
      </Flex>

      {/* Manual legend */}
      <Flex gap={5} mb={4} align="center" justify="center">
        {SERIES.map(({ key, color }) => (
          <Flex key={key} align="center" gap="6px">
            <Box w="8px" h="8px" borderRadius="full" bg={color} flexShrink={0} />
            <Text fontSize="12px" color="#4A5565">{key}</Text>
          </Flex>
        ))}
      </Flex>

      {/* Chart — horizontally scrollable when there are many workstations */}
      <Box
        flex="1"
        minH="350px"
        overflowX="auto"
        className="chart-scroll"
      >
        <Box minW={`${Math.max(400, chartData.length * 110)}px`} h="100%">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            barCategoryGap="8%"
            barGap={0}
          >
            <CartesianGrid vertical={false} stroke="#F0F4F8" strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              interval={0}
              tick={<XAxisTick />}
              height={56}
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
              cursor={{ fill: 'rgba(0,0,0,0.04)' }}
              content={<ChartTooltip />}
            />
            {SERIES.map(({ key, color }) => (
              <Bar key={key} dataKey={key} fill={color} radius={[12, 12, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
        </Box>
      </Box>
    </Box>
  );
};
