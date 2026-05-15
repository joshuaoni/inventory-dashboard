import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Box, Flex, Text, Image } from "@chakra-ui/react";
import { ChevronDown } from "lucide-react";
import { BreadCrumb } from "../ui/Breadcrumb";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import emptySupportDeskImage from "../../assets/empty-support-desk.png";
import { SupportRequestModal, type SupportRequestType } from "./SupportRequestModal";
import { SupportLogView } from "../SupportLog";
import { MOCK_DATA } from "../SupportLog/Content";

export const SupportDeskContent = () => {
  const showWelcome = MOCK_DATA.length === 0;

  const [menuOpen, setMenuOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportModalType, setSupportModalType] = useState<SupportRequestType>("issue");
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(
    null
  );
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
        left: rect.left,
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

  if (!showWelcome) {
    return <SupportLogView />;
  }

  return (
    <Box bg="#FFFFFF" minH="100vh" p={{ base: 4, md: 5 }}>
      {/* Breadcrumb */}
      <Box mb={8}>
        <BreadCrumb segments={[{ label: "Create Request" }]} />
      </Box>

      {/* Main Content */}
      <Flex direction="column" align="center" justify="center" pt={20}>
        <Box mb={6}>
          <Image
            src={emptySupportDeskImage}
            alt="Support"
            w="160px"
            h="auto"
            objectFit="contain"
          />
        </Box>

        <Text
          as="h1"
          fontSize="24px"
          fontWeight={700}
          color="#111723"
          mb={2}
          textAlign="center"
        >
          Welcome to Meta4's Support Desk
        </Text>

        <Text color="#718096" fontSize="16px" mb={10} textAlign="center">
          Request Support to report an issue or suggest a feature.
        </Text>

        <Box ref={triggerRef}>
          <Meta4ERPButton
            bg="#111723"
            _hover={{ bg: "#1A202C" }}
            size="lg"
            px={8}
            height="48px"
            borderRadius="8px"
            display="flex"
            alignItems="center"
            gap={2}
            onClick={toggleMenu}
          >
            <ChevronDown size={20} />
            Request Support
          </Meta4ERPButton>
        </Box>
      </Flex>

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
};
