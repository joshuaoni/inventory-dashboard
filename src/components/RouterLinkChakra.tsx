import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Box, Flex, type BoxProps, type FlexProps } from '@chakra-ui/react';

/** Outer `<a>` style for block links wrapping Chakra layout. */
export const routerLinkBlockStyle: CSSProperties = {
  textDecoration: 'none',
  color: 'inherit',
  display: 'block',
};

type LinkBoxProps = { to: string; children: ReactNode } & BoxProps;

export function LinkBox({ to, children, ...boxProps }: LinkBoxProps) {
  return (
    <Link to={to} style={routerLinkBlockStyle}>
      <Box {...boxProps}>{children}</Box>
    </Link>
  );
}

type LinkFlexProps = {
  to: string;
  children: ReactNode;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
} & FlexProps;

export function LinkFlex({ to, children, onClick, ...flexProps }: LinkFlexProps) {
  return (
    <Link to={to} style={routerLinkBlockStyle} onClick={onClick}>
      <Flex width="100%" {...flexProps}>
        {children}
      </Flex>
    </Link>
  );
}
