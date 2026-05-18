import { useState, useMemo, useEffect } from "react";
import { Box, Flex, Image, Portal } from "@chakra-ui/react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../../store/authStore";
import { fetchAllUsers } from "../../api/personnel";
import { assignResolverToIssue, filesToAttachments, rejectIssue, resolveIssue, acknowledgeIssue, declineAssignment, markFeatureUnderReview, decideFeature, reopenIssue, decideClosure } from "../../api/support";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { SupportSelect } from "./SupportSelect";
import { IssueDetailsView } from "./IssueDetailsView";
import { ActivityLogView } from "./ActivityLogView";
import type { IssueRecord } from "../SupportLog/types";
import xCloseIcon from "../../assets/icons/x-close.svg";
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
  isAssigned?: boolean;
  initialAction?: string;
  onSuccess?: () => void;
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
  isAssigned = false,
  initialAction,
  onSuccess,
}: SupportDetailsModalProps) => {
  const [view, setView] = useState<ViewType>("details");
  const [files, setFiles] = useState<File[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [selectedAction, setSelectedAction] = useState<string>("");
  const [selectedResolver, setSelectedResolver] = useState<string>("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const token = useAuthStore((s) => s.token);

  const { data: usersData } = useQuery({
    queryKey: ["personnel-list", token],
    queryFn: () => fetchAllUsers(token ?? undefined),
    enabled: !!token && isOpen,
  });

  const resolverOptions = useMemo(() => {
    if (!usersData?.data) return [];
    return usersData.data
      .filter(
        (u) => (u.role === "STAFF" || u.role === "MANAGER" || u.role === "ADMIN") && u.isActive !== false
      )
      .map((u) => ({
        value: u.id || u._id,
        label: `${u.firstName} ${u.lastName}`,
      }));
  }, [usersData]);

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (selectedAction === "approve" && !isClosedCtx && !isFeature && !isAssigned && item) {
        const attachments = files.length > 0 ? await filesToAttachments(files) : [];
        await assignResolverToIssue(
          item.id,
          {
            resolverId: selectedResolver,
            comment,
            attachments,
          },
          token ?? undefined
        );
      } else if (selectedAction === "reject" && !isClosedCtx && !isFeature && !isAssigned && item) {
        const attachments = files.length > 0 ? await filesToAttachments(files) : [];
        await rejectIssue(
          item.id,
          {
            comment,
            attachments,
          },
          token ?? undefined
        );
      } else if (selectedAction === "resolve" && !isClosedCtx && !isFeature && item) {
        const attachments = files.length > 0 ? await filesToAttachments(files) : [];
        await resolveIssue(
          item.id,
          {
            summary: comment,
            attachments,
          },
          token ?? undefined
        );
      } else if (selectedAction === "accept" && isAssigned && item) {
        await acknowledgeIssue(
          item.id,
          {
            actionSteps: comment,
          },
          token ?? undefined
        );
      } else if (selectedAction === "reject" && isAssigned && item) {
        await declineAssignment(
          item.id,
          {
            reason: comment,
          },
          token ?? undefined
        );
      } else if (selectedAction === "under_review" && isFeature && item) {
        const attachments = files.length > 0 ? await filesToAttachments(files) : [];
        await markFeatureUnderReview(
          item.id,
          {
            attachments,
          },
          token ?? undefined
        );
      } else if (["approve", "reject", "defer", "implemented"].includes(selectedAction) && isFeature && item) {
        const attachments = files.length > 0 ? await filesToAttachments(files) : [];
        let decision = "APPROVED";
        if (selectedAction === "reject") decision = "REJECTED";
        if (selectedAction === "defer") decision = "PLANNED";
        if (selectedAction === "implemented") decision = "IMPLEMENTED";

        await decideFeature(
          item.id,
          {
            decision,
            comment,
            attachments,
          },
          token ?? undefined
        );
      } else if (selectedAction === "reopen" && !isFeature && item) {
        await reopenIssue(
          item.id,
          token ?? undefined
        );
      } else if ((selectedAction === "approve_closure" || selectedAction === "reject_closure") && !isFeature && item) {
        const decision = selectedAction === "approve_closure" ? "APPROVE" : "REJECT";
        await decideClosure(
          item.id,
          {
            decision,
            comment,
          },
          token ?? undefined
        );
      }
      setIsSubmitted(true);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsConfirming(false);
    setIsSubmitted(false);
    setSelectedAction("");
    setSelectedResolver("");
    setComment("");
    setView("details");
    setFiles([]);
    if (isSubmitted && onSuccess) {
      onSuccess();
    }
    onClose();
  };

  const viewOptions = useMemo(
    () => [
      { value: "details", label: isFeatureRequest ? "Feature Details" : "Issue Details" },
      { value: "activity", label: "Activity Log" },
    ],
    [isFeatureRequest]
  );

  useEffect(() => {
    if (isOpen && initialAction) {
      setSelectedAction(initialAction);
      const directConfirmActions = [
        "approve",
        "reject",
        "resolve",
        "under_review",
        "implemented",
        "defer",
        "reopen",
        "accept",
        "approve_closure",
        "reject_closure",
      ];
      if (directConfirmActions.includes(initialAction)) {
        setIsConfirming(true);
      }
    }
  }, [isOpen, initialAction]);

  if (!isOpen || !item) return null;

  const isClosedCtx = isClosed || item.status === "Closed" || item.status === "Rejected";
  const isApprove = selectedAction === "approve";
  const isReject = selectedAction === "reject";
  const isAccept = selectedAction === "accept";
  const isUnderReview = selectedAction === "under_review";
  const isImplemented = selectedAction === "implemented";
  const isDefer = selectedAction === "defer";
  const isReopen = selectedAction === "reopen";
  const isResolve = selectedAction === "resolve";

  // Status popup labels
  const statusTitle = (() => {
    if (isAssigned) {
      if (isAccept) return "Issue Accepted";
      if (isReject) return "Issue Rejected";
      if (isResolve) return "Issue Resolved";
    }
    if (isApprove && isClosedCtx) return "Project Closed";
    if (isReject && isClosedCtx) return "Closure Rejected";
    if (isApprove && isFeature) return "Request Accepted";
    if (isReject && isFeature) return "Request Rejected";
    if (isDefer && isFeature) return "Request Deferred";
    if (isReopen) return "Issue Reopened";
    if (isUnderReview) return "In Review";
    if (isImplemented) return "Marked as Implemented";
    if (isApprove) return "Issue Assigned";
    if (isReject) return "Issue Rejected";
    if (selectedAction === "approve_closure") return "Closure Approved";
    if (selectedAction === "reject_closure") return "Closure Rejected";
    return "Issue Resolved";
  })();

  const statusDescription = (() => {
    if (isAssigned) {
      if (isAccept) return "You have confirmed ownership of this issue";
      if (isReject) return "The issue has been permanently closed";
      if (isResolve) return "The issue has been permanently closed";
    }
    if (isClosedCtx && (isApprove || isReject)) return "The issue is now assigned to your workflow.";
    if (isApprove && isFeature) return "The development team will work on it";
    if (isReject && isFeature) return "The issue has been successfully rejected";
    if (isDefer && isFeature) return "It will be considered in the future";
    if (isReopen) return "The issue is active again";
    if (isUnderReview) return "The development team will be notified";
    if (isImplemented) return "The issue is now assigned to your workflow";
    if (isApprove) return "The issue has been successfully assigned.";
    if (isReject) return "The issue has been rejected and closed.";
    if (selectedAction === "approve_closure") return "The issue has been permanently closed.";
    if (selectedAction === "reject_closure") return "The issue has been moved back to In Progress.";
    return "The issue has been marked as resolved.";
  })();

  // Confirmation popup labels
  const confirmTitle = (() => {
    if (isAssigned) {
      if (isAccept) return "Accept Issue?";
      if (isReject) return "Reject Issue?";
      if (isResolve) return "Resolve Issue?";
    }
    if (isApprove && isClosedCtx) return "Approve Project as Closed?";
    if (isReject && isClosedCtx) return "Reject Project Closure";
    if (isApprove && isFeature) return "Accept Request?";
    if (isReject && isFeature) return "Reject Request?";
    if (isDefer && isFeature) return "Defer Request?";
    if (isReopen) return "Reopen Issue?";
    if (isUnderReview) return "In Review?";
    if (isImplemented) return "Mark as Implemented?";
    if (isApprove) return "Assign Issue";
    if (isReject) return "Reject Issue?";
    if (selectedAction === "approve_closure") return "Approve Closure?";
    if (selectedAction === "reject_closure") return "Reject Closure?";
    return "Resolve Issue?";
  })();

  const confirmDescription = (() => {
    if (isAssigned) {
      if (isAccept) return "You accept ownership of this issue";
      if (isReject) return "This action cannot be undone";
      if (isResolve) return "You confirm this issue has been attended to";
    }
    if (isClosedCtx) return "Mark this project as design complete";
    if (isApprove && isFeature) return "This request will be approved for development";
    if (isReject && isFeature) return "This means this request will never be considered for development";
    if (isDefer && isFeature) return "This feature will be considered for development later";
    if (isReopen) return "This issue will be moved back to active status";
    if (isUnderReview) return "The request will be evaluated by the team";
    if (isImplemented) return "The issue will be closed permanently";
    if (isApprove) return "It will be reassigned to another resolver.";
    if (isReject) return "It will be closed permanently";
    if (selectedAction === "approve_closure") return "This will permanently close the issue.";
    if (selectedAction === "reject_closure") return "This will move the issue back to active status.";
    return "Issue status will be updated. It can be reopened later";
  })();

  const confirmLabel = (() => {
    if (isAssigned) {
      if (isAccept) return "Accept";
      if (isReject) return "Reject";
      if (isResolve) return "Close";
    }
    if (isApprove && isClosedCtx) return "Approve";
    if (isReject && isClosedCtx) return "Reject";
    if (isApprove && isFeature) return "Accept";
    if (isReject && isFeature) return "Reject";
    if (isDefer && isFeature) return "Defer";
    if (isReopen) return "Reopen";
    if (isUnderReview) return "Place in Review";
    if (isImplemented) return "Close";
    if (isApprove) return "Assign";
    if (isReject) return "Reject";
    if (selectedAction === "approve_closure") return "Approve";
    if (selectedAction === "reject_closure") return "Reject";
    return "Resolve";
  })();

  // Footer submit button label
  const submitLabel = (() => {
    if (!selectedAction) return "Submit";
    if (isAssigned) {
      if (isAccept) return "Accept";
      if (isReject) return "Reject";
      if (isResolve) return "Resolve";
    }
    if (isFeature) {
      if (isApprove) return "Accept";
      if (isReject) return "Reject";
      if (isDefer) return "Defer";
    }
    const isClosedStatus = item.status === "Closed";
    if (isApprove) return isClosedStatus ? "Approve" : "Assign";
    if (isReject) return "Reject";
    if (isResolve) return "Resolve";
    if (isReopen) return "Reopen";
    return "Submit";
  })();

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
            pt={!isConfirming && !isSubmitted ? 0 : 8}
            css={{
              "&::-webkit-scrollbar": { display: "none" },
              scrollbarWidth: "none",
              "-ms-overflow-style": "none",
            }}
          >
            {isSubmitted ? (
              <Box py={4}>
                <Meta4ERPStatusPopup
                  variant="success"
                  title={statusTitle}
                  description={statusDescription}
                  onClose={handleClose}
                />
              </Box>
            ) : isConfirming ? (
              <Meta4ERPConfirmationPopup
                title={confirmTitle}
                description={confirmDescription}
                confirmLabel={confirmLabel}
                onCancel={() => {
                  if (isSubmitting) return;
                  if (initialAction) {
                    handleClose();
                  } else {
                    setIsConfirming(false);
                  }
                }}
                onConfirm={handleConfirm}
                loading={isSubmitting}
                loadingLabel="Please wait..."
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
                isAssigned={isAssigned}
                resolverOptions={resolverOptions}
                comment={comment}
                onCommentChange={setComment}
              />
            ) : (
              <ActivityLogView requestId={item.id} />
            )}
          </Box>

          {/* Fixed Footer */}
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
                  {submitLabel}
                </Meta4ERPButton>
              </Box>
            );
          })()}
        </Box>
      </Box>
    </Portal>
  );
};
