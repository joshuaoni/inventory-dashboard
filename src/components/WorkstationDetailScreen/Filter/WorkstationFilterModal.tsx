import { useState, useEffect } from 'react';
import { Box, Flex, Text, Input, Button, Grid } from '@chakra-ui/react';
import { X } from 'lucide-react';
import { Meta4ERPInputField } from '../../ui/Meta4ERPInputField';
import {
  type WorkstationFilterState,
  defaultWorkstationFilter,
} from './types';

interface WorkstationFilterModalProps {
  isOpen: boolean;
  filters: WorkstationFilterState;
  statusOptions: string[];
  showStatusFilter: boolean;
  onChange: (next: WorkstationFilterState) => void;
  onClose: () => void;
}

export function WorkstationFilterModal({
  isOpen,
  filters,
  statusOptions,
  showStatusFilter,
  onChange,
  onClose,
}: WorkstationFilterModalProps) {
  const [local, setLocal] = useState<WorkstationFilterState>(filters);

  useEffect(() => {
    if (isOpen) setLocal(filters);
  }, [isOpen, filters]);

  if (!isOpen) return null;

  const patch = (partial: Partial<WorkstationFilterState>) =>
    setLocal((prev) => ({ ...prev, ...partial }));

  const toggleStatus = (status: string) => {
    const next = local.statuses.includes(status)
      ? local.statuses.filter((s) => s !== status)
      : [...local.statuses, status];
    patch({ statuses: next });
  };

  const handleApply = () => {
    onChange(local);
    onClose();
  };

  const handleReset = () => {
    const defaults = defaultWorkstationFilter();
    setLocal(defaults);
    onChange(defaults);
    onClose();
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
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <Box
        bg="white"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="100%"
        maxW={{ base: 'calc(100vw - 32px)', sm: '460px' }}
        maxH="90vh"
        display="flex"
        flexDirection="column"
        boxShadow="0px 3px 7px rgba(0,0,0,0.10), 0px 12px 12px rgba(0,0,0,0.09), 0px 28px 17px rgba(0,0,0,0.05), 0px 50px 20px rgba(0,0,0,0.01)"
        my="auto"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}>

        {/* Header */}
        <Box px={6} pt="30px" pb={4}>
          <Flex justifyContent="space-between" alignItems="flex-start">
            <Box>
              <Text fontSize="24px" fontWeight={600} color="#102A3C" letterSpacing="-0.02em" lineHeight="1.2">
                Filter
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
              _hover={{ bg: '#F3F5F8' }}>
              <X size={22} color="#102A3C" />
            </Box>
          </Flex>
        </Box>

        {/* Body */}
        <Box flex={1} overflowY="auto" px={6} pt={3} pb={6}>
          <Flex direction="column" gap={6}>

            {/* Assignee */}
            <Box>
              <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                Assignee
              </Text>
              <Input
                value={local.assignee}
                onChange={(e) => patch({ assignee: e.target.value })}
                placeholder="Search by name"
                bg="#F3F5F8"
                border="1px solid #B5C0CF"
                borderRadius="8px"
                h="40px"
                px={3}
                fontSize="14px"
                color="#102A3C"
                _placeholder={{ color: '#7890A2' }}
              />
            </Box>

            {/* Start Date / End Date */}
            <Grid templateColumns="1fr 1fr" gap={4}>
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Select Start Date
                </Text>
                <Meta4ERPInputField
                  type="date"
                  value={local.startDate}
                  onChange={(e) => patch({ startDate: e.target.value })}
                  width="100%"
                />
              </Box>
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Select End Date
                </Text>
                <Meta4ERPInputField
                  type="date"
                  value={local.endDate}
                  onChange={(e) => patch({ endDate: e.target.value })}
                  width="100%"
                />
              </Box>
            </Grid>

            {/* Status — only on All tab */}
            {showStatusFilter && (
              <Box>
                <Text fontSize="16px" fontWeight={500} color="#102A3C" mb={3}>
                  Status
                </Text>
                <Grid templateColumns="1fr 1fr" gap={3}>
                  {statusOptions.map((status) => {
                    const checked = local.statuses.includes(status);
                    return (
                      <Flex
                        key={status}
                        as="label"
                        alignItems="center"
                        gap={3}
                        cursor="pointer"
                        py={2}
                        px={3}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStatus(status)}
                          style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#111723' }}
                        />
                        <Text fontSize="14px" fontWeight={checked ? 500 : 400} color="#102A3C">
                          {status}
                        </Text>
                      </Flex>
                    );
                  })}
                </Grid>
              </Box>
            )}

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
              _hover={{ bg: '#F8F8F8' }}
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
              _hover={{ bg: '#1E2A3B' }}
              onClick={handleApply}>
              Apply Filter
            </Button>
          </Flex>
        </Box>

      </Box>
    </Box>
  );
}
