import { Flex } from "@chakra-ui/react";
import { Meta4ERPButton } from "../../ui/Meta4ERPButton";

interface SectionTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const TABS = [
  { value: "workstations", label: "Activity Log" },
  { value: "workstations-timeline", label: "Workstation Timeline" },
] as const;

export function SectionTabs({ activeTab, onTabChange }: SectionTabsProps) {
  return (
    <Flex gap={5} px={5} my={10}>
      {TABS.map((tab) => {
        const isActive = activeTab === tab.value;
        return (
          <Meta4ERPButton
            key={tab.value}
            px={12}
            py={5}
            borderRadius="2px"
            fontWeight={500}
            mt={4}
            bg={isActive ? "#BCDAF5" : "white"}
            border={isActive ? "1px solid #0C5696" : "1px solid #8C9BB0"}
            color={isActive ? "#102A3C" : "#8C9BB0"}
            onClick={() => onTabChange(tab.value)}>
            {tab.label}
          </Meta4ERPButton>
        );
      })}
    </Flex>
  );
}
