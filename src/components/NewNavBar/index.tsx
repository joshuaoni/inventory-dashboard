import { Box, Flex, Text } from "@chakra-ui/react";
import { useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useSidebarStore } from "../../store/sidebarStore";
import { ICON_RAIL_W, TOTAL_SIDEBAR_W } from "../CollapsibleSideBar";

interface NewNavBarProps {
  onOpenSidebar?: () => void;
  /** Overrides the computed sidebar-based left offset (e.g. for the staff fixed sidebar). */
  leftOffset?: string;
}

export function NewNavBar({ onOpenSidebar, leftOffset }: NewNavBarProps) {
  const { currentUserProfile, logout } = useAuthStore();
  const { isExpanded } = useSidebarStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const navbarLeft = leftOffset ?? (isExpanded ? TOTAL_SIDEBAR_W : ICON_RAIL_W);

  const firstName = currentUserProfile?.firstName ?? "";
  const lastName = currentUserProfile?.lastName ?? "";
  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "U";
  const fullName = firstName && lastName ? `${firstName} ${lastName}` : "User";

  const handleLogout = async () => {
    setMenuOpen(false);
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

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

          {/* Chevron + dropdown */}
          <Box position="relative" display={{ base: "none", md: "block" }}>
            <Box
              as="button"
              display="flex"
              alignItems="center"
              cursor="pointer"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="User menu"
            >
              <ChevronDown size={24} color="#102a3c" />
            </Box>

            {menuOpen && (
              <>
                {/* Invisible backdrop to close on outside click */}
                <Box
                  position="fixed"
                  inset={0}
                  zIndex={1}
                  onClick={() => setMenuOpen(false)}
                />
                <Box
                  position="absolute"
                  top="calc(100% + 8px)"
                  right={0}
                  zIndex={2}
                  bg="white"
                  border="1px solid #E4E7EC"
                  borderRadius="8px"
                  boxShadow="0 4px 12px rgba(0,0,0,0.1)"
                  w="160px"
                  overflow="hidden"
                >
                  <Box
                    as="button"
                    w="100%"
                    px={4}
                    py={3}
                    display="flex"
                    alignItems="center"
                    gap={3}
                    cursor="pointer"
                    _hover={{ bg: "#FFF5F5" }}
                    onClick={handleLogout}
                  >
                    <LogOut size={16} color="#E53E3E" />
                    <Text fontSize="14px" color="#E53E3E" fontWeight={500}>
                      Logout
                    </Text>
                  </Box>
                </Box>
              </>
            )}
          </Box>
        </Flex>
      </Flex>
    </Box>
  );
}
