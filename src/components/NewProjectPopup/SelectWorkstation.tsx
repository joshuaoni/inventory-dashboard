import { useEffect, useMemo } from 'react';
import { Box, Text, Checkbox, Grid } from '@chakra-ui/react';
import { useWorkstationStore } from '../../store/workstationStore';
import { useAuthStore } from '../../store/authStore';

interface SelectDesignWorkstationProps {
  selected: Record<string, boolean>;
  onSelectedChange: (selected: Record<string, boolean>) => void;
}

export const SelectDesignWorkstation = ({ selected, onSelectedChange }: SelectDesignWorkstationProps) => {
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (token && workstations.length === 0) {
      fetchWorkstations(token);
    }
  }, [fetchWorkstations, token, workstations.length]);

  const designWorkstations = useMemo(
    () =>
      workstations.filter(
        (ws) => ws.category && ws.category.toLowerCase().includes('design')
      ),
    [workstations]
  );

  return (
    <Box>
      <Text mb={3} fontSize="16px" fontWeight={600} color="#111723">
        Design Workstation
      </Text>

      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
        {designWorkstations.map((ws) => (
          <Checkbox.Root
            key={ws.id}
            checked={selected[ws.id] ?? false}
            onCheckedChange={(e) =>
              onSelectedChange({ ...selected, [ws.id]: e.checked === true })
            }
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control borderRadius="4px" />
            <Checkbox.Label fontSize="14px" color="#111723">
              {ws.name}
            </Checkbox.Label>
          </Checkbox.Root>
        ))}
      </Grid>
    </Box>
  );
};

interface SelectProductionWorkstationProps {
  selected: Record<string, boolean>;
  onSelectedChange: (selected: Record<string, boolean>) => void;
}

export const SelectProductionWorkstation = ({ selected, onSelectedChange }: SelectProductionWorkstationProps) => {
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (token) fetchWorkstations(token);
  }, [fetchWorkstations, token]);

  const SPECIAL_STATIONS = ['omole-finished-store', 'fulfillment'];

  const productionWorkstations = useMemo(
    () =>
      workstations.filter(
        (ws) =>
          !ws.category?.toLowerCase().includes('design') &&
          !SPECIAL_STATIONS.includes(ws.name?.trim().toLowerCase())
      ),
    [workstations]
  );

  return (
    <Box>
      <Text mb={3} fontSize="16px" fontWeight={500} color="#111723">
        Production Workstation
      </Text>

      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
        {productionWorkstations.map((ws) => (
          <Checkbox.Root
            key={ws.id}
            checked={selected[ws.id] ?? false}
            onCheckedChange={(e) =>
              onSelectedChange({ ...selected, [ws.id]: e.checked === true })
            }
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control borderRadius="4px" />
            <Checkbox.Label fontSize="14px" color="#111723">
              {ws.name}
            </Checkbox.Label>
          </Checkbox.Root>
        ))}
      </Grid>
    </Box>
  );
};
