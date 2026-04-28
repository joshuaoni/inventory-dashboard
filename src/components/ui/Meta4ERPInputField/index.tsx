import { Box, Input, Text, InputGroup } from "@chakra-ui/react";
import { useState, type ChangeEvent, type ComponentType } from "react";
import type { BoxProps } from "@chakra-ui/react";

interface Meta4ERPInputFieldOwnProps {
  label?: string;
  type?: string;
  placeholder?: string;
  icon?: string | ComponentType<{ color: string }>;
  iconAlt?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  width?: BoxProps["width"];
  maxWidth?: BoxProps["maxWidth"];
  minWidth?: BoxProps["minWidth"];
  placeholderColor?: string;
  disabled?: boolean;
  min?: string;
  max?: string;
}

// Any extra Chakra Box props (e.g. border, borderColor, bg) are spread onto the InputGroup
type Meta4ERPInputFieldProps = Meta4ERPInputFieldOwnProps &
  Omit<BoxProps, "onChange" | "width" | "maxWidth" | "minWidth">;

function extractIconColor(border: unknown, borderColor: unknown): string {
  // Explicit borderColor prop takes priority
  if (borderColor && typeof borderColor === "string") return borderColor;
  // Parse color out of border shorthand e.g. "1px solid #D1D5DC"
  if (border && typeof border === "string") {
    const match = border.match(/(?:solid|dashed|dotted|double)\s+(\S+)/);
    if (match?.[1]) return match[1];
  }
  return "#D1D5DC";
}

export const Meta4ERPInputField = ({
  label,
  type = "text",
  placeholder = "",
  icon,
  iconAlt = "",
  value,
  onChange,
  width = "340px",
  maxWidth,
  minWidth,
  placeholderColor = "#4A5565",
  disabled = false,
  min,
  max,
  flex,
  flexGrow,
  flexShrink,
  flexBasis,
  ...inputGroupProps
}: Meta4ERPInputFieldProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType =
    isPassword && !showPassword ? "password" : isPassword ? "text" : type;

  const iconColor = extractIconColor(
    inputGroupProps.border,
    inputGroupProps.borderColor,
  );

  let iconElement: React.ReactNode = undefined;
  if (icon) {
    if (typeof icon === "string") {
      iconElement = (
        <img
          src={icon}
          alt={iconAlt}
          width="18"
          height="18"
          style={{ flexShrink: 0 }}
        />
      );
    } else {
      const Icon = icon;
      iconElement = <Icon color={iconColor} />;
    }
  }

  return (
    <Box
      width={width}
      maxWidth={maxWidth}
      minWidth={minWidth}
      flex={flex}
      flexGrow={flexGrow}
      flexShrink={flexShrink}
      flexBasis={flexBasis}>
      {label && <Text color="black">{label}</Text>}
      <InputGroup
        flex={width ? "none" : "1"}
        bg="#FFFFFF"
        mt={label ? 2 : 0}
        borderRadius="8px"
        border="1px solid #D1D5DC"
        startElement={iconElement}
        endElement={
          isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              style={{
                paddingLeft: 12,
                paddingRight: 12,
                fontSize: "12px",
                color: "#1447E6",
                background: "none",
                border: "none",
                cursor: "pointer",
                font: "inherit",
              }}>
              {showPassword ? "Hide" : "Show"}
            </button>
          ) : undefined
        }
        {...inputGroupProps}>
        <Input
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          // variant="unstyled"
          color="#111723"
          bg="transparent"
          _placeholder={{ color: placeholderColor }}
          _focus={{ color: "#111723" }}
          _disabled={{ color: "#111723", opacity: 1 }}
          disabled={disabled}
          min={min}
          max={max}
        />
      </InputGroup>
    </Box>
  );
};
