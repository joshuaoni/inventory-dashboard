import { Box } from "@chakra-ui/react";
import { GenericTabBar } from "../../ui/GenericTabBar";

interface SupportLogTabBarProps {
  tabs: string[];
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function SupportLogTabBar({ tabs, activeTab, onTabChange }: SupportLogTabBarProps) {
  return (
    <Box px={{ base: 4, md: 5 }}>
      <GenericTabBar
        tabs={tabs.map((t) => ({ label: t }))}
        activeTab={activeTab}
        onTabChange={onTabChange}
      />
    </Box>
  );
}
