import { Box, Flex, Text, Textarea, Image, Portal } from "@chakra-ui/react";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { SupportSelect } from "./SupportSelect";
import { SupportFileSelector } from "./SupportFileSelector";
import { Meta4ERPStatusPopup } from "../ui/Meta4ERPStatusPopup";
import { useSupportRequestModal } from "./useSupportRequestModal";
import xCloseIcon from "../../assets/icons/x-close.svg";

export type SupportRequestType = "issue" | "feature";

interface SupportRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: SupportRequestType;
}

const ISSUE_GROUP_OPTIONS = [
  { value: "OPERATIONAL", label: "Operational Issue" },
  { value: "ERP", label: "ERP Issue" },
];

const IMPACT_OPTIONS = [
  { value: "process_improvement", label: "Process Improvement" },
  { value: "automation", label: "Automation" },
  { value: "reporting_analytics", label: "Reporting / Analytics" },
  { value: "ui_ux_enhancement", label: "UI / UX Enhancement" },
  { value: "integration_request", label: "Integration Request" },
  { value: "performance_improvement", label: "Performance Improvement" },
  { value: "new_feature", label: "New Feature" },
  { value: "other", label: "Other" },
];

const PRIORITY_OPTIONS = [
  { value: "CRITICAL", label: "Critical" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
];

const Label = ({ children }: { children: React.ReactNode }) => (
  <Text fontSize="14px" fontWeight={600} color="#111723" mb={2}>
    {children}
  </Text>
);

export const SupportRequestModal = ({
  isOpen,
  onClose,
  type,
}: SupportRequestModalProps) => {
  const {
    title, setTitle,
    issueGroup, handleIssueGroupChange,
    operationalIssueTypeId, setOperationalIssueTypeId,
    description, setDescription,
    priority, setPriority,
    affectedWorkstations, setAffectedWorkstations,
    impact, setImpact,
    files, setFiles,
    categoryOptions,
    workstationOptions,
    isLoadingIssueTypes,
    isLoadingWorkstations,
    isFormValid,
    isSubmitted,
    isSubmitting,
    submitError,
    handleSubmit,
  } = useSupportRequestModal({ isOpen, type, onClose });

  if (!isOpen) return null;

  const content = {
    issue: {
      title: "Report an Issue",
      subtitle: "Log a blocker affecting your work or an issue using the ERP.",
      titleLabel: "Issue Title",
      button: isSubmitting ? "Submitting…" : "Submit Report",
      successTitle: "Report Submitted",
      successDesc: "Admin has been notified about this issue.",
    },
    feature: {
      title: "Request a Feature",
      subtitle: "Tell us how we can improve the ERP for your team.",
      titleLabel: "Feature Name",
      button: isSubmitting ? "Submitting…" : "Submit",
      successTitle: "Request Submitted",
      successDesc: "We will review your request as soon as possible.",
    },
  }[type];

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.4)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={{ base: isSubmitted ? 4 : 0, md: 4 }}
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius={{ base: isSubmitted ? "24px" : 0, md: "24px" }}
          maxW={{ base: "none", md: "520px" }}
          w="100%"
          maxH={{ base: "100vh", md: "90vh" }}
          h={{ base: isSubmitted ? "auto" : "100vh", md: "auto" }}
          position="relative"
          onClick={(e) => e.stopPropagation()}
          boxShadow="0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
          display="flex"
          flexDirection="column"
        >
          {isSubmitted ? (
            <Box p={{ base: 6, md: 8 }} flex="1" display="flex" alignItems="center" justifyContent="center">
              <Meta4ERPStatusPopup
                variant="success"
                title={content.successTitle}
                description={content.successDesc}
                onClose={onClose}
              />
            </Box>
          ) : (
            <>
              {/* Fixed Header */}
              <Box p={{ base: 6, md: 8 }} pt={{base: 16, md: 8}} pb={{ md: 2 }} position="relative">
                <Box pr={10}>
                  <Text fontSize="24px" fontWeight={700} color="#111723" mb={1}>
                    {content.title}
                  </Text>
                  <Text fontSize="16px" color="#7890A2">
                    {content.subtitle}
                  </Text>
                </Box>

                {/* Close Button in Header */}
                <Box
                  position="absolute"
                  top={{ base: 4, md: 6 }}
                  right={{ base: 4, md: 6 }}
                  cursor="pointer"
                  onClick={onClose}
                  zIndex={10010}
                  _hover={{ opacity: 0.8 }}
                  transition="opacity 0.2s"
                >
                  <Image src={xCloseIcon} alt="Close" w="32px" h="32px" />
                </Box>
              </Box>

              {/* Scrollable Content Area */}
              <Box
                flex="1"
                overflowY="auto"
                p={{ base: 6, md: 8 }}
                pt={0}
                css={{
                  "&::-webkit-scrollbar": {
                    display: "none",
                  },
                  scrollbarWidth: "none",
                  "-ms-overflow-style": "none",
                }}
              >
                {/* Form Fields */}
                <Flex direction="column" gap={8}>
                  <Box>
                    <Label>{content.titleLabel}</Label>
                    <Meta4ERPInputField
                      placeholder="Enter Title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      h="48px"
                      bg="#F3F5F8"
                      borderColor="#B5C0CF"
                      _focus={{ borderColor: "#111723" }}
                    />
                  </Box>

                  {type === "issue" && (
                    <>
                      <Box>
                        <SupportSelect
                          label="Issue Type"
                          placeholder="Select Issue Type"
                          options={ISSUE_GROUP_OPTIONS}
                          value={issueGroup}
                          onChange={(v) => handleIssueGroupChange(v as string)}
                          zIndex={10005}
                        />
                      </Box>

                      <Box>
                        <SupportSelect
                          label="Select Category"
                          placeholder={
                            !issueGroup
                              ? 'Select an Issue Type first'
                              : isLoadingIssueTypes
                              ? 'Loading categories…'
                              : 'Select Category'
                          }
                          options={categoryOptions}
                          value={operationalIssueTypeId}
                          onChange={(v) => setOperationalIssueTypeId(v as string)}
                          loading={isLoadingIssueTypes}
                          zIndex={10005}
                        />
                      </Box>
                    </>
                  )}

                  <Box>
                    <Label>Description</Label>
                    <Textarea
                      placeholder={
                        type === "feature"
                          ? "Briefly describe what this feature should do and look like..."
                          : "Tell us more about this issue..."
                      }
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      bg="#F3F5F8"
                      border="1px solid #B5C0CF"
                      borderRadius="8px"
                      minH="140px"
                      p={4}
                      color="#111723"
                      fontSize="14px"
                      _placeholder={{ color: "#7890A2" }}
                      _focus={{
                        borderColor: "#111723",
                        boxShadow: "none",
                        bg: "white",
                      }}
                      transition="all 0.2s"
                      resize="none"
                    />
                  </Box>

                  {type === "feature" && (
                    <Box>
                      <SupportSelect
                        label="Use case/ Impact"
                        placeholder="Select Type"
                        options={IMPACT_OPTIONS}
                        value={impact}
                        onChange={(v) => setImpact(v as string)}
                        zIndex={10005}
                      />
                    </Box>
                  )}

                  <Box>
                    <SupportSelect
                      label="Priority Level"
                      placeholder={
                        type === "feature"
                          ? "How important is this request?"
                          : "How important is this issue?"
                      }
                      options={PRIORITY_OPTIONS}
                      value={priority}
                      onChange={(v) => setPriority(v as string)}
                      zIndex={10005}
                    />
                  </Box>

                  {type === "issue" && (
                    <Box>
                      <SupportSelect
                        label="Affected Workstation"
                        placeholder="Select Workstations"
                        options={workstationOptions}
                        value={affectedWorkstations}
                        loading={isLoadingWorkstations}
                        multiple={true}
                        onChange={(v) => setAffectedWorkstations(v as string[])}
                        zIndex={10005}
                      />
                    </Box>
                  )}

                  {/* Attachments Section */}
                  <Box>
                    <Label>Add Attachments</Label>
                    <SupportFileSelector
                      files={files}
                      onFilesChange={setFiles}
                      onClear={() => setFiles([])}
                    />
                  </Box>

                  {/* Inline error */}
                  {submitError && (
                    <Text fontSize="14px" color="#E53E3E">
                      {submitError}
                    </Text>
                  )}
                </Flex>
              </Box>

              <Box p={{ base: 6, md: 8 }} pt={{md: 2}} borderTop="1px solid #F3F5F8">
                <Meta4ERPButton
                  width="100%"
                  height="52px"
                  bg={isFormValid && !isSubmitting ? '#102A3C' : '#EEF2F7'}
                  color={isFormValid && !isSubmitting ? 'white' : '#8C9BB0'}
                  borderRadius="12px"
                  fontSize="16px"
                  fontWeight={600}
                  cursor={isFormValid && !isSubmitting ? 'pointer' : 'not-allowed'}
                  disabled={!isFormValid || isSubmitting}
                  onClick={handleSubmit}
                >
                  {content.button}
                </Meta4ERPButton>
              </Box>
            </>
          )}
        </Box>
      </Box>
    </Portal>
  );
};
