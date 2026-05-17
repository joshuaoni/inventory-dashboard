import { useState, useRef, useEffect, useCallback } from "react";

export interface MenuPosition {
  top: number;
  left: number;
}

interface UsePortalMenuOptions {
  leftOffset?: number;
}

interface UsePortalMenuReturn {
  menuOpen: boolean;
  menuPos: MenuPosition | null;
  triggerRef: React.RefObject<HTMLDivElement | null>;
  menuRef: React.RefObject<HTMLDivElement | null>;
  toggleMenu: () => void;
  closeMenu: () => void;
}

export function usePortalMenu({
  leftOffset = 0,
}: UsePortalMenuOptions = {}): UsePortalMenuReturn {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as Node) ||
        triggerRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const toggleMenu = useCallback(() => {
    if (!menuOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 8,
        left: rect.left + leftOffset,
      });
    }
    setMenuOpen((prev) => !prev);
  }, [menuOpen, leftOffset]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return { menuOpen, menuPos, triggerRef, menuRef, toggleMenu, closeMenu };
}
