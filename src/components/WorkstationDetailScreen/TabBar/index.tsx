import { Box } from '@chakra-ui/react';
import { GenericTabBar } from '../../ui/GenericTabBar';
import { TAB_DISPLAY_NAMES, DESIGN_TAB_DISPLAY_NAMES } from '../constants';

interface WorkstationTabBarProps {
  tabs: string[];
  activeTab: string;
  tabCounts: Record<string, number>;
  onTabChange: (tab: string) => void;
  isDesignWorkstation?: boolean;
}

export function WorkstationTabBar({
  tabs,
  activeTab,
  tabCounts,
  onTabChange,
  isDesignWorkstation = false,
}: WorkstationTabBarProps) {
  const displayNames = isDesignWorkstation ? DESIGN_TAB_DISPLAY_NAMES : TAB_DISPLAY_NAMES;

  return (
    <Box px={{ base: 4, md: 5 }}>
      <GenericTabBar
        tabs={tabs.map((t) => ({
          label: displayNames[t] ?? t,
          count: tabCounts[t],
        }))}
        activeTab={displayNames[activeTab] ?? activeTab}
        onTabChange={(label) => {
          const internal =
            Object.entries(displayNames).find(([, v]) => v === label)?.[0] ?? label;
          onTabChange(internal);
        }}
      />
    </Box>
  );
}
