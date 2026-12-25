import { useLayoutEffect } from 'react';
import { EstimateSection } from '@/components/estimate/EstimateSection';
import { HeroSection } from '@/components/hero/HeroSection';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { OutageSection } from '@/components/outage/OutageSection';
import { PackagesSection } from '@/components/packages/PackagesSection';
import { PanelsSection } from '@/components/panels/PanelsSection';
import { useMenu } from '@/contexts/MenuContext';

export function Home() {
  const { isMenuOpen } = useMenu();

  // The browser looks for the #link before the sections are there
  useLayoutEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <Header />
      <main inert={isMenuOpen}>
        <HeroSection />
        <PanelsSection />
        <PackagesSection />
        <OutageSection />
        <EstimateSection />
      </main>
      <Footer />
    </>
  );
}
