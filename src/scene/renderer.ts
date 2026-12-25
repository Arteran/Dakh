import { ACESFilmicToneMapping, PCFShadowMap, WebGLRenderer } from 'three';

/** Null when the browser cannot draw in 3D. The page still has to work: the text and the form do not need the house. */
export function createRenderer(canvas: HTMLCanvasElement) {
  try {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    return renderer;
  } catch (error) {
    console.warn('The house is not shown: WebGL is not available.', error);
    return null;
  }
}
