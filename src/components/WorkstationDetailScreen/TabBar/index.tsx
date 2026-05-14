import { Box } from '@chakra-ui/react';
import { GenericTabBar } from '../../ui/GenericTabBar';
import { TAB_DISPLAY_NAMES } from '../constants';

interface WorkstationTabBarProps {
  tabs: string[];
  activeTab: string;
  tabCounts: Record<string, number>;
  onTabChange: (tab: string) => void;
}

export function WorkstationTabBar({
  tabs,
  activeTab,
  tabCounts,
  onTabChange,
}: WorkstationTabBarProps) {
  return (
    <Box px={{ base: 4, md: 5 }}>
      <GenericTabBar
        tabs={tabs.map((t) => ({
          label: TAB_DISPLAY_NAMES[t] ?? t,
          count: tabCounts[t],
        }))}
        activeTab={TAB_DISPLAY_NAMES[activeTab] ?? activeTab}
        onTabChange={(label) => {
          const internal =
            Object.entries(TAB_DISPLAY_NAMES).find(([, v]) => v === label)?.[0] ?? label;
          onTabChange(internal);
        }}
      />
    </Box>
  );
}
