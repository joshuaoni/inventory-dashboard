import { useState } from "react";
import { Portal } from "@chakra-ui/react";
import { Box, Text, Flex, Link, Button } from "@chakra-ui/react";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";

export interface ApproveWithStationModalProps {
  title?: string;
  subtitle?: string;
  designLink?: string | null;
  projectName?: string;
  workstations: { id: string; name: string; category?: string }[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  /** When true, only shows workstations with a "design" category. Use for design review approvals. */
  filterDesignOnly?: boolean;
  onClose: () => void;
  onAccept: (toStationId: string, reassignToUserId?: string) => void;
  isSubmitting?: boolean;
  defaultStationId?: string;
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: () => void;
  isMarkingComplete?: boolean;
}

export function ApproveWithStationModal({
  title = "Approve request",
  subtitle = "Choose a workstation to route this to. Click Accept to approve.",
  designLink,
  projectName,
  workstations,
  personnels = [],
  filterDesignOnly = false,
  defaultStationId,
  onClose,
  onAccept,
  isSubmitting,
  showMarkDesignComplete,
  onMarkDesignComplete,
  isMarkingComplete,
}: ApproveWithStationModalProps) {
  const availableWorkstations = filterDesignOnly
    ? workstations.filter((ws) => ws.category?.toLowerCase().includes("design"))
    : workstations;
  const [selectedToStationId, setSelectedToStationId] = useState(defaultStationId ?? "");
  const [reassignToUserId, setReassignToUserId] = useState("");

  const stationOptions = availableWorkstations.map((ws) => ({
    label: ws.name,
    value: ws.id,
  }));

  const staffInSelectedStation = selectedToStationId
    ? personnels.filter((p) => p.workstationIds?.includes(selectedToStationId))
    : [];
  const staffOptions = staffInSelectedStation.map((p) => ({
    label: p.name,
    value: p.id,
  }));
  const showReassignStaff = selectedToStationId && personnels.length > 0;
  const canAccept = selectedToStationId.trim() !== "";
  const canMarkDesignComplete = !!designLink || !!projectName;

  return (
    <Portal>
      <Box
        position="fixed" top={0} left={0} right={0} bottom={0}
        bg="rgba(0,0,0,0.35)" zIndex={10000}
        display="flex"
        alignItems={{ base: "flex-end", sm: "center" }}
        justifyContent="center"
        p={{ base: 0, sm: 4 }}
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius={{ base: "16px 16px 0 0", sm: "12px" }}
          p={6}
          maxW={{ base: "100%", sm: "440px" }}
          w="100%" maxH="90vh" overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>{title}</Text>
          <Text fontSize="15px" color="#4A5565" mb={7}>{subtitle}</Text>

          {(designLink || projectName) && (
            <>
              <Text fontSize="16px" fontWeight={500} color="#111723" mb={6}>
                {designLink ? "Design link" : "Project"}
              </Text>
              {designLink ? (
                <Flex alignItems="center" gap={2} mb={4}>
                  <Link
                    href={designLink} target="_blank" rel="noopener noreferrer"
                    fontSize="14px" color="#1447E6" _hover={{ textDecoration: "underline" }}
                    flex={1} overflow="hidden" textOverflow="ellipsis" whiteSpace="nowrap"
                  >
                    {designLink}
                  </Link>
                  <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(designLink)}>
                    Copy
                  </Button>
                </Flex>
              ) : (
                <Text fontSize="15px" color="#4A5565" mb={4}>{projectName ?? "—"}</Text>
              )}
            </>
          )}

          <Text
            fontSize="15px" fontWeight={500} color="#111723" mb={2}
            mt={designLink || projectName ? 6 : 0}
            pt={designLink || projectName ? 5 : 0}
            borderTop={designLink || projectName ? "1px dashed #E2E8F0" : undefined}
          >
            Send to Workstation{" "}
            <Text as="span" color="red.500">*</Text>
          </Text>
          {availableWorkstations.length === 0 ? (
            <Text fontSize="13px" color="#B45309" mb={4}>No design workstations are configured.</Text>
          ) : (
            <Box mb={4}>
              <Meta4ERPSelect
                placeholder="Select design station"
                options={stationOptions}
                value={selectedToStationId}
                size="lg"
                onChange={(v) => {
                  setSelectedToStationId(typeof v === "string" ? v : (v?.[0] ?? ""));
                  setReassignToUserId("");
                }}
                zIndex={10001}
              />
            </Box>
          )}

          {showReassignStaff && (
            <>
              <Text fontSize="15px" fontWeight={500} color="#111723" mb={2} mt={5}>
                Reassign to staff (optional)
              </Text>
              <Box mb={4}>
                <Meta4ERPSelect
                  size="lg"
                  placeholder={staffOptions.length === 0 ? "No staff at this station" : "Select staff"}
                  options={[{ label: "— No reassignment —", value: "" }, ...staffOptions]}
                  value={reassignToUserId}
                  onChange={(v) => setReassignToUserId(typeof v === "string" ? v : (v?.[0] ?? ""))}
                  zIndex={10001}
                />
              </Box>
            </>
          )}

          <Flex gap={2} mt={9} justifyContent="flex-end" flexWrap="wrap">
            <Meta4ERPButton
              background="transparent" color="#111723" borderColor="#111723"
              variant="outline" flex={1} py={5}
              onClick={onClose} disabled={isSubmitting || isMarkingComplete}
            >
              Cancel
            </Meta4ERPButton>
            <Meta4ERPButton
              flex={1} py={5}
              onClick={() => onAccept(selectedToStationId, reassignToUserId.trim() || undefined)}
              loading={isSubmitting}
              disabled={!canAccept || isSubmitting || availableWorkstations.length === 0 || isMarkingComplete}
            >
              Accept
            </Meta4ERPButton>
          </Flex>

          {showMarkDesignComplete && onMarkDesignComplete && (
            <Box mt={5} pt={5} borderTopWidth="1px" borderColor="#E2E8F0">
              <Text fontSize="13px" color="#4A5565" mb={3}>
                Or mark the whole design phase complete for this project (all design stations must already have accepted reviews).
              </Text>
              {!canMarkDesignComplete && (
                <Text fontSize="12px" color="#B45309" mb={2}>
                  Project id is missing from this review; use the row menu instead if available.
                </Text>
              )}
              <Meta4ERPButton
                variant="outline"
                onClick={() => { onMarkDesignComplete(); onClose(); }}
                loading={!!isMarkingComplete}
                disabled={!canMarkDesignComplete || isSubmitting || !!isMarkingComplete}
              >
                Complete design process
              </Meta4ERPButton>
            </Box>
          )}
        </Box>
      </Box>
    </Portal>
  );
}
