import { useState, useRef, useEffect } from "react";
import { Box, Portal } from "@chakra-ui/react";

interface ProjectBulkActionsMenuProps {
  selectedIds: string[];
  trigger: React.ReactNode;
  onDelete?: () => void;
  onArchive?: () => void;
}

export const ProjectBulkActionsMenu = ({
  selectedIds,
  trigger,
  onDelete,
  onArchive,
}: ProjectBulkActionsMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    right: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const hasActions = !!(onDelete || onArchive);

  const handleToggle = () => {
    if (selectedIds.length === 0 || !hasActions) return;
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuHeight = 60;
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
      <Box ref={triggerRef} onClick={handleToggle} display="inline-block">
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
            p="8px"
          >
            {onArchive && (
              <Box
                px={3} py={2} cursor="pointer" borderRadius="6px"
                _hover={{ bg: "#F0F4FF" }}
                onClick={() => { setIsOpen(false); onArchive(); }}>
                Archive selected
              </Box>
            )}
            {onDelete && (
              <Box
                px={3} py={2} cursor="pointer" borderRadius="6px"
                color="#E07070"
                _hover={{ bg: "#FEF2F2" }}
                onClick={() => { setIsOpen(false); onDelete(); }}>
                Delete selected
              </Box>
            )}
          </Box>
        </Portal>
      )}
    </Box>
  );
};
