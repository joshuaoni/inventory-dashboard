import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Box } from '@chakra-ui/react';
import { TableMenuItem, type TableMenuItemProps } from '../TableMenuItem';
import actionsIcon from '../../../assets/icons/actions-icon.svg';

interface TableActionMenuProps {
  items: TableMenuItemProps[];
  disabled?: boolean;
}

export function TableActionMenu({ items, disabled = false }: TableActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node) || triggerRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuH = items.length * 50;
      const top = window.innerHeight - rect.bottom < menuH ? rect.top - menuH - 4 : rect.bottom + 4;
      setPos({ top, right: window.innerWidth - rect.right });
    }
    setOpen((p) => !p);
  };

  return (
    <Box display="inline-block">
      <Box
        ref={triggerRef} onClick={toggle} display="inline-block"
        opacity={disabled ? 0.5 : 1} cursor={disabled ? 'default' : 'pointer'}
      >
        <img src={actionsIcon} alt="" width={20} height={20} style={{ display: 'block' }} />
      </Box>
      {open && pos && createPortal(
        <Box
          ref={menuRef}
          position="fixed"
          style={{ top: `${pos.top}px`, right: `${pos.right}px` }}
          bg="white" border="1px solid #E2E8F0" borderRadius="10px"
          boxShadow="0 8px 24px rgba(0,0,0,0.12)"
          zIndex={9999} minW="190px" py={1} px={2}
        >
          {items.map((item, i) => (
            <TableMenuItem
              key={i}
              {...item}
              onClick={(e) => { setOpen(false); setPos(null); item.onClick(e); }}
            />
          ))}
        </Box>,
        document.body,
      )}
    </Box>
  );
}
