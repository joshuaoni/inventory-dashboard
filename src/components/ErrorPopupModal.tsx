import { useProjectStore } from "../store";
import { PopupShell } from "./ui/PopupShell";
import { Meta4ERPStatusPopup } from "./ui/Meta4ERPStatusPopup";

export const ErrorPopupModal = () => {
  const { isErrorPopupOpen, errorPopupTitle, errorPopupDescription, closeErrorPopup } = useProjectStore();

  if (!isErrorPopupOpen) return null;

  return (
    <PopupShell onClose={closeErrorPopup}>
      <Meta4ERPStatusPopup
        variant="error"
        title={errorPopupTitle}
        description={errorPopupDescription || undefined}
        onClose={closeErrorPopup}
      />
    </PopupShell>
  );
};
