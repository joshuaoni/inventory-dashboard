import { useState, useRef, useEffect } from "react";
import { Box, Text, Portal } from "@chakra-ui/react";
import type { Project } from "../../../../store/projectStore";
import actionsIcon from "../../../../assets/icons/actions-icon.svg";

export const InProgressActionMenu = ({
  project,
  onTransfer,
  canPause,
  canResume,
  isDirectPause,
  onPause,
  onResume,
  onSubmitDesign,
  showTransfer = true,
}: {
  project: Project;
  onTransfer: () => void;
  canPause: boolean;
  canResume: boolean;
  isDirectPause: boolean;
  onPause: (project: Project) => void;
  onResume?: (project: Project) => void;
  onSubmitDesign?: (projectId: string) => void;
  showTransfer?: boolean;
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

  if (!canPause && !onSubmitDesign) {
    return (
      <Box
        ref={triggerRef}
        onClick={(e: React.MouseEvent) => {
          e.stopPropagation();
          onTransfer();
        }}>
        <img
          src={actionsIcon}
          alt=""
          width={20}
          height={20}
          style={{ display: "block", cursor: "pointer" }}
        />
      </Box>
    );
  }

  if (!showTransfer && !canPause && !canResume && onSubmitDesign) {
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
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onSubmitDesign(project.id);
                }}>
                <Text fontSize="13px" color="#111723">
                  Submit design
                </Text>
              </Box>
            </Box>
          </Portal>
        )}
      </>
    );
  }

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
            {showTransfer && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: "#F7F8FA" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onTransfer();
                }}>
                <Text fontSize="13px" color="#111723">
                  Transfer
                </Text>
              </Box>
            )}
            {onSubmitDesign && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: "#F7F8FA" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onSubmitDesign(project.id);
                }}>
                <Text fontSize="13px" color="#111723">
                  Submit design
                </Text>
              </Box>
            )}
            {(canResume || (canPause && project.status !== "On Hold")) && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: canResume ? "#E8F5E9" : "#FEF3C7" }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  if (canResume && onResume) {
                    onResume(project);
                  } else {
                    onPause(project);
                  }
                }}>
                <Text fontSize="13px" color={canResume ? "#2E7D32" : "#92400E"}>
                  {canResume
                    ? "Resume Project"
                    : isDirectPause
                      ? "Pause Project"
                      : "Request Pause"}
                </Text>
              </Box>
            )}
          </Box>
        </Portal>
      )}
    </>
  );
};
