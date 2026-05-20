import { createPortal } from "react-dom";
import { Box, Text, useMediaQuery } from "@chakra-ui/react";
import { SupportLogHeader } from "./Header";
import { SupportLogTabBar } from "./TabBar";
import { SupportLogContent } from "./Content";
import { SupportRequestModal } from "../SupportDesk/SupportRequestModal";
import { useSupportLog } from "./useSupportLog";
import { SupportLogMobileView } from "./mobile";

export function SupportLogView() {
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);
  const {
    title,
    tabs,
    activeTab,
    setActiveTab,
    supportModalOpen,
    supportModalType,
    closeSupportModal,
    handleAction,
    menuOpen,
    menuPos,
    triggerRef,
    menuRef,
    toggleMenu,
  } = useSupportLog();

  if (isMobile) {
    return <SupportLogMobileView />;
  }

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
            {[{ label: "Report an issue" }, { label: "Suggest a feature" }].map(
              (item) => (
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
              )
            )}
          </Box>,
          document.body
        )}

      <SupportRequestModal
        isOpen={supportModalOpen}
        type={supportModalType}
        onClose={closeSupportModal}
      />
    </Box>
  );
}
