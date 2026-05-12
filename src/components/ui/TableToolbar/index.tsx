import { useRef, useState, useEffect, type ReactNode } from "react";
import { Box, Flex, Text, Portal, Textarea } from "@chakra-ui/react";
import { ChevronDown, ListFilter } from "lucide-react";
import { Meta4ERPInputField } from "../Meta4ERPInputField";
import { Meta4ERPButton } from "../Meta4ERPButton";
import { SearchIcon } from "../icons/SearchIcon";

export interface BulkAction {
  label: string;
  onClick: () => void;
  danger?: boolean;
}

interface TableToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  searchPlaceholder?: string;
  selectedCount: number;
  totalCount: number;
  bulkActions?: BulkAction[];
  /** Content rendered inside the filter panel Portal. */
  filterContent?: ReactNode;
  filterActiveCount?: number;
}

export function TableToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search…",
  selectedCount,
  totalCount,
  bulkActions = [],
  filterContent,
  filterActiveCount = 0,
}: TableToolbarProps) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPos, setBulkPos] = useState<{ top: number; right: number } | null>(null);
  const bulkTriggerRef = useRef<HTMLDivElement>(null);
  const bulkMenuRef = useRef<HTMLDivElement>(null);

  const [filterOpen, setFilterOpen] = useState(false);
  const [filterPos, setFilterPos] = useState<{ top: number; left: number } | null>(null);
  const filterTriggerRef = useRef<HTMLDivElement>(null);
  const filterPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!bulkOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        bulkMenuRef.current?.contains(e.target as Node) ||
        bulkTriggerRef.current?.contains(e.target as Node)
      ) return;
      setBulkOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [bulkOpen]);

  useEffect(() => {
    if (!filterOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        filterPanelRef.current?.contains(e.target as Node) ||
        filterTriggerRef.current?.contains(e.target as Node)
      ) return;
      setFilterOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [filterOpen]);

  const handleBulkClick = () => {
    if (selectedCount === 0) return;
    if (!bulkOpen && bulkTriggerRef.current) {
      const rect = bulkTriggerRef.current.getBoundingClientRect();
      setBulkPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    }
    setBulkOpen((p) => !p);
  };

  const handleFilterClick = () => {
    if (!filterOpen && filterTriggerRef.current) {
      const rect = filterTriggerRef.current.getBoundingClientRect();
      const menuW = 300;
      const left = Math.min(rect.left, window.innerWidth - menuW - 12);
      setFilterPos({ top: rect.bottom + 6, left: Math.max(8, left) });
    }
    setFilterOpen((p) => !p);
  };

  return (
    <Flex justify="space-between" align="center" gap={3} mb={4} flexWrap="wrap">
      <Flex gap={2} align="center" flex={1} maxW="460px" minW="200px">
        <Box flex={1}>
          <Meta4ERPInputField
            icon={SearchIcon}
            type="text"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            width="100%"
          />
        </Box>

        {filterContent && (
          <Box ref={filterTriggerRef} flexShrink={0}>
            <Meta4ERPButton
              bg="white"
              color="#111723"
              border="1px solid #D1D5DC"
              _hover={{ bg: "#F5F5F5" }}
              py="8px"
              onClick={handleFilterClick}
              display="flex"
              alignItems="center"
              gap={2}>
              <ListFilter size={16} aria-hidden />
              Filters
              {filterActiveCount > 0 && (
                <Box
                  as="span"
                  minW="20px"
                  h="20px"
                  px={1}
                  borderRadius="full"
                  bg="#1447E6"
                  color="white"
                  fontSize="11px"
                  fontWeight={700}
                  lineHeight="20px"
                  textAlign="center">
                  {filterActiveCount}
                </Box>
              )}
              <ChevronDown size={14} aria-hidden />
            </Meta4ERPButton>
          </Box>
        )}
      </Flex>

      {totalCount > 0 && (
        <Flex align="center" gap={4} flexShrink={0}>
          <Text fontSize="14px" color="#5E7490" fontWeight={500} whiteSpace="nowrap">
            {selectedCount} of {totalCount} selected
          </Text>

          {bulkActions.length > 0 && (
            <Box ref={bulkTriggerRef}>
              <Meta4ERPButton
                bg={selectedCount > 0 ? "#111723" : "#8C9BB0"}
                color="white"
                cursor={selectedCount > 0 ? "pointer" : "not-allowed"}
                _hover={{ bg: selectedCount > 0 ? "#1e2a3a" : "#8C9BB0" }}
                onClick={handleBulkClick}
                display="flex"
                alignItems="center"
                gap={2}>
                Bulk Actions
                <ChevronDown size={14} aria-hidden />
              </Meta4ERPButton>
            </Box>
          )}
        </Flex>
      )}

      {filterContent && filterOpen && filterPos && (
        <Portal>
          <Box
            ref={filterPanelRef}
            position="fixed"
            top={`${filterPos.top}px`}
            left={`${filterPos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="12px"
            boxShadow="0 8px 24px rgba(0,0,0,0.12)"
            zIndex={10000}
            w="min(300px, calc(100vw - 24px))"
            maxH="min(85vh, 480px)"
            overflowY="auto"
            p={4}>
            {filterContent}
          </Box>
        </Portal>
      )}

      {bulkOpen && bulkPos && (
        <Portal>
          <Box
            ref={bulkMenuRef}
            position="fixed"
            top={`${bulkPos.top}px`}
            right={`${bulkPos.right}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="8px"
            boxShadow="0 4px 12px rgba(0,0,0,0.1)"
            zIndex={10000}
            minW="180px"
            py={1}>
            {bulkActions.map((action) => (
              <Box
                key={action.label}
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: action.danger ? "#FEF2F2" : "#F0F4FF" }}
                onClick={() => {
                  setBulkOpen(false);
                  action.onClick();
                }}>
                <Text fontSize="13px" color={action.danger ? "#E07070" : "#1447E6"}>
                  {action.label}
                </Text>
              </Box>
            ))}
          </Box>
        </Portal>
      )}
    </Flex>
  );
}

// ── Shared bulk modals ────────────────────────────────────────────────────────

export function BulkConfirmModal({
  count,
  actionLabel,
  onConfirm,
  onClose,
}: {
  count: number;
  actionLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Portal>
      <Box
        position="fixed"
        top={0} left={0} right={0} bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems={{ base: "flex-end", sm: "center" }}
        justifyContent="center"
        p={{ base: 0, sm: 4 }}
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius={{ base: "16px 16px 0 0", sm: "12px" }}
          p={6}
          maxW={{ base: "100%", sm: "420px" }}
          w="100%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}>
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={2}>
            {actionLabel} {count} item{count !== 1 ? "s" : ""}?
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={5}>
            This action will be applied to {count} selected item{count !== 1 ? "s" : ""} and cannot be undone.
          </Text>
          <Flex gap={2} justifyContent="flex-end">
            <Meta4ERPButton variant="outline" onClick={onClose}>Cancel</Meta4ERPButton>
            <Meta4ERPButton onClick={() => { onConfirm(); onClose(); }}>Confirm</Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
}

export function BulkRejectModal({
  count,
  onConfirm,
  onClose,
}: {
  count: number;
  onConfirm: (reason?: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <Portal>
      <Box
        position="fixed"
        top={0} left={0} right={0} bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems={{ base: "flex-end", sm: "center" }}
        justifyContent="center"
        p={{ base: 0, sm: 4 }}
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius={{ base: "16px 16px 0 0", sm: "12px" }}
          p={6}
          maxW={{ base: "100%", sm: "420px" }}
          w="100%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}>
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Reject {count} item{count !== 1 ? "s" : ""}
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            Optionally add a reason that applies to all selected items.
          </Text>
          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why are these being rejected?"
            fontSize="13px"
            borderColor="#E2E8F0"
            color="#111723"
            rows={3}
            mb={4}
          />
          <Flex gap={2} justifyContent="flex-end">
            <Meta4ERPButton variant="outline" onClick={onClose}>Cancel</Meta4ERPButton>
            <Meta4ERPButton
              bg="#E07070"
              _hover={{ bg: "#C55" }}
              onClick={() => { onConfirm(reason || undefined); onClose(); }}>
              Reject all
            </Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
}
