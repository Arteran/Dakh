/** The part of the way over which the house comes off its slot, and later settles into the next one. */
const EASE = 0.12;

/**
 * Height of the house on its way, in screens. It leaves the slot at the speed of the page, slows down, drifts evenly
 * and picks up the speed of the page again. Blending the two slots instead would throw it up, down and up again.
 * u: 0..1, the way passed; shift: how much lower the next slot is.
 */
function drift(u: number, shift: number) {
  const speed = (shift + EASE) / (1 - EASE);
  const bend = (speed + 1) / (2 * EASE);
  const left = 1 - u;
  if (u < EASE) return bend * u * u - u;
  if (left < EASE) return shift + left - bend * left * left;
  return bend * EASE * EASE - EASE + speed * (u - EASE);
}

interface Flight {
  /** 0..1, how far the next section has come up the screen. */
  way: number;
  /** Centres of the two slots on the screen now, px. */
  fromY: number;
  toY: number;
  /** Half the height of the house, px. */
  half: number;
  screen: number;
}

/** Where the centre of the house is on its way from one slot to the next, px. */
export function flightHeight({ way, fromY, toY, half, screen }: Flight) {
  if (way === 0) return fromY;
  if (way === 1) return toY;
  // Where the slots stand when the house leaves one and reaches the other
  const start = fromY + way * screen;
  const end = toY - (1 - way) * screen;
  const gone = start + half;
  const comes = end - half;
  // On a phone one slot may leave the screen before the next one enters: then the house goes with the first
  // and comes with the second, instead of flying over the text between them
  if (gone < comes) return way * screen < (gone + comes) / 2 ? fromY : toY;
  return start + screen * drift(way, (end - start) / screen);
}
