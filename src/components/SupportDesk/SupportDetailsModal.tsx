import { Box, Flex, Image, Portal } from "@chakra-ui/react";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { SupportSelect } from "./SupportSelect";
import { IssueDetailsView } from "./IssueDetailsView";
import { ActivityLogView } from "./ActivityLogView";
import { useSupportDetailsModal } from "./useSupportDetailsModal";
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
  const {
    view, setView, viewOptions,
    files, setFiles,
    isConfirming, setIsConfirming,
    isSubmitted, isSubmitting,
    selectedAction, setSelectedAction,
    selectedResolver, setSelectedResolver,
    comment, setComment,
    resolverOptions,
    handleClose, handleConfirm,
    statusTitle, statusDescription,
    confirmTitle, confirmDescription, confirmLabel,
    submitLabel,
    isMobile
  } = useSupportDetailsModal({
    isOpen, onClose, item,
    isFeatureRequest, isClosed, isFeature, isStaff, isRaised, isAssigned,
    initialAction, onSuccess,
  });

  if (!isOpen || !item) return null;

  const isReadOnlyView = isStaff && (isRaised || isFeature);
  const showMainModal = isMobile ? (!isConfirming && !isSubmitted) : true;

  return (
    <>
      {/* Main details modal */}
      {showMainModal && (
        <Portal>
          <Box
            position="fixed"
            top={0}
            left={0}
            right={0}
            bottom={0}
            bg="rgba(0, 0, 0, 0.4)"
            zIndex={10000}
            display="flex"
            justifyContent="center"
            alignItems={{ base: "flex-end", md: "center" }}
            p={{ base: 0, md: 4 }}
            onClick={handleClose}
          >
            <Box
              bg="white"
              borderRadius={{ base: "20px 20px 0 0", md: "24px" }}
              w="100%"
              maxW={{ base: "none", md: "590px" }}
              maxH={{ base: "92vh", md: "90vh" }}
              position="relative"
              display="flex"
              flexDirection="column"
              onClick={(e) => e.stopPropagation()}
              boxShadow="0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
            >
          {/* Header */}
          {!isConfirming && !isSubmitted && (
                <Box p={{ base: 6, md: 8 }} pb={{ base: 2, md: 4 }}>
                  <Flex justifyContent="space-between" alignItems="center">
                    <SupportSelect
                      options={viewOptions}
                      value={view}
                      onChange={(v) => setView(v as "details" | "activity")}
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
                p={{ base: 6, md: 8 }}
            pt={!isConfirming && !isSubmitted ? 0 : 8}
                css={{
                  "&::-webkit-scrollbar": { display: "none" },
                  scrollbarWidth: "none",
                  "-ms-overflow-style": "none",
                }}
              >
                {!isMobile && isSubmitted ? (
                  <Box py={4}>
                    <Meta4ERPStatusPopup
                      isOpen={isSubmitted}
                      variant="success"
                      title={statusTitle}
                      description={statusDescription}
                      onClose={handleClose}
                    />
                  </Box>
                ) : !isMobile && isConfirming ? (
                  <Meta4ERPConfirmationPopup
                    isOpen={isConfirming}
                    title={confirmTitle}
                    description={confirmDescription}
                    confirmLabel={confirmLabel}
                    onCancel={() => {
                      if (isSubmitting) return;
                      if (initialAction) handleClose();
                      else setIsConfirming(false);
                    }}
                    onConfirm={handleConfirm}
                    loading={isSubmitting}
                    loadingLabel="Please wait..."
                  />
                ) : (
                  view === "details" ? (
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
                  )
                )}
              </Box>

          {/* Fixed Footer */}
              {view === "details" && !isConfirming && !isSubmitted && !isReadOnlyView && (
                <Box p={{ base: 6, md: 8 }} pt={4} borderTop="1px solid #F3F5F8">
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
              )}
            </Box>
          </Box>
        </Portal>
      )}

      {/* ── Mobile bottom sheets ────────────────────────── */}
      {isMobile && (
        <>
          <Meta4ERPConfirmationPopup
            isOpen={isConfirming}
            title={confirmTitle}
            description={confirmDescription}
            confirmLabel={confirmLabel}
            onCancel={() => {
              if (isSubmitting) return;
              if (initialAction) handleClose();
              else setIsConfirming(false);
            }}
            onConfirm={handleConfirm}
            loading={isSubmitting}
            loadingLabel="Please wait..."
            zIndex={10100}
          />
          <Meta4ERPStatusPopup
            isOpen={isSubmitted}
            variant="success"
            title={statusTitle}
            description={statusDescription}
            onClose={handleClose}
            zIndex={10100}
          />
        </>
      )}
    </>
  );
};
