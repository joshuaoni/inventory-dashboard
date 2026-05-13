import { Box, Button, Flex, Input, Text } from "@chakra-ui/react";
import { X } from "lucide-react";
import { useState, useEffect } from "react";
import {
  type ProjectTableFiltersState,
  defaultProjectTableFilters,
  PROJECT_TABLE_FILTER_STATUS_OPTIONS,
} from "../../utils/projectTableFilters";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { useWorkstationStore } from "../../store/workstationStore";
import { useAuthStore } from "../../store/authStore";

const PHASE_OPTIONS = [
  { label: "All", value: "all" },
  { label: "Design", value: "design" },
  { label: "Production Ready", value: "production_ready" },
  { label: "Production", value: "production" },
];

interface ProjectsFilterProps {
  isOpen: boolean;
  filters: ProjectTableFiltersState;
  onChange: (next: ProjectTableFiltersState) => void;
  onClose: () => void;
}

export function ProjectsFilter({
  isOpen,
  filters,
  onChange,
  onClose,
}: ProjectsFilterProps) {
  const [local, setLocal] = useState<ProjectTableFiltersState>(filters);
  const token = useAuthStore((s) => s.token);
  const { workstations, fetchWorkstations } = useWorkstationStore();

  useEffect(() => {
    if (isOpen) fetchWorkstations(token ?? undefined);
  }, [isOpen, fetchWorkstations, token]);

  if (!isOpen) return null;

  const patch = (partial: Partial<ProjectTableFiltersState>) =>
    setLocal((prev) => ({ ...prev, ...partial }));

  const handleUpdate = () => {
    onChange(local);
    onClose();
  };

  const handleReset = () => {
    const defaults = defaultProjectTableFilters();
    setLocal(defaults);
    onChange(defaults);
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <Box
      position="fixed"
      inset={0}
      bg="rgba(0,0,0,0.5)"
      zIndex={1000}
      display="flex"
      justifyContent="center"
      alignItems="center"
      p={4}
      overflowY="auto"
      onClick={handleBackdropClick}>
      <Box
        bg="white"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="100%"
        maxW={{ base: "calc(100vw - 32px)", sm: "460px" }}
        maxH="90vh"
        display="flex"
        flexDirection="column"
        boxShadow="0px 3px 7px rgba(0,0,0,0.10), 0px 12px 12px rgba(0,0,0,0.09), 0px 28px 17px rgba(0,0,0,0.05), 0px 50px 20px rgba(0,0,0,0.01)"
        my="auto"
        onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <Box px={6} pt="30px" pb={4}>
          <Flex justifyContent="space-between" alignItems="flex-start">
            <Box>
              <Text
                fontSize="24px"
                fontWeight={600}
                color="#102A3C"
                letterSpacing="-0.02em"
                lineHeight="1.2">
                Filter Project
              </Text>
              <Text fontSize="16px" color="#7890A2" mt="6px">
                Choose filters to apply
              </Text>
            </Box>
            <Box
              as="button"
              onClick={onClose}
              cursor="pointer"
              display="flex"
              alignItems="center"
              justifyContent="center"
              w="34px"
              h="34px"
              borderRadius="6px"
              _hover={{ bg: "#F3F5F8" }}>
              <X size={22} color="#102A3C" />
            </Box>
          </Flex>
        </Box>

        {/* Scrollable filter fields */}
        <Box flex={1} overflowY="auto" px={6} pt={3} pb={6}>
          <Flex direction="column" gap={6}>
            <Box>
              <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                Start Date
              </Text>
              <Input
                type="date"
                value={local.startDateFrom}
                onChange={(e) => patch({ startDateFrom: e.target.value })}
                bg="#F3F5F8"
                border="1px solid #B5C0CF"
                borderRadius="8px"
                h="40px"
                px={3}
                fontSize="14px"
                color={local.startDateFrom ? "#102A3C" : "#7890A2"}
                _placeholder={{ color: "#7890A2" }}
              />
            </Box>

            <Box>
              <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                End Date
              </Text>
              <Input
                type="date"
                value={local.endDateTo}
                onChange={(e) => patch({ endDateTo: e.target.value })}
                bg="#F3F5F8"
                border="1px solid #B5C0CF"
                borderRadius="8px"
                h="40px"
                px={3}
                fontSize="14px"
                color={local.endDateTo ? "#102A3C" : "#7890A2"}
                _placeholder={{ color: "#7890A2" }}
              />
            </Box>

            <Box
              css={{
                "& [data-part='value-text'][data-placeholder]": {
                  color: "#7890A2",
                },
              }}>
              <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                Project Status
              </Text>
              <Meta4ERPSelect
                placeholder="All"
                bg="#F3F5F8"
                options={PROJECT_TABLE_FILTER_STATUS_OPTIONS}
                multiple
                value={local.statusValues}
                onChange={(v) =>
                  patch({
                    statusValues: v as ProjectTableFiltersState["statusValues"],
                  })
                }
                zIndex={1001}
              />
            </Box>

            <Box
              css={{
                "& [data-part='value-text'][data-placeholder]": {
                  color: "#7890A2",
                },
              }}>
              <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                Project Phase
              </Text>
              <Meta4ERPSelect
                bg="#F3F5F8"
                placeholder="All"
                options={PHASE_OPTIONS}
                value={local.phase}
                onChange={(v) =>
                  patch({
                    phase: (v || "all") as ProjectTableFiltersState["phase"],
                  })
                }
                zIndex={1001}
              />
            </Box>

            <Box
              css={{
                "& [data-part='value-text'][data-placeholder]": {
                  color: "#7890A2",
                },
              }}>
              <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                Workstation
              </Text>
              <Meta4ERPSelect
                bg="#F3F5F8"
                placeholder="All"
                options={workstations.map((ws) => ({ label: ws.name, value: ws.id }))}
                value={local.workstationId || undefined}
                onChange={(v) => patch({ workstationId: (v as string) || "" })}
                zIndex={1001}
              />
            </Box>
          </Flex>
        </Box>

        {/* Footer */}
        <Box px={6} py={5}>
          <Flex gap={3} h="45px">
            <Button
              flex={1}
              bg="transparent"
              border="1px solid #8C9BB0"
              borderRadius="9px"
              color="#102A3C"
              fontSize="16px"
              fontWeight={500}
              h="full"
              _hover={{ bg: "#F8F8F8" }}
              onClick={handleReset}>
              Reset
            </Button>
            <Button
              flex={1}
              bg="#111723"
              color="white"
              borderRadius="8px"
              h="full"
              fontSize="16px"
              fontWeight={500}
              _hover={{ bg: "#1E2A3B" }}
              onClick={handleUpdate}>
              Apply Filter
            </Button>
          </Flex>
        </Box>
      </Box>
    </Box>
  );
}
