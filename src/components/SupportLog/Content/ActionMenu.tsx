import { Box, Flex, Text, Portal, useDisclosure, useMediaQuery } from "@chakra-ui/react";
import { 
  Eye, 
  RotateCcw,  
  LayoutGrid, 
  XCircle, 
  ChevronRight,
  ChevronUp,
  MoreHorizontal 
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import tickDouble from '../../../assets/icons/tick-double.svg';
import type { IssueRecord } from "../../SupportLog/types";
import tickDouble2 from '../../../assets/icons/tick-double-02.svg';
import { MobileActionSheet } from "../mobile/MobileActionSheet";

interface MenuItem {
  label: string;
  icon?: any;
  hoverIcon?: any;
  isSubItem?: boolean;
}

interface SupportActionMenuProps {
  activeTab: string;
  isStaff: boolean;
  item: IssueRecord;
  onViewDetails: (action?: string) => void;
}

function SupportActionMenuItem({ 
  item, 
  isTakeActionExpanded, 
  onTakeActionClick,
  onClick
}: { 
  item: MenuItem; 
  isTakeActionExpanded: boolean;
  onTakeActionClick: (e: React.MouseEvent) => void;
  onClick: () => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const isTakeAction = item.label === "Take Action";

  const currentIcon = isHovered && item.hoverIcon ? item.hoverIcon : item.icon;

  return (
    <Flex
      px={item.isSubItem ? 10 : 4} 
      py={item.isSubItem ? 2 : 3}
      alignItems="center"
      gap={3}
      bg="transparent"
      color="#102A3C"
      borderRadius="8px"
      cursor="pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => {
        if (isTakeAction) {
          onTakeActionClick(e);
        } else {
          onClick();
        }
      }}
      _hover={{
        bg: item.isSubItem ? "#EEF2F7" : "#102A3C",
        color: item.isSubItem ? "#102A3C" : "white",
      }}
    >
      {currentIcon && (
        typeof currentIcon === "string" ? (
          <Box w="18px" h="18px" display="flex" alignItems="center" justifyContent="center">
            <img src={currentIcon} alt="" style={{ maxWidth: '100%', maxHeight: '100%' }} />
          </Box>
        ) : (
          <item.icon size={18} />
        )
      )}
      <Text fontSize="14px" fontWeight={item.isSubItem ? 400 : 500} flex="1">
        {item.label}
      </Text>
      {isTakeAction && (
        <Box as="span" color="inherit">
          {isTakeActionExpanded ? <ChevronUp size={16} /> : <ChevronRight size={16} />}
        </Box>
      )}
    </Flex>
  );
}

export function SupportActionMenu({ activeTab, isStaff, item, onViewDetails }: SupportActionMenuProps) {
  const { open, onToggle, onClose } = useDisclosure();
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");
  const [isTakeActionExpanded, setIsTakeActionExpanded] = useState(false);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isFeatureTab = activeTab === "Feature Request";
  const isClosedTab = activeTab === "Closed Issues";

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isMobile) {
      setMobileSheetOpen(true);
      return;
    }
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const spaceBelow = windowHeight - rect.bottom;

      if (spaceBelow < 300 && rect.top > spaceBelow) {
        setPlacement("top");
        setMenuPos({
          top: rect.top - 8,
          left: rect.left - 200, 
        });
      } else {
        setPlacement("bottom");
        setMenuPos({
          top: rect.bottom + 8,
          left: rect.left - 200, 
        });
      }
    }
    onToggle();
  };

  const handleItemClick = (label: string) => {
    const actionMap: Record<string, string> = {
      "Approve": "approve",
      "Reject": "reject",
      "Reopen Issue": "reopen",
      "Mark as Under Review": "under_review",
      "Mark as Implemented": "implemented",
      "Defer": "defer",
      "View Request Details": "",
      "View Issue Details": ""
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

  useEffect(() => {
    if (!open) {
      setIsTakeActionExpanded(false);
      return;
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, onClose]);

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
        { label: "Approve", isSubItem: true },
        { label: "Reject", isSubItem: true },
        { label: "Defer", isSubItem: true },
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
    <>
      <Box ref={triggerRef} onClick={handleToggle} cursor="pointer">
        <MoreHorizontal size={20} color="#111723" />
      </Box>

      {/* Desktop dropdown */}
      {!isMobile && open && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${menuPos.top}px`}
            left={`${menuPos.left}px`}
            transform={placement === "top" ? "translateY(-100%)" : "none"}
            bg="white"
            borderRadius="12px"
            boxShadow="0 8px 24px rgba(0,0,0,0.12)"
            transition="transform 0.2s ease-out"
            zIndex={9999}
            minW="220px"
            overflow="hidden"
            p={1.5}
          >
            {menuItems.map((menuItem, index) => (
              <SupportActionMenuItem 
                key={index} 
                item={menuItem} 
                isTakeActionExpanded={isTakeActionExpanded}
                onTakeActionClick={(e) => {
                  e.stopPropagation();
                  setIsTakeActionExpanded(!isTakeActionExpanded);
                }}
                onClick={() => handleItemClick(menuItem.label)}
              />
            ))}
          </Box>
        </Portal>
      )}

      {/* Mobile bottom sheet */}
      {isMobile && (
        <MobileActionSheet
          isOpen={mobileSheetOpen}
          onClose={() => setMobileSheetOpen(false)}
          activeTab={activeTab}
          isStaff={isStaff}
          item={item}
          onViewDetails={onViewDetails}
        />
      )}
    </>
  );
}
