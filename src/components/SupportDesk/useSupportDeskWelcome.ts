import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../../store/authStore";
import { fetchSupportRequests } from "../../api/support";
import { usePortalMenu } from "./usePortalMenu";
import type { SupportRequestType } from "./SupportRequestModal";

export function useSupportDeskWelcome() {
  const { currentUserProfile, token } = useAuthStore();
  const isStaff = currentUserProfile?.role === "STAFF";

  const countParams = {
    ...(isStaff && currentUserProfile?.id
      ? { reporterId: currentUserProfile.id }
      : {}),
    limit: 1,
  };

  const { data, isLoading } = useQuery({
    queryKey: ["supportRequestsCount", countParams, token],
    queryFn: () => fetchSupportRequests(countParams, token ?? undefined),
    enabled: !!token,
  });

  const showWelcome = !isLoading && (data?.total ?? 0) === 0;

  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportModalType, setSupportModalType] = useState<SupportRequestType>("issue");

  const { menuOpen, menuPos, triggerRef, menuRef, toggleMenu } = usePortalMenu({
    leftOffset: 0,
  });

  const handleAction = (label: string) => {
    if (label === "Report an issue") {
      setSupportModalType("issue");
      setSupportModalOpen(true);
    } else if (label === "Suggest a feature") {
      setSupportModalType("feature");
      setSupportModalOpen(true);
    }
  };

  return {
    showWelcome,
    isLoading,
    supportModalOpen,
    supportModalType,
    setSupportModalOpen,
    handleAction,
    menuOpen,
    menuPos,
    triggerRef,
    menuRef,
    toggleMenu,
  };
}
