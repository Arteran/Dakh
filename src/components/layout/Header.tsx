import clsx from 'clsx';
import { type KeyboardEvent, type MouseEvent, useRef } from 'react';
import { SECTIONS } from '@/constants/sections';
import { useMenu } from '@/contexts/MenuContext';
import './layout.scss';
import { Logo } from './Logo';

const LINKS = SECTIONS.filter((section) => section.nav);

export function Header() {
  const { isMenuOpen, toggleMenu, closeMenu } = useMenu();
  const buttonRef = useRef<HTMLButtonElement>(null);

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
      className={clsx('site-header', { 'is-open': isMenuOpen })}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      <Logo />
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
      <nav id="site-nav" aria-label="Головне меню" onClick={closeMenu}>
        {LINKS.map(({ id, nav }) => (
          <a key={id} href={`#${id}`}>
            {nav}
          </a>
        ))}
      </nav>
    </header>
  );
}
