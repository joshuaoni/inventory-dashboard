import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../../store/authStore";
import { useProjectStore } from "../../store";
import { fetchAllUsers } from "../../api/personnel";
import {
  assignResolverToIssue,
  filesToAttachments,
  rejectIssue,
  resolveIssue,
  acknowledgeIssue,
  declineAssignment,
  markFeatureUnderReview,
  decideFeature,
  reopenIssue,
  decideClosure,
} from "../../api/support";
import type { IssueRecord } from "../SupportLog/types";
import { useMediaQuery } from "@chakra-ui/react";

type ViewType = "details" | "activity";

interface UseSupportDetailsModalOptions {
  isOpen: boolean;
  onClose: () => void;
  item: IssueRecord | null;
  isFeatureRequest: boolean;
  isClosed: boolean;
  isFeature: boolean;
  isStaff: boolean;
  isRaised: boolean;
  isAssigned: boolean;
  initialAction?: string;
  onSuccess?: () => void;
}

export function useSupportDetailsModal({
  isOpen,
  onClose,
  item,
  isFeatureRequest,
  isClosed,
  isFeature,
  isAssigned,
  initialAction,
  onSuccess,
}: UseSupportDetailsModalOptions) {
  const [view, setView] = useState<ViewType>("details");
  const [files, setFiles] = useState<File[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [selectedAction, setSelectedAction] = useState("");
  const [selectedResolver, setSelectedResolver] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const token = useAuthStore((s) => s.token);
  const openErrorPopup = useProjectStore((s) => s.openErrorPopup);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  // Fetch resolver list
  const { data: usersData } = useQuery({
    queryKey: ["personnel-list", token],
    queryFn: () => fetchAllUsers(token ?? undefined),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: !!token && isOpen,
  });

  const resolverOptions = useMemo(() => {
    if (!usersData?.data) return [];
    return usersData.data
      .filter(
        (u) =>
          (u.role === "STAFF" || u.role === "MANAGER" || u.role === "ADMIN") &&
          u.isActive !== false,
      )
      .map((u) => ({ value: u.id || u._id, label: `${u.firstName} ${u.lastName}` }));
  }, [usersData]);

  // Reset when opened from a menu action
  useEffect(() => {
    if (!isOpen) return;
    if (initialAction) {
      setSelectedAction(initialAction);
      const directConfirmActions = [
        "approve", "reject", "resolve", "under_review", "implemented",
        "defer", "reopen", "accept", "approve_closure", "reject_closure",
      ];
      if (directConfirmActions.includes(initialAction)) setIsConfirming(true);
    }
  }, [isOpen, initialAction]);

  const handleClose = () => {
    setIsConfirming(false);
    setIsSubmitted(false);
    setSelectedAction("");
    setSelectedResolver("");
    setComment("");
    setView("details");
    setFiles([]);
    if (isSubmitted && onSuccess) onSuccess();
    onClose();
  };

  // API call orchestration
  const handleConfirm = async () => {
    if (isSubmitting || !item) return;
    setIsSubmitting(true);
    try {
      const attachments = files.length > 0 ? await filesToAttachments(files) : [];
      const isClosedCtx = isClosed || item.status === "Closed" || item.status === "Rejected";

      if (selectedAction === "approve" && !isClosedCtx && !isFeature && !isAssigned) {
        await assignResolverToIssue(item.id, { resolverId: selectedResolver, comment, attachments }, token ?? undefined);
      } else if (selectedAction === "reject" && !isClosedCtx && !isFeature && !isAssigned) {
        await rejectIssue(item.id, { comment, attachments }, token ?? undefined);
      } else if (selectedAction === "resolve" && !isClosedCtx && !isFeature) {
        await resolveIssue(item.id, { summary: comment, attachments }, token ?? undefined);
      } else if (selectedAction === "accept" && isAssigned) {
        await acknowledgeIssue(item.id, { actionSteps: comment }, token ?? undefined);
      } else if (selectedAction === "reject" && isAssigned) {
        await declineAssignment(item.id, { reason: comment }, token ?? undefined);
      } else if (selectedAction === "under_review" && isFeature) {
        await markFeatureUnderReview(item.id, { attachments }, token ?? undefined);
      } else if (["approve", "reject", "defer", "implemented"].includes(selectedAction) && isFeature) {
        const decisionMap: Record<string, string> = {
          approve: "APPROVED", reject: "REJECTED", defer: "PLANNED", implemented: "IMPLEMENTED",
        };
        await decideFeature(item.id, { decision: decisionMap[selectedAction], comment, attachments }, token ?? undefined);
      } else if (selectedAction === "reopen" && !isFeature) {
        await reopenIssue(item.id, token ?? undefined);
      } else if (selectedAction === "approve_closure" || selectedAction === "reject_closure") {
        await decideClosure(item.id, {
          decision: selectedAction === "approve_closure" ? "APPROVE" : "REJECT",
          comment,
        }, token ?? undefined);
      }
      setIsConfirming(false);
      setIsSubmitted(true);
    } catch (err) {
      handleClose();
      openErrorPopup(
        "Action Failed",
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Derived label sets 
  const isClosedCtx = isClosed || item?.status === "Closed" || item?.status === "Rejected";
  const isApprove = selectedAction === "approve";
  const isReject = selectedAction === "reject";
  const isAccept = selectedAction === "accept";
  const isUnderReview = selectedAction === "under_review";
  const isImplemented = selectedAction === "implemented";
  const isDefer = selectedAction === "defer";
  const isReopen = selectedAction === "reopen";
  const isResolve = selectedAction === "resolve";
  const isApproveClosure = selectedAction === "approve_closure";
  const isRejectClosure = selectedAction === "reject_closure";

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
    if (isApproveClosure) return "Closure Approved";
    if (isRejectClosure) return "Closure Rejected";
    if (isApprove) return "Issue Assigned";
    if (isReject) return "Issue Rejected";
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
    if (isApproveClosure) return "The issue has been permanently closed.";
    if (isRejectClosure) return "The issue has been moved back to In Progress.";
    if (isApprove) return "The issue has been successfully assigned.";
    if (isReject) return "The issue has been rejected and closed.";
    return "The issue has been marked as resolved.";
  })();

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
    if (isApproveClosure) return "Approve Closure?";
    if (isRejectClosure) return "Reject Closure?";
    if (isApprove) return "Assign Issue";
    if (isReject) return "Reject Issue?";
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
    if (isApproveClosure) return "This will permanently close the issue.";
    if (isRejectClosure) return "This will move the issue back to active status.";
    if (isApprove) return "It will be reassigned to another resolver.";
    if (isReject) return "It will be closed permanently";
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
    if (isApproveClosure) return "Approve";
    if (isRejectClosure) return "Reject";
    if (isApprove) return "Assign";
    if (isReject) return "Reject";
    return "Resolve";
  })();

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
    if (isApprove) return item?.status === "Closed" ? "Approve" : "Assign";
    if (isReject) return "Reject";
    if (isResolve) return "Resolve";
    if (isReopen) return "Reopen";
    return "Submit";
  })();

  const viewOptions = useMemo(
    () => [
      { value: "details", label: isFeatureRequest ? "Feature Details" : "Issue Details" },
      { value: "activity", label: "Activity Log" },
    ],
    [isFeatureRequest],
  );

  return {
    // view toggle
    view,
    setView,
    viewOptions,
    // file state
    files,
    setFiles,
    // flow state
    isConfirming,
    setIsConfirming,
    isSubmitted,
    isSubmitting,
    isMobile,
    // action state
    selectedAction,
    setSelectedAction,
    selectedResolver,
    setSelectedResolver,
    comment,
    setComment,
    // resolver options
    resolverOptions,
    // handlers
    handleClose,
    handleConfirm,
    // labels
    statusTitle,
    statusDescription,
    confirmTitle,
    confirmDescription,
    confirmLabel,
    submitLabel,
  };
}
