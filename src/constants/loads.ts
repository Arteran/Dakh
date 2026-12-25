/** What the sun can feed, in the order the line reaches it. Every package reaches further than the one before. */
export const LOADS = [
  { id: 'light', label: 'Світло' },
  { id: 'fridge', label: 'Холодильник' },
  { id: 'stove', label: 'Плита' },
  { id: 'battery', label: 'Батарея' },
] as const;

export type LoadId = (typeof LOADS)[number]['id'];
