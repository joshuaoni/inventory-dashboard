import { Box, Text, Image, HStack, VStack, useMediaQuery } from '@chakra-ui/react';
import { Meta4ERPButton } from '../Meta4ERPButton';
import { MobileSheet } from '../MobileSheet';
import helpCircleIcon from '../../../assets/icons/help-circle.svg';

interface Meta4ERPConfirmationPopupProps {
  isOpen?: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
  loadingLabel?: string;
  zIndex?: number;
}

function ConfirmationContent({
  title,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
  loading = false,
  loadingLabel,
}: Omit<Meta4ERPConfirmationPopupProps, 'isOpen' | 'zIndex'>) {
  return (
    <VStack py={4} gap={{ base: 2, md: 4 }} textAlign="center">
      <Box
        borderRadius="full"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <Image src={helpCircleIcon} w="136px" h="136px" />
      </Box>

      <VStack gap={1}>
        <Text fontSize="22px" fontWeight={500} color="#102A3C" letterSpacing="-1.2px">
          {title}
        </Text>
        <Text fontSize="16px" fontWeight={400} color="#5E7490" letterSpacing="-1px">
          {description}
        </Text>
      </VStack>

      <HStack w="100%" gap={4} pt={4}>
        <Meta4ERPButton
          flex={1}
          h="56px"
          borderRadius="8px"
          bg="white"
          color="#344054"
          border="1px solid #5E7490"
          _hover={{ bg: "#F9FAFB" }}
          onClick={onCancel}
          fontSize="16px"
          letterSpacing="-1px"
          fontWeight={500}
          disabled={loading}
        >
          Cancel
        </Meta4ERPButton>
        <Meta4ERPButton
          flex={1}
          h="56px"
          bg={!loading ? '#102A3C' : '#EEF2F7'}
          color={!loading ? 'white' : '#8C9BB0'}
          borderRadius="8px"
          _hover={!loading ? { bg: "#1A3A52" } : undefined}
          cursor={!loading ? "pointer" : "not-allowed"}
          onClick={onConfirm}
          fontSize="16px"
          letterSpacing="-1px"
          fontWeight={500}
          disabled={loading}
        >
          {loading && loadingLabel ? loadingLabel : confirmLabel}
        </Meta4ERPButton>
      </HStack>
    </VStack>
  );
}

export function Meta4ERPConfirmationPopup({
  isOpen,
  zIndex,
  ...contentProps
}: Meta4ERPConfirmationPopupProps) {
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  if (isMobile && isOpen) {
    return (
      <MobileSheet isOpen={isOpen} onClose={contentProps.onCancel} zIndex={zIndex}>
        <Box px={6} pb={4}>
          <ConfirmationContent {...contentProps} />
        </Box>
      </MobileSheet>
    );
  }

  // Desktop: render inline as before (no wrapper — parent modal owns the shell)
  if (!isOpen) return null;
  return <ConfirmationContent {...contentProps} />;
}
