import { Box, Image, Text } from '@chakra-ui/react';

interface StatCardProps {
  icon: string;
  label: string;
  value: number;
}

export function StatCard({ icon, label, value }: StatCardProps) {
  return (
    <Box
      flex={1}
      bg="#E7EBF0"
      borderRadius="10px"
      p="3px"
      boxShadow="0 1px 3px rgba(0,0,0,0.08)">
      <Box bg="white" borderRadius="8px" p={3}>
        <Box
          border="1px solid #D2D9E4"
          borderRadius="8px"
          w="32px"
          h="32px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          mb={2}>
          <Image src={icon} w="16px" h="16px" />
        </Box>
        <Text fontSize="12px" fontWeight={500} color="#223E58" mb={1} lineHeight="1.3">
          {label}
        </Text>
        <Text fontSize="28px" fontWeight={600} color="#223E58" lineHeight="1">
          {value}
        </Text>
      </Box>
    </Box>
  );
}
