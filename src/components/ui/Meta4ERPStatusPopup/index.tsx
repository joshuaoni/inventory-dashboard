import { Box, Text, Image, Flex } from '@chakra-ui/react';
import { Meta4ERPButton } from '../Meta4ERPButton';
import successIcon from '../../../assets/success-green.png';
import errorIcon from '../../../assets/error-red.svg';

interface Meta4ERPStatusPopupProps {
  variant: 'success' | 'error';
  title: string;
  description?: string;
  onClose: () => void;
}

const CONFIG = {
  success: { icon: successIcon, titleColor: '#0C784A', buttonBg: '#0C784A' },
  error:   { icon: errorIcon,   titleColor: '#B91C1C', buttonBg: '#B91C1C' },
};

export function Meta4ERPStatusPopup({ variant, title, description, onClose }: Meta4ERPStatusPopupProps) {
  const { icon, titleColor, buttonBg } = CONFIG[variant];
  return (
    <Box textAlign="center">
      <Flex justifyContent="center" mb={4}>
        <Image src={icon} alt="" w="100px" h="100px" />
      </Flex>
      <Text fontSize="22px" fontWeight={500} mb={2} color={titleColor}>{title}</Text>
      {description && (
        <Text color="#5E7490" mb={6} fontSize="14px">{description}</Text>
      )}
      <Meta4ERPButton w="60%" bg={buttonBg} onClick={onClose} mt={3}>Close</Meta4ERPButton>
    </Box>
  );
}
