import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getTransferId,
  receiveTransfer,
  rejectTransfer,
  type TransferApiResponse,
} from "../../api/transfers";
import { approvePauseProject, markDesignProcessComplete, rejectPauseProject } from "../../api/projects";
import {
  updateDesignReviewStatus,
  assignDesignReviewToUser,
  getDesignReviewRowId,
  type DesignReviewApiResponse,
} from "../../api/designReviews";
import { projectKeys } from "../../queries/projects";

interface UseMutationsOptions {
  token: string | null;
  openSuccessPopup: (title: string, message: string) => void;
  openErrorPopup: (title: string, message: string) => void;
  refetch: () => void;
  refetchProjects: () => void;
  refetchDesignReviews: () => void;
  onTabChange?: (tab: import("./useTransferOrders").DesktopTab) => void;
}

export function useTransferOrdersMutations({
  token,
  openSuccessPopup,
  openErrorPopup,
  refetch,
  refetchProjects,
  refetchDesignReviews,
  onTabChange,
}: UseMutationsOptions) {
  const queryClient = useQueryClient();
  const [actingTransferId, setActingTransferId] = useState<string | null>(null);
  const [actingPauseProjectId, setActingPauseProjectId] = useState<string | null>(null);
  const [actingDesignReviewId, setActingDesignReviewId] = useState<string | null>(null);
  const [actingMarkDesignCompleteProjectId, setActingMarkDesignCompleteProjectId] =
    useState<string | null>(null);

  const invalidatePendingJobs = () =>
    void queryClient.invalidateQueries({ queryKey: projectKeys.pendingJobsRoot, exact: true });

  const approveMutation = useMutation({
    mutationFn: async (order: TransferApiResponse) => {
      if (!token) throw new Error("Not authenticated");
      return receiveTransfer(getTransferId(order), token);
    },
    onMutate: (order) => setActingTransferId(getTransferId(order)),
    onSuccess: () => {
      void refetch();
      invalidatePendingJobs();
      openSuccessPopup("Transfer approved", "The transfer order has been approved successfully.");
      onTabChange?.("Production Queue");
    },
    onError: (err: unknown) => {
      openErrorPopup(
        "Could not approve transfer",
        err instanceof Error ? err.message : "Request failed. Please try again.",
      );
    },
    onSettled: () => setActingTransferId(null),
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ order, reason }: { order: TransferApiResponse; reason?: string }) => {
      if (!token) throw new Error("Not authenticated");
      return rejectTransfer(getTransferId(order), token, reason);
    },
    onMutate: ({ order }) => setActingTransferId(getTransferId(order)),
    onSuccess: () => {
      void refetch();
      invalidatePendingJobs();
      openSuccessPopup("Transfer rejected", "The transfer order has been rejected.");
    },
    onError: (err: unknown) => {
      openErrorPopup(
        "Could not reject transfer",
        err instanceof Error ? err.message : "Request failed. Please try again.",
      );
    },
    onSettled: () => setActingTransferId(null),
  });

  const approvePauseMutation = useMutation({
    mutationFn: async (projectId: string) => {
      if (!token) throw new Error("Not authenticated");
      return approvePauseProject(projectId, token);
    },
    onMutate: (id) => setActingPauseProjectId(id),
    onSuccess: () => {
      void refetchProjects();
      openSuccessPopup("Pause request approved", "The project pause request has been approved.");
    },
    onError: (err: unknown) => {
      openErrorPopup(
        "Could not approve pause request",
        err instanceof Error ? err.message : "Request failed. Please try again.",
      );
    },
    onSettled: () => setActingPauseProjectId(null),
  });

  const rejectPauseMutation = useMutation({
    mutationFn: async ({ projectId, reason }: { projectId: string; reason?: string }) => {
      if (!token) throw new Error("Not authenticated");
      return rejectPauseProject(projectId, reason, token);
    },
    onMutate: ({ projectId }) => setActingPauseProjectId(projectId),
    onSuccess: () => {
      void refetchProjects();
      openSuccessPopup("Pause request rejected", "The project pause request has been rejected.");
    },
    onError: (err: unknown) => {
      openErrorPopup(
        "Could not reject pause request",
        err instanceof Error ? err.message : "Request failed. Please try again.",
      );
    },
    onSettled: () => setActingPauseProjectId(null),
  });

  const approveDesignMutation = useMutation({
    mutationFn: async ({
      review,
      toStationId,
      reassignToUserId,
    }: {
      review: DesignReviewApiResponse;
      toStationId?: string;
      reassignToUserId?: string;
    }) => {
      if (!token) throw new Error("Not authenticated");
      if (reassignToUserId) {
        await assignDesignReviewToUser(
          getDesignReviewRowId(review),
          reassignToUserId,
          token,
          toStationId,
        );
      }
      return updateDesignReviewStatus(
        getDesignReviewRowId(review),
        { status: "ACCEPTED", ...(toStationId && { toStationId }) },
        token,
      );
    },
    onMutate: ({ review }) => setActingDesignReviewId(getDesignReviewRowId(review)),
    onSuccess: () => {
      void refetchDesignReviews();
      invalidatePendingJobs();
      openSuccessPopup(
        "Design approved",
        "The design has been approved and a transfer has been created.",
      );
      onTabChange?.("Production Transfers");
    },
    onError: (err: unknown) => {
      openErrorPopup(
        "Could not approve design",
        err instanceof Error ? err.message : "Request failed. Please try again.",
      );
    },
    onSettled: () => setActingDesignReviewId(null),
  });

  const rejectDesignMutation = useMutation({
    mutationFn: async ({
      review,
      reason,
      reassignToUserId,
    }: {
      review: DesignReviewApiResponse;
      reason?: string;
      reassignToUserId?: string;
    }) => {
      if (!token) throw new Error("Not authenticated");
      if (reassignToUserId) {
        await assignDesignReviewToUser(getDesignReviewRowId(review), reassignToUserId, token);
      }
      return updateDesignReviewStatus(
        getDesignReviewRowId(review),
        { status: "REJECTED", reviewComment: reason },
        token,
      );
    },
    onMutate: ({ review }) => setActingDesignReviewId(getDesignReviewRowId(review)),
    onSuccess: () => {
      void refetchDesignReviews();
      openSuccessPopup("Design rejected", "The design review has been rejected.");
    },
    onError: (err: unknown) => {
      openErrorPopup(
        "Could not reject design",
        err instanceof Error ? err.message : "Request failed. Please try again.",
      );
    },
    onSettled: () => setActingDesignReviewId(null),
  });

  const markDesignCompleteMutation = useMutation({
    mutationFn: async ({ review }: { review: DesignReviewApiResponse }) => {
      if (!token) throw new Error("Not authenticated");
      const projectId =
        typeof review.project === "string"
          ? review.project
          : review.project?.id ?? review.project?._id;
      if (!projectId) throw new Error("Missing project id");
      return markDesignProcessComplete(projectId, token);
    },
    onMutate: ({ review }) => {
      const projectId =
        typeof review.project === "string"
          ? review.project
          : review.project?.id ?? review.project?._id;
      setActingMarkDesignCompleteProjectId(projectId ?? null);
    },
    onSuccess: () => {
      void refetchDesignReviews();
      invalidatePendingJobs();
      openSuccessPopup(
        "Design process complete",
        "The design phase has been marked complete for this project.",
      );
      onTabChange?.("Production Queue");
    },
    onError: (err: unknown) => {
      openErrorPopup(
        "Could not complete design process",
        err instanceof Error ? err.message : "Request failed.",
      );
    },
    onSettled: () => setActingMarkDesignCompleteProjectId(null),
  });

  return {
    actingTransferId,
    actingPauseProjectId,
    actingDesignReviewId,
    actingMarkDesignCompleteProjectId,
    approveMutation,
    rejectMutation,
    approvePauseMutation,
    rejectPauseMutation,
    approveDesignMutation,
    rejectDesignMutation,
    markDesignCompleteMutation,
  };
}
