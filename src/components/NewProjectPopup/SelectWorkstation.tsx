import { useEffect, useMemo } from "react";
import { Box, Text, Checkbox, Grid } from "@chakra-ui/react";
import { useWorkstationStore } from "../../store/workstationStore";
import { useAuthStore } from "../../store/authStore";

interface SelectDesignWorkstationProps {
  selected: Record<string, boolean>;
  onSelectedChange: (selected: Record<string, boolean>) => void;
}

export const SelectDesignWorkstation = ({
  selected,
  onSelectedChange,
}: SelectDesignWorkstationProps) => {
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
        (ws) => ws.category && ws.category.toLowerCase().includes("design"),
      ),
    [workstations],
  );

  const toggle = (id: string) =>
    onSelectedChange({ ...selected, [id]: !selected[id] });

  return (
    <Box>
      <Text mb={3} fontSize="16px" fontWeight={600} color="#111723">
        Design Workstation
      </Text>

      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
        {designWorkstations.map((ws) => (
          <Box
            key={ws.id}
            bg={selected[ws.id] ? "#111723" : "transparent"}
            p={2}
            cursor="pointer"
            border="1px solid #E7EBF0"
            borderRadius="md"
            onClick={() => toggle(ws.id)}>
            {/* stopPropagation so clicking the checkbox itself doesn't
                also bubble up to the Box onClick and double-toggle */}
            <Checkbox.Root
              checked={selected[ws.id] ?? false}
              onClick={(e) => e.stopPropagation()}
              onCheckedChange={(e) =>
                onSelectedChange({ ...selected, [ws.id]: e.checked === true })
              }>
              <Checkbox.HiddenInput />
              <Checkbox.Control
                borderRadius="4px"
                css={{
                  bg: "#F8F8F8",
                  color: "#111723",
                  "&[data-state=checked]": {
                    bg: "#BCDAF5",
                    borderColor: "#111723",
                    color: "#111723",
                  },
                }}
              />
              <Checkbox.Label
                fontSize="14px"
                color={selected[ws.id] ? "white" : "#111723"}>
                {ws.name}
              </Checkbox.Label>
            </Checkbox.Root>
          </Box>
        ))}
      </Grid>
    </Box>
  );
};

interface SelectProductionWorkstationProps {
  selected: Record<string, boolean>;
  onSelectedChange: (selected: Record<string, boolean>) => void;
}

export const SelectProductionWorkstation = ({
  selected,
  onSelectedChange,
}: SelectProductionWorkstationProps) => {
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (token) fetchWorkstations(token);
  }, [fetchWorkstations, token]);

  const SPECIAL_STATIONS = ["omole-finished-store", "fulfillment"];

  const productionWorkstations = useMemo(
    () =>
      workstations.filter(
        (ws) =>
          !ws.category?.toLowerCase().includes("design") &&
          !SPECIAL_STATIONS.includes(ws.name?.trim().toLowerCase()),
      ),
    [workstations],
  );

  const toggle = (id: string) =>
    onSelectedChange({ ...selected, [id]: !selected[id] });

  return (
    <Box>
      <Text mb={3} fontSize="16px" fontWeight={500} color="#111723">
        Production Workstation
      </Text>

      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
        {productionWorkstations.map((ws) => (
          <Box
            key={ws.id}
            bg={selected[ws.id] ? "#111723" : "transparent"}
            p={2}
            cursor="pointer"
            border="1px solid #E7EBF0"
            borderRadius="md"
            onClick={() => toggle(ws.id)}>
            <Checkbox.Root
              checked={selected[ws.id] ?? false}
              onClick={(e) => e.stopPropagation()}
              onCheckedChange={(e) =>
                onSelectedChange({ ...selected, [ws.id]: e.checked === true })
              }>
              <Checkbox.HiddenInput />
              <Checkbox.Control
                borderRadius="4px"
                css={{
                  bg: "#F8F8F8",
                  color: "#111723",
                  "&[data-state=checked]": {
                    bg: "#F8F8F8",
                    borderColor: "#111723",
                    color: "#111723",
                  },
                }}
              />
              <Checkbox.Label
                fontSize="14px"
                color={selected[ws.id] ? "white" : "#111723"}>
                {ws.name}
              </Checkbox.Label>
            </Checkbox.Root>
          </Box>
        ))}
      </Grid>
    </Box>
  );
};
