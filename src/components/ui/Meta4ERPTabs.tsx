import { Box, Flex, Text } from "@chakra-ui/react";

export interface Meta4ERPTabItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export interface Meta4ERPTabsProps {
  items: Meta4ERPTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  scrollClassName?: string;
}

export function Meta4ERPTabs({
  items,
  value,
  onValueChange,
  children,
  scrollClassName,
}: Meta4ERPTabsProps) {
  return (
    <Box w="100%">
      <Box
        overflowX="auto"
        overflowY="hidden"
        className={scrollClassName}
        borderBottom="1px solid #E2E8F0">
        <Flex w="max-content" minW="100%" alignItems="flex-end" gap={0}>
          {items.map((item) => {
            const active = value === item.value;
            return (
              <Box
                key={item.value}
                as="button"
                px={5}
                py={3}
                mb="-1px"
                cursor="pointer"
                border="none"
                bg="transparent"
                font="inherit"
                borderBottom="2px solid"
                borderBottomColor={active ? "#111723" : "transparent"}
                onClick={() => onValueChange(item.value)}
                whiteSpace="nowrap"
                _hover={{ color: "#111723" }}>
                <Flex as="span" alignItems="center" gap={1.5} display="inline-flex">
                  {item.icon}
                  <Text
                    as="span"
                    fontWeight={active ? 600 : 400}
                    color={active ? "#111723" : "#4A5565"}>
                    {item.label}
                  </Text>
                </Flex>
              </Box>
            );
          })}
        </Flex>
      </Box>
      <Box pt={8} px={{ base: 0, sm: 1 }}>
        {children}
      </Box>
    </Box>
  );
}
