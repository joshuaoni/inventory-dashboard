import { Box, Flex, Text } from "@chakra-ui/react";
import { ChevronDown } from "lucide-react";
import { BreadCrumb } from "../../ui/Breadcrumb";
import { Meta4ERPButton } from "../../ui/Meta4ERPButton";

interface SupportLogHeaderProps {
  title: string;
  onToggleMenu: () => void;
  triggerRef: React.RefObject<HTMLDivElement | null>;
}

export function SupportLogHeader({ title, onToggleMenu, triggerRef }: SupportLogHeaderProps) {
  return (
    <Box>
      <BreadCrumb
        segments={[
          { label: "Issue Management", href: "/support-desk" },
        ]}
      />
      <Flex
        px={{ base: 4, md: 5 }}
        pt={4}
        pb={6}
        justifyContent="space-between"
        alignItems="center"
      >
        <Text fontSize="28px" fontWeight={600} color="#111723">
          {title}
        </Text>
        <Box ref={triggerRef}>
          <Meta4ERPButton
            bg="#102A3C"
            _hover={{ bg: "#1A3A52" }}
            height="48px"
            borderRadius="8px"
            px={6}
            display="flex"
            alignItems="center"
            gap={2}
            onClick={onToggleMenu}
          >
            <ChevronDown size={20} />
            Create New
          </Meta4ERPButton>
        </Box>
      </Flex>
    </Box>
  );
}
