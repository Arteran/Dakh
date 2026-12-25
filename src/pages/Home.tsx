import { type ComponentType, useLayoutEffect } from 'react';
import { EstimateSection } from '@/components/estimate/EstimateSection';
import { HeroSection } from '@/components/hero/HeroSection';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { LeadIn } from '@/components/layout/LeadIn';
import { OutageSection } from '@/components/outage/OutageSection';
import { PackagesSection } from '@/components/packages/PackagesSection';
import { PanelsSection } from '@/components/panels/PanelsSection';
import { useMenu } from '@/contexts/MenuContext';
import { LEAD_IN, SHOWN_SECTIONS } from '@/lib/shown-sections';
import type { SectionId } from '@/types/scene';

const COMPONENTS: Record<SectionId, ComponentType> = {
  hero: HeroSection,
  panels: PanelsSection,
  packages: PackagesSection,
  outage: OutageSection,
  estimate: EstimateSection,
};

export function Home() {
  const { isMenuOpen } = useMenu();

  // The browser looks for the #link before the sections are there
  useLayoutEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <Header sections={SHOWN_SECTIONS} />
      <main inert={isMenuOpen}>
        {LEAD_IN && <LeadIn id={LEAD_IN.id} />}
        {SHOWN_SECTIONS.map(({ id }) => {
          const Section = COMPONENTS[id];
          return <Section key={id} />;
        })}
      </main>
      <Footer />
    </>
  );
}
