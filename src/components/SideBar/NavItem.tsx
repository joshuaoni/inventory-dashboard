import { useLocation } from "react-router-dom";
import { LinkFlex } from "../RouterLinkChakra";
import type { MouseEvent } from "react";
import { Box, Text, Image } from "@chakra-ui/react";
import plusIcon from "../../assets/icons/plus.svg";
import minusIcon from "../../assets/icons/minus.svg";

function sameTabOnly(e: MouseEvent<Element>, action: () => void) {
  if (e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  action();
}

export interface NavItemProps {
  icon: string;
  label: string;
  to: string;
  type?: string;
  dropdown?: boolean;
  dropdownFunc?: () => void;
  isDropdownOpen?: boolean;
  onLinkClick?: (e: MouseEvent<Element>) => void;
}

export function NavItem({
  icon,
  label,
  to,
  dropdown,
  dropdownFunc,
  isDropdownOpen,
  onLinkClick,
  type,
}: NavItemProps) {
  const location = useLocation();
  const isActive = location.pathname.startsWith(to);

  const dropdownIcon = isDropdownOpen ? minusIcon : plusIcon;
  const dropdownAlt = isDropdownOpen ? "Collapse" : "Expand";
  const dropdownOpacity = isDropdownOpen ? 1 : 0.6;

  return (
    <Box>
      <LinkFlex
        to={to}
        gap={2}
        alignItems="center"
        cursor="pointer"
        _hover={{ opacity: 0.7 }}
        bg={isActive ? "#111723" : undefined}
        onClick={(e) => {
          if (type === "all_projects" && onLinkClick) {
            sameTabOnly(e, () => onLinkClick(e));
          }
        }}
        py={2}
        px={2}
        borderRadius={5}>
        <Image
          src={icon}
          h={6}
          alt={label}
          filter={isActive ? "brightness(0) invert(1)" : "none"}
        />
        <Text color={isActive ? "#fff" : "#4A5565"}>{label}</Text>
        {dropdown && (
          <Image
            src={dropdownIcon}
            alt={dropdownAlt}
            opacity={dropdownOpacity}
            filter={isActive ? "brightness(0) invert(1)" : "none"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dropdownFunc?.();
            }}
            cursor="pointer"
          />
        )}
      </LinkFlex>
    </Box>
  );
}
