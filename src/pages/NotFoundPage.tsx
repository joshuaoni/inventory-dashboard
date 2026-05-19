import { Flex, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { Meta4ERPButton } from '../components/ui/Meta4ERPButton';

export const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      minH="60vh"
      gap={4}
    >
      <style>{`
        @keyframes nf-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.15; }
        }
      `}</style>
      <Text
        fontSize="72px"
        fontWeight={700}
        color="#ff0000"
        lineHeight="1"
        animation="nf-blink 1.2s ease-in-out infinite"
      >
        404
      </Text>
      <Text fontSize="18px" color="#4A5565">
        Page not found
      </Text>
      <Text fontSize="14px" color="#8896A5" mb={2}>
        The page you're looking for doesn't exist or has been moved.
      </Text>
      <Meta4ERPButton onClick={() => navigate('/')}>
        Go Home
      </Meta4ERPButton>
    </Flex>
  );
};
