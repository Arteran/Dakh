import clsx from 'clsx';
import { type KeyboardEvent, type MouseEvent, useRef } from 'react';
import { useMenu } from '@/contexts/MenuContext';
import type { SectionView } from '@/types/scene';
import './layout.css';
import { Logo } from './Logo';

interface HeaderProps {
  sections: SectionView[];
  /** The page of the sections, for links from other pages. */
  base?: string;
}

export function Header({ sections, base = '' }: HeaderProps) {
  const { isMenuOpen, toggleMenu, closeMenu } = useMenu();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const links = sections.filter((section) => section.nav);
  const hasMenu = links.length > 1;

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !isMenuOpen) return;
    closeMenu();
    buttonRef.current?.focus();
  };

  // The shade over the page belongs to the header, so a tap on it is a tap on the header itself
  const handleClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) closeMenu();
  };

  return (
    <header
      className={clsx('site-header', { 'has-menu': hasMenu, 'is-open': isMenuOpen })}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      <Logo base={base} />
      {hasMenu && (
        <button
          ref={buttonRef}
          className="menu-btn"
          type="button"
          aria-controls="site-nav"
          aria-expanded={isMenuOpen}
          onClick={toggleMenu}
        >
          {isMenuOpen ? 'Закрити' : 'Меню'}
        </button>
      )}
      <nav id="site-nav" aria-label="Головне меню" onClick={closeMenu}>
        {links.map(({ id, nav }) => (
          <a key={id} href={`${base}#${id}`}>
            {nav}
          </a>
        ))}
      </nav>
    </header>
  );
}
