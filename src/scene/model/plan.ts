/** Measurements shared by the shell, the interior and the light spill. World units. */
export const HOUSE = {
  x0: -1.35,
  x1: 0.65,
  z0: -0.45,
  z1: 1.15,
  eave: 1.1,
  wall: 0.06,
  floor: 0.06,
  ridgeY: 1.86,
  ridgeZ: 0.35,
};
export const HX = (HOUSE.x0 + HOUSE.x1) / 2;
export const SLOPE = Math.atan2(0.75, 0.8);
/** How far the south slope lifts when the house opens. */
export const LIFT = 0.62;
export const WINDOW = { y: 0.64, h: 0.44 };
export const FRONT_WINDOWS = [
  { x: HX - 0.6, w: 0.44 },
  { x: HX + 0.6, w: 0.44 },
];
/** Centres along z. */
export const EAST_WINDOWS = [
  { z: 0.08, w: 0.36 },
  { z: 0.74, w: 0.36 },
];
export const WEST_WINDOWS = [{ z: 0.62, w: 0.4 }];
export const KITCHEN_WINDOW = { x: 0.1, y: 0.7, w: 0.26, h: 0.28 };
export const DOOR = { x: HX, w: 0.36, top: 0.8 };
/** Panels on the south slope, in its frame: rows go down from the ridge. dx, dz: distance between centres; w, d: size of a panel; top: from the ridge to the first row. */
export const PANEL_GRID = { cols: 6, rows: 3, dx: 0.372, dz: 0.402, w: 0.358, d: 0.388, top: 0.27 };
/** Pendant lamp over the coffee table. */
export const LAMP = { x: -0.22, y: 0.84, z: 0.66 };
export const STREET_LAMP = { x: 2.3, y: 0.98, z: 0.02 };
export const TREES = [
  { x: 1.62, z: 1.12, s: 1.1 },
  { x: -2.1, z: 1.22, s: 0.86 },
  { x: 0.72, z: -1.62, s: 0.95 },
  { x: -0.55, z: -1.75, s: 0.8 },
];
