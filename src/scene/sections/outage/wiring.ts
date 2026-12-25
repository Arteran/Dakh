import {
  BufferAttribute,
  Color,
  CurvePath,
  Group,
  LineCurve3,
  Mesh,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
} from 'three';

type P = [number, number, number];
type Device = 'fridge' | 'router' | 'lamp';

/** Along the back wall of the room, a finger away from the panelling. World units, see model/interior.ts. */
const Z = -0.35,
  RADIUS = 0.015;
const TRUNK: P[] = [
  [-1.0, 0.31, Z],
  [-0.79, 0.31, Z],
  [-0.79, 0.86, Z],
];
const BRANCHES: Record<Device, P[]> = {
  fridge: [
    [-0.79, 0.86, Z],
    [-0.55, 0.86, Z],
    [-0.55, 0.69, Z],
  ],
  router: [
    [-0.55, 0.86, Z],
    [-0.2, 0.86, Z],
    [-0.2, 0.63, Z],
  ],
  // Up the west wall, along the tie beam, down the cord of the pendant lamp
  lamp: [
    [-0.79, 0.86, Z],
    [-0.79, 0.99, Z],
    [-1.27, 0.99, Z],
    [-1.27, 0.99, 0.69],
    [-1.27, 1.06, 0.69],
    [-0.22, 1.06, 0.69],
    [-0.22, 0.9, 0.67],
  ],
};

/** Glowing wires from the battery to the devices. They light up as far as `reach`, measured along the wire. */
export function createWiring(parent: Group) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uReach: { value: 0 },
      uPulse: { value: 0 },
      uAlpha: { value: 0 },
      uColor: { value: new Color('#ffc42e') },
    },
    vertexShader: /* glsl */ `attribute float along; varying float d;
      void main() { d = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `varying float d; uniform float uReach, uPulse, uAlpha; uniform vec3 uColor;
      void main() {
        if (d > uReach) discard;
        float wave = fract((d - uPulse) / 0.55), spark = smoothstep(0.72, 1.0, wave) + smoothstep(0.09, 0.0, uReach - d);
        gl_FragColor = vec4(mix(uColor * 0.92, vec3(1.0, 0.95, 0.76), min(spark, 1.0)), uAlpha);
        #include <colorspace_fragment>
      }`,
  });
  const lay = (points: P[], from: number) => {
    const path = new CurvePath<Vector3>();
    for (let i = 1; i < points.length; i++)
      path.add(new LineCurve3(new Vector3(...points[i - 1]), new Vector3(...points[i])));
    const length = path.getLength(),
      g = new TubeGeometry(path, Math.ceil(length * 90), RADIUS, 6),
      uv = g.attributes.uv;
    const along = new Float32Array(uv.count);
    for (let i = 0; i < uv.count; i++) along[i] = from + uv.getX(i) * length;
    g.setAttribute('along', new BufferAttribute(along, 1));
    parent.add(new Mesh(g, material));
    return from + length;
  };
  const trunk = lay(TRUNK, 0),
    fridge = lay(BRANCHES.fridge, trunk),
    lamp = lay(BRANCHES.lamp, trunk),
    router = lay(BRANCHES.router, trunk + 0.24);
  return { uniforms: material.uniforms, arrival: { battery: 0, fridge, router, lamp } };
}
