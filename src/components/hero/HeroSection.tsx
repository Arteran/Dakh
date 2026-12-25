import { useRef } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { useSectionScene } from '@/hooks/useSectionScene';
import { createHeroScene } from '@/scene/sections/hero/scene';
import './hero.scss';

export function HeroSection() {
  const sunRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const { sectionRef, slotRef } = useSectionScene('hero', (ctx) =>
    createHeroScene(ctx, { sun: sunRef.current!, veil: veilRef.current! }),
  );

  return (
    <section ref={sectionRef} id="hero">
      <div className="hero__sky" aria-hidden="true">
        <div ref={veilRef} className="hero__veil" />
        <div ref={sunRef} className="hero__sun" />
      </div>
      <h1>
        <span>Один день</span> <span>на вашому</span> <span>даху</span>
      </h1>
      <div ref={slotRef} className="hero__house" data-slot />
      <div className="hero__text">
        <p className="lead">
          <strong>Ставимо сонячні станції на приватні будинки.</strong> Прогорніть від світанку до
          ночі й подивіться, як сонце заряджає будинок.
        </p>
        <ButtonLink href="#estimate">Порахувати мій дах</ButtonLink>
      </div>
      <a className="hero__next" href="#panels">
        Гортайте вниз: о 10:00 ляжуть панелі
      </a>
    </section>
  );
}
