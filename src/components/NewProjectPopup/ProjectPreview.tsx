import { Box, Flex, Text } from "@chakra-ui/react";
import { usePersonnelStore } from "../../store/personnelStore";
import type { ProjectComponentOption } from "../../api/projects";

interface WorkstationEntry {
  id: string;
  name: string;
}

interface ProjectPreviewProps {
  projectType: string;
  startPoint: string;
  projectName: string;
  description: string;
  quantity: string;
  startDate: string;
  endDate: string;
  projectTag: string;
  selectedComponents: ProjectComponentOption[];
  selectedWorkstations: WorkstationEntry[];
  assignedStaff: Record<string, string>;
  workstationDates: Record<string, { startDate: string; endDate: string }>;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function InfoPill({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <Box
      bg="#F3F5F8"
      border="1px solid #D2D9E4"
      borderRadius="11px"
      px="10px"
      py="8px"
      display="flex"
      alignItems="center"
      gap="8px"
      flexShrink={0}>
      <Text fontSize="16px" fontWeight={500} color="#5E7490" whiteSpace="nowrap" lineHeight="1.45">
        {label}
      </Text>
      <Text fontSize="16px" fontWeight={500} color="#3C5470" lineHeight="1.45">
        {value}
      </Text>
    </Box>
  );
}

function WorkstationCard({
  name,
  startDate,
  endDate,
  staffName,
}: {
  name: string;
  startDate: string;
  endDate: string;
  staffName: string;
}) {
  const dateRange =
    startDate && endDate
      ? `${formatDate(startDate)} – ${formatDate(endDate)}`
      : startDate
        ? formatDate(startDate)
        : "—";

  return (
    <Box
      flex="1"
      minW={0}
      bg="#F4F7F9"
      border="1px solid #E7EBF0"
      borderRadius="5px"
      p="16px"
      display="flex"
      flexDirection="column"
      gap="16px">
      <Text fontSize="18px" fontWeight={500} color="#223E58" lineHeight="1.45" whiteSpace="nowrap" overflow="hidden" textOverflow="ellipsis">
        {name}
      </Text>
      <Box borderTop="1px solid #E7EBF0" />
      <Box display="flex" flexDirection="column" gap="10px">
        <Box display="flex" flexDirection="column" gap="8px">
          <Text fontSize="16px" fontWeight={500} color="#7890A2" lineHeight="1.45">
            Timeline
          </Text>
          <Text fontSize="16px" fontWeight={500} color="#3C5470" lineHeight="1.45">
            {dateRange}
          </Text>
        </Box>
        <Box display="flex" flexDirection="column" gap="8px">
          <Text fontSize="16px" fontWeight={500} color="#7890A2" lineHeight="1.45">
            Assigned To:
          </Text>
          <Text fontSize="16px" fontWeight={500} color="#3C5470" lineHeight="1.45">
            {staffName || "—"}
          </Text>
        </Box>
      </Box>
    </Box>
  );
}

export const ProjectPreview = ({
  projectType,
  startPoint,
  projectName,
  description,
  quantity,
  startDate,
  endDate,
  projectTag,
  selectedComponents,
  selectedWorkstations,
  assignedStaff,
  workstationDates,
}: ProjectPreviewProps) => {
  const personnels = usePersonnelStore((s) => s.personnels);

  const typeLabel =
    projectType === "internal"
      ? "Internal"
      : projectType === "external"
        ? "External"
        : projectType;

  const startPointLabel =
    startPoint === "design"
      ? "Design"
      : startPoint === "production"
        ? "Production"
        : startPoint;

  const tagLabel =
    projectTag === "PROTOTYPE"
      ? "Prototype"
      : projectTag === "MASS_PRODUCTION"
        ? "Mass Production"
        : projectTag;

  const componentsStr = selectedComponents.join(", ");
  const formattedStart = formatDate(startDate);
  const formattedEnd = formatDate(endDate);

  const sectionTitle =
    startPoint === "design"
      ? "Design Work Station Timelines"
      : "Production Work Station Timelines";

  // Group workstations into rows of 2
  const wsRows: WorkstationEntry[][] = [];
  for (let i = 0; i < selectedWorkstations.length; i += 2) {
    wsRows.push(selectedWorkstations.slice(i, i + 2));
  }

  function resolveStaffName(staffId: string): string {
    if (!staffId) return "";
    const p = personnels.find((p) => p.id === staffId);
    return p?.name ?? staffId;
  }

  return (
    <Box display="flex" flexDirection="column" gap="32px">
      {/* Header */}
      <Box>
        <Text fontSize="24px" fontWeight={600} color="#102A3C" letterSpacing="-0.48px" lineHeight="1.2" mb="8px">
          Project Preview
        </Text>
        <Text fontSize="16px" fontWeight={400} color="#7890A2" lineHeight="1.45">
          Review details to ensure they are accurate.
        </Text>
      </Box>

      {/* Project Details section */}
      <Box display="flex" flexDirection="column" gap="24px">
        <Text fontSize="20px" fontWeight={600} color="#102A3C" letterSpacing="-0.4px" lineHeight="1.2">
          Project Details
        </Text>

        <Box display="flex" flexDirection="column" gap="24px">
          {/* Project Type + Project Name */}
          <Flex gap="16px" alignItems="flex-start" fontSize="16px" fontWeight={500}>
            {typeLabel && (
              <Box display="flex" flexDirection="column" gap="4px" minW="114px">
                <Text color="#7890A2" lineHeight="1.45">Project Type:</Text>
                <Text color="#223E58" lineHeight="1.45">{typeLabel}</Text>
              </Box>
            )}
            {projectName && (
              <Box display="flex" flexDirection="column" gap="4px">
                <Text color="#7890A2" lineHeight="1.45">Project Name:</Text>
                <Text color="#223E58" lineHeight="1.45">{projectName}</Text>
              </Box>
            )}
          </Flex>

          {/* Start Date + End Date */}
          {(formattedStart || formattedEnd) && (
            <Flex gap="26px" alignItems="flex-start">
              {formattedStart && (
                <Box display="flex" flexDirection="column" gap="4px">
                  <Text fontSize="16px" fontWeight={500} color="#5E7490" whiteSpace="nowrap" lineHeight="1.45">
                    Start Date:
                  </Text>
                  <Text fontSize="16px" fontWeight={500} color="#3C5470" whiteSpace="nowrap" lineHeight="1.45">
                    {formattedStart}
                  </Text>
                </Box>
              )}
              {formattedEnd && (
                <Box display="flex" flexDirection="column" gap="4px">
                  <Text fontSize="16px" fontWeight={500} color="#5E7490" whiteSpace="nowrap" lineHeight="1.45">
                    End Date:
                  </Text>
                  <Text fontSize="16px" fontWeight={500} color="#3C5470" whiteSpace="nowrap" lineHeight="1.45">
                    {formattedEnd}
                  </Text>
                </Box>
              )}
            </Flex>
          )}

          {/* Description */}
          {description && (
            <Box display="flex" flexDirection="column" gap="16px">
              <Text fontSize="16px" fontWeight={500} color="#223E58" lineHeight="1.45">
                Project Description
              </Text>
              <Box bg="#F3F5F8" border="1px solid #E7EBF0" borderRadius="11px" px="16px" py="27px">
                <Text fontSize="16px" fontWeight={500} color="#102A3C" lineHeight="1.45">
                  {description}
                </Text>
              </Box>
            </Box>
          )}

          {/* Pill badges */}
          <Box display="flex" flexDirection="column" gap="16px">
            {(startPointLabel || tagLabel) && (
              <Flex gap="16px" flexWrap="wrap">
                {startPointLabel && <InfoPill label="Starting Point:" value={startPointLabel} />}
                {tagLabel && <InfoPill label="Project Tag:" value={tagLabel} />}
              </Flex>
            )}
            {quantity && (
              <Flex gap="16px">
                <InfoPill label="Qty of Products:" value={quantity} />
              </Flex>
            )}
            {componentsStr && (
              <Box>
                <InfoPill label="Project Component:" value={componentsStr} />
              </Box>
            )}
          </Box>
        </Box>
      </Box>

      {/* Workstation Timelines section */}
      {selectedWorkstations.length > 0 && (
        <Box display="flex" flexDirection="column" gap="17px">
          <Text fontSize="20px" fontWeight={600} color="#102A3C" letterSpacing="-0.4px" lineHeight="1.2">
            {sectionTitle}
          </Text>
          <Box display="flex" flexDirection="column" gap="20px">
            {wsRows.map((row, rowIdx) => (
              <Flex key={rowIdx} gap="16px" alignItems="flex-start">
                {row.map((ws) => {
                  const dates = workstationDates[ws.id];
                  return (
                    <WorkstationCard
                      key={ws.id}
                      name={ws.name}
                      startDate={dates?.startDate ?? ""}
                      endDate={dates?.endDate ?? ""}
                      staffName={resolveStaffName(assignedStaff[ws.id] ?? "")}
                    />
                  );
                })}
                {/* Fill empty slot if odd number of workstations */}
                {row.length === 1 && <Box flex="1" minW={0} />}
              </Flex>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};
