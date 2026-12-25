import { useSectionScene } from '@/hooks/useSectionScene';
import type { SectionId } from '@/types/scene';

/** An empty place of the previous section, for ?only=<id>. */
export function LeadIn({ id }: { id: SectionId }) {
  const { sectionRef, slotRef } = useSectionScene(id, () => ({ frame: () => {} }));

  return (
    <section ref={sectionRef} className={`lead-in lead-in-${id}`}>
      <div ref={slotRef} data-slot />
    </section>
  );
}
