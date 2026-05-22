import { useMediaQuery } from "@chakra-ui/react";
import { useProjectStore } from "../store";
import { PopupShell } from "./ui/PopupShell";
import { Meta4ERPStatusPopup } from "./ui/Meta4ERPStatusPopup";

export const ErrorPopupModal = () => {
  const { isErrorPopupOpen, errorPopupTitle, errorPopupDescription, closeErrorPopup } = useProjectStore();
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  if (!isErrorPopupOpen) return null;

  if (isMobile) {
    return (
      <Meta4ERPStatusPopup
        isOpen={true}
        variant="error"
        title={errorPopupTitle}
        description={errorPopupDescription || undefined}
        onClose={closeErrorPopup}
        zIndex={13000}
      />
    );
  }

  return (
    <PopupShell onClose={closeErrorPopup}>
      <Meta4ERPStatusPopup
        isOpen={true}
        variant="error"
        title={errorPopupTitle}
        description={errorPopupDescription || undefined}
        onClose={closeErrorPopup}
      />
    </PopupShell>
  );
};
