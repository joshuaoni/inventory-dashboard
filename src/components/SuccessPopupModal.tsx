import { Box } from "@chakra-ui/react";
import { Meta4ERPSuccessPopup } from "./ui/Meta4ERPSuccessPopup";
import { useProjectStore } from "../store";
import { usePersonnelStore } from "../store/personnelStore";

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
  const description = isProjectSuccessOpen
    ? projectDescription
    : personnelDescription;
  const onClose = isProjectSuccessOpen
    ? closeProjectSuccess
    : closePersonnelSuccess;

  if (!isOpen) return null;

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0, 0, 0, 0.5)"
      zIndex={1000}
      display="flex"
      justifyContent="center"
      alignItems="center"
      p={4}
      overflowY="auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}>
      <Box
        bg="white"
        color="#111723"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="100%"
        maxW={{ base: "calc(100vw - 32px)", sm: "400px" }}
        maxH="90vh"
        overflowY="auto"
        p={6}
        my="auto"
        onClick={(e) => e.stopPropagation()}>
        <Meta4ERPSuccessPopup
          title={title}
          description={description || undefined}
          onClose={onClose}
        />
      </Box>
    </Box>
  );
};
