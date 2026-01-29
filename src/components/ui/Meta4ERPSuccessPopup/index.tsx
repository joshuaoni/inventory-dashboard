import { Box, Text, Image, Flex } from '@chakra-ui/react';
import { Meta4ERPButton } from '../Meta4ERPButton';
import successIcon from '../../../assets/success.png';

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
      <Text fontSize="22px" fontWeight={500} mb={2} color="#111723">
        {title}
      </Text>
      {description && (
        <Text color="#4A5565" mb={6} fontSize="14px">
          {description}
        </Text>
      )}

      <Meta4ERPButton w="100%" onClick={onClose} mt={12}>
        Close
      </Meta4ERPButton>
    </Box>
  );
};
