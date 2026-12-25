import { CONTACTS } from '@/constants/contacts';
import { useMenu } from '@/contexts/MenuContext';
import './layout.css';
import { Logo } from './Logo';

/** `base`: the page of the sections, for links from other pages. */
export function Footer({ base = '' }: { base?: string }) {
  const { isMenuOpen } = useMenu();

  return (
    <footer className="site-footer" inert={isMenuOpen}>
      <div>
        <Logo base={base} />
        <span>Сонячні станції для приватних будинків</span>
        <a className="site-footer__phone" href={`tel:${CONTACTS.phone.replace(/\s/g, '')}`}>
          {CONTACTS.phone}
        </a>
        <span>{CONTACTS.city}</span>
        <a href={`${base}#hero`}>Почати день спочатку</a>
      </div>
    </footer>
  );
}
