import { SECTIONS } from '@/constants/sections';
import type { SectionView } from '@/types/scene';

/**
 * ?only=panels shows one section, in development. The section before it stays as an empty lead-in,
 * so the scroll transition still plays.
 */
function pickSections(): { shown: SectionView[]; leadIn?: SectionView } {
  const only = import.meta.env.DEV ? new URLSearchParams(location.search).get('only') : null;
  const index = SECTIONS.findIndex((section) => section.id === only);
  if (index < 0) return { shown: SECTIONS };
  return { shown: [SECTIONS[index]], leadIn: SECTIONS[index - 1] };
}

export const { shown: SHOWN_SECTIONS, leadIn: LEAD_IN } = pickSections();
