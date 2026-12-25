import type { Group, Object3D } from 'three';
import type { Choices } from './choices';

export type SectionId = 'hero' | 'panels' | 'packages' | 'outage' | 'estimate';

/** What the scene shows. The stage blends the values of neighbouring sections on scroll. */
export interface SceneState {
  /** Local time, 0..24. Drives the sun and the light of the sky. */
  hour: number;
  /** 0 = bare roof, 1 = the chosen panels are all laid. */
  panels: number;
  /** 0 = closed house, 1 = front wall lowered, interior visible. */
  open: number;
  /** Lights inside the visitor's house, 0..1. */
  home: number;
  /** Lights in neighbouring houses, 0..1 (multiplied by gridPower). */
  neighbors: number;
}

/** How the camera looks at the house. Radians; zoom 1 fits the island into the section slot. */
export interface Pose {
  yaw: number;
  pitch: number;
  zoom: number;
}

/** How a section sees the house until something on the page changes it. */
export interface SectionView {
  id: SectionId;
  /** Text for the navigation; omit to leave the section out of the menu. */
  nav?: string;
  scene: SceneState;
  pose: Pose;
}

export type AnchorName = 'ridge' | 'battery' | 'fridge' | 'lamp' | 'router';

export interface HouseModel {
  /** Ground level is y = 0, south (+z) faces the viewer, the roof ridge runs along x. */
  root: Group;
  /** The part of the roof that carries the panels and lifts when the house opens. Origin on the ridge, z runs down the slope. */
  southSlope: Object3D;
  /** Empty objects to pin labels or effects to. */
  anchors: Record<AnchorName, Object3D>;
  /** Called every frame with blended values. Returns true when the shadows have to be drawn again. */
  apply(state: SceneState, choices: Choices, dt: number, time: number): boolean;
}

export interface FrameInfo {
  /** 0..1: how much of the scene belongs to this section now. */
  weight: number;
  state: SceneState;
  choices: Choices;
  dt: number;
  time: number;
  reducedMotion: boolean;
  /** The section and its slot on the screen. Use these instead of reading the layout again. */
  rect: DOMRect;
  slotRect: DOMRect;
}

/** The 3D side of a section: what it adds to the house and moves on every frame. */
export interface SectionScene {
  /** Runs on every frame while the section is near. */
  frame(info: FrameInfo): void;
  /** Takes back listeners and observers. The stage removes the 3D objects by itself. */
  dispose?(): void;
}

export interface SectionContext {
  el: HTMLElement;
  /** The house is drawn in the centre of this element. */
  slot: HTMLElement;
  house: HouseModel;
  /** The scene of this section, a live copy: change it to move the sun or anything else while the page is open. */
  scene: SceneState;
  /** Section-only 3D objects. Hidden automatically while weight is 0. */
  extras: Group;
  /** Screen position (CSS px, relative to the viewport) of a point in the scene. */
  project(object: Object3D): { x: number; y: number; visible: boolean };
}
