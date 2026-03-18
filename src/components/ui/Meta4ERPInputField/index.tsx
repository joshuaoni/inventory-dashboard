import { Box, Input, Text, Image, InputGroup } from '@chakra-ui/react';
import { useState, type ChangeEvent } from 'react';
import type { BoxProps } from '@chakra-ui/react';

interface Meta4ERPInputFieldProps {
  label?: string;
  type?: string;
  placeholder?: string;
  icon?: string;
  iconAlt?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  width?: BoxProps['width'];
  maxWidth?: BoxProps['maxWidth'];
  minWidth?: BoxProps['minWidth'];
  placeholderColor?: string;
  disabled?: boolean;
  min?: string;
  max?: string;
}

export const Meta4ERPInputField = ({
  label,
  type = 'text',
  placeholder = '',
  icon,
  iconAlt = 'input icon',
  value,
  onChange,
  width,
  maxWidth,
  minWidth,
  placeholderColor = '#4A5565',
  disabled = false,
  min,
  max,
}: Meta4ERPInputFieldProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && !showPassword ? 'password' : isPassword ? 'text' : type;

  return (
    <Box width={width} maxWidth={maxWidth} minWidth={minWidth}>
      {label && <Text color="black">{label}</Text>}
      <InputGroup
        flex={width ? 'none' : '1'}
        bg="#FFFFFF"
        mt={2}
        borderRadius="8px"
        border="1px solid #D1D5DC"
        startElement={icon ? <Image src={icon} alt={iconAlt} /> : undefined}
        endElement={
          isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              style={{
                paddingLeft: 12,
                paddingRight: 12,
                fontSize: '12px',
                color: '#1447E6',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                font: 'inherit',
              }}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          ) : undefined
        }
      >
        <Input
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          color="#111723"
          _placeholder={{ color: placeholderColor }}
          _focus={{ color: '#111723' }}
          _disabled={{ color: '#111723', opacity: 1 }}
          disabled={disabled}
          min={min}
          max={max}
        />
      </InputGroup>
    </Box>
  );
};
