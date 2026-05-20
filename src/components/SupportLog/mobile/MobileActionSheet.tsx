import { Box, Flex, Text } from "@chakra-ui/react";
import { 
  Eye, 
  RotateCcw,  
  LayoutGrid, 
  XCircle, 
  ChevronRight,
  ChevronUp,
  Clock
} from "lucide-react";
import { useState } from "react";
import { MobileSheet } from "../../ui/MobileSheet";
import tickDouble from '../../../assets/icons/tick-double.svg';
import tickDouble2 from '../../../assets/icons/tick-double-02.svg';
import type { IssueRecord } from "../types";

interface MenuItem {
  label: string;
  icon?: any;
  hoverIcon?: any;
  isSubItem?: boolean;
}

interface MobileActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  isStaff: boolean;
  item: IssueRecord;
  onViewDetails: (action?: string) => void;
}

interface SheetItemProps {
  item: MenuItem;
  isTakeActionExpanded: boolean;
  onTakeActionClick: () => void;
  onClick: () => void;
}

function SheetItem({ item, isTakeActionExpanded, onTakeActionClick, onClick }: SheetItemProps) {
  const isTakeAction = item.label === "Take Action";

  return (
    <Flex
      px={item.isSubItem ? 10 : 4}
      py={item.isSubItem ? 3 : 3.5}
      alignItems="center"
      gap={3}
      cursor="pointer"
      borderRadius="10px"
      bg="transparent"
      color="#102A3C"
      onClick={() => {
        if (isTakeAction) {
          onTakeActionClick();
        } else {
          onClick();
        }
      }}
      _active={{
        bg: item.isSubItem ? "#EEF2F7" : "#F5F7FA",
      }}
    >
      {item.icon && (
        typeof item.icon === "string" ? (
          <Box w="20px" h="20px" display="flex" alignItems="center" justifyContent="center" flexShrink={0}>
            <img
              src={item.icon}
              alt=""
              style={{ maxWidth: '100%', maxHeight: '100%' }}
            />
          </Box>
        ) : (
          <item.icon size={20} strokeWidth={1.8} />
        )
      )}
      <Text
        fontSize="15px"
        fontWeight={item.isSubItem ? 400 : 500}
        flex="1"
        color={item.isSubItem ? "#4A5565" : "#102A3C"}
      >
        {item.label}
      </Text>
      {isTakeAction && (
        <Box as="span" color="#7890A2">
          {isTakeActionExpanded ? <ChevronUp size={18} /> : <ChevronRight size={18} />}
        </Box>
      )}
    </Flex>
  );
}

export function MobileActionSheet({
  isOpen,
  onClose,
  activeTab,
  isStaff,
  item,
  onViewDetails,
}: MobileActionSheetProps) {
  const [isTakeActionExpanded, setIsTakeActionExpanded] = useState(false);

  const isFeatureTab = activeTab === "Feature Request";
  const isClosedTab = activeTab === "Closed Issues";

  const handleItemClick = (label: string) => {
    const actionMap: Record<string, string> = {
      "Approve": "approve",
      "Reject": "reject",
      "Accept Request": "approve",
      "Reject Request": "reject",
      "Defer Request": "defer",
      "Reopen Issue": "reopen",
      "Mark as Under Review": "under_review",
      "Mark as Implemented": "implemented",
      "Defer": "defer",
      "View Request Details": "",
      "View Issue Details": "",
    };

    if (item.status === "Pending Closure") {
      actionMap["Approve"] = "approve_closure";
      actionMap["Reject"] = "reject_closure";
    }

    if (label in actionMap) {
      onViewDetails(actionMap[label]);
      onClose();
    }
  };

  let menuItems: MenuItem[] = [];

  if (isClosedTab) {
    menuItems = [
      ...(item.status === "Pending Closure" ? [
        { label: "Approve", icon: tickDouble, hoverIcon: tickDouble2 },
        { label: "Reject", icon: XCircle },
      ] : []),
      { label: "Reopen Issue", icon: RotateCcw },
    ];
  } else if (isFeatureTab && !isStaff) {
    menuItems = [
      { label: "View Request Details", icon: Eye },
      { label: "Mark as Under Review", icon: tickDouble, hoverIcon: tickDouble2 },
      { label: "Take Action", icon: LayoutGrid },
      ...(isTakeActionExpanded ? [
        { label: "Accept Request", isSubItem: true, icon: tickDouble, hoverIcon: tickDouble2 },
        { label: "Reject Request", isSubItem: true, icon: XCircle },
        { label: "Defer Request", isSubItem: true, icon: Clock },
      ] : []),
      { label: "Mark as Implemented", icon: tickDouble, hoverIcon: tickDouble2 },
    ];
  } else if (isFeatureTab && isStaff) {
    menuItems = [
      { label: "View Request Details", icon: Eye },
    ];
  } else {
    menuItems = [
      { label: "View Issue Details", icon: Eye },
      { label: "Reopen Issue", icon: RotateCcw },
    ];
  }

  return (
    <MobileSheet isOpen={isOpen} onClose={onClose}>
      {/* Menu items */}
      <Box px={3} pb={2}>
        {menuItems.map((menuItem, index) => (
          <SheetItem
            key={index}
            item={menuItem}
            isTakeActionExpanded={isTakeActionExpanded}
            onTakeActionClick={() => setIsTakeActionExpanded(!isTakeActionExpanded)}
            onClick={() => handleItemClick(menuItem.label)}
          />
        ))}
      </Box>
    </MobileSheet>
  );
}
