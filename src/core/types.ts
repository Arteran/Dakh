import type { Group, Object3D } from 'three';

export type SectionId = 'hero' | 'panels' | 'packages' | 'outage' | 'estimate';
export type PanelCount = 6 | 12 | 18;

/** What the scene shows. Every section declares one; the stage blends neighbours on scroll. */
export interface SceneState {
  /** Local time, 0..24. Drives sun, sky light and the clock. */
  hour: number;
  /** 0 = bare roof, 1 = the chosen panels are all laid. */
  panels: number;
  /** 0 = closed house, 1 = front wall lowered, interior visible. */
  open: number;
  /** Lights inside the visitor's house, 0..1. */
  home: number;
  /** Lights in neighbouring houses, 0..1 (multiplied by app.gridPower). */
  neighbors: number;
}

/** How the camera looks at the house. Radians; zoom 1 fits the island into the section slot. */
export interface Pose { yaw: number; pitch: number; zoom: number }

/** Choices the visitor made. Shared by all sections. */
export interface AppState {
  panelCount: PanelCount;
  /** 1 = the district has power, 0 = blackout. Animated value, see AppStore.set. */
  gridPower: number;
}

export type AnchorName = 'roof' | 'ridge' | 'chimney' | 'battery' | 'inverter' | 'fridge' | 'lamp' | 'router' | 'door' | 'tree' | 'neighbor';

export interface HouseModel {
  /** Ground level is y = 0, south (+z) faces the viewer, the roof ridge runs along x. */
  root: Group;
  /** Empty objects to pin labels or effects to. */
  anchors: Record<AnchorName, Object3D>;
  /** Called every frame with blended values. */
  apply(state: SceneState, app: AppState, dt: number, time: number): void;
}

export interface FrameInfo {
  /** 0..1: how much of the scene belongs to this section now. */
  weight: number;
  /** 0 when the section's top enters the screen, 1 when its bottom leaves. */
  progress: number;
  state: SceneState;
  dt: number;
  time: number;
  reducedMotion: boolean;
}

export interface SectionContext {
  el: HTMLElement;
  store: AppStore;
  house: HouseModel;
  /** Section-only 3D objects. Hidden automatically while weight is 0. */
  extras: Group;
  /** Screen position (CSS px, relative to the viewport) of a point in the scene. */
  project(object: Object3D): { x: number; y: number; visible: boolean };
}

export interface Section {
  id: SectionId;
  /** Text for the navigation; omit to leave the section out of the menu. */
  nav?: string;
  scene: SceneState;
  pose: Pose;
  /** Inner HTML of <section>. Must contain one element with data-slot: the house is drawn there. */
  html: string;
  mount?(ctx: SectionContext): void;
  frame?(info: FrameInfo, ctx: SectionContext): void;
}

export interface AppStore {
  readonly state: AppState;
  set(patch: Partial<AppState>): void;
  /** Runs now and after each change. Returns an unsubscribe function. */
  subscribe(fn: (state: AppState) => void): () => void;
}
