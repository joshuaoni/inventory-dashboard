import { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Box, Flex, Text } from '@chakra-ui/react';
import type { Project } from '../../store/projectStore';

const STATUS_BADGE_STYLES: Record<string, { bg: string; color: string }> = {
  'Incoming':       { bg: '#E8EEF2', color: '#3E5A6B' },
  'In Progress':    { bg: '#FFFAED', color: '#E4A614' },
  'In Review':      { bg: '#FFFAED', color: '#E4A614' },
  'Approved':       { bg: '#ECFAF2', color: '#18AD6E' },
  'Paused':         { bg: '#FFF3CD', color: '#D97706' },
  'On Hold':        { bg: '#FFF3CD', color: '#D97706' },
  'Transferred':    { bg: '#E8EEF2', color: '#3E5A6B' },
  'Completed':      { bg: '#ECFDF5', color: '#059669' },
  'Delivered':      { bg: '#ECFDF5', color: '#059669' },
  'Rejected':       { bg: '#FEF0F0', color: '#A02020' },
};

export function getStatusBadgeStyle(status: string): { bg: string; color: string } {
  return STATUS_BADGE_STYLES[status] ?? { bg: '#F1F5F9', color: '#64748B' };
}

function formatDate(val?: string): string {
  if (!val) return '—';
  const d = new Date(val);
  if (isNaN(d.getTime())) return val;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
}

interface MenuItem {
  label: string;
  onClick: () => void;
  isDanger?: boolean;
}

interface ProjectCardProps {
  project: Project;
  statusLabel: string;
  workstationName?: string;
  menuItems?: MenuItem[];
  extra?: React.ReactNode;
}

export function ProjectCard({
  project,
  statusLabel,
  workstationName,
  menuItems = [],
  extra,
}: ProjectCardProps) {
  const badge = getStatusBadgeStyle(statusLabel);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const menuBtnRef = useRef<HTMLDivElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handle = (e: MouseEvent) => {
      if (
        menuPanelRef.current?.contains(e.target as Node) ||
        menuBtnRef.current?.contains(e.target as Node)
      )
        return;
      setMenuOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [menuOpen]);

  const openMenu = () => {
    if (!menuBtnRef.current) return;
    const rect = menuBtnRef.current.getBoundingClientRect();
    setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    setMenuOpen((v) => !v);
  };

  return (
    <>
      <Box
        bg="white"
        border="2px solid #E7EBF0"
        borderRadius="17px"
        overflow="hidden"
        mb={4}>
        {/* Top row: badge + menu */}
        <Flex justify="space-between" align="center" px={4} pt={4} pb={2}>
          <Box
            px={2}
            py={0.5}
            borderRadius="8px"
            bg={badge.bg}
            display="inline-flex"
            alignItems="center">
            <Text fontSize="12px" fontWeight={500} color={badge.color}>
              {statusLabel}
            </Text>
          </Box>
          {menuItems.length > 0 && (
            <Box ref={menuBtnRef} cursor="pointer" onClick={openMenu} p={1}>
              <Flex direction="column" gap="3px" align="center" justify="center">
                {[0, 1, 2].map((i) => (
                  <Box key={i} w="4px" h="4px" borderRadius="full" bg="#8C9BB0" />
                ))}
              </Flex>
            </Box>
          )}
        </Flex>

        {/* Body */}
        <Box px={4} pb={4}>
          <Text
            fontSize="22px"
            fontWeight={600}
            color="#102A3C"
            letterSpacing="-0.44px"
            mb={3}>
            {project.name}
          </Text>
          <Flex gap={6} mb={2} wrap="wrap">
            <Box>
              <Text fontSize="14px" fontWeight={500} color="#102A3C">
                Qty Ordered:
              </Text>
              <Text fontSize="14px" color="#3C5470">
                {project.quantity ?? 0} Units
              </Text>
            </Box>
            {workstationName && (
              <Box>
                <Text fontSize="14px" fontWeight={500} color="#102A3C">
                  Assigned Workstation:
                </Text>
                <Text fontSize="14px" color="#3C5470">
                  {workstationName}
                </Text>
              </Box>
            )}
          </Flex>
          <Flex gap={6} wrap="wrap">
            <Box>
              <Text fontSize="14px" fontWeight={500} color="#102A3C">
                Start Date:
              </Text>
              <Text fontSize="14px" color="#3C5470">
                {formatDate(project.dateStarted)}
              </Text>
            </Box>
            <Box>
              <Text fontSize="14px" fontWeight={500} color="#102A3C">
                End date:
              </Text>
              <Text fontSize="14px" color="#3C5470">
                {formatDate(project.deadline)}
              </Text>
            </Box>
          </Flex>
          {extra}
        </Box>
      </Box>

      {menuOpen &&
        menuPos &&
        createPortal(
          <Box
            ref={menuPanelRef}
            position="fixed"
            style={{ top: `${menuPos.top}px`, right: `${menuPos.right}px` }}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="10px"
            boxShadow="0 4px 16px rgba(0,0,0,0.1)"
            zIndex={9999}
            minW="160px"
            py={1}>
            {menuItems.map((item) => (
              <Box
                key={item.label}
                px={4}
                py={2.5}
                cursor="pointer"
                _hover={{ bg: '#F7F9FC' }}
                onClick={() => {
                  setMenuOpen(false);
                  item.onClick();
                }}>
                <Text
                  fontSize="14px"
                  color={item.isDanger ? '#EF4444' : '#111723'}
                  fontWeight={400}>
                  {item.label}
                </Text>
              </Box>
            ))}
          </Box>,
          document.body,
        )}
    </>
  );
}
