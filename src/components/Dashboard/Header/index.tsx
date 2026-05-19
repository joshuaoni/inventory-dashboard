import { Box, Flex, Text } from '@chakra-ui/react';
import { DateRangePicker } from './DateRangePicker';
import type { DateRange } from '../dashboardTypes';

interface DashboardHeaderProps {
  firstName: string;
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
}

export const DashboardHeader = ({
  firstName,
  dateRange,
  onDateRangeChange,
}: DashboardHeaderProps) => (
  <Flex
    justify="space-between"
    align={{ base: 'flex-start', md: 'center' }}
    flexDir={{ base: 'column', md: 'row' }}
    gap={3}
    mt={7}
    mb={8}
  >
    <Box>
      <Text fontSize={{ base: '22px', md: '26px' }} fontWeight={700} color="#102A3C" lineHeight="1.2">
        Hello{firstName ? `, ${firstName}` : ''}!
      </Text>
      <Text fontSize="16px" color="#5E7A90" mt={2}>
        Here&apos;s an overview of what&apos;s going on in the pipeline.
      </Text>
    </Box>

    <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
  </Flex>
);
