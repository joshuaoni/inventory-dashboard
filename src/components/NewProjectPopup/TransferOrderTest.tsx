import { Box, Flex, Text, Textarea } from '@chakra-ui/react';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import type { ProjectComponentOption } from '../../api/projects';

const PROJECT_TYPE_OPTIONS = [
  { label: 'Internal', value: 'internal' },
  { label: 'External', value: 'external' },
];

const START_POINT_OPTIONS = [
  { label: 'Design', value: 'design' },
  { label: 'Production', value: 'production' },
];

const PROJECT_TAG_OPTIONS = [
  { label: 'None', value: '' },
  { label: 'Prototype', value: 'PROTOTYPE' },
  { label: 'Mass production', value: 'MASS_PRODUCTION' },
];

/** Backend enum: exactly these values. */
const COMPONENT_OPTIONS = [
  { label: 'UV Print/Sticker', value: 'UV Print/Sticker' },
  { label: 'Nameplate', value: 'Nameplate' },
  { label: 'Box', value: 'Box' },
  { label: 'Carton', value: 'Carton' },
  { label: 'Acrylic', value: 'Acrylic' },
];

interface TransferOrderTestProps {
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
  /** Available categories for the project */
  categoryOptions: Array<{ label: string; value: string }>;
  selectedCategoryIds: string[];
  onCategoryIdsChange: (ids: string[]) => void;
  onProjectTypeChange: (value: string) => void;
  onStartPointChange: (value: string) => void;
  onProjectNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onQuantityChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}

export const TransferOrderTest = ({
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
  categoryOptions,
  selectedCategoryIds,
  onCategoryIdsChange,
  onProjectTypeChange,
  onStartPointChange,
  onProjectNameChange,
  onDescriptionChange,
  onQuantityChange,
  onStartDateChange,
  onEndDateChange,
}: TransferOrderTestProps) => {
  return (
    <Box>
      <Box>
        <Text color="#111723">Project Type</Text>
        <Meta4ERPSelect
          options={PROJECT_TYPE_OPTIONS}
          value={projectType}
          onChange={(v) => onProjectTypeChange(String(v))}
        />
      </Box>

      <Box mt={4}>
        <Text color="#111723">Project Start point</Text>
        <Meta4ERPSelect
          options={START_POINT_OPTIONS}
          value={startPoint}
          onChange={(v) => onStartPointChange(String(v))}
        />
      </Box>

      <Box mt={4}>
        <Text color="#111723">Project Name</Text>
        <Meta4ERPInputField
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
        />
      </Box>

      <Box mt={4}>
        <Text color="#111723">
          Quantity of products{startPoint === 'design' ? ' (optional for design)' : ''}
        </Text>
        <Meta4ERPInputField
          type="number"
          value={quantity}
          placeholder={startPoint === 'design' ? 'Optional' : undefined}
          onChange={(e) => onQuantityChange(e.target.value)}
        />
      </Box>

      <Box mt={4}>
        <Text color="#111723">Description</Text>
        <Textarea
          minH="136px"
          borderRadius={'10px'}
          border="1px solid #D1D5DC"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
        />
      </Box>

      <Box mt={4}>
        <Text color="#111723" mb={2}>Tag</Text>
        <Meta4ERPSelect
          placeholder="Select tag"
          options={PROJECT_TAG_OPTIONS}
          value={projectTag}
          onChange={(v) => onProjectTagChange(typeof v === 'string' ? v : v?.[0] ?? '')}
        />
      </Box>

      <Box mt={4}>
        <Text color="#111723" mb={2}>Components (optional)</Text>
        <Meta4ERPSelect
          placeholder="Select components"
          options={COMPONENT_OPTIONS}
          value={selectedComponents}
          onChange={(v) => onComponentsChange((Array.isArray(v) ? v : v ? [v] : []) as ProjectComponentOption[])}
          multiple
        />
      </Box>

      {categoryOptions.length > 0 && (
        <Box mt={4}>
          <Text color="#111723" mb={2}>Categories (optional)</Text>
          <Meta4ERPSelect
            placeholder="Select categories"
            options={categoryOptions}
            value={selectedCategoryIds}
            onChange={(v) => onCategoryIdsChange(Array.isArray(v) ? v : v ? [v] : [])}
            multiple
          />
        </Box>
      )}

      <Flex mt={4} gap={4}>
        <Box flex={1}>
          <Text color="#111723">Select Start Date</Text>
          <Meta4ERPInputField
            type="date"
            value={startDate}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => onStartDateChange(e.target.value)}
          />
        </Box>

        <Box flex={1}>
          <Text color="#111723">Select End Date</Text>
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
