import { useProjectStore } from "../store";
import { usePersonnelStore } from "../store/personnelStore";
import { PopupShell } from "./ui/PopupShell";
import { Meta4ERPStatusPopup } from "./ui/Meta4ERPStatusPopup";

export const SuccessPopupModal = () => {
  const {
    isSuccessPopupOpen: isProjectSuccessOpen,
    successPopupTitle: projectTitle,
    successPopupDescription: projectDescription,
    closeSuccessPopup: closeProjectSuccess,
  } = useProjectStore();

  const {
    isSuccessPopupOpen: isPersonnelSuccessOpen,
    successPopupTitle: personnelTitle,
    successPopupDescription: personnelDescription,
    closeSuccessPopup: closePersonnelSuccess,
  } = usePersonnelStore();

  const isOpen = isProjectSuccessOpen || isPersonnelSuccessOpen;
  const title = isProjectSuccessOpen ? projectTitle : personnelTitle;
  const description = isProjectSuccessOpen ? projectDescription : personnelDescription;
  const onClose = isProjectSuccessOpen ? closeProjectSuccess : closePersonnelSuccess;

  if (!isOpen) return null;

  return (
    <PopupShell onClose={onClose}>
      <Meta4ERPStatusPopup
        variant="success"
        title={title}
        description={description || undefined}
        onClose={onClose}
      />
    </PopupShell>
  );
};
