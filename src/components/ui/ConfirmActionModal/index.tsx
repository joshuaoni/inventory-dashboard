import { Portal, Box, Flex, Image, Text } from "@chakra-ui/react";
import { Meta4ERPButton } from "../Meta4ERPButton";
import checkmarkCircle from "../../../assets/checkmark-circle.png";
import tickDouble from "../../../assets/tick-double.png";

export type ConfirmActionVariant = "approve" | "reject" | "complete" | "start" | "delete" | "archive";

interface VariantConfig {
  title: string;
  description: (itemName?: string) => string;
  confirmLabel: string;
  confirmBg: string;
  confirmHoverBg: string;
  image: string;
}

const VARIANTS: Record<ConfirmActionVariant, VariantConfig> = {
  approve: {
    title: "Approve Request",
    description: (item) =>
      item
        ? `Are you sure you want to approve the request for ${item}? This action cannot be undone.`
        : "Are you sure you want to approve this request? This action cannot be undone.",
    confirmLabel: "Approve",
    confirmBg: "#059669",
    confirmHoverBg: "#047857",
    image: checkmarkCircle,
  },
  reject: {
    title: "Reject Request",
    description: (item) =>
      item
        ? `Are you sure you want to reject the request for ${item}? This action cannot be undone.`
        : "Are you sure you want to reject this request? This action cannot be undone.",
    confirmLabel: "Reject",
    confirmBg: "#E07070",
    confirmHoverBg: "#C55",
    image: tickDouble,
  },
  complete: {
    title: "Mark as Completed",
    description: (item) =>
      item
        ? `Are you sure you want to mark ${item} as completed? This action cannot be undone.`
        : "Are you sure you want to mark this as completed? This action cannot be undone.",
    confirmLabel: "Mark complete",
    confirmBg: "#1447E6",
    confirmHoverBg: "#0f3cc9",
    image: checkmarkCircle,
  },
  start: {
    title: "Start Project",
    description: (item) =>
      item
        ? `Are you sure you want to start ${item}?`
        : "Are you sure you want to start this project?",
    confirmLabel: "Start",
    confirmBg: "#1447E6",
    confirmHoverBg: "#0f3cc9",
    image: checkmarkCircle,
  },
  delete: {
    title: "Delete Projects",
    description: (item) =>
      item
        ? `Are you sure you want to delete ${item}? This action cannot be undone.`
        : "Are you sure you want to delete the selected projects? This action cannot be undone.",
    confirmLabel: "Delete",
    confirmBg: "#E07070",
    confirmHoverBg: "#C55",
    image: tickDouble,
  },
  archive: {
    title: "Archive Projects",
    description: (item) =>
      item
        ? `Are you sure you want to archive ${item}?`
        : "Are you sure you want to archive the selected projects?",
    confirmLabel: "Archive",
    confirmBg: "#111723",
    confirmHoverBg: "#1e2a3a",
    image: checkmarkCircle,
  },
};

interface ConfirmActionModalProps {
  variant: ConfirmActionVariant;
  itemName?: string;
  description?: React.ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  loading?: boolean;
}

export function ConfirmActionModal({
  variant,
  itemName,
  description,
  onConfirm,
  onClose,
  loading = false,
}: ConfirmActionModalProps) {
  const config = VARIANTS[variant];

  return (
    <Portal>
      <Box
        position="fixed"
        top={0} left={0} right={0} bottom={0}
        bg="rgba(0,0,0,0.4)"
        zIndex={10000}
        display="flex"
        alignItems={{ base: "flex-end", sm: "center" }}
        justifyContent="center"
        p={{ base: 0, sm: 8 }}
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius={{ base: "16px 16px 0 0", sm: "12px" }}
          p={6}
          maxW={{ base: "100%", sm: "420px" }}
          w="100%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}>
          <Flex justifyContent="center" mb={7}>
            <Image src={config.image} alt="" w="120px" h="120px" objectFit="contain" />
          </Flex>
          <Text fontSize="20px" fontWeight={600} color="#111723" mb={2} textAlign="center">
            {config.title}
          </Text>
          <Text fontSize="15px" color="#4A5565" mb={6} textAlign="center">
            {description ?? config.description(itemName)}
          </Text>
          <Flex gap={3}>
            <Meta4ERPButton
              flex={1}
              bg="transparent"
              border="1px solid #D1D5DC"
              color="#111723"
              _hover={{ bg: "#F5F5F5" }}
              onClick={onClose}
              disabled={loading}>
              Cancel
            </Meta4ERPButton>
            <Meta4ERPButton
              flex={1}
              bg={config.confirmBg}
              _hover={{ bg: config.confirmHoverBg }}
              onClick={onConfirm}
              loading={loading}>
              {config.confirmLabel}
            </Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
}
