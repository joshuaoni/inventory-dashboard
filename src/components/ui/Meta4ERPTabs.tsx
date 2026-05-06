import { Box, Flex, Text } from "@chakra-ui/react";

export interface Meta4ERPTabItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export type Meta4ERPTabsVariant = "underline" | "boxed";

export interface Meta4ERPTabsProps {
  items: Meta4ERPTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  /** className on the horizontal scroll container (e.g. hide-horizontal-scrollbar). */
  scrollClassName?: string;
  /**
   * `underline` — text tabs with a bottom rule on the selected item.
   * `boxed` — gray strip with bordered cells; active tab sits on white (timeline / dense UIs).
   */
  variant?: Meta4ERPTabsVariant;
  /**
   * Boxed variant only: `full` (default) stretches the tab strip across the row; `half` sizes
   * the strip to the tab labels only. The panel below always uses the full container width.
   */
  width?: "full" | "half";
}

function UnderlineTabStrip({
  items,
  value,
  onValueChange,
  scrollClassName,
}: Pick<
  Meta4ERPTabsProps,
  "items" | "value" | "onValueChange" | "scrollClassName"
>) {
  return (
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
              <Flex
                as="span"
                alignItems="center"
                gap={1.5}
                display="inline-flex">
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
  );
}

function BoxedTabStrip({
  items,
  value,
  onValueChange,
  scrollClassName,
  stretchStrip,
}: Pick<
  Meta4ERPTabsProps,
  "items" | "value" | "onValueChange" | "scrollClassName"
> & { stretchStrip: boolean }) {
  return (
    <Box overflowX="auto" overflowY="hidden" className={scrollClassName}>
      <Flex
        bg="#F8F8F8"
        w="max-content"
        minW={stretchStrip ? "100%" : undefined}
        color="#111723"
        borderTop="1px solid #D1D5DC"
        borderLeft="1px solid #D1D5DC"
        borderRight="1px solid #D1D5DC">
        {items.map((item, index) => {
          const active = value === item.value;
          return (
            <Box
              key={item.value}
              as="button"
              py={3}
              px={8}
              border="none"
              font="inherit"
              borderRight={
                index < items.length - 1 ? "1px solid #D1D5DC" : "none"
              }
              borderBottom={active ? "none" : "1px solid #D1D5DC"}
              bg={active ? "white" : "#F8F8F8"}
              cursor="pointer"
              onClick={() => onValueChange(item.value)}
              _hover={{ bg: active ? "white" : "#F0F0F0" }}
              whiteSpace="nowrap">
              <Text fontWeight={400}>{item.label}</Text>
            </Box>
          );
        })}
      </Flex>
    </Box>
  );
}

export function Meta4ERPTabs({
  items,
  value,
  onValueChange,
  children,
  scrollClassName,
  variant = "boxed",
  width = "full",
}: Meta4ERPTabsProps) {
  const stretchStrip = variant !== "boxed" || width === "full";

  const strip =
    variant === "underline" ? (
      <UnderlineTabStrip
        items={items}
        value={value}
        onValueChange={onValueChange}
        scrollClassName={scrollClassName}
      />
    ) : (
      <BoxedTabStrip
        items={items}
        value={value}
        onValueChange={onValueChange}
        scrollClassName={scrollClassName}
        stretchStrip={stretchStrip}
      />
    );

  const panelPadding =
    variant === "underline"
      ? { pt: 8, px: { base: 0, sm: 1 } }
      : { pt: { base: 8, md: 12 }, px: { base: 3, md: 5 } };

  return (
    <Box w="100%">
      {strip}
      <Box
        bg="white"
        w="100%"
        {...panelPadding}
        {...(variant === "boxed"
          ? {
              borderRight: "1px solid #D1D5DC",
              borderLeft: "1px solid #D1D5DC",
              borderBottom: "1px solid #D1D5DC",
            }
          : {})}>
        {children}
      </Box>
    </Box>
  );
}
