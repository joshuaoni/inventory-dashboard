import { Box, Flex, Text, Textarea } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import type { ProjectComponentOption } from "../../api/projects";

const PROJECT_TYPE_OPTIONS = [
  { label: "Internal", value: "internal" },
  { label: "External", value: "external" },
];

const START_POINT_OPTIONS = [
  { label: "Design", value: "design" },
  { label: "Production", value: "production" },
];

export const PROJECT_TAG_OPTIONS = [
  { label: "None", value: "" },
  { label: "Prototype", value: "PROTOTYPE" },
  { label: "Mass production", value: "MASS_PRODUCTION" },
];

/** Backend enum: exactly these values. */
export const COMPONENT_OPTIONS = [
  { label: "UV Print/Sticker", value: "UV Print/Sticker" },
  { label: "Nameplate", value: "Nameplate" },
  { label: "Box", value: "Box" },
  { label: "Carton", value: "Carton" },
  { label: "Acrylic", value: "Acrylic" },
];

interface ProjectDetailsFormProps {
  projectType: string;
  startPoint: string;
  projectName: string;
  description: string;
  quantity: string;
  startDate: string;
  endDate: string;
  /** Tag: PROTOTYPE or MASS_PRODUCTION */
  projectTag: string;
  onProjectTagChange: (value: string) => void;
  /** Components: UV Print/Sticker, Nameplate, Box, Carton, Acrylic */
  selectedComponents: ProjectComponentOption[];
  onComponentsChange: (value: ProjectComponentOption[]) => void;
  onProjectTypeChange: (value: string) => void;
  onStartPointChange: (value: string) => void;
  onProjectNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onQuantityChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}

export const ProjectDetailsForm = ({
  projectType,
  startPoint,
  projectName,
  description,
  quantity,
  startDate,
  endDate,
  projectTag,
  onProjectTagChange,
  selectedComponents,
  onComponentsChange,
  onProjectTypeChange,
  onStartPointChange,
  onProjectNameChange,
  onDescriptionChange,
  onQuantityChange,
  onStartDateChange,
  onEndDateChange,
}: ProjectDetailsFormProps) => {
  return (
    <Box>
      <Box>
        <Text color="#102A3C" fontWeight={500} mb={3}>
          Project Type
        </Text>
        <Meta4ERPSelect
          bg="#F3F5F8"
          options={PROJECT_TYPE_OPTIONS}
          value={projectType}
          onChange={(v) => onProjectTypeChange(String(v))}
        />
      </Box>

      <Box mt={4}>
        <Text color="#102A3C" fontWeight={500} mb={3}>
          Project Start point
        </Text>
        <Meta4ERPSelect
          bg="#F3F5F8"
          options={START_POINT_OPTIONS}
          value={startPoint}
          onChange={(v) => onStartPointChange(String(v))}
        />
      </Box>

      <Box mt={4}>
        <Text color="#102A3C" fontWeight={500} mb={3}>
          Project Name
        </Text>
        <Meta4ERPInputField
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          bg="#F3F5F8"
        />
      </Box>

      <Box mt={4}>
        <Text color="#102A3C" fontWeight={500} mb={3}>
          Quantity of products
          {startPoint === "design" ? " (optional for design)" : ""}
        </Text>
        <Meta4ERPInputField
          type="number"
          value={quantity}
          placeholder={startPoint === "design" ? "Optional" : undefined}
          onChange={(e) => onQuantityChange(e.target.value)}
          bg="#F3F5F8"
        />
      </Box>

      <Box mt={4}>
        <Text color="#102A3C" fontWeight={500} mb={3}>
          Description
        </Text>
        <Textarea
          minH="136px"
          bg="#F3F5F8"
          borderRadius={"10px"}
          border="1px solid #D1D5DC"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          color="#111723"
        />
      </Box>

      <Box mt={4}>
        <Text color="#102A3C" fontWeight={500} mb={3}>
          Project Tag
        </Text>
        <Meta4ERPSelect
          placeholder="Select Project Tag"
          options={PROJECT_TAG_OPTIONS}
          value={projectTag}
          onChange={(v) =>
            onProjectTagChange(typeof v === "string" ? v : (v?.[0] ?? ""))
          }
          bg="#F3F5F8"
        />
      </Box>

      <Box mt={4}>
        <Text color="#102A3C" fontWeight={500} mb={3}>
          Project Components (optional)
        </Text>
        <Meta4ERPSelect
          placeholder="Select components"
          options={COMPONENT_OPTIONS}
          value={selectedComponents}
          onChange={(v) =>
            onComponentsChange(
              (Array.isArray(v) ? v : v ? [v] : []) as ProjectComponentOption[],
            )
          }
          multiple
        />
      </Box>

      <Flex mt={4} gap={4}>
        <Box flex={1}>
          <Text color="#102A3C" fontWeight={500} mb={3}>
            Start Date (required)
          </Text>
          <Meta4ERPInputField
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
          />
        </Box>

        <Box flex={1}>
          <Text color="#102A3C" fontWeight={500} mb={3}>
            End Date (required)
          </Text>
          <Meta4ERPInputField
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => onEndDateChange(e.target.value)}
          />
        </Box>
      </Flex>
    </Box>
  );
};
