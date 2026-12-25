import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

interface MenuContextType {
  /** The menu of a phone covers the page: everything behind it is only seen. */
  isMenuOpen: boolean;
  toggleMenu: () => void;
  closeMenu: () => void;
}

/** Wider than this the links are always visible, see layout.scss. */
const WIDE_SCREEN = '(min-width: 701px)';

const MenuContext = createContext<MenuContextType | null>(null);

export function MenuProvider({ children }: { children: ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const query = matchMedia(WIDE_SCREEN);
    const close = () => setIsMenuOpen(false);
    query.addEventListener('change', close);
    return () => query.removeEventListener('change', close);
  }, []);

  const value = useMemo(
    () => ({
      isMenuOpen,
      toggleMenu: () => setIsMenuOpen((isOpen) => !isOpen),
      closeMenu: () => setIsMenuOpen(false),
    }),
    [isMenuOpen],
  );

  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}

export function useMenu() {
  const context = useContext(MenuContext);
  if (!context) throw new Error('useMenu must be used within MenuProvider');
  return context;
}
