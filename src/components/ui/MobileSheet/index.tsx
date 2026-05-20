import { Box, Portal } from "@chakra-ui/react";
import { useEffect, useState } from "react";

interface MobileSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  zIndex?: number;
}

export function MobileSheet({ isOpen, onClose, children, zIndex = 11000 }: MobileSheetProps) {
  const [visible, setVisible] = useState(false);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimating(true));
      });
    } else {
      setAnimating(false);
      const t = setTimeout(() => setVisible(false), 320);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  if (!visible) return null;

  return (
    <Portal>
      <Box
        position="fixed"
        inset={0}
        bg="rgba(0,0,0,0.4)"
        zIndex={zIndex}
        opacity={animating ? 1 : 0}
        transition="opacity 0.3s ease"
        onClick={onClose}
      />
      <Box
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        bg="white"
        borderTopRadius="20px"
        zIndex={zIndex + 1}
        transform={animating ? "translateY(0)" : "translateY(100%)"}
        transition="transform 0.32s cubic-bezier(0.32, 0.72, 0, 1)"
        boxShadow="0 -4px 32px rgba(0,0,0,0.12)"
        pb={8}
        maxH="90vh"
        overflowY="auto"
        css={{
          "&::-webkit-scrollbar": { display: "none" },
          scrollbarWidth: "none",
        }}
      >
        <Box display="flex" onClick={onClose} justifyContent="center" pt={3} pb={6}>
          <Box w="40px" h="4px" bg="#D1D5DB" borderRadius="full" />
        </Box>
        {children}
      </Box>
    </Portal>
  );
}
