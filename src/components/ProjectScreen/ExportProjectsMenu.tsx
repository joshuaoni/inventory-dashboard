import { useState, useRef, useEffect } from 'react';
import { Box, Flex, Text, Portal } from '@chakra-ui/react';
import { ChevronDown } from 'lucide-react';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import type { Project } from '../../store/projectStore';
import {
  downloadProjectsCsv,
  downloadProjectsPdf,
  downloadProjectsXlsx,
} from '../../utils/exportProjects';

interface ExportProjectsMenuProps {
  projects: Project[];
  filenameSlug: string;
  isMobile?: boolean;
}

type ExportFormat = 'csv' | 'xlsx' | 'pdf';

const FORMATS: {
  id: ExportFormat;
  title: string;
  extension: string;
  blurb: string;
}[] = [
  {
    id: 'csv',
    title: 'CSV',
    extension: '.csv',
    blurb: 'Comma-separated text. Opens in Excel, Google Sheets, or any editor.',
  },
  {
    id: 'xlsx',
    title: 'Excel',
    extension: '.xlsx',
    blurb: 'Native Microsoft Excel workbook with a Projects sheet.',
  },
  {
    id: 'pdf',
    title: 'PDF',
    extension: '.pdf',
    blurb: 'Printable table; repeats header if the list spans pages.',
  },
];

export function ExportProjectsMenu({
  projects,
  filenameSlug,
  isMobile,
}: ExportProjectsMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(
    null
  );
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = 280;
      const left = Math.min(
        rect.left,
        window.innerWidth - menuWidth - 12
      );
      setMenuPos({ top: rect.bottom + 6, left: Math.max(8, left) });
    } else {
      setMenuPos(null);
    }
  }, [open]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as Node) ||
        triggerRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', onDown);
      return () => document.removeEventListener('mousedown', onDown);
    }
  }, [open]);

  const run = async (format: ExportFormat) => {
    if (projects.length === 0 || busy) return;
    setBusy(format);
    try {
      if (format === 'csv') {
        downloadProjectsCsv(projects, filenameSlug);
      } else if (format === 'xlsx') {
        await downloadProjectsXlsx(projects, filenameSlug);
      } else {
        await downloadProjectsPdf(projects, filenameSlug);
      }
      setOpen(false);
    } catch (err) {
      console.error('Export failed', err);
      window.alert(
        err instanceof Error
          ? `Export failed: ${err.message}`
          : 'Export failed. Please try again.'
      );
    } finally {
      setBusy(null);
    }
  };

  const disabled = projects.length === 0;

  return (
    <Box position="relative" display="inline-block" w={isMobile ? '100%' : 'auto'}>
      <Box ref={triggerRef} w={isMobile ? '100%' : 'auto'}>
        <Meta4ERPButton
          bg="white"
          color="#111723"
          border="1px solid #D1D5DC"
          _hover={{ bg: '#F5F5F5' }}
          width={isMobile ? '100%' : 'auto'}
          py="8px"
          disabled={disabled}
          onClick={() => !disabled && setOpen((o) => !o)}
          display="flex"
          alignItems="center"
          justifyContent="center"
          gap={2}
        >
          Export
          <ChevronDown size={16} aria-hidden />
        </Meta4ERPButton>
      </Box>

      {open && menuPos && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${menuPos.top}px`}
            left={`${menuPos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="10px"
            boxShadow="0 8px 24px rgba(0,0,0,0.12)"
            zIndex={9999}
            w="min(320px, calc(100vw - 24px))"
            py={1}
            maxH="min(70vh, 360px)"
            overflowY="auto"
          >
            <Text
              px={3}
              pt={2}
              pb={1}
              fontSize="11px"
              fontWeight={600}
              color="#4A5565"
              textTransform="uppercase"
              letterSpacing="0.04em"
            >
              Choose format
            </Text>
            {FORMATS.map((f) => (
              <Box
                key={f.id}
                px={3}
                py={2.5}
                cursor={busy ? 'wait' : 'pointer'}
                opacity={busy && busy !== f.id ? 0.5 : 1}
                _hover={busy ? {} : { bg: '#F8FAFF' }}
                onClick={() => run(f.id)}
                borderTop="1px solid #F1F5F9"
              >
                <Flex justify="space-between" align="baseline" gap={2} mb={0.5}>
                  <Text fontSize="14px" fontWeight={600} color="#111723">
                    {f.title}
                  </Text>
                  <Text fontSize="12px" color="#64748B" fontFamily="mono">
                    {f.extension}
                  </Text>
                </Flex>
                <Text fontSize="12px" color="#4A5565" lineHeight="1.4">
                  {busy === f.id ? 'Preparing download…' : f.blurb}
                </Text>
              </Box>
            ))}
          </Box>
        </Portal>
      )}
    </Box>
  );
}
