import { CONTACTS } from '@/constants/contacts';
import { useMenu } from '@/contexts/MenuContext';
import './layout.scss';
import { Logo } from './Logo';

export function Footer() {
  const { isMenuOpen } = useMenu();

  return (
    <footer className="site-footer" inert={isMenuOpen}>
      <div>
        <Logo />
        <span>Сонячні станції для приватних будинків</span>
        <a className="site-footer__phone" href={`tel:${CONTACTS.phone.replace(/\s/g, '')}`}>
          {CONTACTS.phone}
        </a>
        <span>{CONTACTS.city}</span>
        <a href="#hero">Почати день спочатку</a>
      </div>
    </footer>
  );
}
