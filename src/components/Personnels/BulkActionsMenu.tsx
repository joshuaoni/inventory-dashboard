import { useState, useRef, useEffect } from "react";
import { Box, Text, Image, Flex, Portal } from "@chakra-ui/react";
import { usePersonnelStore } from "../../store/personnelStore";
import deleteIcon from "../../assets/icons/delete.svg";
import updateRoleIcon from "../../assets/icons/user-add.svg";

interface BulkActionsMenuProps {
  selectedIds: string[];
  trigger: React.ReactNode;
}

export const BulkActionsMenu = ({ selectedIds, trigger }: BulkActionsMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const { openBulkDeletePopup, openBulkUpdateRolePopup } = usePersonnelStore();

  const handleDelete = () => {
    openBulkDeletePopup(selectedIds);
    setIsOpen(false);
  };

  const handleUpdateRole = () => {
    openBulkUpdateRolePopup(selectedIds);
    setIsOpen(false);
  };

  const handleToggle = () => {
    if (selectedIds.length === 0) return;
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuHeight = 120;
      const spaceBelow = window.innerHeight - rect.bottom;
      const showAbove = spaceBelow < menuHeight && rect.top > spaceBelow;
      setMenuPosition({
        top: showAbove ? rect.top - menuHeight - 4 : rect.bottom + 4,
        right: window.innerWidth - rect.right,
      });
    }
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        triggerRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setMenuPosition(null);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  return (
    <Box position="relative" display="inline-block">
      <Box ref={triggerRef} onClickCapture={handleToggle} display="inline-block">
        {trigger}
      </Box>

      {isOpen && menuPosition && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${menuPosition.top}px`}
            right={`${menuPosition.right}px`}
            zIndex={1000}
            bg="white"
            fontSize="14px"
            borderRadius="8px"
            border="1px solid #E5E5E5"
            boxShadow="0px 4px 12px rgba(0, 0, 0, 0.1)"
            minW="180px"
            p="8px">
            <Flex
              borderRadius="8px"
              alignItems="center"
              gap={3}
              px="16px"
              py="12px"
              cursor="pointer"
              color={hoveredItem === "delete" ? "white" : "#111723"}
              bg={hoveredItem === "delete" ? "#111723" : "transparent"}
              onMouseEnter={() => setHoveredItem("delete")}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={handleDelete}
              transition="all 0.2s">
              <Box transition="filter 0.2s">
                <Image
                  src={deleteIcon}
                  alt="delete"
                  w={4}
                  h={4}
                  style={{
                    filter:
                      hoveredItem === "delete"
                        ? "brightness(0) invert(1)"
                        : "brightness(0)",
                    transition: "filter 0.2s",
                  }}
                />
              </Box>
              <Text fontSize="14px" color="inherit">
                Delete selected
              </Text>
            </Flex>

            <Flex
              gap={3}
              px="16px"
              py="12px"
              alignItems="center"
              borderRadius="8px"
              cursor="pointer"
              color={hoveredItem === "update" ? "white" : "#111723"}
              bg={hoveredItem === "update" ? "#111723" : "transparent"}
              onMouseEnter={() => setHoveredItem("update")}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={handleUpdateRole}
              transition="all 0.2s">
              <Box transition="filter 0.2s">
                <Image
                  src={updateRoleIcon}
                  alt="update role"
                  w={4}
                  h={4}
                  style={{
                    filter:
                      hoveredItem === "update"
                        ? "brightness(0) invert(1)"
                        : "brightness(0)",
                    transition: "filter 0.2s",
                  }}
                />
              </Box>
              <Text fontSize="14px" color="inherit">
                Update role
              </Text>
            </Flex>
          </Box>
        </Portal>
      )}
    </Box>
  );
};
