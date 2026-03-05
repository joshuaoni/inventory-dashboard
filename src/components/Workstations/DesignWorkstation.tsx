import { Box, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

interface DesignWorkstationProps {
  id: string;
  name: string;
}

export const DesignWorkstation = ({ id, name }: DesignWorkstationProps) => {
  const navigate = useNavigate();
  return (
    <Box
      border="1px solid #E4E7EC"
      borderRadius="xl"
      boxShadow="sm"
      bg="white"
      px={5}
      py={4}
      maxW={{ base: '100%', md: '260px' }}
      minW={{ base: '0', md: '220px' }}
      w={{ base: '100%', md: '260px' }}
      minH="176px"
      cursor="pointer"
      onClick={() => navigate(`/workstation/${id}`)}
      _hover={{ borderColor: '#1447E6', boxShadow: 'md', transform: 'translateY(-2px)' }}
      transition="all 0.2s"
    >
      <Text
        fontSize="14px"
        fontWeight={600}
        mb={2}
        color="#111723"
        pb={2}
        borderBottom="0.903px solid rgba(214, 234, 245, 0.50)"
      >
        {name}
      </Text>
      <Box
        as="span"
        px={2}
        py={0.5}
        fontSize="xs"
        fontWeight={600}
        borderRadius="full"
        bg="#E9EEF9"
        color="#4A5565"
      >
        Design
      </Box>
    </Box>
  );
};
