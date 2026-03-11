import { Box, Flex, Text, Textarea } from '@chakra-ui/react';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';

const PROJECT_TYPE_OPTIONS = [
  { label: 'Internal', value: 'internal' },
  { label: 'External', value: 'external' },
];

const START_POINT_OPTIONS = [
  { label: 'Design', value: 'design' },
  { label: 'Production', value: 'production' },
];

interface TransferOrderTestProps {
  projectType: string;
  startPoint: string;
  projectName: string;
  description: string;
  quantity: string;
  startDate: string;
  endDate: string;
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
