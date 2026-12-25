export type PanelCount = 6 | 12 | 18;

/** Choices the visitor made. Shared by all sections and by the 3D house. */
export interface Choices {
  panelCount: PanelCount;
  /** 1 = the district has power, 0 = blackout. The model animates the change. */
  gridPower: 0 | 1;
}
