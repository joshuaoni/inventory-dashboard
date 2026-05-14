import { useState, useRef, useEffect } from "react";
import { Box, Text, Portal } from "@chakra-ui/react";
import type { Project } from "../../../../store/projectStore";
import actionsIcon from "../../../../assets/icons/actions-icon.svg";

export const IncomingActionMenu = ({
  project,
  onStartJob,
  onPause,
  canPause,
  isDirectPause,
}: {
  project: Project;
  onStartJob: (project: Project, triggerEl: HTMLElement | null) => void;
  onPause: (project: Project) => void;
  canPause: boolean;
  isDirectPause: boolean;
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

  const handleStartJob = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
    onStartJob(project, triggerRef.current);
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
              _hover={{ bg: "#F7F8FA" }}
              onClick={handleStartJob}>
              <Text fontSize="13px" color="#111723">
                Start Job
              </Text>
            </Box>
            {canPause && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: "#FEF3C7" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onPause(project);
                }}>
                <Text fontSize="13px" color="#92400E">
                  {isDirectPause ? "Pause project" : "Request pause"}
                </Text>
              </Box>
            )}
          </Box>
        </Portal>
      )}
    </>
  );
};
