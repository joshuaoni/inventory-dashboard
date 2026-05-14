import { Box, Text, Skeleton } from '@chakra-ui/react';
import { formatNumber } from '../../../utils/numberFormat';
import { KPI_VARIANT_STYLES, type KpiVariant } from './dashboardTypes';

interface KpiCardProps {
  label: string;
  value: number | string;
  variant: KpiVariant;
  isLoading?: boolean;
}

export const KpiCard = ({ label, value, variant, isLoading }: KpiCardProps) => {
  const styles = KPI_VARIANT_STYLES[variant];
  return (
    <Box
      bg={styles.bg}
      border="1px solid"
      borderColor={styles.border}
      borderRadius="12px"
      p={4}
      display="flex"
      flexDirection="column"
      gap={2}
      minH="80px"
    >
      <Text fontSize="13px" color="#5E7490" fontWeight={500} lineHeight="1.4">
        {label}
      </Text>
      {isLoading ? (
        <Skeleton height="28px" width="50%" borderRadius="6px" />
      ) : (
        <Text
          fontSize={{ base: '22px', md: '26px' }}
          fontWeight={700}
          color={styles.value}
          lineHeight="1"
        >
          {typeof value === 'number' ? formatNumber(value) : value}
        </Text>
      )}
    </Box>
  );
};
