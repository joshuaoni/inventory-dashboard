import { Box, Text, Image, Flex } from "@chakra-ui/react";
import { Meta4ERPButton } from "../Meta4ERPButton";
import successIcon from "../../../assets/success-green.png";

interface Meta4ERPSuccessPopupProps {
  title: string;
  description?: string;
  onClose: () => void;
}

export const Meta4ERPSuccessPopup = ({
  title,
  description,
  onClose,
}: Meta4ERPSuccessPopupProps) => {
  return (
    <Box textAlign="center">
      <Flex justifyContent="center" mb={4}>
        <Image src={successIcon} alt="success icon" w="100px" h="100px" />
      </Flex>
      <Text fontSize="22px" fontWeight={500} mb={2} color="#0C784A">
        {title}
      </Text>
      {description && (
        <Text color="#5E7490" mb={6} fontSize="14px">
          {description}
        </Text>
      )}

      <Meta4ERPButton w="60%" bg="#0C784A" onClick={onClose} mt={3}>
        Close
      </Meta4ERPButton>
    </Box>
  );
};
