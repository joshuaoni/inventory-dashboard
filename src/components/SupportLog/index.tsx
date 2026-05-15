import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Box, Text } from "@chakra-ui/react";
import { SupportLogHeader } from "./Header";
import { SupportLogTabBar } from "./TabBar";
import { SupportLogContent } from "./Content";
import { useAuthStore } from "../../store/authStore";
import { SupportRequestModal, type SupportRequestType } from "../SupportDesk/SupportRequestModal";

export function SupportLogView() {
  const { currentUserProfile } = useAuthStore();
  const isStaff = currentUserProfile?.role === "STAFF";
  
  const [activeTab, setActiveTab] = useState(isStaff ? "Raised Issues" : "Reported Issues");
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportModalType, setSupportModalType] = useState<SupportRequestType>("issue");
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as Node) ||
        triggerRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const toggleMenu = () => {
    if (!menuOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 8,
        left: rect.left - 65, 
      });
    }
    setMenuOpen((prev) => !prev);
  };

  const handleAction = (label: string) => {
    if (label === "Report an issue") {
      setSupportModalType("issue");
      setSupportModalOpen(true);
    } else if (label === "Suggest a feature") {
      setSupportModalType("feature");
      setSupportModalOpen(true);
    }
    setMenuOpen(false);
  };

  const title = isStaff ? "Issue Log" : "Admin Review";
  const tabs = isStaff 
    ? ["Raised Issues", "Feature Request", "Assigned Issues"]
    : ["Reported Issues", "Feature Request", "Assigned Issues", "Closed Issues"];

  return (
    <Box bg="white" minH="100vh">
      <Box position="sticky" top={0} zIndex={100} bg="white" pb={1}>
        <SupportLogHeader 
          title={title} 
          onToggleMenu={toggleMenu}
          triggerRef={triggerRef}
        />
        <SupportLogTabBar 
          tabs={tabs}
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
        />
      </Box>
      <SupportLogContent activeTab={activeTab} />

      {menuOpen &&
        menuPos &&
        createPortal(
          <Box
            ref={menuRef}
            position="fixed"
            style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="10px"
            boxShadow="0 8px 24px rgba(0,0,0,0.12)"
            zIndex={9999}
            minW="220px"
            py={2}
            px={2}
          >
            {[
              { label: "Report an issue" },
              { label: "Suggest a feature" },
            ].map((item) => (
              <Box
                key={item.label}
                px={4}
                py={2.5}
                borderRadius="8px"
                cursor="pointer"
                color="#7890A2"
                _hover={{ bg: "#D2D9E4", color: "#000000" }}
                onClick={() => handleAction(item.label)}
              >
                <Text fontSize="14px" fontWeight={400}>
                  {item.label}
                </Text>
              </Box>
            ))}
          </Box>,
          document.body
        )}

      <SupportRequestModal
        isOpen={supportModalOpen}
        type={supportModalType}
        onClose={() => setSupportModalOpen(false)}
      />
    </Box>
  );
}
