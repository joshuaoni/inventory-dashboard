import { useState } from "react";
import { Box, Flex, Text, Portal } from "@chakra-ui/react";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import exportIcon from "../../assets/icons/export.svg";
import fileExportIcon from "../../assets/icons/file-export.svg";
import type { Project } from "../../store/projectStore";
import {
  downloadProjectsCsv,
  downloadProjectsPdf,
  downloadProjectsXlsx,
} from "../../utils/exportProjects";

interface ExportProjectsMenuProps {
  projects: Project[];
  filenameSlug: string;
  isMobile?: boolean;
}

type ExportFormat = "csv" | "xlsx" | "pdf";

const FORMATS: { id: ExportFormat; title: string; blurb: string }[] = [
  {
    id: "csv",
    title: "CSV",
    blurb: "Can be opened and edited with any kind of spreadsheet app.",
  },
  {
    id: "xlsx",
    title: "Excel",
    blurb: "Can be opened and edited only with Microsoft Excel.",
  },
  {
    id: "pdf",
    title: "PDF",
    blurb: "Best for sharing. Project details will not be editable.",
  },
];

export function ExportProjectsMenu({
  projects,
  filenameSlug,
  isMobile,
}: ExportProjectsMenuProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<ExportFormat | null>(null);

  const run = async (format: ExportFormat) => {
    if (projects.length === 0 || busy) return;
    setBusy(format);
    try {
      if (format === "csv") {
        downloadProjectsCsv(projects, filenameSlug);
      } else if (format === "xlsx") {
        await downloadProjectsXlsx(projects, filenameSlug);
      } else {
        await downloadProjectsPdf(projects, filenameSlug);
      }
      setOpen(false);
    } catch (err) {
      console.error("Export failed", err);
      window.alert(
        err instanceof Error
          ? `Export failed: ${err.message}`
          : "Export failed. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const disabled = projects.length === 0;

  return (
    <>
      <Meta4ERPButton
        icon={exportIcon}
        iconColor="dark"
        bg="white"
        color="#102A3C"
        border="1px solid #102A3C"
        _hover={{ bg: "#F5F5F5" }}
        width={isMobile ? "100%" : "auto"}
        px={7}
        py={2}
        disabled={disabled}
        onClick={() => !disabled && setOpen(true)}>
        Export
      </Meta4ERPButton>

      {open && (
        <Portal>
          <Box
            position="fixed"
            inset={0}
            zIndex={1000}
            display="flex"
            alignItems="center"
            justifyContent="center"
            bg="rgba(0,0,0,0.4)"
            onClick={() => setOpen(false)}>
            <Box
              bg="white"
              borderRadius="12px"
              border="2px solid #D2D9E4"
              boxShadow="0px 0.5px 2px rgba(0,0,0,0.25)"
              w="min(420px, calc(100vw - 32px))"
              p="26px 18px 24px"
              onClick={(e) => e.stopPropagation()}>
              <Text fontSize="18px" fontWeight={500} color="#102A3C" mb="22px">
                Select a Format
              </Text>

              <Flex direction="column" gap="13px">
                {FORMATS.map((f) => (
                  <Box
                    key={f.id}
                    as="button"
                    w="100%"
                    textAlign="left"
                    border="1px dashed #E7EBF0"
                    borderRadius="11px"
                    px="15px"
                    py="12px"
                    cursor={busy ? "wait" : "pointer"}
                    opacity={busy && busy !== f.id ? 0.5 : 1}
                    _hover={
                      busy ? {} : { bg: "#F8FAFF", borderColor: "#B0C4D8" }
                    }
                    onClick={() => run(f.id)}>
                    <Flex
                      alignItems={"center"}
                      justify="space-between"
                      align="flex-start"
                      gap={3}>
                      <Box flex={1}>
                        <Text
                          fontSize="16px"
                          fontWeight={500}
                          color="#102A3C"
                          mb="8px">
                          {f.title}
                        </Text>
                        <Text
                          fontSize="16px"
                          fontWeight={400}
                          color="#7890A2"
                          lineHeight="1.45">
                          {busy === f.id ? "Preparing download…" : f.blurb}
                        </Text>
                      </Box>
                      <Box flexShrink={0} mt="2px">
                        <img
                          src={fileExportIcon}
                          alt=""
                          width={24}
                          height={24}
                        />
                      </Box>
                    </Flex>
                  </Box>
                ))}
              </Flex>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
}
