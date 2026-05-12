import { useState } from 'react';
import { Box, Text } from '@chakra-ui/react';

export interface TableMenuItemProps {
  icon: React.ReactNode;
  label: string;
  iconColor?: string;
  onClick: (e: React.MouseEvent) => void;
}

export function TableMenuItem({ icon, label, iconColor = 'black', onClick }: TableMenuItemProps) {
  const [hovered, setHovered] = useState(false);
  return (
    <Box
      px={4} py="12px" cursor="pointer" display="flex" alignItems="center" gap={3}
      bg={hovered ? '#111723' : 'transparent'}
      borderRadius={hovered ? '8px' : '0'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
    >
      <Box display="flex" alignItems="center" color={hovered ? 'white' : iconColor}>{icon}</Box>
      <Text fontSize="13px" fontWeight={500} color={hovered ? 'white' : 'black'}>{label}</Text>
    </Box>
  );
}
