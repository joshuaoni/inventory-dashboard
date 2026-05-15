import { useState, useRef, useEffect } from "react";
import { Box, Text, Portal } from "@chakra-ui/react";
import type { Project } from "../../../../store/projectStore";
import actionsIcon from "../../../../assets/icons/actions-icon.svg";

export const DeliverActionMenu = ({
  project,
  onDeliver,
}: {
  project: Project;
  onDeliver: (project: Project) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.left - 120 });
    }
    setOpen((v) => !v);
  };

  return (
    <>
      <Box ref={triggerRef} onClick={toggle}>
        <img
          src={actionsIcon}
          alt=""
          width={20}
          height={20}
          style={{ display: "block", cursor: "pointer" }}
        />
      </Box>
      {open && pos && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${pos.top}px`}
            left={`${pos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="8px"
            boxShadow="0 4px 12px rgba(0,0,0,0.1)"
            zIndex={9999}
            minW="160px"
            py={1}>
            <Box
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: "#ECFDF5" }}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                setOpen(false);
                onDeliver(project);
              }}>
              <Text fontSize="13px" color="#059669">
                Mark as delivered
              </Text>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
};
