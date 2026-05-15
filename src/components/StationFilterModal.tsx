import { Box, Button, Flex, Text } from '@chakra-ui/react';
import { X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Meta4ERPSelect } from './ui/Meta4ERPSelect';

interface StationFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStation: string;
  stationOptions: string[];
  onApply: (station: string) => void;
}

export function StationFilterModal({
  isOpen,
  onClose,
  currentStation,
  stationOptions,
  onApply,
}: StationFilterModalProps) {
  const [local, setLocal] = useState(currentStation);

  useEffect(() => {
    if (isOpen) setLocal(currentStation);
  }, [isOpen, currentStation]);

  if (!isOpen) return null;

  const handleReset = () => {
    setLocal('');
    onApply('');
    onClose();
  };

  const handleApply = () => {
    onApply(local);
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
        maxW={{ base: "calc(100vw - 32px)", sm: "460px" }}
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
              <Text
                fontSize="24px"
                fontWeight={600}
                color="#102A3C"
                letterSpacing="-0.02em"
                lineHeight="1.2">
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
              _hover={{ bg: "#F3F5F8" }}>
              <X size={22} color="#102A3C" />
            </Box>
          </Flex>
        </Box>

        {/* Body */}
        <Box flex={1} overflowY="auto" px={6} pt={3} pb={6}>
          <Flex direction="column" gap={6}>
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
                options={stationOptions.map((s) => ({ label: s, value: s }))}
                value={local || undefined}
                onChange={(v) => setLocal(typeof v === 'string' ? v : '')}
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
              onClick={handleApply}>
              Apply Filter
            </Button>
          </Flex>
        </Box>
      </Box>
    </Box>
  );
}
