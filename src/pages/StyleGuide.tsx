import { Footer } from '@/components/layout/Footer';
import { GuideColors } from '@/components/styleguide/GuideColors';
import { GuideHero } from '@/components/styleguide/GuideHero';
import { GuideParts } from '@/components/styleguide/GuideParts';
import { GuideType } from '@/components/styleguide/GuideType';
import '@/components/styleguide/styleguide.css';

/** The design of the site, for development. Header, footer and components are the real ones, not copies. */
export function StyleGuide() {
  return (
    <>
      <GuideHero />
      <main>
        <GuideColors />
        <GuideType />
        <GuideParts />
      </main>
      <Footer base="/" />
    </>
  );
}
