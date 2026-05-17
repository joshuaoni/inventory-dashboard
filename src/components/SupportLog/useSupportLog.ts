import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { usePortalMenu } from "../SupportDesk/usePortalMenu";
import type { SupportRequestType } from "../SupportDesk/SupportRequestModal";

export function useSupportLog() {
  const { currentUserProfile } = useAuthStore();
  const isStaff = currentUserProfile?.role === "STAFF";

  const title = isStaff ? "Issue Log" : "Admin Review";
  const tabs = isStaff
    ? ["Raised Issues", "Feature Request", "Assigned Issues"]
    : ["Reported Issues", "Feature Request", "Assigned Issues", "Closed Issues"];

  const [activeTab, setActiveTab] = useState(isStaff ? "Raised Issues" : "Reported Issues");
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [supportModalType, setSupportModalType] = useState<SupportRequestType>("issue");

  const { menuOpen, menuPos, triggerRef, menuRef, toggleMenu } = usePortalMenu({
    leftOffset: -65,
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

  const closeSupportModal = () => setSupportModalOpen(false);

  return {
    isStaff,
    title,
    tabs,
    activeTab,
    setActiveTab,
    supportModalOpen,
    supportModalType,
    closeSupportModal,
    handleAction,
    // portal menu
    menuOpen,
    menuPos,
    triggerRef,
    menuRef,
    toggleMenu,
  };
}
