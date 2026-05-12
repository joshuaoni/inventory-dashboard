import { Box } from '@chakra-ui/react';

interface PopupShellProps {
  onClose: () => void;
  children: React.ReactNode;
}

export function PopupShell({ onClose, children }: PopupShellProps) {
  return (
    <Box
      position="fixed" top={0} left={0} right={0} bottom={0}
      bg="rgba(0, 0, 0, 0.5)" zIndex={1000}
      display="flex" justifyContent="center"
      alignItems={{ base: 'flex-end', sm: 'center' }}
      p={{ base: 0, sm: 4 }} overflowY="auto"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <Box
        bg="white" color="#111723"
        borderRadius={{ base: '16px 16px 0 0', sm: '16px' }}
        border="1px solid #D1D5DC"
        w="100%" maxW={{ base: '100%', sm: '400px' }}
        maxH="90vh" overflowY="auto" p={6}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </Box>
    </Box>
  );
}
