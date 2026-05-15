import { useState, useMemo, useRef, useEffect } from "react";
import {
  Box,
  Flex,
  Text,
  Image,
  Portal,
  Badge,
  HStack,
  VStack,
  Textarea,
} from "@chakra-ui/react";
import { PenLine } from "lucide-react";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { SupportSelect } from "./SupportSelect";
import { SupportFileSelector } from "./SupportFileSelector";
import type { IssueRecord, IssuePriority } from "../SupportLog/types";
import xCloseIcon from "../../assets/icons/x-close.svg";
import userCircleIcon from "../../assets/icons/user-circle.svg";
import laptopYellowIcon from "../../assets/icons/laptop-yellow.svg";
import laptopBlueIcon from "../../assets/icons/laptop-blue.svg";
import assignmentsIcon from "../../assets/icons/assignments.svg";
import calendarIcon from "../../assets/icons/calendar-03.svg";
import commentIcon from "../../assets/icons/comment-purple.svg";
import { Meta4ERPStatusPopup } from "../ui/Meta4ERPStatusPopup";
import { Meta4ERPConfirmationPopup } from "../ui/Meta4ERPConfirmationPopup";

interface SupportDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: IssueRecord | null;
  isFeatureRequest?: boolean;
  isClosed?: boolean;
  isFeature?: boolean;
  isStaff?: boolean;
  isRaised?: boolean;
  initialAction?: string;
}

type ViewType = "details" | "activity";

export const SupportDetailsModal = ({
  isOpen,
  onClose,
  item,
  isFeatureRequest = false,
  isClosed = false,
  isFeature = false,
  isStaff = false,
  isRaised = false,
  initialAction,
}: SupportDetailsModalProps) => {
  const [view, setView] = useState<ViewType>("details");
  const [files, setFiles] = useState<File[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [selectedAction, setSelectedAction] = useState<string>("");
  const [selectedResolver, setSelectedResolver] = useState<string>("");

  const handleClose = () => {
    setIsConfirming(false);
    setIsSubmitted(false);
    setSelectedAction("");
    setSelectedResolver("");
    setView("details");
    setFiles([]);
    onClose();
  };

  const viewOptions = useMemo(() => [
    { value: "details", label: isFeatureRequest ? "Feature Details" : "Issue Details" },
    { value: "activity", label: "Activity Log" },
  ], [isFeatureRequest]);

  useEffect(() => {
    if (isOpen && initialAction) {
      setSelectedAction(initialAction);
      const directConfirmActions = ["approve", "reject", "resolve", "under_review", "implemented", "defer", "reopen"];
      if (directConfirmActions.includes(initialAction)) {
        setIsConfirming(true);
      }
    }
  }, [isOpen, initialAction]);

  if (!isOpen || !item) return null;

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(16, 42, 60, 0.4)"
        zIndex={10000}
        display="flex"
        justifyContent="center"
        alignItems="center"
        p={4}
        onClick={handleClose}
      >
        <Box
          bg="white"
          borderRadius="24px"
          w="100%"
          maxW="590px"
          maxH="90vh"
          position="relative"
          display="flex"
          flexDirection="column"
          onClick={(e) => e.stopPropagation()}
          boxShadow="0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
        >
          {/* Header */}
          {!isConfirming && !isSubmitted && (
            <Box p={8} pb={4}>
              <Flex justifyContent="space-between" alignItems="center">
                <SupportSelect
                  options={viewOptions}
                  value={view}
                  onChange={(v) => setView(v as ViewType)}
                  width="150px"
                  size="sm"
                  borderRadius="11px"
                  bg="#102A3C"
                  fontSize="16px"
                  fontWeight={400}
                  borderColor="#102A3C"
                  color="white"
                  zIndex={10001}
                />
                <Box
                  cursor="pointer"
                  onClick={handleClose}
                  _hover={{ opacity: 0.8 }}
                  transition="opacity 0.2s"
                >
                  <Image src={xCloseIcon} alt="Close" w="32px" h="32px" />
                </Box>
              </Flex>
            </Box>
          )}

          {/* Scrollable Content */}
          <Box 
            flex="1" 
            overflowY="auto" 
            p={8} 
            pt={(!isConfirming && !isSubmitted) ? 0 : 8}
            css={{
              "&::-webkit-scrollbar": {
                display: "none",
              },
              scrollbarWidth: "none",
              "-ms-overflow-style": "none",
            }}
          >
            {isSubmitted ? (
              <Box py={4}>
              <Meta4ERPStatusPopup
                variant="success"
                {...(() => {
                  const isClosedCtx = isClosed || item.status === "Closed" || item.status === "Rejected";
                  const isApprove = selectedAction === "approve";
                  const isReject = selectedAction === "reject";
                  const isUnderReview = selectedAction === "under_review";
                  const isImplemented = selectedAction === "implemented";

                  return {
                    title: (isApprove && isClosedCtx) ? "Project Closed" :
                           (isReject && isClosedCtx) ? "Closure Rejected" :
                           (isApprove && isFeature) ? "Request Accepted" :
                           (isReject && isFeature) ? "Request Rejected" :
                           (selectedAction === "defer" && isFeature) ? "Request Deferred" :
                           selectedAction === "reopen" ? "Issue Reopened" :
                           isUnderReview ? "In Review" :
                           isImplemented ? "Marked as Implemented" :
                           isApprove ? "Issue Assigned" :
                           isReject ? "Issue Rejected" :
                           "Issue Resolved",
                    description: (isClosedCtx && (isApprove || isReject)) ? "The issue is now assigned to your workflow." :
                                 (isApprove && isFeature) ? "The development team will work on it" :
                                 (isReject && isFeature) ? "The issue has been successfully rejected" :
                                 (selectedAction === "defer" && isFeature) ? "It will be considered in the future" :
                                 selectedAction === "reopen" ? "The issue is active again" :
                                 isUnderReview ? "The development team will be notified" :
                                 isImplemented ? "The issue is now assigned to your workflow" :
                                 isApprove ? "The issue has been successfully assigned." :
                                 isReject ? "The issue has been rejected and closed." :
                                 "The issue has been marked as resolved."
                  };
                })()}
                onClose={handleClose}
              />
            </Box>
          ) : isConfirming ? (
            <Meta4ERPConfirmationPopup
              {...(() => {
                const isClosedCtx = isClosed || item.status === "Closed" || item.status === "Rejected";
                const isApprove = selectedAction === "approve";
                const isReject = selectedAction === "reject";
                const isUnderReview = selectedAction === "under_review";
                const isImplemented = selectedAction === "implemented";

                return {
                  title: (isApprove && isClosedCtx) ? "Approve Project as Closed?" :
                         (isReject && isClosedCtx) ? "Reject Project Closure" :
                         (isApprove && isFeature) ? "Accept Request?" :
                         (isReject && isFeature) ? "Reject Request?" :
                         (selectedAction === "defer" && isFeature) ? "Defer Request?" :
                         selectedAction === "reopen" ? "Reopen Issue?" :
                         isUnderReview ? "In Review?" :
                         isImplemented ? "Mark as Implemented?" :
                         isApprove ? "Assign Issue" :
                         isReject ? "Reject Issue?" :
                         "Resolve Issue?",
                  description: isClosedCtx ? "Mark this project as design complete" :
                               (isApprove && isFeature) ? "This request will be approved for development" :
                               (isReject && isFeature) ? "This means this request will never be considered for development" :
                               (selectedAction === "defer" && isFeature) ? "This feature will be considered for development later" :
                               selectedAction === "reopen" ? "This issue will be moved back to active status" :
                               isUnderReview ? "The request will be evaluated by the team" :
                               isImplemented ? "The issue will be closed permanently" :
                               isApprove ? "It will be reassigned to another resolver." :
                               isReject ? "It will be closed permanently" :
                               "Issue status will be updated. It can be reopened later",
                  confirmLabel: (isApprove && isClosedCtx) ? "Approve" :
                                (isReject && isClosedCtx) ? "Reject" :
                                (isApprove && isFeature) ? "Accept" :
                                (isReject && isFeature) ? "Reject" :
                                (selectedAction === "defer" && isFeature) ? "Defer" :
                                selectedAction === "reopen" ? "Reopen" :
                                isUnderReview ? "Place in Review" :
                                isImplemented ? "Close" :
                                isApprove ? "Assign" :
                                isReject ? "Reject" :
                                "Resolve"
                };
              })()}
              onCancel={() => {
                if (initialAction) {
                  handleClose();
                } else {
                  setIsConfirming(false);
                }
              }}
              onConfirm={() => setIsSubmitted(true)}
            />
          ) : view === "details" ? (
            <IssueDetailsView 
              item={item} 
              isFeatureRequest={isFeatureRequest} 
              files={files}
              onFilesChange={setFiles}
              onClear={() => setFiles([])}
              selectedAction={selectedAction}
              onActionChange={setSelectedAction}
              selectedResolver={selectedResolver}
              onResolverChange={setSelectedResolver}
              isFeature={isFeature}
              isStaff={isStaff}
              isRaised={isRaised}
            />
            ) : (
              <ActivityLogView />
            )}
          </Box>

          {/* Fixed Footer for Detail View Actions */}
          {view === "details" && !isConfirming && !isSubmitted && (() => {
            const isReadOnlyView = isStaff && (isRaised || isFeature);
            if (isReadOnlyView) return null;
            
            return (
              <Box p={8} pt={4} borderTop="1px solid #F3F5F8">
                <Meta4ERPButton
                  w="100%"
                  h="52px"
                  bg={selectedAction ? "#102A3C" : "#EEF2F7"}
                  color={selectedAction ? "white" : "#8C9BB0"}
                  borderRadius="12px"
                  fontSize="16px"
                  fontWeight={600}
                  cursor={selectedAction ? "pointer" : "not-allowed"}
                  disabled={!selectedAction}
                  onClick={() => setIsConfirming(true)}
                >
                  {(() => {
                    if (!selectedAction) return "Submit";
                    if (isFeature) {
                      if (selectedAction === "approve") return "Accept";
                      if (selectedAction === "reject") return "Reject";
                      if (selectedAction === "defer") return "Defer";
                    }
                    const isClosedStatus = item.status === "Closed";
                    if (selectedAction === "approve") return isClosedStatus ? "Approve" : "Assign";
                    if (selectedAction === "reject") return "Reject";
                    if (selectedAction === "resolve") return "Resolve";
                    if (selectedAction === "reopen") return "Reopen";
                    return "Submit";
                  })()}
                </Meta4ERPButton>
              </Box>
            );
          })()}
        </Box>
      </Box>
    </Portal>
  );
};

const getPriorityStyle = (priority: IssuePriority) => {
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

const IssueDetailsView = ({ 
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
  isRaised
}: { 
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
}) => {
  const isReadOnlyView = isStaff && (isRaised || isFeature);
  const priorityStyle = getPriorityStyle(item.priority);
  const actionSectionRef = useRef<HTMLDivElement>(null);

  const actionOptions = isFeature ? [
    { value: "approve", label: "Accept Request" },
    { value: "reject", label: "Reject Request" },
    { value: "defer", label: "Defer Request" },
  ] : item.status === "Closed" ? [
    { value: "approve", label: "Approve Project as Closed" },
    { value: "reject", label: "Reject Project" },
    { value: "reopen", label: "Reopen Issue" },
  ] : [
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
          {isFeatureRequest ? "Use Case" : "Category"} : <Text as="span" color="#3C5470" fontWeight={500}>{item.category || item.useCaseImpact}</Text>
        </Text>
        <Box w="1px" h="20px" bg="#D1D5DC" />
        <Text>
          Status: <Text as="span" color="#3C5470" fontWeight={500}>{item.status}</Text>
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
          {isFeatureRequest ? "Feature Description" : "Issue Description"} 
          <Text as="span" fontWeight={700} ml={2}>({item.type || "Operational"})</Text>
        </Text>
        <Text color="#5E7490" fontSize="16px" lineHeight="23.2px">
          Lorem ipsum dolor sit amet consectetur. Convallis eu proin lacus imperdiet eu posuere nunc. Molestie metus a leo quam.
        </Text>
      </Box>

      {/* Workstation */}
      {!isFeatureRequest && (
        <Box my={4}>
          <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">Workstation</Text>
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
          <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">Action</Text>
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

          {selectedAction && !isFeature && (
            <VStack align="stretch" gap={6} ref={actionSectionRef}>
              {selectedAction === "approve" && (
                <Box>
                  <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">Assign a Resolver</Text>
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
                <Text fontWeight={600} color="#102A3C" mb={3} fontSize="16px">Comments</Text>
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

const ActivityLogView = () => {
  const activities = [
    { type: "raised", user: "Larry", action: "raised an issue.", time: "10:40am", date: "Today" },
    { type: "status", action: "Status updated to", value: "Submitted.", time: "10:40am" },
    { type: "assigned", user: "Ahmed", by: "Marve", action: "Issue assigned to", time: "10:40am" },
    { type: "status", action: "Status updated to", value: "Assigned", time: "10:40am" },
    { type: "comment", user: "Ahmed", action: "added a comment", time: "10:40am", comment: "Investigating root cause" },
    { type: "status", action: "Status updated to", value: "In Progress", time: "10:40am" },
    { type: "comment", user: "Ahmed", action: "added a comment", time: "10:40am", date: "Yesterday", comment: "I need your help to fix this issue, it's urgent" },
  ];

  return (
    <Box>
      <Text fontWeight={600} color="#102A3C" mb={6} fontSize="18px">Activity Log</Text>
      <VStack align="stretch" gap={0} position="relative">
        {/* Timeline Line */}
        <Box
          position="absolute"
          left="20px"
          top="10px"
          bottom="10px"
          w="2px"
          bg="#D2D9E4"
          zIndex={0}
        />

        {activities.map((act, idx) => (
          <VStack key={idx} align="stretch" gap={4} mb={6} position="relative" zIndex={1}>
            {act.date && (
              <Flex align="center" gap={4} mb={2}>
                <Box
                  bg="#F3F5F8"
                  p={2}
                  borderRadius="8px"
                  border="1px solid #D1D5DC"
                >
                  <Image src={calendarIcon} boxSize="18px" />
                </Box>
                <Badge
                  px={6}
                  py={2}
                  borderRadius="22px"
                  bg="white"
                  border="1px solid #EEF2F7"
                  color="#102A3C"
                  textTransform="none"
                  fontSize="14px"
                  fontWeight={500}
                >
                  {act.date}
                </Badge>
              </Flex>
            )}

            <Flex align="start" gap={6}>
              <ActivityIcon type={act.type} />
              <Flex flex={1} justifyContent="space-between" pt={1}>
                <Box flex={1}>
                  {act.type === "raised" && (
                    <Text color="#102A3C" fontSize="16px">
                      <Text as="span" fontWeight={500}>{act.user}</Text> {act.action}
                    </Text>
                  )}
                  {act.type === "status" && (
                    <Text color="#5E7490" fontSize="16px">
                      {act.action} <Text as="span" fontWeight={500} color="#102A3C">{act.value}</Text>
                    </Text>
                  )}
                  {act.type === "assigned" && (
                    <Text color="#5E7490" fontSize="16px">
                      {act.action} <Text as="span" fontWeight={500} color="#102A3C">{act.user}</Text> by <Text as="span" fontWeight={500} color="#102A3C">{act.by}</Text>
                    </Text>
                  )}
                  {act.type === "comment" && (
                    <VStack align="stretch" gap={3}>
                      <Text color="#102A3C" fontSize="16px">
                        <Text as="span" fontWeight={500}>{act.user}</Text> <Text as="span" color="#5E7490">{act.action}</Text>
                      </Text>
                      {act.comment && (
                        <Box bg="#F3F5F8" p={4} borderRadius="8px" borderLeft="2px solid #1A56C4" w="100%">
                          <Text fontStyle="italic" color="#102A3C">"{act.comment}"</Text>
                        </Box>
                      )}
                    </VStack>
                  )}
                </Box>
                <Text color="#102A3C" fontSize="14px">{act.time}</Text>
              </Flex>
            </Flex>
          </VStack>
        ))}
      </VStack>
    </Box>
  );
};

const ActivityIcon = ({ type }: { type: string }) => {
  const getIconProps = () => {
    switch (type) {
      case "raised":
        return { icon: laptopYellowIcon, bg: "#FFF9EB", color: "#E4A614" };
      case "status":
        return { icon: laptopBlueIcon, bg: "#EEF5FF", color: "#1A56C4" };
      case "assigned":
        return { icon: assignmentsIcon, bg: "#EEF5FF", color: "#1A56C4" };
      case "comment":
        return { icon: commentIcon, bg: "#F8EEFF", color: "#9B1AC4" };
      default:
        return { icon: laptopBlueIcon, bg: "#F3F5F8", color: "#7890A2" };
    }
  };

  const props = getIconProps();

  return (
    <Box
      bg={props.bg}
      p={2.5}
      borderRadius="full"
      display="flex"
      alignItems="center"
      justifyContent="center"
      boxShadow="0 0 0 4px white"
    >
      <Image src={props.icon} boxSize="18px" />
    </Box>
  );
};
