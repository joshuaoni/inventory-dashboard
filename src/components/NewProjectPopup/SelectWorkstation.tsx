import { useEffect } from 'react';
import { Box, Text, Checkbox, Grid } from '@chakra-ui/react';
import { useWorkstationStore } from '../../store/workstationStore';
import { useAuthStore } from '../../store/authStore';

import { DESIGN_WORKSTATIONS } from './constants';

interface SelectDesignWorkstationProps {
  selected: Record<string, boolean>;
  onSelectedChange: (selected: Record<string, boolean>) => void;
}

export const SelectDesignWorkstation = ({ selected, onSelectedChange }: SelectDesignWorkstationProps) => {
  return (
    <Box>
      <Text mb={3} fontSize="16px" fontWeight={600} color="#111723">
        Design Workstation
      </Text>

      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
        {DESIGN_WORKSTATIONS.map((name) => (
          <Checkbox.Root
            key={name}
            checked={selected[name] ?? false}
            onCheckedChange={(e) =>
              onSelectedChange({ ...selected, [name]: e.checked === true })
            }
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control borderRadius="4px" />
            <Checkbox.Label fontSize="14px" color="#111723">
              {name}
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

  return (
    <Box>
      <Text mb={3} fontSize="16px" fontWeight={500} color="#111723">
        Production Workstation
      </Text>

      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
        {workstations.map((ws) => (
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
