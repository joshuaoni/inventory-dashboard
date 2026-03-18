import { useState, useRef, useEffect } from 'react';
import { Box, Flex, Text, Portal } from '@chakra-ui/react';
import { ChevronDown } from 'lucide-react';

interface EditProjectDropdownProps {
  onEditDetails: () => void;
  onEditQuantity: () => void;
}

export const EditProjectDropdown = ({
  onEditDetails,
  onEditQuantity,
}: EditProjectDropdownProps) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.left });
    } else if (open) {
      setPos(null);
    }
    setOpen((v) => !v);
  };

  const handleEditDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
    onEditDetails();
  };

  const handleEditQuantity = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
    onEditQuantity();
  };

  return (
    <Box position="relative" display="inline-block">
      <Flex
        ref={triggerRef}
        as="button"
        gap={2}
        alignItems="center"
        justifyContent="center"
        px={6}
        py={3}
        borderRadius="8px"
        bg="#111723"
        color="#D6EAF5"
        fontSize="16px"
        fontWeight={500}
        letterSpacing="-0.01em"
        cursor="pointer"
        border="none"
        _hover={{ opacity: 0.9 }}
        onClick={handleTriggerClick}
      >
        <Text as="span">Edit Project</Text>
        <Box
          as="span"
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          transform={open ? 'rotate(180deg)' : 'none'}
          transition="transform 0.2s"
        >
          <ChevronDown size={24} strokeWidth={2} />
        </Box>
      </Flex>

      {open && pos && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${pos.top}px`}
            left={`${pos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="8px"
            boxShadow="0 4px 12px rgba(0,0,0,0.1)"
            zIndex={9999}
            minW="200px"
            py={1}
          >
            <Box
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: 'gray.50' }}
              onClick={handleEditDetails}
            >
              <Text fontSize="14px" color="#20252C">
                Edit project details
              </Text>
            </Box>
            <Box
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: 'gray.50' }}
              onClick={handleEditQuantity}
            >
              <Text fontSize="14px" color="#20252C">
                Edit quantity
              </Text>
            </Box>
          </Box>
        </Portal>
      )}
    </Box>
  );
};
