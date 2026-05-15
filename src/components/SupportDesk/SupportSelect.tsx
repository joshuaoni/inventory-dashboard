import { useMemo } from "react";
import {
  Box,
  Text,
  Portal,
  Select,
  createListCollection,
  type BoxProps,
} from "@chakra-ui/react";

interface SelectOption {
  label: string;
  value: string;
  category?: string;
}

interface SupportSelectProps extends Omit<BoxProps, "onChange" | "width"> {
  label?: string;
  placeholder?: string;
  options: SelectOption[];
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  width?: BoxProps["width"];
  zIndex?: number;
  disabled?: boolean;
  loading?: boolean;
  multiple?: boolean;
  size?: "sm" | "md" | "lg" | "xs";
  bg?: string;
  borderColor?: string;
  color?: string;
  indicatorColor?: string;
}

export const SupportSelect = (props: SupportSelectProps) => {
  const {
    label,
    placeholder = "Select an option",
    options,
    value,
    onChange,
    width = "100%",
    zIndex,
    disabled = false,
    loading = false,
    multiple = false,
    size = "lg",
    bg = "#F3F5F8",
    borderColor = "#B5C0CF",
    color = "#111723",
    indicatorColor,
    borderRadius,
    fontSize = "14px",
    fontWeight = 400,
    ...rest
  } = props;

  const collection = useMemo(
    () => createListCollection({ items: options }),
    [options]
  );

  const selectedValue = useMemo(() => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value];
  }, [value]);

  const handleChange = (details: { value: string[] }) => {
    if (!onChange) return;
    if (multiple) {
      onChange(details.value);
    } else {
      onChange(details.value[0]);
    }
  };

  const currentIndicatorColor = indicatorColor || color;

  return (
    <Box width={width} cursor='pointer' {...rest}>
      {label && (
        <Text fontSize="14px" fontWeight={600} color="#111723" mb={2}>
          {label}
        </Text>
      )}
      <Box
        borderRadius={borderRadius || "8px"}
        border={`1px solid ${borderColor}`}
        bg={bg}
        overflow="hidden"
        css={{
          "& [data-part='control']": {
            border: "none !important",
            outline: "none !important",
            boxShadow: "none !important",
          },
          "& [data-part='trigger']": {
            border: "none !important",
            outline: "none !important",
            boxShadow: "none !important",
            padding: "0 12px",
            height: size === "sm" ? "32px" : "48px",
            cursor: "pointer !important",
            display: "flex !important",
            justifyContent: "flex-start !important",
            gap: "8px !important",
          },
          "& [data-part='root']": { border: "none !important" },
        }}
      >
        <Select.Root
          collection={collection}
          size={size}
          width="100%"
          value={selectedValue}
          onValueChange={handleChange}
          disabled={disabled}
          multiple={multiple}
        >
          <Select.HiddenSelect />
          <Select.Control bg="transparent" color={color}>
            <Select.Trigger cursor="pointer">
              <Select.ValueText
                placeholder={loading ? "Loading..." : placeholder}
                color={!value || (Array.isArray(value) && value.length === 0) || loading ? "#7890A2" : color}
                fontSize={fontSize}
                fontWeight={fontWeight}
              />
            </Select.Trigger>
            <Select.IndicatorGroup>
              <Select.Indicator color={currentIndicatorColor} />
            </Select.IndicatorGroup>
          </Select.Control>
          <Portal>
            <Box position="relative" zIndex={zIndex}>
              <Select.Positioner>
                <Select.Content
                  bg="white"
                  color="#7890A2"
                  borderRadius="10px"
                  boxShadow="0 8px 24px rgba(0,0,0,0.12)"
                  p={2}
                  minW="220px"
                  css={{
                    "&::-webkit-scrollbar": {
                      display: "none",
                    },
                    scrollbarWidth: "none",
                    "-ms-overflow-style": "none",
                  }}
                >
                  {options.map((item) => (
                    <Select.Item
                      item={item}
                      key={item.value}
                      px={4}
                      py={2.5}
                      borderRadius="8px"
                      cursor="pointer"
                      fontSize="14px"
                      fontWeight={400}
                      color="#7890A2"
                      _hover={{ bg: "#D2D9E4", color: "#000000" }}
                      _selected={{ color: "#000000", bg: "transparent" }}
                      transition="all 0.2s"
                      _highlighted={{ bg: "#D2D9E4", color: "#000000" }}
                    >
                      <Select.ItemText>{item.label}</Select.ItemText>
                      <Select.ItemIndicator />
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Positioner>
            </Box>
          </Portal>
        </Select.Root>
      </Box>
    </Box>
  );
};
