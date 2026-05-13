import { useState } from "react";
import { Box, Collapsible, Flex, Input, Portal, Text } from "@chakra-ui/react";
import { X } from "lucide-react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";

export interface EditQuantitySection {
  id: string;
  name: string;
  currentQuantity: number;
}

export interface EditQuantityValue {
  sectionId: string;
  newQuantity: string;
}

interface EditQuantityModalProps {
  sections: EditQuantitySection[];
  onClose: () => void;
  onUpdate: (values: EditQuantityValue[]) => void | Promise<void>;
  isUpdating?: boolean;
}

const QUANTITY_SOURCE_OPTIONS = [
  { label: "Station Quantity", value: "station_quantity" },
  { label: "Incoming Quantity", value: "incoming_quantity" },
];

function WorkstationRow({
  section,
  newQty,
  quantitySource,
  onQtyChange,
  onSourceChange,
  defaultOpen,
}: {
  section: EditQuantitySection;
  newQty: string;
  quantitySource: string;
  onQtyChange: (v: string) => void;
  onSourceChange: (v: string) => void;
  defaultOpen: boolean;
}) {
  return (
    <Collapsible.Root defaultOpen={defaultOpen}>
      <Collapsible.Trigger
        w="100%"
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        h="67px"
        borderBottom="1px solid #E7EBF0"
        bg="transparent"
        border="none"
        borderBottomWidth="1px"
        borderBottomColor="#E7EBF0"
        borderBottomStyle="solid"
        cursor="pointer"
        px={0}
        _hover={{}}>
        <Text fontSize="16px" fontWeight={500} color="#102A3C">
          {section.name}
        </Text>
        <Collapsible.Indicator
          as={Box}
          color="#7890A2"
          display="flex"
          alignItems="center">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M5 7.5L10 12.5L15 7.5"
              stroke="#7890A2"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Collapsible.Indicator>
      </Collapsible.Trigger>

      <Collapsible.Content>
        <Flex direction="column" gap={3} pt={3} pb={4}>
          {/* Quantity Source */}
          <Meta4ERPSelect
            options={QUANTITY_SOURCE_OPTIONS}
            value={quantitySource}
            onChange={(v) =>
              onSourceChange(typeof v === "string" ? v : (v?.[0] ?? ""))
            }
            placeholder="Select Quantity Source"
            bg="#F3F5F8"
            border="1px solid #B5C0CF"
            size="lg"
          />

          {/* Current + New Quantity */}
          <Flex gap={2}>
            {/* Current Quantity */}
            <Box flex={1}>
              <Text
                fontSize="16px"
                fontWeight={500}
                color="#8C9BB0"
                mb="12px">
                Current Quantity
              </Text>
              <Input
                value={section.currentQuantity}
                readOnly
                bg="white"
                border="1px solid #B5C0CF"
                borderRadius="10px"
                h="48px"
                px="11px"
                fontSize="16px"
                color="#7890A2"
                cursor="default"
                _focus={{ boxShadow: "none", borderColor: "#B5C0CF" }}
              />
            </Box>

            {/* New Quantity */}
            <Box flex={1}>
              <Text
                fontSize="16px"
                fontWeight={500}
                color="#102A3C"
                mb="12px">
                New Quantity
              </Text>
              <Input
                type="number"
                min={0}
                value={newQty}
                onChange={(e) => onQtyChange(e.target.value)}
                placeholder={String(section.currentQuantity)}
                bg="#F3F5F8"
                border="1px solid #B5C0CF"
                borderRadius="10px"
                h="48px"
                px="11px"
                fontSize="16px"
                color="#102A3C"
                _placeholder={{ color: "#7890A2" }}
              />
            </Box>
          </Flex>
        </Flex>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

export function EditQuantityModal({
  sections,
  onClose,
  onUpdate,
  isUpdating = false,
}: EditQuantityModalProps) {
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(sections.map((s) => [s.id, ""])),
  );
  const [sources, setSources] = useState<Record<string, string>>(() =>
    Object.fromEntries(sections.map((s) => [s.id, "station_quantity"])),
  );

  const handleSave = async () => {
    const values: EditQuantityValue[] = sections.map((s) => ({
      sectionId: s.id,
      newQuantity: quantities[s.id] ?? "",
    }));
    await onUpdate(values);
  };

  return (
    <Portal>
      <Box
        position="fixed"
        inset={0}
        bg="rgba(0,0,0,0.4)"
        zIndex={1500}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          border="1px solid #D1D5DC"
          borderRadius="16px"
          w="100%"
          maxW={{ base: "calc(100vw - 32px)", sm: "570px" }}
          maxH="90vh"
          display="flex"
          flexDirection="column"
          my="auto"
          onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <Box px="35px" pt="45px" pb={4} flexShrink={0}>
            <Flex justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Text
                  fontSize="24px"
                  fontWeight={600}
                  color="#102A3C"
                  letterSpacing="-0.02em"
                  lineHeight="1.2">
                  Edit Project Quantity
                </Text>
                <Text fontSize="16px" color="#7890A2" mt="8px">
                  Update the Product Quantity that is currently at each
                  workstation.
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
                borderRadius="50%"
                bg="#111723"
                flexShrink={0}
                mt={1}
                _hover={{ bg: "#1E2A3B" }}>
                <X size={16} color="white" />
              </Box>
            </Flex>
          </Box>

          {/* Scrollable body */}
          <Box flex={1} overflowY="auto" px="35px">
            {sections.length === 0 ? (
              <Text fontSize="14px" color="#7890A2" py={4}>
                No workstations to update.
              </Text>
            ) : (
              sections.map((section, i) => (
                <WorkstationRow
                  key={section.id}
                  section={section}
                  newQty={quantities[section.id] ?? ""}
                  quantitySource={sources[section.id] ?? "station_quantity"}
                  onQtyChange={(v) =>
                    setQuantities((prev) => ({ ...prev, [section.id]: v }))
                  }
                  onSourceChange={(v) =>
                    setSources((prev) => ({ ...prev, [section.id]: v }))
                  }
                  defaultOpen={i === 0}
                />
              ))
            )}
          </Box>

          {/* Footer */}
          <Box px="35px" py={5} flexShrink={0}>
            <Flex gap={3} h="45px">
              <Box
                as="button"
                flex={1}
                border="1px solid #8C9BB0"
                borderRadius="9px"
                bg="transparent"
                color="#102A3C"
                fontSize="16px"
                fontWeight={500}
                cursor="pointer"
                onClick={onClose}
                _hover={{ bg: "#F8F8F8" }}>
                Cancel
              </Box>
              <Box
                as="button"
                flex={1}
                bg="#111723"
                color="#D6EAF5"
                borderRadius="8px"
                fontSize="16px"
                fontWeight={500}
                cursor={isUpdating ? "not-allowed" : "pointer"}
                opacity={isUpdating ? 0.7 : 1}
                onClick={isUpdating ? undefined : handleSave}
                _hover={{ bg: isUpdating ? "#111723" : "#1E2A3B" }}>
                {isUpdating ? "Saving…" : "Save Updates"}
              </Box>
            </Flex>
          </Box>
        </Box>
      </Box>
    </Portal>
  );
}
