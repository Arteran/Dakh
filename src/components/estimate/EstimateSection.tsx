import { useEffect, useRef } from 'react';
import { FormProvider } from 'react-hook-form';
import { sectionView } from '@/constants/sections';
import { useEstimateForm } from '@/hooks/useEstimateForm';
import { useSectionScene } from '@/hooks/useSectionScene';
import { createEstimateScene } from '@/scene/sections/estimate/scene';
import './estimate.scss';
import { EstimateForm } from './EstimateForm';
import { EstimateResult } from './EstimateResult';

const { zoom } = sectionView('estimate').pose;

export function EstimateSection() {
  const { form, answer, send, goBack } = useEstimateForm();
  const sideRef = useRef<HTMLDivElement>(null);
  const { stage, sectionRef, slotRef, sceneRef } = useSectionScene('estimate', (ctx) =>
    createEstimateScene(ctx, { side: sideRef.current!, zoom }),
  );
  const sentCount = answer?.request.panelCount ?? null;

  useEffect(() => {
    sceneRef.current?.showFigure(sentCount);
    // On a phone the house is above the form: bring it back, the ending happens over its roof
    if (sentCount && slotRef.current && slotRef.current.getBoundingClientRect().top < 0) {
      const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      sectionRef.current?.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth' });
    }
  }, [stage, sentCount, sceneRef, slotRef, sectionRef]);

  return (
    <section ref={sectionRef} id="estimate">
      <div className="wrap estimate">
        <div ref={slotRef} data-slot />
        <div ref={sideRef} className="estimate__side">
          <FormProvider {...form}>
            <EstimateForm isHidden={answer !== null} onSubmit={send} />
          </FormProvider>
          {answer && <EstimateResult answer={answer} onBack={goBack} />}
        </div>
      </div>
    </section>
  );
}
