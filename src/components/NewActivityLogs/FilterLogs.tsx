import { useState } from "react";
import { Box, Checkbox, Flex, Text } from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../../store/authStore";
import { fetchAllUsers } from "../../api/personnel";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";

/** Maps UI checkbox values → backend action strings */
const ACTION_MAP: Record<string, string> = {
  "logged-in": "LOGIN",
  "logged-out": "LOGOUT",
  "started-projects": "START_PROJECT",
  "created-projects": "CREATE",
  "transfer-orders": "TRANSFER",
  "approved-requests": "APPROVE",
  updates: "UPDATE",
  received: "RECEIVE",
  "deleted-items": "DELETE",
  assigned: "ASSIGN",
  unassigned: "UNASSIGN",
};

const ACTIVITY_FILTERS = [
  { label: "Logged In", value: "logged-in" },
  { label: "Logged Out", value: "logged-out" },
  { label: "Started Projects", value: "started-projects" },
  { label: "Created Projects", value: "created-projects" },
  { label: "Transfer Orders", value: "transfer-orders" },
  { label: "Approved Requests", value: "approved-requests" },
  { label: "Updates", value: "updates" },
  { label: "Received", value: "received" },
  { label: "Deleted Items", value: "deleted-items" },
  { label: "Assigned", value: "assigned" },
  { label: "Unassigned", value: "unassigned" },
];

export interface AppliedFilters {
  actions: string[]; // backend action values e.g. ["LOGIN", "LOGOUT"]
  from?: string;
  to?: string;
  userId?: string;
}

interface FilterLogsProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: AppliedFilters) => void;
  currentFilters: AppliedFilters;
}

export const FilterLogs = ({
  isOpen,
  onClose,
  onApply,
  currentFilters,
}: FilterLogsProps) => {
  const token = useAuthStore((s) => s.token);

  const { data: usersData } = useQuery({
    queryKey: ["personnel-list", token],
    queryFn: () => fetchAllUsers(token ?? undefined),
    enabled: !!token && isOpen,
  });

  const personnelOptions = (usersData?.data ?? [])
    .map((u) => ({
      label: `${u.firstName} ${u.lastName}`.trim(),
      value: u._id ?? u.id ?? "",
    }))
    .filter((o) => o.value);

  // Initialise from parent so re-opening shows previous selections
  const [selectedValues, setSelectedValues] = useState<string[]>(() =>
    ACTIVITY_FILTERS.filter((f) =>
      currentFilters.actions.includes(ACTION_MAP[f.value]),
    ).map((f) => f.value),
  );
  const [dateFrom, setDateFrom] = useState(currentFilters.from ?? "");
  const [dateTo, setDateTo] = useState(currentFilters.to ?? "");
  const [selectedUserId, setSelectedUserId] = useState(
    currentFilters.userId ?? "",
  );

  if (!isOpen) return null;

  function toggle(value: string) {
    setSelectedValues((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );
  }

  function handleApply() {
    const actions = selectedValues.map((v) => ACTION_MAP[v]).filter(Boolean);
    onApply({
      actions,
      from: dateFrom || undefined,
      to: dateTo || undefined,
      userId: selectedUserId || undefined,
    });
    onClose();
  }

  function handleReset() {
    setSelectedValues([]);
    setDateFrom("");
    setDateTo("");
    setSelectedUserId("");
    onApply({ actions: [] });
    onClose();
  }

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0, 0, 0, 0.5)"
      zIndex={1200}
      display="flex"
      justifyContent="center"
      alignItems={{ base: "flex-end", sm: "center" }}
      p={{ base: 0, sm: 4 }}
      onClick={onClose}>
      <Box
        bg="white"
        color="#111723"
        w={{ base: "100%", sm: "440px" }}
        maxH="90vh"
        overflowY="auto"
        borderRadius={{ base: "16px 16px 0 0", sm: "16px" }}
        border="1px solid #D1D5DC"
        p="24px"
        onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <Text fontWeight={600} fontSize="20px" color="#102A3C" mb="4px">
          Filter by:
        </Text>
        <Text fontSize="13px" color="#5E7490" mb="24px">
          Choose filters to apply.
        </Text>

        {/* Activity type checkboxes */}
        <Box mb="24px">
          <Text fontWeight={500} fontSize="14px" color="#102A3C" mb="12px">
            Activity Type
          </Text>
          <Box display="grid" gridTemplateColumns="1fr 1fr" gap={4}>
            {ACTIVITY_FILTERS.map(({ label, value }) => (
              <Checkbox.Root
                key={value}
                checked={selectedValues.includes(value)}
                onCheckedChange={() => toggle(value)}>
                <Checkbox.HiddenInput />
                <Flex align="center" gap="8px" cursor="pointer">
                  <Checkbox.Control borderRadius="4px" />
                  <Checkbox.Label>
                    <Text fontSize="14px" color="#223E58" fontWeight={400}>
                      {label}
                    </Text>
                  </Checkbox.Label>
                </Flex>
              </Checkbox.Root>
            ))}
          </Box>
        </Box>

        {/* Date range */}
        <Box mb="28px">
          <Text fontWeight={500} fontSize="14px" color="#102A3C" mb="12px">
            Date Range
          </Text>
          <Flex gap="8px">
            <Meta4ERPInputField
              border="1px solid #D2D9E4"
              type="date"
              flex={1}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <Meta4ERPInputField
              border="1px solid #D2D9E4"
              type="date"
              flex={1}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </Flex>
        </Box>

        <Box mb="28px">
          <Meta4ERPSelect
            label="Personnel"
            border="1px solid #D2D9E4"
            placeholder="Select a person"
            options={personnelOptions}
            value={selectedUserId}
            onChange={(val) => setSelectedUserId(val as string)}
            zIndex={1300}
          />
        </Box>

        {/* Actions */}
        <Flex gap="12px">
          <Box
            as="button"
            flex={1}
            py="10px"
            borderRadius="8px"
            border="1px solid #D1D5DC"
            fontSize="14px"
            fontWeight={500}
            color="#102A3C"
            cursor="pointer"
            onClick={handleReset}>
            Reset
          </Box>
          <Box flex={1}>
            <Meta4ERPButton width="100%" onClick={handleApply}>
              Apply Filters
            </Meta4ERPButton>
          </Box>
        </Flex>
      </Box>
    </Box>
  );
};
