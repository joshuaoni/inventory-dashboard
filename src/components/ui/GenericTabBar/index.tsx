import { Box, Flex, Text } from "@chakra-ui/react";

interface TabItem {
  label: string;
  count?: number;
}

interface GenericTabBarProps {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function GenericTabBar({ tabs, activeTab, onTabChange }: GenericTabBarProps) {
  return (
    <Flex
      borderBottom="1px solid #E2E8F0"
      mb={4}
      overflowX="auto"
      css={{ '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}>
      {tabs.map((tab) => {
        const isActive = tab.label === activeTab;
        return (
          <Box
            key={tab.label}
            py={2}
            px={4}
            mr={2}
            flexShrink={0}
            cursor="pointer"
            borderBottom={isActive ? "2px solid #091A23" : "2px solid transparent"}
            onClick={() => onTabChange(tab.label)}>
            <Text
              fontSize="14px"
              fontWeight={isActive ? 600 : 400}
              color={isActive ? "#111723" : "#4A5565"}
              whiteSpace="nowrap">
              {tab.label}
            </Text>
          </Box>
        );
      })}
    </Flex>
  );
}
