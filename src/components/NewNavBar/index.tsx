import { Box, Flex, Text } from "@chakra-ui/react";
import { ChevronDown } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useSidebarStore } from "../../store/sidebarStore";
import { ICON_RAIL_W, TOTAL_SIDEBAR_W } from "../CollapsibleSideBar";

interface NewNavBarProps {
  onOpenSidebar?: () => void;
}

export function NewNavBar({ onOpenSidebar }: NewNavBarProps) {
  const { currentUserProfile } = useAuthStore();
  const { isExpanded } = useSidebarStore();
  const navbarLeft = isExpanded ? TOTAL_SIDEBAR_W : ICON_RAIL_W;

  const firstName = currentUserProfile?.firstName ?? "";
  const lastName = currentUserProfile?.lastName ?? "";
  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "U";
  const fullName = firstName && lastName ? `${firstName} ${lastName}` : "User";

  return (
    <Box
      position="fixed"
      top={0}
      left={{ base: 0, md: navbarLeft }}
      right={0}
      zIndex={1000}
      bg="white"
      borderBottom="1px solid #e4e7ec"
      px={{ base: "16px", md: "36px" }}
      py="12px"
      style={{ transition: "left 0.25s ease" }}
    >
      <Flex align="center" justify="space-between" w="full">
        {/* Hamburger — mobile only */}
        <Flex
          as="button"
          display={{ base: "flex", md: "none" }}
          direction="column"
          justify="center"
          align="center"
          gap="3px"
          cursor="pointer"
          onClick={onOpenSidebar}
          aria-label="Open menu"
        >
          <Box w="18px" h="2px" bg="#4A5565" />
          <Box w="18px" h="2px" bg="#4A5565" />
          <Box w="18px" h="2px" bg="#4A5565" />
        </Flex>

        {/* User profile — right side */}
        <Flex align="center" gap="12px" ml="auto">
          <Flex
            bg="#bcdaf5"
            borderRadius="25px"
            px="11px"
            py="10px"
            align="center"
            justify="center"
            flexShrink={0}
          >
            <Text
              fontFamily="'DM Sans', sans-serif"
              fontWeight="400"
              fontSize="14px"
              color="black"
              lineHeight="1.45"
              textAlign="center"
            >
              {initials}
            </Text>
          </Flex>

          <Text
            display={{ base: "none", md: "block" }}
            fontFamily="'DM Sans', sans-serif"
            fontWeight="400"
            fontSize="14px"
            color="#102a3c"
            lineHeight="1.45"
            whiteSpace="nowrap"
          >
            {fullName}
          </Text>

          <Box display={{ base: "none", md: "block" }} flexShrink={0}>
            <ChevronDown size={24} color="#102a3c" />
          </Box>
        </Flex>
      </Flex>
    </Box>
  );
}
