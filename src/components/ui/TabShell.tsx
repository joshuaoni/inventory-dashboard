import { Box, type BoxProps } from '@chakra-ui/react';
import type { PropsWithChildren } from 'react';

export type TabShellProps = PropsWithChildren<
  Omit<BoxProps, 'color' | 'children'>
>;

export function TabShell({ children, ...rest }: TabShellProps) {
  return (
    <Box color="black" {...rest}>
      {children}
    </Box>
  );
}
