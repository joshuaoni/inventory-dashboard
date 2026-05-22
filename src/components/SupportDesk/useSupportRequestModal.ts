import { useState, useEffect, useMemo } from "react";
import { useWorkstationStore } from "../../store/workstationStore";
import { useAuthStore } from "../../store/authStore";
import { useProjectStore } from "../../store";
import { useQueryClient } from "@tanstack/react-query";
import {
  fetchIssueTypes,
  submitIssue,
  filesToAttachments,
  type IssuePriority,
  type IssueGroupType,
  type IssueTypeItem,
} from "../../api/support";
import type { SupportRequestType } from "./SupportRequestModal";

interface UseSupportRequestModalOptions {
  isOpen: boolean;
  type: SupportRequestType;
  onClose: () => void;
}

export function useSupportRequestModal({
  isOpen,
  type,
  onClose,
}: UseSupportRequestModalOptions) {
  const queryClient = useQueryClient();
  const openErrorPopup = useProjectStore((s) => s.openErrorPopup);
  const [title, setTitle] = useState("");
  const [issueGroup, setIssueGroup] = useState<IssueGroupType | "">("");
  const [operationalIssueTypeId, setOperationalIssueTypeId] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("");
  const [affectedWorkstations, setAffectedWorkstations] = useState<string[]>([]);
  const [impact, setImpact] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  const [operationalIssueTypes, setOperationalIssueTypes] = useState<IssueTypeItem[]>([]);
  const [erpIssueTypes, setErpIssueTypes] = useState<IssueTypeItem[]>([]);
  const [isLoadingIssueTypes, setIsLoadingIssueTypes] = useState(false);

  const { workstations, fetchWorkstations, isLoadingWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);

  // Fetch reference data when modal opens
  useEffect(() => {
    if (!isOpen || !token) return;
    if (workstations.length === 0) void fetchWorkstations(token);
    if (operationalIssueTypes.length === 0 && erpIssueTypes.length === 0) {
      setIsLoadingIssueTypes(true);
      fetchIssueTypes(token)
        .then((res) => {
          setOperationalIssueTypes(res.operationalIssueTypes);
          setErpIssueTypes(res.erpIssueTypes);
        })
        .catch(() => { /* non-fatal: category dropdown will be empty */ })
        .finally(() => setIsLoadingIssueTypes(false));
    }
  }, [isOpen, token]);

  // Reset form on open/type change
  useEffect(() => {
    if (!isOpen) return;
    setTitle("");
    setIssueGroup("");
    setOperationalIssueTypeId("");
    setDescription("");
    setPriority("");
    setAffectedWorkstations([]);
    setImpact("");
    setIsSubmitted(false);
    setIsSubmitting(false);
    setFiles([]);
  }, [isOpen, type]);

  const handleIssueGroupChange = (value: string) => {
    setIssueGroup(value as IssueGroupType);
    setOperationalIssueTypeId("");
  };

  const categoryOptions = useMemo(() => {
    const source: IssueTypeItem[] =
      issueGroup === "OPERATIONAL"
        ? operationalIssueTypes
        : issueGroup === "ERP"
        ? erpIssueTypes
        : [];
    return source.map((item) => ({ value: item.id, label: item.name }));
  }, [issueGroup, operationalIssueTypes, erpIssueTypes]);

  const workstationOptions = workstations.map((ws) => ({ value: ws.id, label: ws.name }));

  const isFormValid = (() => {
    if (!title || !description || !priority) return false;
    if (type === "issue") return !!issueGroup && !!operationalIssueTypeId && affectedWorkstations.length > 0;
    if (type === "feature") return !!impact;
    return true;
  })();

  const handleSubmit = async () => {
    if (!isFormValid || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const attachments = files.length > 0 ? await filesToAttachments(files) : [];
      if (type === "issue") {
        await submitIssue(
          {
            type: "ISSUE",
            title,
            description,
            priority: priority as IssuePriority,
            issueType: issueGroup as IssueGroupType,
            operationalIssueTypeId,
            affectedWorkstationIds: affectedWorkstations,
            ...(attachments.length > 0 && { attachments }),
          },
          token ?? undefined,
        );
      } else {
        await submitIssue(
          {
            type: "FEATURE",
            title,
            description,
            priority: priority as IssuePriority,
            useCaseImpact: impact,
            ...(attachments.length > 0 && { attachments }),
          },
          token ?? undefined,
        );
      }
      setIsSubmitted(true);
      void queryClient.invalidateQueries({ queryKey: ["supportRequests"] });
      void queryClient.invalidateQueries({ queryKey: ["supportRequestsCount"] });
    } catch (err) {
      onClose();
      openErrorPopup(
        "Submission Failed",
        err instanceof Error ? err.message : `Failed to submit ${type}. Please try again.`,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    // form fields
    title, setTitle,
    issueGroup, handleIssueGroupChange,
    operationalIssueTypeId, setOperationalIssueTypeId,
    description, setDescription,
    priority, setPriority,
    affectedWorkstations, setAffectedWorkstations,
    impact, setImpact,
    files, setFiles,
    // derived
    categoryOptions,
    workstationOptions,
    isLoadingIssueTypes,
    isLoadingWorkstations,
    isFormValid,
    // submit
    isSubmitted,
    isSubmitting,
    handleSubmit,
    onClose,
  };
}
