import { Box, Flex, Text } from "@chakra-ui/react";

export const TABS = [
  "All",
  "Design",
  "Production Ready",
  "Production",
  "Paused",
  "Archives",
] as const;

export type TabKey = (typeof TABS)[number];

interface ProjectScreenTabBarProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
}

export function ProjectScreenTabBar({
  activeTab,
  onTabChange,
}: ProjectScreenTabBarProps) {
  return (
    <Flex borderBottom="1px solid #E2E8F0" mb={4}>
      {TABS.map((tab) => {
        const isActive = tab === activeTab;
        return (
          <Box
            key={tab}
            py={2}
            px={4}
            cursor="pointer"
            borderBottom={
              isActive ? "2px solid #1447E6" : "2px solid transparent"
            }
            onClick={() => onTabChange(tab)}
            mr={2}>
            <Text
              fontSize="14px"
              fontWeight={isActive ? 600 : 400}
              color={isActive ? "#111723" : "#4A5565"}>
              {tab}
            </Text>
          </Box>
        );
      })}
    </Flex>
  );
}
