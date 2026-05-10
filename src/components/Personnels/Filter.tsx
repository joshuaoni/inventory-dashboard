import { useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { useWorkstationStore } from "../../store/workstationStore";

export interface PersonnelFilters {
  role: string;
  workstation: string;
}

interface PersonnelFilterProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: PersonnelFilters) => void;
  currentFilters: PersonnelFilters;
}

const ROLE_OPTIONS = [
  { label: "All roles", value: "" },
  { label: "Admin", value: "ADMIN" },
  { label: "Manager", value: "MANAGER" },
  { label: "Staff", value: "STAFF" },
];

export const PersonnelFilter = ({
  isOpen,
  onClose,
  onApply,
  currentFilters,
}: PersonnelFilterProps) => {
  const { workstations } = useWorkstationStore();
  const [role, setRole] = useState(currentFilters.role);
  const [workstation, setWorkstation] = useState(currentFilters.workstation);

  if (!isOpen) return null;

  const workstationOptions = [
    { label: "All workstations", value: "" },
    ...workstations.map((ws) => ({ label: ws.name, value: ws.name })),
  ];

  function handleApply() {
    onApply({ role, workstation });
    onClose();
  }

  function handleReset() {
    setRole("");
    setWorkstation("");
    onApply({ role: "", workstation: "" });
    onClose();
  }

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0,0,0,0.5)"
      zIndex={1200}
      display="flex"
      justifyContent="center"
      alignItems={{ base: "flex-end", sm: "center" }}
      p={{ base: 0, sm: 4 }}
      onClick={onClose}>
      <Box
        bg="white"
        color="#111723"
        w={{ base: "100%", sm: "400px" }}
        maxH="90vh"
        overflowY="auto"
        borderRadius={{ base: "16px 16px 0 0", sm: "16px" }}
        border="1px solid #D1D5DC"
        p="24px"
        onClick={(e) => e.stopPropagation()}>
        <Text fontWeight={600} fontSize="20px" color="#102A3C" mb="4px">
          Filter by:
        </Text>
        <Text fontSize="13px" color="#5E7490" mb="24px">
          Choose filters to apply.
        </Text>

        <Box mb="20px">
          <Text fontWeight={500} fontSize="14px" color="#102A3C" mb="8px">
            Role
          </Text>
          <Meta4ERPSelect
            options={ROLE_OPTIONS}
            value={role}
            onChange={(val) => setRole(Array.isArray(val) ? val[0] ?? "" : val)}
            width="100%"
            border="1px solid #D1D5DC"
          />
        </Box>

        <Box mb="28px">
          <Text fontWeight={500} fontSize="14px" color="#102A3C" mb="8px">
            Workstation
          </Text>
          <Meta4ERPSelect
            options={workstationOptions}
            value={workstation}
            onChange={(val) => setWorkstation(Array.isArray(val) ? val[0] ?? "" : val)}
            width="100%"
            border="1px solid #D1D5DC"
          />
        </Box>

        <Flex gap={3}>
          <Box
            as="button"
            flex={1}
            py="10px"
            borderRadius="8px"
            border="1px solid #D1D5DC"
            bg="white"
            color="#4A5565"
            fontSize="14px"
            fontWeight={500}
            cursor="pointer"
            onClick={handleReset}>
            Reset
          </Box>
          <Meta4ERPButton flex={1} onClick={handleApply}>
            Apply Filter
          </Meta4ERPButton>
        </Flex>
      </Box>
    </Box>
  );
};
