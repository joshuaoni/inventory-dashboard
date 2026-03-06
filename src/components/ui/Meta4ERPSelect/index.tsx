import { useMemo } from 'react';
import {
  Box,
  Flex,
  Text,
  Portal,
  Select,
  createListCollection,
} from '@chakra-ui/react';
import { groupBy } from 'es-toolkit';

interface SelectOption {
  label: string;
  value: string;
  category?: string;
}

interface Meta4ERPSelectProps {
  label?: string;
  placeholder?: string;
  options: SelectOption[];
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  width?: string;
  grouped?: boolean;
  multiple?: boolean;
  /** Use when inside a modal so the dropdown list appears above the modal (e.g. 10001 if modal is 10000). */
  zIndex?: number;
  disabled?: boolean;
}

export const Meta4ERPSelect = ({
  label,
  placeholder = 'Select an option',
  options,
  value,
  onChange,
  width = '100%',
  grouped = false,
  multiple = false,
  zIndex,
  disabled = false,
}: Meta4ERPSelectProps) => {
  const collection = useMemo(
    () => createListCollection({ items: options }),
    [options]
  );

  const categories = useMemo(() => {
    if (!grouped) return null;
    return Object.entries(groupBy(options, (item) => item.category || 'Other'));
  }, [options, grouped]);

  const selectedValue = useMemo(() => {
    if (!value) return undefined;
    if (!Array.isArray(value)) return [value];

    // For multi-select, keep visual order aligned with options order,
    // so selections respect the global workstation/system order.
    if (!multiple) return value;
    const orderMap = new Map(options.map((opt, idx) => [opt.value, idx]));
    return [...value].sort((a, b) => {
      const ai = orderMap.get(a) ?? Number.MAX_SAFE_INTEGER;
      const bi = orderMap.get(b) ?? Number.MAX_SAFE_INTEGER;
      return ai - bi;
    });
  }, [value, multiple, options]);

  const allSelected = multiple && Array.isArray(value) && value.length === options.length;

  const handleChange = (details: { value: string[] }) => {
    if (!onChange) return;
    if (multiple) {
      onChange(details.value);
    } else {
      onChange(details.value[0]);
    }
  };

  const handleToggleAll = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onChange) return;
    if (allSelected) {
      onChange([]);
    } else {
      onChange(options.map((o) => o.value));
    }
  };

  return (
    <Box width={width}>
      {label && <Text color="black">{label}</Text>}
      <Select.Root
        collection={collection}
        size="sm"
        width="100%"
        multiple={multiple}
        value={selectedValue}
        onValueChange={handleChange}
        disabled={disabled}
      >
        <Select.HiddenSelect />
        <Select.Control
          bg="#FFFFFF"
          mt={2}
          borderRadius="8px"
          border="1px solid #D1D5DC"
          color="#111723"
        >
          <Select.Trigger>
            <Select.ValueText
              placeholder={placeholder}
              color="#666666"
            />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.Indicator color="#111723" />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Box position="relative" zIndex={zIndex}>
            <Select.Positioner>
              <Select.Content bg="white" color="#111723">
              {multiple && options.length > 1 && (
                <Flex
                  px={3}
                  py={2}
                  cursor="pointer"
                  _hover={{ bg: '#F3F4F6' }}
                  borderBottom="1px solid #E5E5E5"
                  onClick={handleToggleAll}
                  alignItems="center"
                  gap={2}
                  userSelect="none"
                >
                  <Box
                    w="16px"
                    h="16px"
                    borderRadius="3px"
                    border="1.5px solid"
                    borderColor={allSelected ? '#111723' : '#D1D5DC'}
                    bg={allSelected ? '#111723' : 'white'}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    flexShrink={0}
                  >
                    {allSelected && (
                      <Text color="white" fontSize="10px" lineHeight="1" fontWeight={700}>
                        ✓
                      </Text>
                    )}
                  </Box>
                  <Text fontSize="sm" fontWeight={500} color="#111723">
                    {allSelected ? 'Deselect all' : 'Select all'}
                  </Text>
                </Flex>
              )}
              {grouped && categories
                ? categories.map(([category, items]) => (
                    <Select.ItemGroup key={category}>
                      <Select.ItemGroupLabel>{category}</Select.ItemGroupLabel>
                      {items.map((item) => (
                        <Select.Item item={item} key={item.value} gap={2}>
                          {multiple && <Select.ItemIndicator />}
                          <Select.ItemText>{item.label}</Select.ItemText>
                          {!multiple && <Select.ItemIndicator />}
                        </Select.Item>
                      ))}
                    </Select.ItemGroup>
                  ))
                : options.map((item) => (
                    <Select.Item item={item} key={item.value} gap={2}>
                      {multiple && <Select.ItemIndicator />}
                      <Select.ItemText>{item.label}</Select.ItemText>
                      {!multiple && <Select.ItemIndicator />}
                    </Select.Item>
                  ))}
            </Select.Content>
          </Select.Positioner>
          </Box>
        </Portal>
      </Select.Root>
    </Box>
  );
};
