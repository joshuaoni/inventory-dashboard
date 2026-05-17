import { useRef, useEffect } from "react";
import {
  Box,
  Flex,
  Text,
  Image,
  Badge,
  HStack,
  VStack,
  Textarea,
} from "@chakra-ui/react";
import { PenLine } from "lucide-react";
import { SupportSelect } from "./SupportSelect";
import { SupportFileSelector } from "./SupportFileSelector";
import type { IssueRecord, IssuePriority } from "../SupportLog/types";
import userCircleIcon from "../../assets/icons/user-circle.svg";

export const getPriorityStyle = (priority: IssuePriority) => {
  switch (priority) {
    case "Critical":
      return { bg: "#FEF0F0", color: "#E53E3E" };
    case "High":
      return { bg: "#FFF9EB", color: "#E4A614" };
    case "Medium":
      return { bg: "#EEF5FF", color: "#1A56C4" };
    case "Low":
      return { bg: "#E8F4F8", color: "#0E6285" };
    default:
      return { bg: "#F7FAFC", color: "#4A5568" };
  }
};

export interface IssueDetailsViewProps {
  item: IssueRecord;
  isFeatureRequest: boolean;
  files: File[];
  onFilesChange: (files: File[]) => void;
  onClear: () => void;
  selectedAction: string;
  onActionChange: (action: string) => void;
  selectedResolver: string;
  onResolverChange: (resolver: string) => void;
  isFeature?: boolean;
  isStaff?: boolean;
  isRaised?: boolean;
  isAssigned?: boolean;
}

export const IssueDetailsView = ({
  item,
  isFeatureRequest,
  files,
  onFilesChange,
  onClear,
  selectedAction,
  onActionChange,
  selectedResolver,
  onResolverChange,
  isFeature,
  isStaff,
  isRaised,
  isAssigned,
}: IssueDetailsViewProps) => {
  const isReadOnlyView = isStaff && (isRaised || isFeature);
  const priorityStyle = getPriorityStyle(item.priority);
  const actionSectionRef = useRef<HTMLDivElement>(null);

  const actionOptions = isAssigned
    ? [
        { value: "accept", label: "Accept Issue" },
        { value: "reject", label: "Reject Issue" },
        { value: "resolve", label: "Resolve Issue" },
      ]
    : isFeature
    ? [
        { value: "approve", label: "Accept Request" },
        { value: "reject", label: "Reject Request" },
        { value: "defer", label: "Defer Request" },
      ]
    : item.status === "Closed"
    ? [
        { value: "approve", label: "Approve Project as Closed" },
        { value: "reject", label: "Reject Project" },
        { value: "reopen", label: "Reopen Issue" },
      ]
    : [
        { value: "approve", label: "Approve Request" },
        { value: "reject", label: "Reject Request" },
        { value: "resolve", label: "Resolve Issue" },
      ];

  const resolverOptions = [
    { value: "resolver_1", label: "Ahmed Marve" },
    { value: "resolver_2", label: "Larry Page" },
    { value: "resolver_3", label: "Elon Musk" },
  ];

  useEffect(() => {
    if (selectedAction && actionSectionRef.current) {
      actionSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedAction]);

  return (
    <VStack align="stretch" gap={2}>
      {/* Title & Priority */}
      <Box>
        <Text fontSize="14px" color="#3C5470" mb={2}>
          {isFeatureRequest ? "Feature Name" : "Issue Title"}
        </Text>
        <Flex alignItems="center" gap={4}>
          <Text fontSize="32px" fontWeight={700} letterSpacing={"-1.2px"} color="#102A3C">
            {item.title}
          </Text>
          <Badge
            px={3}
            py={1}
            borderRadius="full"
            bg={priorityStyle.bg}
            color={priorityStyle.color}
            fontSize="14px"
            fontWeight={600}
            textTransform="none"
          >
            • {item.priority}
          </Badge>
        </Flex>
      </Box>

      {/* Metadata Row */}
      <Flex gap={2} color="#7890A2" fontSize="16px" mb={4} flexWrap="wrap">
        <Text>
          {isFeatureRequest ? "Use Case" : "Category"}:{" "}
          <Text as="span" color="#3C5470" fontWeight={500}>
            {item.category || item.useCaseImpact}
          </Text>
        </Text>
        <Box w="1px" h="20px" bg="#D1D5DC" />
        <Text>
          Status:{" "}
          <Text as="span" color="#3C5470" fontWeight={500}>
            {item.status}
          </Text>
        </Text>
        {item.adminName && (
          <>
            <Box w="1px" h="20px" bg="#D1D5DC" />
            <Flex align="center" gap={2}>
              <Text>{isFeatureRequest ? "Requested By" : "Assigned To"}:</Text>
              <Flex align="center" gap={1.5} color="#1A56C4">
                <Image src={userCircleIcon} w={5} h={5} />
                <Text fontWeight={500}>{item.adminName || item.raisedBy}</Text>
              </Flex>
            </Flex>
          </>
        )}
      </Flex>

      {/* Description Box */}
      <Box bg="#F3F5F8" border={"1px solid #E4E7EC"} p={6} borderRadius="8px">
        <Text fontWeight={700} color="#102A3C" mb={3} fontSize="18px">
          {isFeatureRequest ? "Feature Description" : "Issue Description"}{" "}
          <Text as="span" fontWeight={700} ml={2}>
            ({item.type || "Operational"})
          </Text>
        </Text>
        <Text color="#5E7490" fontSize="16px" lineHeight="23.2px">
          Lorem ipsum dolor sit amet consectetur. Convallis eu proin lacus imperdiet eu posuere nunc.
          Molestie metus a leo quam.
        </Text>
      </Box>

      {/* Workstation */}
      {!isFeatureRequest && (
        <Box my={4}>
          <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">
            Workstation
          </Text>
          <HStack gap={3}>
            {["Printing", "Sanding", "Finishing"].map((tag) => (
              <Badge
                key={tag}
                px={2}
                py={2}
                borderRadius="8px"
                bg="#F3F5F8"
                border={"1px solid #E4E7EC"}
                color="#4A5565"
                fontSize="14px"
                fontWeight={500}
                textTransform="none"
              >
                • {tag}
              </Badge>
            ))}
          </HStack>
        </Box>
      )}

      {/* Attachments */}
      <Box>
        <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">
          {isReadOnlyView ? "View Attachments" : "Add Attachments"}
        </Text>
        <SupportFileSelector
          files={files}
          onFilesChange={onFilesChange}
          onClear={onClear}
          readOnly={isReadOnlyView}
        />
      </Box>

      {/* Action */}
      {!isReadOnlyView && (
        <Box pt={4}>
          <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">
            Action
          </Text>
          <VStack gap={6} align="stretch">
            <SupportSelect
              options={actionOptions}
              value={selectedAction}
              onChange={(v) => onActionChange(v as string)}
              placeholder="Choose an action"
              bg="white"
              borderColor="#D1D5DC"
              zIndex={10001}
            />

            {selectedAction && !isFeature && !isAssigned && (
              <VStack align="stretch" gap={6} ref={actionSectionRef}>
                {selectedAction === "approve" && (
                  <Box>
                    <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">
                      Assign a Resolver
                    </Text>
                    <SupportSelect
                      options={resolverOptions}
                      value={selectedResolver}
                      onChange={(v) => onResolverChange(v as string)}
                      placeholder="Choose a resolver"
                      bg="white"
                      borderColor="#D1D5DC"
                      zIndex={10001}
                    />
                  </Box>
                )}

                <Box>
                  <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">
                    Comments
                  </Text>
                  <Box position="relative">
                    <Textarea
                      placeholder="Leave a comment for the resolver..."
                      bg="#F3F5F8"
                      border="1px solid #E4E7EC"
                      borderRadius="12px"
                      minH="150px"
                      p={4}
                      pl={10}
                      color="#111723"
                      fontSize="14px"
                      _placeholder={{ color: "#7890A2", fontSize: "14px" }}
                      _focus={{
                        borderColor: "#102A3C",
                        boxShadow: "none",
                        bg: "white",
                      }}
                      resize="none"
                    />
                    <Box position="absolute" top="20px" left="16px" color="#7890A2">
                      <PenLine size={12} />
                    </Box>
                  </Box>
                </Box>
              </VStack>
            )}
          </VStack>
        </Box>
      )}
    </VStack>
  );
};
