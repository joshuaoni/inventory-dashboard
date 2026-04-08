import { useState, useEffect } from 'react';
import { Box, Text, Flex, Button, Input, Portal } from '@chakra-ui/react';
import type { Project } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { deliverProject } from '../../api/projects';

function defaultDeliveredQuantity(project: Project): string {
  const q =
    project.quantityOrdered ??
    project.quantityProduced ??
    project.quantity;
  if (q == null || Number.isNaN(q) || q <= 0) return '';
  return String(Math.floor(Number(q)));
}

interface DeliverProjectModalProps {
  project: Project;
  onClose: () => void;
  onSuccess: () => void;
}

export function DeliverProjectModal({
  project,
  onClose,
  onSuccess,
}: DeliverProjectModalProps) {
  const { token } = useAuthStore();
  const [quantityStr, setQuantityStr] = useState(() =>
    defaultDeliveredQuantity(project)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuantityStr(defaultDeliveredQuantity(project));
  }, [project]);

  const handleSubmit = async () => {
    const n = Number.parseInt(quantityStr.trim(), 10);
    if (!Number.isFinite(n) || n < 1) {
      setError('Enter a delivered quantity of at least 1.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await deliverProject(project.id, n, token ?? undefined);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to mark as delivered'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: 'calc(100vw - 32px)', sm: '440px' }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto"
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Mark as delivered
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            Confirm the quantity delivered for{' '}
            <strong>{project.name}</strong>. The project status will be set to
            delivered.
          </Text>

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Quantity delivered
          </Text>
          <Input
            type="number"
            min={1}
            step={1}
            value={quantityStr}
            onChange={(e) => setQuantityStr(e.target.value)}
            placeholder="e.g. 120"
            fontSize="13px"
            borderColor="#E2E8F0"
            color="#111723"
            _focus={{ borderColor: '#3182CE' }}
            mb={3}
          />

          {error && (
            <Text fontSize="12px" color="red.500" mb={3}>
              {error}
            </Text>
          )}

          <Flex gap={2} justifyContent="flex-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              bg="#059669"
              color="white"
              _hover={{ bg: '#047857' }}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Processing…' : 'Confirm delivery'}
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
}
