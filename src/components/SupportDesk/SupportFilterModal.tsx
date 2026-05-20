import {
  Box,
  Flex,
  Text,
  Image,
  VStack,
  HStack,
  Portal,
  Input,
  InputGroup,
  useMediaQuery,
} from "@chakra-ui/react";
import { useState } from "react";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { MobileSheet } from "../ui/MobileSheet";
import { SupportSelect } from "./SupportSelect";
import xCloseIcon from "../../assets/icons/x-close.svg";
import calendarIcon from "../../assets/icons/calendar-03.svg";

interface SupportFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply?: (filters: any) => void;
}

export const SupportFilterModal = ({
  isOpen,
  onClose,
  onApply,
}: SupportFilterModalProps) => {
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);
  const [date, setDate] = useState("");
  const [issueType, setIssueType] = useState("All");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");

  const handleReset = () => {
    setDate("");
    setIssueType("All");
    setStatus("All");
    setPriority("All");
  };

  const handleApply = () => {
    onApply?.({ date, issueType, status, priority });
    onClose();
  };

  const content = (
    <VStack gap={6} align="stretch">
      {/* Date */}
      <Box>
        <Text fontWeight={600} color="#102A3C" mb={2} fontSize="16px">
          Date
        </Text>
        <InputGroup
          endElement={<Image src={calendarIcon} w="20px" h="20px" />}
        >
          <Input
            type="date"
            placeholder="DD/MM/YYYY"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            h="48px"
            bg="#F3F5F8"
            border="1px solid #B5C0CF"
            borderRadius="12px"
            fontSize="14px"
            color={date ? "#102A3C" : "#7890A2"}
            _placeholder={{ color: "#7890A2" }}
            _focus={{ borderColor: "#102A3C", boxShadow: "none" }}
            css={{
              "&::-webkit-calendar-picker-indicator": {
                opacity: 0,
                position: "absolute",
                right: "12px",
                width: "20px",
                height: "20px",
                cursor: "pointer",
              },
              "&::-webkit-datetime-edit": {
                color: date ? "#102A3C" : "#7890A2",
              },
            }}
          />
        </InputGroup>
      </Box>

      {/* Issue Type */}
      <Box>
        <Text fontWeight={600} color="#102A3C" mb={2} fontSize="16px">
          Issue Type
        </Text>
        <SupportSelect
          options={[
            { value: "All", label: "All" },
            { value: "erp_issue", label: "ERP Issue" },
            { value: "operational_issue", label: "Operational Issue" },
          ]}
          value={issueType}
          onChange={(v) => setIssueType(v as string)}
          borderRadius="12px"
          zIndex={12000}
        />
      </Box>

      {/* Status */}
      <Box>
        <Text fontWeight={600} color="#102A3C" mb={2} fontSize="16px">
          Status
        </Text>
        <SupportSelect
          options={[
            { value: "All", label: "All" },
            { value: "Submitted", label: "Submitted" },
            { value: "Assigned", label: "Assigned" },
            { value: "Under Review", label: "Under Review" },
            { value: "Approved", label: "Approved" },
            { value: "Implemented", label: "Implemented" },
            { value: "Planned", label: "Planned" },
            { value: "Rejected", label: "Rejected" },
            { value: "Closed", label: "Closed" },
          ]}
          value={status}
          onChange={(v) => setStatus(v as string)}
          borderRadius="12px"
          zIndex={12000}
        />
      </Box>

      {/* Priority level */}
      <Box>
        <Text fontWeight={600} color="#102A3C" mb={2} fontSize="16px">
          Priority level
        </Text>
        <SupportSelect
          options={[
            { value: "All", label: "All" },
            { value: "critical", label: "Critical" },
            { value: "high", label: "High" },
            { value: "medium", label: "Medium" },
            { value: "low", label: "Low" },
          ]}
          value={priority}
          onChange={(v) => setPriority(v as string)}
          borderRadius="12px"
          zIndex={12000}
        />
      </Box>

      {/* Footer Buttons */}
      <HStack gap={4} pt={4}>
        <Meta4ERPButton
          flex={1}
          variant="outline"
          h="42px"
          borderRadius="9px"
          borderColor="#102A3C"
          color="#102A3C"
          bg="white"
          onClick={handleReset}
        >
          Reset
        </Meta4ERPButton>
        <Meta4ERPButton
          flex={1}
          h="42px"
          bg="#102A3C"
          color="white"
          borderRadius="9px"
          onClick={handleApply}
        >
          Apply Filters
        </Meta4ERPButton>
      </HStack>
    </VStack>
  );

  if (isMobile) {
    return (
      <MobileSheet isOpen={isOpen} onClose={onClose} zIndex={11000}>
        <Box px={6} pb={2}>
          {/* Sheet header */}
          <Flex justifyContent="space-between" alignItems="flex-start" mb={6}>
            <VStack align="flex-start" gap={1}>
              <Text fontSize="28px" fontWeight={700} color="#102A3C" letterSpacing="-0.5px">
                Filter
              </Text>
              <Text fontSize="16px" color="#7890A2">
                Choose filters to apply
              </Text>
            </VStack>
            <Box cursor="pointer" onClick={onClose} _hover={{ opacity: 0.8 }}>
              <Image src={xCloseIcon} w="32px" h="32px" />
            </Box>
          </Flex>
          {content}
        </Box>
      </MobileSheet>
    );
  }

  // Desktop: centered modal
  if (!isOpen) return null;

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.4)"
        zIndex={11000}
        display="flex"
        justifyContent="center"
        alignItems="center"
        p={4}
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="24px"
          w="100%"
          maxW="480px"
          p={8}
          position="relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <Flex justifyContent="space-between" alignItems="flex-start" mb={6}>
            <VStack align="flex-start" gap={1}>
              <Text fontSize="28px" fontWeight={700} color="#102A3C" letterSpacing="-0.5px">
                Filter
              </Text>
              <Text fontSize="16px" color="#7890A2">
                Choose filters to apply
              </Text>
            </VStack>
            <Box cursor="pointer" onClick={onClose} _hover={{ opacity: 0.8 }}>
              <Image src={xCloseIcon} w="32px" h="32px" />
            </Box>
          </Flex>
          {content}
        </Box>
      </Box>
    </Portal>
  );
};
