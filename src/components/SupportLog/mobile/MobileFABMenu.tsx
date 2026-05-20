import { Box, Flex, Text, Image } from "@chakra-ui/react";
import { X } from "lucide-react";
import optionsIcon from "../../../assets/icons/dashboard-square-add.svg";
import penIcon from "../../../assets/icons/pay-by-check.svg";
import tvIcon from "../../../assets/icons/modern-tv-issue.svg";

export interface MobileFABMenuItem {
  label: string;
  value: string;
  icon: string;
}

interface MobileFABMenuProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onAction: (value: string) => void;
  items?: MobileFABMenuItem[];
}

const defaultItems: MobileFABMenuItem[] = [
  {
    label: "Issue Report",
    value: "Report an issue",
    icon: tvIcon,
  },
  {
    label: "Feature Request",
    value: "Suggest a feature",
    icon: penIcon,
  },
];

export function MobileFABMenu({ isOpen, onOpen, onClose, onAction, items }: MobileFABMenuProps) {
  const itemsList = items || defaultItems;

  return (
    <>
      {/* FAB Backdrop */}
      <Box
        position="fixed"
        inset={0}
        bg="rgba(0, 0, 0, 0.4)"
        zIndex={9990}
        opacity={isOpen ? 1 : 0}
        pointerEvents={isOpen ? "auto" : "none"}
        transition="opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
        onClick={onClose}
      />

      {/* Main Floating Action Button Trigger */}
      <Box
        position="fixed"
        bottom="56px"
        right="52px"
        zIndex={9991}
        w="70px"
        h="70px"
        borderRadius="full"
        bg="white"
        display="flex"
        alignItems="center"
        justifyContent="center"
        boxShadow="0 6px 20px rgba(16, 42, 60, 0.4)"
        cursor="pointer"
        onClick={onOpen}
        transform={isOpen ? "scale(0) rotate(90deg)" : "scale(1) rotate(0deg)"}
        opacity={isOpen ? 0 : 1}
        transition="all 0.3s cubic-bezier(0.16, 1, 0.3, 1)"
        _active={{ transform: "scale(0.9)" }}
      >
        <Box w="62px" h="62px" borderRadius="full" bg="#102A3C" display="flex" alignItems="center" justifyContent="center">
          <Image src={optionsIcon} alt="" w="26px" h="26px" />
        </Box>
      </Box>

      {/* FAB Menu Stack */}
      <Box
        position="fixed"
        bottom="24px"
        right="24px"
        zIndex={9992}
        pointerEvents={isOpen ? "auto" : "none"}
        display="flex"
        alignItems="center"
        flexDirection="column"
        gap={4}
      >
        {/* 1. Close Button (Top) */}
        <Flex
          align="center"
          gap={3}
          transform={isOpen ? "translateY(0)" : `translateY(${(itemsList.length + 1) * 60}px)`}
          opacity={isOpen ? 1 : 0}
          transition="all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)"
        >
          <Box
            w="70px"
            h="70px"
            borderRadius="full"
            bg="white"
            color="#102A3C"
            display="flex"
            alignItems="center"
            justifyContent="center"
            boxShadow="0 4px 12px rgba(0, 0, 0, 0.15)"
            cursor="pointer"
            onClick={onClose}
            _active={{ transform: "scale(0.9)" }}
          >
            <Box w="62px" h="62px" borderRadius="full" bg="#102A3C" display="flex" alignItems="center" justifyContent="center">
              <X size={26} strokeWidth={4} color="white" />
            </Box>
          </Box>
        </Flex>

        {/* Dynamic Action Buttons */}
        {itemsList.map((item, idx) => (
          <Flex
            key={item.value}
            align="center"
            flexDirection="column-reverse"
            gap={1}
            transform={isOpen ? "translateY(0)" : `translateY(${(itemsList.length - idx) * 60}px)`}
            opacity={isOpen ? 1 : 0}
            transition={`all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) ${(idx + 1) * 0.05}s`}
          >
            <Box
              bg="transparent"
              px={3}
              py={1.5}
              borderRadius="8px"
              boxShadow="0 2px 8px rgba(0, 0, 0, 0.08)"
            >
              <Text fontSize="14px" fontWeight={500} color="white">
                {item.label}
              </Text>
            </Box>
            <Box
              w="70px"
              h="70px"
              borderRadius="full"
              bg="white"
              color="white"
              display="flex"
              alignItems="center"
              justifyContent="center"
              boxShadow="0 4px 12px rgba(16, 42, 60, 0.3)"
              cursor="pointer"
              onClick={() => {
                onClose();
                onAction(item.value);
              }}
              _active={{ transform: "scale(0.9)" }}
            >
              <Image src={item.icon} alt="" w="26px" h="26px" />
            </Box>
          </Flex>
        ))}
      </Box>
    </>
  );
}
