import type { Section } from '../core/types';
import { hero } from './hero';
import { panels } from './panels';
import { packages } from './packages';
import { outage } from './outage';
import { estimate } from './estimate';

/** The day, in page order. */
export const sections: Section[] = [hero, panels, packages, outage, estimate];
