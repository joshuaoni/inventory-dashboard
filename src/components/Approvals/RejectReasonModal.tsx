import { useState } from "react";
import { Portal } from "@chakra-ui/react";
import { Box, Text, Flex, Textarea } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";

export interface RejectReasonModalProps {
  projectName: string;
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  workstationId?: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (reason?: string, reassignToUserId?: string) => void;
}

export function RejectReasonModal({
  projectName,
  personnels = [],
  workstationId,
  isSubmitting = false,
  onClose,
  onConfirm,
}: RejectReasonModalProps) {
  const [reason, setReason] = useState("");
  const [reassignToUserId, setReassignToUserId] = useState("");

  const staffInStation = workstationId
    ? personnels.filter((p) => p.workstationIds?.includes(workstationId))
    : personnels;
  const staffOptions = staffInStation.map((p) => ({
    label: p.name,
    value: p.id,
  }));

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
        alignItems={{ base: "flex-end", sm: "center" }}
        justifyContent="center"
        p={{ base: 0, sm: 4 }}
        onClick={isSubmitting ? undefined : onClose}
      >
        <Box
          bg="white"
          borderRadius={{ base: "16px 16px 0 0", sm: "12px" }}
          p={6}
          maxW={{ base: "100%", sm: "520px" }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
            Reject request
          </Text>
          <Text fontSize="16px" color="#4A5565" mb={7}>
            Reject the request for <strong>{projectName}</strong>.
          </Text>

          <Text fontSize="15px" fontWeight={500} color="#111723" mb={1}>
            Comment (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this request being rejected?"
            fontSize="14px"
            borderColor="#E2E8F0" background="#F3F5F8"
            color="#111723"
            _focus={{ borderColor: "#D1D5DC" }}
            rows={4}
            mb={3}
          />

          {staffOptions.length > 0 && (
            <>
              <Text fontSize="15px" fontWeight={500} color="#111723" mb={2}>
                Reassign to (optional)
              </Text>
              <Box mb={4}>
                <Meta4ERPSelect size="lg"
                  placeholder="Select person"
                  options={[
                    { label: "— No reassignment —", value: "" },
                    ...staffOptions,
                  ]}
                  value={reassignToUserId}
                  onChange={(v) =>
                    setReassignToUserId(
                      typeof v === "string" ? v : v?.[0] ?? ""
                    )
                  }
                  zIndex={10001}
                />
              </Box>
            </>
          )}

          <Flex gap={2} mt={5} justifyContent="flex-end" flexWrap="wrap">
            <Meta4ERPButton
              background="transparent"
              color="#111723"
              borderColor="#111723"
              variant="outline"
              flex={1}
              py={6}
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancel
            </Meta4ERPButton>
            <Meta4ERPButton
              flex={1}
              py={6}
              bg="#E07070"
              color="white"
              _hover={{ bg: "#C55" }}
              loading={isSubmitting}
              onClick={() => {
                onConfirm(
                  reason || undefined,
                  reassignToUserId.trim() || undefined
                );
              }}
            >
              Reject
            </Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
}
