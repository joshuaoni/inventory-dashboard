import { useState, useEffect } from "react";
import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { useLocation, useNavigate } from "react-router-dom";
import { LinkBox } from "../RouterLinkChakra";
import { useSidebarStore } from "../../store/sidebarStore";
import { useRecentItemsStore } from "../../store/recentItemsStore";
import collapseIcon from "../../assets/icons/door-icon.svg";
import homeIcon from "../../assets/icons/home-new.svg";
import userIcon from "../../assets/icons/user-account.svg";
import clockIcon from "../../assets/icons/clock-02.svg";
import dashboardIcon from "../../assets/icons/dashboard-icon.svg";
import projectsIcon from "../../assets/icons/projects-icon.svg";
import workstationIcon from "../../assets/icons/workstations-icon.svg";
import pendingApprovalsIcon from "../../assets/icons/pending-approval.svg";
import cautionIcon from "../../assets/icons/alert-02.png";
import eraseIcon from "../../assets/icons/erase-icon.svg";
import meta4Logo from "../../assets/meta4.png";

export const ICON_RAIL_W = "73px";
export const PANEL_W = "300px";
export const TOTAL_SIDEBAR_W = "373px";

const navRailItems = [
  { src: homeIcon, to: "/dashboard", label: "Dashboard" },
  { src: userIcon, to: "/personnels", label: "Personnel" },
  { src: clockIcon, to: "/activity-logs", label: "Activity Logs" },
];

const IconRail = () => {
  const location = useLocation();
  const { isExpanded, toggle } = useSidebarStore();

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      w={ICON_RAIL_W}
      h="100vh"
      bg="white"
      borderRight="1px solid #D1D5DC"
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap="20px"
      py="31px"
      zIndex={100}>
      <Box
        as="button"
        cursor="pointer"
        display="flex"
        alignItems="center"
        justifyContent="center"
        w="24px"
        h="24px"
        aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        onClick={toggle}
        opacity={0.7}
        _hover={{ opacity: 1 }}
        style={{
          transform: isExpanded ? "none" : "scaleX(-1)",
          transition: "transform 0.25s ease, opacity 0.15s",
        }}>
        <Image src={collapseIcon} alt="Toggle sidebar" w="24px" h="24px" />
      </Box>

      <Flex flexDirection="column" gap="16px" alignItems="center">
        {navRailItems.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <LinkBox key={item.to} to={item.to} aria-label={item.label}>
              <Box
                display="flex"
                alignItems="center"
                justifyContent="center"
                w="48px"
                h="48px"
                borderRadius="8px"
                bg={isActive ? "#111723" : "transparent"}
                _hover={isActive ? {} : { bg: "#F5F5F5" }}
                transition="background 0.15s">
                <Image
                  src={item.src}
                  alt={item.label}
                  w="24px"
                  h="24px"
                  filter={isActive ? "brightness(0) invert(1)" : "none"}
                />
              </Box>
            </LinkBox>
          );
        })}
      </Flex>
    </Box>
  );
};

// ─── Expanded Panel ───────────────────────────────────────────────────────────

interface SubmenuItem {
  id: string;
  label: string;
  to: string;
  onRemove?: (id: string) => void;
}

interface NavRowProps {
  src: string;
  label: string;
  to: string;
  isActive: boolean;
  subItems?: SubmenuItem[];
  isOpen?: boolean;
  onToggle?: () => void;
}

const NavRow = ({
  src,
  label,
  to,
  isActive,
  subItems,
  isOpen,
  onToggle,
}: NavRowProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const hasSubItems = !!subItems?.length;

  const handleClick = () => {
    if (hasSubItems && onToggle) {
      onToggle();
    }
    navigate(to);
  };

  return (
    <Box>
      <Flex
        as="button"
        w="100%"
        alignItems="center"
        gap="12px"
        px="12px"
        py="10px"
        borderRadius="4px"
        bg={isActive ? "#111723" : "transparent"}
        _hover={isActive ? {} : { bg: "#F5F5F5" }}
        transition="background 0.15s"
        cursor="pointer"
        onClick={handleClick}>
        <Image
          src={src}
          alt=""
          w="20px"
          h="20px"
          opacity={isActive ? 1 : 0.5}
          filter={isActive ? "brightness(0) invert(1)" : "none"}
          flexShrink={0}
        />
        <Text
          flex={1}
          fontSize="16px"
          fontWeight={isActive ? 600 : 400}
          color={isActive ? "white" : "#4A5565"}
          textAlign="left">
          {label}
        </Text>
      </Flex>

      {hasSubItems && (
        <Box
          overflow="hidden"
          style={{
            maxHeight: isOpen ? `${subItems!.length * 40 + 24}px` : "0px",
            transition: "max-height 0.25s ease",
          }}>
          <Flex flexDirection="column" gap="2px" pt="2px" pb="6px">
            {subItems!.map((sub) => {
              const isSubActive = location.pathname === sub.to;
              return (
                <LinkBox key={sub.id} to={sub.to}>
                  <Flex
                    className="group"
                    alignItems="flex-start"
                    pl="44px"
                    my="2px"
                    pr="12px"
                    py="8px"
                    gap="12px"
                    borderRadius="4px"
                    _hover={isSubActive ? {} : { bg: "#F5F5F5" }}
                    transition="background 0.15s">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      style={{ flexShrink: 0 }}>
                      <path
                        d="M2.66602 2V3.38461C2.66602 4.71857 2.66602 5.38555 2.7629 5.94363C3.29621 9.01567 5.93706 11.4251 9.30428 11.9116C9.91595 12 11.2039 12 12.666 12"
                        stroke={isSubActive ? "#111723" : "#8C9BB0"}
                        strokeWidth={isSubActive ? 2 : 1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M11.334 14C11.7385 13.6068 13.334 12.5602 13.334 12C13.334 11.4398 11.7385 10.3932 11.334 10"
                        stroke={isSubActive ? "#111723" : "#8C9BB0"}
                        strokeWidth={isSubActive ? 2 : 1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <Text
                      flex={1}
                      fontSize="14px"
                      fontWeight={isSubActive ? 600 : 400}
                      color={isSubActive ? "#111723" : "#8C9BB0"}>
                      {sub.label}
                    </Text>
                    {sub.onRemove && (
                      <Image
                        src={eraseIcon}
                        h="25px"
                        w="25px"
                        flexShrink={0}
                        opacity={0}
                        _groupHover={{ opacity: 1 }}
                        transition="opacity 0.15s"
                        cursor="pointer"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          sub.onRemove!(sub.id);
                        }}
                      />
                    )}
                  </Flex>
                </LinkBox>
              );
            })}
          </Flex>
        </Box>
      )}
    </Box>
  );
};

const AUTO_COLLAPSE_ROUTES = ["/personnels", "/activity-logs"];
const AUTO_EXPAND_ROUTES = ["/dashboard"];

const ExpandedPanel = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isExpanded, expand, collapse } = useSidebarStore();

  useEffect(() => {
    if (AUTO_COLLAPSE_ROUTES.includes(location.pathname)) {
      collapse();
    } else if (AUTO_EXPAND_ROUTES.includes(location.pathname)) {
      expand();
    }
  }, [location.pathname, expand, collapse]);
  const {
    recentWorkstations,
    recentProjects,
    removeRecentWorkstation,
    removeRecentProject,
  } = useRecentItemsStore();

  const onWorkstationRoute =
    location.pathname === "/workstations" ||
    location.pathname.startsWith("/workstation/");
  const onProjectRoute =
    location.pathname === "/projects" ||
    location.pathname.startsWith("/projects/");

  const [manualWorkstationsOpen, setManualWorkstationsOpen] = useState(false);
  const [manualProjectsOpen, setManualProjectsOpen] = useState(false);

  // Route presence forces open; manual state controls it when off the route
  const workstationsOpen = onWorkstationRoute || manualWorkstationsOpen;
  const projectsOpen = onProjectRoute || manualProjectsOpen;

  const activeWorkstationId = location.pathname.match(/^\/workstation\/([^/]+)/)?.[1] ?? null;
  const activeProjectId = location.pathname.match(/^\/projects\/([^/]+)/)?.[1] ?? null;

  const workstationSubItems: SubmenuItem[] = recentWorkstations.map((w) => ({
    id: w.id,
    label: w.name,
    to: `/workstation/${w.id}`,
    onRemove: (id: string) => {
      removeRecentWorkstation(id);
      if (id === activeWorkstationId) navigate('/workstations');
    },
  }));

  const projectSubItems: SubmenuItem[] = recentProjects.map((p) => ({
    id: p.id,
    label: p.name.length > 24 ? `${p.name.slice(0, 24)}…` : p.name,
    to: `/projects/${p.id}`,
    onRemove: (id: string) => {
      removeRecentProject(id);
      if (id === activeProjectId) navigate('/projects');
    },
  }));

  const navItems = [
    {
      src: dashboardIcon,
      to: "/dashboard",
      label: "Dashboard",
      isActive: location.pathname === "/dashboard",
    },
    {
      src: workstationIcon,
      to: "/workstations",
      label: "Workstations",
      isActive: onWorkstationRoute,
      subItems: workstationSubItems,
      isOpen: workstationsOpen,
      onToggle: () => setManualWorkstationsOpen((v: boolean) => !v),
    },
    {
      src: projectsIcon,
      to: "/projects",
      label: "Projects",
      isActive: onProjectRoute,
      subItems: projectSubItems,
      isOpen: projectsOpen,
      onToggle: () => setManualProjectsOpen((v: boolean) => !v),
    },
    {
      src: pendingApprovalsIcon,
      to: "/pending-requests",
      label: "Pending Approvals",
      isActive: location.pathname === "/pending-requests",
    },
    {
      src: cautionIcon,
      to: "/support-desk",
      label: "Support Desk",
      isActive: location.pathname === "/support-desk",
    },
  ];

  return (
    <Box
      position="fixed"
      top={0}
      left={ICON_RAIL_W}
      w={PANEL_W}
      h="100vh"
      bg="white"
      borderRight="1px solid #D1D5DC"
      display="flex"
      flexDirection="column"
      py="31px"
      px="16px"
      zIndex={99}
      overflow="hidden"
      style={{
        transform: isExpanded ? "translateX(0)" : `translateX(-${PANEL_W})`,
        opacity: isExpanded ? 1 : 0,
        pointerEvents: isExpanded ? "auto" : "none",
        transition: "transform 0.25s ease, opacity 0.2s ease",
      }}>
      <Box mb="32px" borderBottom="1px solid #E5E7EB" pb="16px">
        <Image src={meta4Logo} alt="Meta4 Logo" h="24px" objectFit="contain" />
      </Box>

      <Text
        fontSize="14px"
        color="#8C9BB0"
        fontWeight={600}
        mb="8px"
        textTransform="uppercase"
        letterSpacing="0.06em">
        General
      </Text>

      <Flex flexDirection="column" gap="2px" overflowY="auto">
        {navItems.map((item) => (
          <NavRow key={item.to} {...item} />
        ))}
      </Flex>
    </Box>
  );
};

// ─── Export ───────────────────────────────────────────────────────────────────

export const CollapsibleSideBar = () => {
  return (
    <>
      <IconRail />
      <ExpandedPanel />
    </>
  );
};
