import { useState, useRef, useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Calendar, ChevronDown } from 'lucide-react';
import type { DateRange } from '../dashboardTypes';

function toInputValue(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatRangeLabel(range: DateRange): string {
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `${fmt(range.startDate)} – ${fmt(range.endDate)}`;
}

function buildPresets(): DateRange[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sub = (days: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - days);
    return d;
  };
  return [
    { startDate: sub(6),  endDate: today, label: 'Last 7 days' },
    { startDate: sub(29), endDate: today, label: 'Last 30 days' },
    { startDate: sub(89), endDate: today, label: 'Last 3 months' },
  ];
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

export const DateRangePicker = ({ value, onChange }: DateRangePickerProps) => {
  const [open, setOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customStart, setCustomStart] = useState(toInputValue(value.startDate));
  const [customEnd, setCustomEnd] = useState(toInputValue(value.endDate));
  const containerRef = useRef<HTMLDivElement>(null);
  const presets = buildPresets();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowCustom(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleApplyCustom = () => {
    const start = new Date(customStart);
    const end = new Date(customEnd);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return;
    onChange({ startDate: start, endDate: end, label: 'Custom' });
    setOpen(false);
    setShowCustom(false);
  };

  return (
    <Box position="relative" ref={containerRef}>
      <Flex
        as="button"
        align="center"
        gap={2}
        px={3}
        py={2}
        border="1px solid"
        borderColor="#D2D9E4"
        borderRadius="8px"
        bg="white"
        cursor="pointer"
        fontSize="13px"
        color="#111723"
        fontWeight={500}
        _hover={{ bg: '#F8F9FA' }}
        onClick={() => { setOpen((o) => !o); setShowCustom(false); }}
      >
        <Calendar size={14} color="#6B7A8A" />
        <Text>{formatRangeLabel(value)}</Text>
        <ChevronDown size={14} color="#6B7A8A" />
      </Flex>

      {open && (
        <Box
          position="absolute"
          top="calc(100% + 6px)"
          right={0}
          zIndex={100}
          bg="white"
          border="1px solid"
          borderColor="#D2D9E4"
          borderRadius="10px"
          boxShadow="0 4px 16px rgba(0,0,0,0.08)"
          minW="200px"
          py={1}
        >
          {presets.map((preset) => (
            <Flex
              key={preset.label}
              as="button"
              w="100%"
              px={4}
              py="10px"
              fontSize="13px"
              color={preset.label === value.label ? '#1447E6' : '#111723'}
              fontWeight={preset.label === value.label ? 600 : 400}
              bg={preset.label === value.label ? '#EBF3FF' : 'transparent'}
              _hover={{ bg: '#F5F7FA' }}
              cursor="pointer"
              textAlign="left"
              onClick={() => { onChange(preset); setOpen(false); }}
            >
              {preset.label}
            </Flex>
          ))}

          {/* Custom option */}
          <Flex
            as="button"
            w="100%"
            px={4}
            py="10px"
            fontSize="13px"
            color={value.label === 'Custom' ? '#1447E6' : '#111723'}
            fontWeight={value.label === 'Custom' ? 600 : 400}
            bg={value.label === 'Custom' ? '#EBF3FF' : 'transparent'}
            _hover={{ bg: '#F5F7FA' }}
            cursor="pointer"
            textAlign="left"
            justify="space-between"
            align="center"
            onClick={() => setShowCustom((s) => !s)}
          >
            Custom
            <ChevronDown
              size={13}
              color="#6B7A8A"
              style={{ transform: showCustom ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}
            />
          </Flex>

          {showCustom && (
            <Box px={4} pb={3} pt={1}>
              <Text fontSize="11px" color="#8896A5" mb={1}>Start date</Text>
              <input
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(e) => setCustomStart(e.target.value)}
                style={{ width: '100%', padding: '6px 8px', fontSize: '12px', border: '1px solid #D2D9E4', borderRadius: '6px', color: '#111723', marginBottom: '8px', display: 'block', boxSizing: 'border-box' }}
              />
              <Text fontSize="11px" color="#8896A5" mb={1}>End date</Text>
              <input
                type="date"
                value={customEnd}
                min={customStart}
                onChange={(e) => setCustomEnd(e.target.value)}
                style={{ width: '100%', padding: '6px 8px', fontSize: '12px', border: '1px solid #D2D9E4', borderRadius: '6px', color: '#111723', marginBottom: '12px', display: 'block', boxSizing: 'border-box' }}
              />
              <Flex
                as="button"
                w="100%"
                justify="center"
                py="8px"
                bg="#111723"
                color="white"
                fontSize="12px"
                fontWeight={600}
                borderRadius="6px"
                cursor="pointer"
                _hover={{ bg: '#1E2A3A' }}
                onClick={handleApplyCustom}
              >
                Apply
              </Flex>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};
