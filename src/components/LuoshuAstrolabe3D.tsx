import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { PharmaGalaxy3DProps } from './PharmaGalaxy3D';
import {
  createGovernanceStage,
  createSolutionsStage,
  type SubClusterRuntime,
  type SubSceneController,
} from './HeroSubScenes3D';

export type AimedLetter = 'A' | 'I' | 'M' | 'E' | 'D';
const LETTER_SEQUENCE: readonly AimedLetter[] = ['A', 'I', 'M', 'E', 'D'];

interface ClusterNodeSpec {
  id: string;
  label: string;
  dom: string;
  angleDeg: number;
  radius: number;
  elevY: number;
  sunSize: number;
  color: string;
  satCount: number;
  ringTiltX: number;
  ringTiltZ: number;
}

const FOV = 40;
const OUTER_EXTENT = 148;
const DEFAULT_AZIMUTH = (-12 * Math.PI) / 180;
const DEFAULT_ELEVATION = (45 * Math.PI) / 180;
const LETTER_HOLD_MS = 2600;
const LETTER_WIPE_IN_MS = 900;
const LETTER_WIPE_OUT_MS = 560;
const LETTER_GAP_MS = 90;
const DRAG_RESUME_DELAY_MS = 1500;

const easeOutExpo = (x: number): number => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * Math.max(0, x)));
const easeInOutCubic = (x: number): number =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

// Same volumetric banded Fresnel sphere shaders as PharmaGalaxy3D (luminous Image 2 brilliance)
const VS = `varying vec3 vN; varying vec3 vV; varying vec3 vO;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vO = position;
  gl_Position = projectionMatrix * mv;
}`;

const FS = `uniform vec3 uCol; uniform vec3 uBg; uniform float uDim; uniform float uSun; uniform float uSeed; uniform float uHi; uniform float uGlobalAlpha;
varying vec3 vN; varying vec3 vV; varying vec3 vO;
void main(){
  vec3 N = normalize(vN), V = normalize(vV), L = normalize(vec3(-0.52, 0.62, 0.58));
  float d = max(dot(N, L), 0.0), nv = max(dot(N, V), 0.0);
  float band = 0.5 + 0.5 * sin(vO.y * (6.0 + uSeed * 7.0) + sin(vO.x * 3.0 + uSeed * 20.0) * 0.9 + uSeed * 40.0);
  vec3 base = uCol * (0.86 + 0.32 * band);
  float fres = pow(1.0 - nv, 2.2);
  vec3 lit = base * (0.24 + 1.24 * d) + mix(uCol, vec3(1.0), 0.52) * fres * (0.28 + 0.72 * d);
  lit += vec3(pow(max(dot(N, normalize(L + V)), 0.0), 32.0) * 0.34);
  vec3 sun = uCol * (1.02 + 0.68 * pow(nv, 1.35)) + vec3(0.24) * pow(nv, 3.4);
  vec3 litCol = mix(lit, sun, uSun) * (1.0 + uHi * 0.24);
  vec3 c = mix(uBg, litCol, clamp(uDim, 0.0, 1.0) * uGlobalAlpha);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// Exact 14 nodes requested by user, mapped to real Ontology IDs for hover/click details
const CLUSTER_SPECS: ClusterNodeSpec[] = [
  { id: 'Target', label: '靶点', dom: 'rd', angleDeg: 325, radius: 146, elevY: 11, sunSize: 5.2, color: '#2DD4BF', satCount: 5, ringTiltX: 0.38, ringTiltZ: -0.25 },
  { id: 'Drug', label: '药物', dom: 'rd', angleDeg: 356, radius: 158, elevY: 16, sunSize: 5.8, color: '#8F91F8', satCount: 5, ringTiltX: -0.32, ringTiltZ: 0.28 },
  { id: 'Literature', label: '文献', dom: 'network', angleDeg: 18, radius: 126, elevY: -7, sunSize: 3.9, color: '#5CCDF6', satCount: 2, ringTiltX: 0.28, ringTiltZ: 0.35 },
  { id: 'Pipeline', label: '研发管线', dom: 'rd', angleDeg: 42, radius: 154, elevY: 13, sunSize: 5.0, color: '#33D2CF', satCount: 4, ringTiltX: -0.4, ringTiltZ: -0.2 },
  { id: 'ClinicalTrial', label: '临床试验', dom: 'clinical', angleDeg: 66, radius: 142, elevY: -10, sunSize: 4.8, color: '#5EEAD4', satCount: 4, ringTiltX: 0.34, ringTiltZ: 0.24 },
  { id: 'Indication', label: '适应症', dom: 'rd', angleDeg: 92, radius: 162, elevY: 9, sunSize: 4.4, color: '#38DFDC', satCount: 3, ringTiltX: -0.26, ringTiltZ: 0.32 },
  { id: 'Approval', label: '上市批准', dom: 'market', angleDeg: 122, radius: 156, elevY: -8, sunSize: 5.1, color: '#B5B8FA', satCount: 3, ringTiltX: 0.35, ringTiltZ: -0.28 },
  { id: 'Reimbursement', label: '医保与价格', dom: 'market', angleDeg: 148, radius: 132, elevY: 10, sunSize: 4.3, color: '#9D9FF9', satCount: 3, ringTiltX: -0.38, ringTiltZ: 0.18 },
  { id: 'Hospital', label: '医院', dom: 'network', angleDeg: 174, radius: 154, elevY: -12, sunSize: 4.7, color: '#A8A9FA', satCount: 3, ringTiltX: 0.3, ringTiltZ: 0.26 },
  { id: 'Doctor', label: '医生', dom: 'network', angleDeg: 196, radius: 146, elevY: 8, sunSize: 4.6, color: '#818CF8', satCount: 3, ringTiltX: -0.28, ringTiltZ: -0.34 },
  { id: 'MedicalDevice', label: '医疗器械', dom: 'device', angleDeg: 222, radius: 136, elevY: -9, sunSize: 5.3, color: '#2DD4BF', satCount: 5, ringTiltX: 0.42, ringTiltZ: 0.16 },
  { id: 'DeviceRegistration', label: '器械注册证', dom: 'device', angleDeg: 250, radius: 160, elevY: 12, sunSize: 4.4, color: '#7C79F2', satCount: 3, ringTiltX: -0.34, ringTiltZ: 0.28 },
  { id: 'Patent', label: '专利', dom: 'ip', angleDeg: 276, radius: 138, elevY: -6, sunSize: 4.7, color: '#9698FA', satCount: 3, ringTiltX: 0.36, ringTiltZ: -0.22 },
  { id: 'Company', label: '企业', dom: 'party', angleDeg: 300, radius: 162, elevY: 7, sunSize: 4.5, color: '#6D68F5', satCount: 3, ringTiltX: -0.3, ringTiltZ: 0.24 },
];

// Rich mutual connections across the 14 nodes (ring loop + semantic domain chords)
const PRIMARY_CHORDS: Array<[string, string]> = [
  ['Target', 'Drug'],
  ['Drug', 'Pipeline'],
  ['Pipeline', 'ClinicalTrial'],
  ['ClinicalTrial', 'Indication'],
  ['Indication', 'Approval'],
  ['Approval', 'Reimbursement'],
  ['Reimbursement', 'Hospital'],
  ['Hospital', 'Doctor'],
  ['Doctor', 'MedicalDevice'],
  ['MedicalDevice', 'DeviceRegistration'],
  ['DeviceRegistration', 'Patent'],
  ['Patent', 'Company'],
  ['Company', 'Target'],
  ['Literature', 'Target'],
  ['Literature', 'Drug'],
  ['Literature', 'ClinicalTrial'],
  ['Patent', 'Drug'],
  ['Company', 'Pipeline'],
  ['Company', 'MedicalDevice'],
  ['Target', 'Indication'],
  ['Drug', 'Approval'],
  ['Drug', 'Reimbursement'],
  ['Indication', 'Hospital'],
  ['Doctor', 'Drug'],
  ['Approval', 'DeviceRegistration'],
];

const EXTRA_CHORDS: Array<[string, string]> = [
  ['Target', 'Pipeline'],
  ['Target', 'ClinicalTrial'],
  ['Patent', 'Pipeline'],
  ['Company', 'Approval'],
  ['Literature', 'MedicalDevice'],
  ['Doctor', 'ClinicalTrial'],
  ['Hospital', 'Approval'],
  ['Reimbursement', 'Doctor'],
  ['DeviceRegistration', 'Hospital'],
  ['Patent', 'Indication'],
];

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// =========================================================================
// 3D Crystal-Lattice Typography Builder (AIMed space-frame trusses + vertex nodes)
// =========================================================================
interface LatticeVertex {
  pos: THREE.Vector3;
  sweep: number; // 0..1 normalized left-to-right wipe coordinate
  mesh: THREE.Mesh;
  mat: THREE.MeshPhysicalMaterial;
  baseScale: number;
}

interface LatticeStrut {
  a: THREE.Vector3;
  b: THREE.Vector3;
  sweep: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  len: number;
}

interface BuiltLatticeGlyph {
  letter: AimedLetter;
  group: THREE.Group;
  vertices: LatticeVertex[];
  struts: LatticeStrut[];
  baseAnchors: THREE.Vector3[]; // bottom/core attachment points on star tray
}

interface RawStrut {
  a: number;
  b: number;
}

function createTrussTopology(letter: AimedLetter): { pts: THREE.Vector3[]; edges: RawStrut[] } {
  const pts: THREE.Vector3[] = [];
  const edges: RawStrut[] = [];
  const edgeSet = new Set<string>();

  const weldAdd = (v: THREE.Vector3): number => {
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].distanceToSquared(v) < 4.5) return i;
    }
    pts.push(v);
    return pts.length - 1;
  };

  const addEdge = (i: number, j: number) => {
    if (i === j) return;
    const key = i < j ? `${i}-${j}` : `${j}-${i}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push({ a: i, b: j });
  };

  const depth = 9.0;
  const zF = depth;
  const zB = 0;

  // Adds a crisp 3D triangulated lattice ribbon resting cleanly on the tray (z = 0..depth)
  const addStrip = (leftPts: [number, number][], rightPts: [number, number][]) => {
    const stations: Array<{ fl: number; fr: number; bl: number; br: number }> = [];
    for (let i = 0; i < leftPts.length; i++) {
      const [lx, ly] = leftPts[i];
      const [rx, ry] = rightPts[i];
      const fl = weldAdd(new THREE.Vector3(lx, ly, zF));
      const fr = weldAdd(new THREE.Vector3(rx, ry, zF));
      const bl = weldAdd(new THREE.Vector3(lx, ly, zB));
      const br = weldAdd(new THREE.Vector3(rx, ry, zB));
      addEdge(fl, fr);
      addEdge(bl, br);
      addEdge(fl, bl);
      addEdge(fr, br);
      stations.push({ fl, fr, bl, br });
    }
    for (let i = 0; i < stations.length - 1; i++) {
      const c = stations[i];
      const n = stations[i + 1];
      addEdge(c.fl, n.fl);
      addEdge(c.fr, n.fr);
      addEdge(c.bl, n.bl);
      addEdge(c.br, n.br);
      // Clean alternating diagonal braces on top & bottom faces for sharp readability
      if (i % 2 === 0) {
        addEdge(c.fl, n.fr);
        addEdge(c.bl, n.br);
      } else {
        addEdge(c.fr, n.fl);
        addEdge(c.br, n.bl);
      }
      addEdge(c.fl, n.bl);
      addEdge(c.fr, n.br);
    }
  };

  const lerpSamples = (
    a0: [number, number],
    a1: [number, number],
    b0: [number, number],
    b1: [number, number],
    steps: number,
  ) => {
    const ls: [number, number][] = [];
    const rs: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      ls.push([a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t]);
      rs.push([b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t]);
    }
    addStrip(ls, rs);
  };

  const arcStrip = (
    cx: number,
    cy: number,
    rxIn: number,
    ryIn: number,
    rxOut: number,
    ryOut: number,
    degStart: number,
    degEnd: number,
    steps: number,
  ) => {
    const ls: [number, number][] = [];
    const rs: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const deg = degStart + ((degEnd - degStart) * i) / steps;
      const rad = (deg * Math.PI) / 180;
      ls.push([cx + Math.cos(rad) * rxIn, cy + Math.sin(rad) * ryIn]);
      rs.push([cx + Math.cos(rad) * rxOut, cy + Math.sin(rad) * ryOut]);
    }
    addStrip(ls, rs);
  };

  // Centered around (0, 0) in local XY so the uppercase letter rests dead-center on the star tray!
  if (letter === 'A') {
    lerpSamples([-26, -24], [-4.5, 27], [-17, -24], [4.5, 27], 3);
    lerpSamples([-4.5, 27], [17, -24], [4.5, 27], [26, -24], 3);
    lerpSamples([-13.5, -2.5], [13.5, -2.5], [-16, -9.5], [16, -9.5], 2);
  } else if (letter === 'I') {
    lerpSamples([-4.5, -17], [-4.5, 17], [4.5, -17], [4.5, 17], 3);
    lerpSamples([-14, 24], [14, 24], [-14, 17], [14, 17], 2);
    lerpSamples([-14, -17], [14, -17], [-14, -24], [14, -24], 2);
  } else if (letter === 'M') {
    lerpSamples([-26, -24], [-26, 25], [-17.5, -24], [-17.5, 25], 3);
    lerpSamples([-26, 25], [-4.2, -5], [-17.5, 25], [4.2, -5], 2);
    lerpSamples([-4.2, -5], [17.5, 25], [4.2, -5], [26, 25], 2);
    lerpSamples([17.5, 25], [17.5, -24], [26, 25], [26, -24], 3);
  } else if (letter === 'E') {
    // Bold uppercase E
    lerpSamples([-20, -24], [-20, 25], [-12, -24], [-12, 25], 3);
    lerpSamples([-14, 25], [19, 25], [-14, 18], [19, 18], 2);
    lerpSamples([-14, 4], [14, 4], [-14, -3], [14, -3], 2);
    lerpSamples([-14, -17], [19, -17], [-14, -24], [19, -24], 2);
  } else {
    // Bold uppercase D
    lerpSamples([-21, -24], [-21, 25], [-13, -24], [-13, 25], 3);
    arcStrip(-13, 0.5, 23.5, 17.5, 32, 24.5, -90, 90, 7);
  }

  return { pts, edges };
}

export default function LuoshuAstrolabe3D({
  model,
  selectedId,
  focusDom,
  scope,
  flow,
  autoRotate,
  zoomEnabled = false,
  storyboard = null,
  heroSlideIdx = 0,
  resetSignal = 0,
  amToggleSignal = 0,
  showNodeLabels = true,
  onPick,
  onHoverTip,
  onActiveLetterChange,
}: PharmaGalaxy3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const propsRef = useRef({
    model,
    selectedId,
    focusDom,
    scope,
    flow,
    autoRotate,
    zoomEnabled,
    storyboard,
    heroSlideIdx,
    showNodeLabels,
    onPick,
    onHoverTip,
    onActiveLetterChange,
  });
  propsRef.current = {
    model,
    selectedId,
    focusDom,
    scope,
    flow,
    autoRotate,
    zoomEnabled,
    storyboard,
    heroSlideIdx,
    showNodeLabels,
    onPick,
    onHoverTip,
    onActiveLetterChange,
  };

  const ctrlRef = useRef<{
    resetView: () => void;
    nextLetter: () => void;
    setZoomEnabled: (enabled: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();
    const rnd = mulberry(20261215);

    let W = Math.max(1, el.clientWidth);
    let H = Math.max(1, el.clientHeight);
    const dpr = isSoftwareGl ? 1 : Math.min(2, window.devicePixelRatio || 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H);
    renderer.setClearColor(0x0b192c, 0);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.className = 'block w-full h-full outline-none';
    el.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => ev.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b192c);

    // Subtle studio lighting rig complementing custom Fresnel sphere shaders (restrained, never glaring)
    scene.add(new THREE.AmbientLight(0xdff7f7, 0.42));
    scene.add(new THREE.HemisphereLight(0x33d2cf, 0x0b192c, 0.35));
    const keyLight = new THREE.DirectionalLight(0xa8a9fa, 0.72);
    keyLight.position.set(-220, 320, 260);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x33d2cf, 0.38);
    fillLight.position.set(220, 140, -210);
    scene.add(fillLight);

    const cam = new THREE.PerspectiveCamera(FOV, W / H, 2, 12000);
    const controls = new OrbitControls(cam, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.55;
    controls.enablePan = false;
    controls.enableZoom = false; // Disabled so page vertical scrolling is never hijacked
    controls.minDistance = 240;
    controls.maxDistance = 2400;
    controls.autoRotateSpeed = 0.34;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI - 0.14;

    const makeTex = (draw: (g: CanvasRenderingContext2D, w: number) => void, w = 128) => {
      const c = document.createElement('canvas');
      c.width = c.height = w;
      const ctx = c.getContext('2d');
      if (ctx) draw(ctx, w);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const radial = (stops: [number, number][]) => (g: CanvasRenderingContext2D, w: number) => {
      const h = w / 2;
      const r = g.createRadialGradient(h, h, 0, h, h, h);
      stops.forEach(([o, a]) => r.addColorStop(o, `rgba(255,255,255,${a})`));
      g.fillStyle = r;
      g.fillRect(0, 0, w, w);
    };
    const TX = {
      glow: makeTex(
        radial([
          [0, 0.92],
          [0.14, 0.5],
          [0.36, 0.14],
          [0.68, 0.02],
          [1, 0],
        ]),
      ),
      soft: makeTex(
        radial([
          [0, 0.54],
          [0.4, 0.16],
          [1, 0],
        ]),
      ),
      star: makeTex(
        radial([
          [0, 1],
          [0.12, 0.88],
          [0.3, 0.24],
          [0.65, 0.03],
          [1, 0],
        ]),
        64,
      ),
      ring: makeTex((g) => {
        g.strokeStyle = 'rgba(255,255,255,.95)';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(128, 128, 122, 0, Math.PI * 2);
        g.stroke();
      }, 256),
    };

    const makeSprite = (map: THREE.Texture, color: THREE.Color, opacity: number, additive = true) =>
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          color,
          transparent: true,
          opacity,
          blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
          depthWrite: false,
        }),
      );

    // Distant Starfield + Cosmic Spiral Dust (Image 2 atmosphere)
    const makePoints = (
      count: number,
      fill: (i: number, v: [number, number, number], c: THREE.Color) => void,
      size: number,
      opacity: number,
      atten: boolean,
    ) => {
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const c = new THREE.Color();
      const v: [number, number, number] = [0, 0, 0];
      for (let i = 0; i < count; i++) {
        fill(i, v, c);
        pos.set(v, i * 3);
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const p = new THREE.Points(
        g,
        new THREE.PointsMaterial({
          map: TX.star,
          size,
          sizeAttenuation: atten,
          vertexColors: true,
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      p.frustumCulled = false;
      return p;
    };

    // Local 3D Starfield Halo clustered strictly around the 3D astrolabe/models (keeps left hero copy clear)
    const localStarFill =
      (rxMax: number, ryMax: number, rMin: number) =>
      (_i: number, v: [number, number, number], c: THREE.Color) => {
        const th = rnd() * Math.PI * 2;
        const radialBias = Math.pow(rnd(), 0.72);
        const rHoriz = rMin + radialBias * (rxMax - rMin);
        const yTaper = Math.sqrt(Math.max(0.18, 1 - Math.pow(rHoriz / (rxMax + 10), 2)));
        const yNorm = (rnd() + rnd()) - 1; // triangular distribution in [-1, 1]
        v[0] = Math.cos(th) * rHoriz;
        v[1] = 6 + yNorm * ryMax * yTaper;
        v[2] = Math.sin(th) * rHoriz;
        if (rnd() < 0.38) {
          c.set('#33D2CF').lerp(new THREE.Color('#ffffff'), 0.42 + rnd() * 0.44);
        } else {
          c.set('#A8A9FA').lerp(new THREE.Color('#ffffff'), 0.38 + rnd() * 0.46);
        }
      };

    const farStars = makePoints(320, localStarFill(178, 92, 46), 2.2, 0.44, false);
    scene.add(farStars);
    const nearStars = makePoints(56, localStarFill(165, 84, 58), 3.8, 0.64, false);
    scene.add(nearStars);

    // Subtle cosmic dust plane matching Image 1 & 2
    const nebulaDust = makePoints(
      1400,
      (i, v, c) => {
        const t = i / 1400;
        const arm = (i % 2) * Math.PI;
        const r = 45 + Math.pow(t, 0.65) * 185;
        const th = arm + r * 0.02 + (rnd() - 0.5) * 0.7;
        v[0] = Math.cos(th) * r;
        v[1] = (rnd() - 0.5) * 16 - 4;
        v[2] = Math.sin(th) * r;
        c.set('#0B9E9B').lerp(new THREE.Color('#6D68F5'), t * 0.75 + rnd() * 0.2);
      },
      2.6,
      0.22,
      true,
    );
    scene.add(nebulaDust);

    // =========================================================================
    // MASTER COSMIC STAR-DISC ROOT
    // - orbitSpinGroup rotates smoothly during auto-rotate (rings, star compass, 14 clusters, arcs)
    // - centerLetterGroup stays stationary during auto-rotate, only rotates when user drags OrbitControls!
    // =========================================================================
    const astrolabeRoot = new THREE.Group();
    scene.add(astrolabeRoot);

    const orbitSpinGroup = new THREE.Group();
    astrolabeRoot.add(orbitSpinGroup);
    orbitSpinGroup.add(nebulaDust);

    const bgColor = new THREE.Color(0x0b192c);
    const unitSphereGeo = new THREE.SphereGeometry(1, 24, 18);
    const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1);

    const makeShaderMat = (color: THREE.Color, seed: number, isSun: boolean) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uCol: { value: color },
          uBg: { value: bgColor },
          uDim: { value: 1 },
          uSun: { value: isSun ? 1 : 0 },
          uSeed: { value: seed },
          uHi: { value: 0 },
          uGlobalAlpha: { value: 1 },
        },
        vertexShader: VS,
        fragmentShader: FS,
      });

    // =========================================================================
    // 1. STAR-DISC PEDESTAL TRAY (Previous clean ring & star-compass design, no disc fill color)
    // =========================================================================
    const starTrayGroup = new THREE.Group();
    starTrayGroup.position.set(0, -10, 0);
    astrolabeRoot.add(starTrayGroup);

    const trayMats: Array<{ mat: THREE.Material & { opacity: number }; base: number }> = [];

    // Brightened luminous cyan & violet bevel rings around star tray
    const trayOuterRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4BF0EB'),
      emissive: new THREE.Color('#19B8B4'),
      emissiveIntensity: 0.48,
      metalness: 0.45,
      roughness: 0.22,
      transparent: true,
      opacity: 0.88,
    });
    trayMats.push({ mat: trayOuterRingMat, base: 0.88 });
    const trayOuterTorus = new THREE.Mesh(new THREE.TorusGeometry(55, 0.78, 14, 120), trayOuterRingMat);
    trayOuterTorus.rotation.x = Math.PI / 2;
    starTrayGroup.add(trayOuterTorus);

    const trayInnerRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#B5B6FF'),
      emissive: new THREE.Color('#7370F8'),
      emissiveIntensity: 0.45,
      metalness: 0.42,
      roughness: 0.24,
      transparent: true,
      opacity: 0.82,
    });
    trayMats.push({ mat: trayInnerRingMat, base: 0.82 });
    const trayInnerTorus = new THREE.Mesh(new THREE.TorusGeometry(39, 0.58, 12, 96), trayInnerRingMat);
    trayInnerTorus.rotation.x = Math.PI / 2;
    trayInnerTorus.position.y = 0.2;
    starTrayGroup.add(trayInnerTorus);

    // 8-Pointed Star Compass Geometry (inside orbitSpinGroup so compass turns slowly while letter stays still)
    const starCompassGroup = new THREE.Group();
    starCompassGroup.position.y = -9.75;
    orbitSpinGroup.add(starCompassGroup);

    const starGeoPts: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2;
      const a1 = ((i + 1) / 8) * Math.PI * 2;
      const rOuter = i % 2 === 0 ? 52 : 42;
      const rInner = 16;
      const midA = (a0 + a1) * 0.5;
      starGeoPts.push(
        Math.cos(a0) * rOuter, 0, Math.sin(a0) * rOuter,
        Math.cos(midA) * rInner, 0, Math.sin(midA) * rInner,
        Math.cos(midA) * rInner, 0, Math.sin(midA) * rInner,
        Math.cos(a1) * (i % 2 === 0 ? 42 : 52), 0, Math.sin(a1) * (i % 2 === 0 ? 42 : 52),
        0, 0, 0,
        Math.cos(a0) * rOuter, 0, Math.sin(a0) * rOuter,
      );
    }
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r0 = i % 6 === 0 ? 45 : 49;
      const r1 = 53.5;
      starGeoPts.push(
        Math.cos(a) * r0, 0, Math.sin(a) * r0,
        Math.cos(a) * r1, 0, Math.sin(a) * r1,
      );
    }
    const starCompassGeo = new THREE.BufferGeometry();
    starCompassGeo.setAttribute('position', new THREE.Float32BufferAttribute(starGeoPts, 3));
    const starCompassMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#5EEAD4'),
      transparent: true,
      opacity: 0.54,
    });
    trayMats.push({ mat: starCompassMat, base: 0.54 });
    starCompassGroup.add(new THREE.LineSegments(starCompassGeo, starCompassMat));

    // Soft subtle backdrop tint under the letter (no additive white glare)
    const trayAuraGlow = makeSprite(TX.soft, new THREE.Color('#1E3A6E'), 0.1, false);
    trayAuraGlow.scale.set(76, 76, 1);
    trayAuraGlow.position.set(0, -8, 0);
    astrolabeRoot.add(trayAuraGlow);

    // =========================================================================
    // 2. OUTER CONCENTRIC ELLIPTICAL GALAXY RINGS (Inside orbitSpinGroup)
    // =========================================================================
    const outerRingsGroup = new THREE.Group();
    outerRingsGroup.position.y = -4;
    orbitSpinGroup.add(outerRingsGroup);

    const addHorizontalRing = (radius: number, colorHex: string, opacity: number, dashed = false) => {
      const pts: THREE.Vector3[] = [];
      const segs = 160;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const m = dashed
        ? new THREE.LineDashedMaterial({
            color: new THREE.Color(colorHex),
            dashSize: 5,
            gapSize: 4,
            transparent: true,
            opacity,
          })
        : new THREE.LineBasicMaterial({
            color: new THREE.Color(colorHex),
            transparent: true,
            opacity,
          });
      trayMats.push({ mat: m, base: opacity });
      const line = new THREE.LineLoop(g, m);
      if (dashed) line.computeLineDistances();
      outerRingsGroup.add(line);
      return line;
    };

    addHorizontalRing(98, '#3CC7C6', 0.44);
    addHorizontalRing(128, '#52DFDD', 0.48, true);
    addHorizontalRing(154, '#38A8BA', 0.52);
    addHorizontalRing(172, '#6E8EE6', 0.36);

    // =========================================================================
    // 3. CENTRAL 3D CRYSTAL-LATTICE TYPOGRAPHY LYING ABOVE THE SOLID STAR MEDALLION
    // =========================================================================
    const centerLetterGroup = new THREE.Group();
    centerLetterGroup.position.set(0, -6.5, 2);
    centerLetterGroup.rotation.x = -Math.PI / 2 + (14 * Math.PI) / 180;
    astrolabeRoot.add(centerLetterGroup);

    const cyanLatticeCol = new THREE.Color('#56FFF7');
    const violetLatticeCol = new THREE.Color('#C4C5FF');
    const upAxis = new THREE.Vector3(0, 1, 0);

    const builtGlyphs: Record<AimedLetter, BuiltLatticeGlyph> = {} as Record<AimedLetter, BuiltLatticeGlyph>;

    LETTER_SEQUENCE.forEach((letter) => {
      const { pts, edges } = createTrussTopology(letter);
      const glyphGrp = new THREE.Group();
      glyphGrp.visible = false;
      centerLetterGroup.add(glyphGrp);

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      pts.forEach((p) => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      });
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);

      const vertices: LatticeVertex[] = pts.map((p) => {
        const nx = (p.x - minX) / spanX;
        const ny = (p.y - minY) / spanY;
        const sweep = nx * 0.78 + ny * 0.22;
        const col = cyanLatticeCol.clone().lerp(violetLatticeCol, nx);
        const mat = new THREE.MeshPhysicalMaterial({
          color: col,
          emissive: col.clone().multiplyScalar(0.68),
          emissiveIntensity: 0.78,
          metalness: 0.16,
          roughness: 0.18,
          clearcoat: 0.8,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(unitSphereGeo, mat);
        mesh.position.copy(p);
        const baseScale = 1.52;
        mesh.scale.setScalar(baseScale);
        glyphGrp.add(mesh);
        return { pos: p, sweep, mesh, mat, baseScale };
      });

      const struts: LatticeStrut[] = edges.map(({ a, b }) => {
        const pa = pts[a];
        const pb = pts[b];
        const mid = new THREE.Vector3().addVectors(pa, pb).multiplyScalar(0.5);
        const dir = new THREE.Vector3().subVectors(pb, pa);
        const len = Math.max(0.01, dir.length());
        const nx = (mid.x - minX) / spanX;
        const ny = (mid.y - minY) / spanY;
        const sweep = nx * 0.78 + ny * 0.22;
        const col = cyanLatticeCol.clone().lerp(violetLatticeCol, nx);
        const mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col.clone().multiplyScalar(0.62),
          emissiveIntensity: 0.72,
          metalness: 0.35,
          roughness: 0.22,
          transparent: true,
          opacity: 0.96,
        });
        const mesh = new THREE.Mesh(unitCylGeo, mat);
        mesh.position.copy(mid);
        mesh.quaternion.setFromUnitVectors(upAxis, dir.normalize());
        mesh.scale.set(0.48, len, 0.48);
        glyphGrp.add(mesh);
        return { a: pa, b: pb, sweep, mesh, mat, len };
      });

      // Pick bottom anchor points where curved lines & tray cradle meet the letter
      const sortedByLow = [...pts].sort((u, v) => u.y - v.y);
      const baseAnchors = sortedByLow.slice(0, Math.min(6, sortedByLow.length));

      builtGlyphs[letter] = {
        letter,
        group: glyphGrp,
        vertices,
        struts,
        baseAnchors,
      };
    });

    // =========================================================================
    // 4. 14 OUTER PLANETARY CLUSTER NODES (Inside orbitSpinGroup)
    // =========================================================================
    const clustersGroup = new THREE.Group();
    orbitSpinGroup.add(clustersGroup);

    const pickMeshes: THREE.Mesh[] = [];
    interface OrbitSat {
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      radius: number;
      angle0: number;
      speed: number;
    }
    interface ClusterRuntime {
      spec: ClusterNodeSpec;
      grp: THREE.Group;
      orbitFrame: THREE.Group;
      sunMesh: THREE.Mesh;
      sunMat: THREE.ShaderMaterial;
      sats: OrbitSat[];
      ringMats: THREE.LineBasicMaterial[];
      glow: THREE.Sprite;
      color: THREE.Color;
      worldPos: THREE.Vector3;
      localPos: THREE.Vector3;
      trayAnchor: THREE.Vector3;
      sx: number;
      sy: number;
      rpx: number;
      vis: boolean;
      dist: number;
      relDepth: number;
      on: boolean;
      dim: number;
      seed: number;
    }

    const clusters: ClusterRuntime[] = CLUSTER_SPECS.map((spec) => {
      const rad = ((spec.angleDeg - 90) * Math.PI) / 180;
      const localPos = new THREE.Vector3(
        Math.cos(rad) * spec.radius,
        spec.elevY,
        Math.sin(rad) * spec.radius,
      );
      const trayAnchor = new THREE.Vector3(
        Math.cos(rad) * 44,
        -8.5,
        Math.sin(rad) * 44,
      );

      const grp = new THREE.Group();
      grp.position.copy(localPos);
      clustersGroup.add(grp);

      const seed = rnd();
      const color = new THREE.Color(spec.color);

      // Sun sphere using Image 2's Fresnel banded ShaderMaterial
      const sunMat = makeShaderMat(color, seed, true);
      const sunMesh = new THREE.Mesh(unitSphereGeo, sunMat);
      sunMesh.scale.setScalar(spec.sunSize);
      sunMesh.userData.nodeId = spec.id;
      grp.add(sunMesh);
      pickMeshes.push(sunMesh);

      const glow = makeSprite(TX.glow, color, 0.24);
      glow.scale.set(spec.sunSize * 5.2, spec.sunSize * 5.2, 1);
      grp.add(glow);

      // Tilted cluster orbital plane with mini planetary spheres + delicate orbital ellipses
      const orbitFrame = new THREE.Group();
      orbitFrame.rotation.set(spec.ringTiltX, rnd() * Math.PI, spec.ringTiltZ);
      grp.add(orbitFrame);

      const ringMats: THREE.LineBasicMaterial[] = [];
      const ringRadii = [spec.sunSize * 2.15, spec.sunSize * 3.15];
      ringRadii.forEach((rr, ri) => {
        const rPts: THREE.Vector3[] = [];
        for (let i = 0; i < 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          rPts.push(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr));
        }
        const rGeo = new THREE.BufferGeometry().setFromPoints(rPts);
        const rMat = new THREE.LineBasicMaterial({
          color: color.clone().lerp(new THREE.Color('#ffffff'), 0.25),
          transparent: true,
          opacity: ri === 0 ? 0.38 : 0.22,
        });
        ringMats.push(rMat);
        orbitFrame.add(new THREE.LineLoop(rGeo, rMat));
      });

      const sats: OrbitSat[] = [];
      for (let i = 0; i < spec.satCount; i++) {
        const satCol = color.clone().lerp(
          new THREE.Color(i % 2 === 0 ? '#5EEAD4' : '#A8A9FA'),
          0.2 + rnd() * 0.25,
        );
        const satMat = makeShaderMat(satCol, rnd(), false);
        const satMesh = new THREE.Mesh(unitSphereGeo, satMat);
        const satSize = spec.sunSize * (0.36 + rnd() * 0.28);
        satMesh.scale.setScalar(satSize);
        satMesh.userData.nodeId = spec.id;
        const rOrbit = ringRadii[i % 2] * (0.88 + rnd() * 0.22);
        const a0 = (i / spec.satCount) * Math.PI * 2 + rnd() * 0.6;
        satMesh.position.set(Math.cos(a0) * rOrbit, (rnd() - 0.5) * 2.2, Math.sin(a0) * rOrbit);
        orbitFrame.add(satMesh);
        pickMeshes.push(satMesh);
        sats.push({
          mesh: satMesh,
          mat: satMat,
          radius: rOrbit,
          angle0: a0,
          speed: (i % 2 === 0 ? 0.16 : -0.11) * (0.8 + rnd() * 0.4),
        });
      }

      // Generous invisible collider sphere for reliable mouse hover/click
      const hitMesh = new THREE.Mesh(
        unitSphereGeo,
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          colorWrite: false,
        }),
      );
      hitMesh.scale.setScalar(Math.max(spec.sunSize * 2.6, 12));
      hitMesh.userData.nodeId = spec.id;
      grp.add(hitMesh);
      pickMeshes.push(hitMesh);

      return {
        spec,
        grp,
        orbitFrame,
        sunMesh,
        sunMat,
        sats,
        ringMats,
        glow,
        color,
        worldPos: new THREE.Vector3(),
        localPos,
        trayAnchor,
        sx: 0,
        sy: 0,
        rpx: 0,
        vis: false,
        dist: 0,
        relDepth: 0,
        on: true,
        dim: 1,
        seed,
      };
    });

    const clusterById: Record<string, ClusterRuntime> = {};
    clusters.forEach((c) => {
      clusterById[c.spec.id] = c;
    });

    // =========================================================================
    // 5. CURVED 3D BEZIER ARCS:
    //    (a) All 14 nodes interconnected with each other
    //    (b) All 14 nodes connected via curved arcs into Center Letter A & Star Tray
    // =========================================================================
    const ARC_SEGS = 22;
    interface CurvedLink {
      kind: 'peer' | 'center';
      a: ClusterRuntime;
      b: ClusterRuntime | null;
      curve: THREE.QuadraticBezierCurve3;
      ca: THREE.Color;
      cb: THREE.Color;
      isExtra: boolean;
      seed: number;
    }

    const curvedLinks: CurvedLink[] = [];

    // (a) Peer-to-peer curved interconnections among all 14 nodes
    const addPeerChord = (idA: string, idB: string, isExtra: boolean) => {
      const a = clusterById[idA];
      const b = clusterById[idB];
      if (!a || !b) return;
      const p0 = a.localPos;
      const p2 = b.localPos;
      const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
      const chordLen = p0.distanceTo(p2);
      const liftY = Math.min(34, 8 + chordLen * 0.14);
      // Slight radial outward/inward bow so overlapping chords separate cleanly in 3D
      const ctrl = mid.clone().multiplyScalar(0.88).add(new THREE.Vector3(0, liftY, 0));
      curvedLinks.push({
        kind: 'peer',
        a,
        b,
        curve: new THREE.QuadraticBezierCurve3(p0.clone(), ctrl, p2.clone()),
        ca: a.color,
        cb: b.color,
        isExtra,
        seed: rnd(),
      });
    };

    PRIMARY_CHORDS.forEach(([u, v]) => addPeerChord(u, v, false));
    EXTRA_CHORDS.forEach(([u, v]) => addPeerChord(u, v, true));

    // (b) All 14 nodes curving inward to connect onto the Star Tray perimeter cradling A
    clusters.forEach((c, idx) => {
      const p0 = c.localPos;
      // Curves sweep inward and land cleanly on the inner star-tray ring around A (not piled in center)
      const p2 = c.trayAnchor.clone().lerp(new THREE.Vector3(0, -8.5, 0), 0.14);
      const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
      const tang = new THREE.Vector3(-p0.z, 0, p0.x).normalize();
      const ctrl = mid
        .clone()
        .addScaledVector(tang, (idx % 2 === 0 ? 1 : -1) * 14)
        .add(new THREE.Vector3(0, 18 + (idx % 3) * 4, 0));
      curvedLinks.push({
        kind: 'center',
        a: c,
        b: null,
        curve: new THREE.QuadraticBezierCurve3(p0.clone(), ctrl, p2),
        ca: c.color,
        cb: new THREE.Color('#A8A9FA'),
        isExtra: false,
        seed: rnd(),
      });
    });

    const totalSegments = curvedLinks.length * ARC_SEGS;
    const posArr = new Float32Array(totalSegments * 6);
    const colArr = new Float32Array(totalSegments * 6);
    const linkPoints: THREE.Vector3[][] = [];

    curvedLinks.forEach((lk, li) => {
      const pts = lk.curve.getPoints(ARC_SEGS);
      linkPoints.push(pts);
      for (let s = 0; s < ARC_SEGS; s++) {
        const idx = (li * ARC_SEGS + s) * 6;
        posArr[idx] = pts[s].x;
        posArr[idx + 1] = pts[s].y;
        posArr[idx + 2] = pts[s].z;
        posArr[idx + 3] = pts[s + 1].x;
        posArr[idx + 4] = pts[s + 1].y;
        posArr[idx + 5] = pts[s + 1].z;
      }
    });

    const linksGeo = new LineSegmentsGeometry();
    linksGeo.setPositions(posArr);
    linksGeo.setColors(colArr);
    const linksColBuf = (linksGeo.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data;
    const liveColArr = linksColBuf.array as Float32Array;

    const linksMat = new LineMaterial({
      linewidth: 1.75,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      resolution: new THREE.Vector2(W, H),
    });
    const linksMesh = new LineSegments2(linksGeo, linksMat);
    linksMesh.frustumCulled = false;
    orbitSpinGroup.add(linksMesh);

    // Flowing Luminous Sparks along both Peer Curves and Center-to-A Curves (Image 2's energy pulse!)
    const sparksPerLink = 2;
    const sparkTotal = curvedLinks.length * sparksPerLink;
    const sparksGeo = new THREE.BufferGeometry();
    sparksGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparkTotal * 3), 3));
    sparksGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sparkTotal * 3), 3));
    const sparksMat = new THREE.PointsMaterial({
      map: TX.glow,
      size: 15,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparks = new THREE.Points(sparksGeo, sparksMat);
    sparks.frustumCulled = false;
    orbitSpinGroup.add(sparks);

    const selRing = makeSprite(TX.ring, new THREE.Color('#ffffff'), 0.85, false);
    selRing.visible = false;
    selRing.material.depthTest = false;
    orbitSpinGroup.add(selRing);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.2, 0.38, 0.88);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    // =========================================================================
    // 6. DOM OVERLAY LABELS (Exact 14 Node Texts)
    // =========================================================================
    const labLayer = document.createElement('div');
    labLayer.className = 's3-labs';
    el.appendChild(labLayer);

    interface ClusterLabEntry {
      c: ClusterRuntime;
      el: HTMLDivElement;
      w: number;
      h: number;
      on: boolean;
      hot: boolean;
    }

    const clusterLabs: ClusterLabEntry[] = clusters.map((c) => {
      const div = document.createElement('div');
      div.className = 's3-lab';
      div.textContent = c.spec.label;
      div.title = `查看「${c.spec.label}」本体详情`;
      div.addEventListener('click', (e) => {
        e.stopPropagation();
        const rect = div.getBoundingClientRect();
        propsRef.current.onPick?.(c.spec.id, {
          x: rect.left + rect.width / 2,
          y: rect.bottom,
        });
      });
      labLayer.appendChild(div);
      return { c, el: div, w: 0, h: 0, on: false, hot: false };
    });

    const stage1Ctrl: SubSceneController = createSolutionsStage({
      scene,
      labLayer,
      unitSphereGeo,
      unitCylGeo,
      makeShaderMat,
      makeSprite,
      tx: { glow: TX.glow, soft: TX.soft, ring: TX.ring },
      width: W,
      height: H,
      rnd,
      reduce,
      onPickLabel: (id, anchor) => propsRef.current.onPick?.(id, anchor),
    });

    const stage2Ctrl: SubSceneController = createGovernanceStage({
      scene,
      labLayer,
      unitSphereGeo,
      unitCylGeo,
      makeShaderMat,
      makeSprite,
      tx: { glow: TX.glow, soft: TX.soft, ring: TX.ring },
      width: W,
      height: H,
      rnd,
      reduce,
      onPickLabel: (id, anchor) => propsRef.current.onPick?.(id, anchor),
    });

    const measureLabs = () => {
      clusterLabs.forEach((x) => {
        x.w = x.el.offsetWidth;
        x.h = x.el.offsetHeight;
      });
      stage1Ctrl.measureLabels();
      stage2Ctrl.measureLabels();
    };
    requestAnimationFrame(measureLabs);
    document.fonts?.ready?.then(() => {
      if (live) measureLabs();
    });

    // =========================================================================
    // 7. CAMERA FRAMING, DRAG INTERACTION & A -> I -> M -> e -> d WIPE CYCLE
    // =========================================================================
    const tmp = new THREE.Vector3();
    const tmp2 = new THREE.Vector3();
    const centerWorld = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    let hoverId: string | null = null;
    let ptr: { x: number; y: number } | null = null;
    let down: { x: number; y: number; at: number; moved: boolean } | null = null;
    let isDragging = false;
    let dragReleasedAt = -1e9;
    let autoRotateRamp = 1;
    let tween: {
      p0: THREE.Vector3;
      p1: THREE.Vector3;
      t0: THREE.Vector3;
      t1: THREE.Vector3;
      at: number;
      ms: number;
      intro?: boolean;
    } | null = null;

    const baseDist = () => {
      const v = Math.tan((FOV * Math.PI) / 360);
      const hz = v * (W / H);
      if (W >= 1024) {
        return Math.max(OUTER_EXTENT / (hz * 0.44), (OUTER_EXTENT * 0.92) / (v * 0.7));
      }
      return Math.max(OUTER_EXTENT / (hz * 0.78), OUTER_EXTENT / (v * 0.72));
    };
    const homeDist = () => baseDist() * (propsRef.current.storyboard?.distScale ?? 1.38);
    const homeTarget = () => new THREE.Vector3(0, 8, 0);
    const homePos = (az = DEFAULT_AZIMUTH, k = 1) => {
      const EL = DEFAULT_ELEVATION;
      const d = homeDist() * k;
      return new THREE.Vector3(
        Math.sin(az) * Math.cos(EL) * d,
        8 + Math.sin(EL) * d,
        Math.cos(az) * Math.cos(EL) * d,
      );
    };

    const fly = (pos: THREE.Vector3, target: THREE.Vector3, ms: number, intro?: boolean) => {
      if (reduce || !ms) {
        cam.position.copy(pos);
        controls.target.copy(target);
        if (intro) {
          cam.fov = FOV;
          cam.updateProjectionMatrix();
        }
        tween = null;
        return;
      }
      tween = {
        p0: cam.position.clone(),
        p1: pos,
        t0: controls.target.clone(),
        t1: target,
        at: performance.now(),
        ms,
        intro,
      };
    };

    const snapCameraToHome = () => {
      const prevDamp = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      cam.position.copy(homePos(DEFAULT_AZIMUTH));
      controls.target.copy(homeTarget());
      cam.fov = FOV;
      cam.updateProjectionMatrix();
      controls.update();
      controls.enableDamping = prevDamp;
      heroBaseAz = DEFAULT_AZIMUTH;
    };

    const isCameraOffHome = (): boolean => {
      const defPos = homePos(DEFAULT_AZIMUTH);
      return cam.position.distanceTo(defPos) > 4 || controls.target.distanceTo(homeTarget()) > 1.5;
    };

    const resetCamera = () => {
      tween = null;
      isDragging = false;
      dragReleasedAt = -1e9;
      autoRotateRamp = 1;
      if (hoverId) {
        hoverId = null;
        el.style.cursor = '';
        propsRef.current.onHoverTip?.(null);
      }
      if (curHeroStage !== 0) {
        leavingHeroStage = curHeroStage;
        curHeroStage = 0;
      } else if (leavingHeroStage === null) {
        leavingHeroStage = 0;
      }
      stageSwitchAt = performance.now();
      stageWipeMode = 'sequential';
      pendingCamReset = true;
      pendingStage0Reset = true;
    };

    controls.addEventListener('start', () => {
      tween = null;
      isDragging = true;
      autoRotateRamp = 0;
    });
    controls.addEventListener('end', () => {
      isDragging = false;
      dragReleasedAt = performance.now();
    });

    if (reduce) {
      cam.position.copy(homePos(DEFAULT_AZIMUTH));
      controls.target.copy(homeTarget());
    } else {
      cam.position.copy(homePos(DEFAULT_AZIMUTH - 0.32, 1.42));
      cam.fov = 50;
      cam.updateProjectionMatrix();
      controls.target.copy(homeTarget());
      fly(homePos(DEFAULT_AZIMUTH), homeTarget(), 1350, true);
    }

    // Mutually Exclusive Wipe State Machine: A -> I -> M -> e -> d -> A
    let letterIdx = 0;
    let nextLetterIdx = 1;
    let phase: 'wipeIn' | 'hold' | 'wipeOut' | 'gap' = 'wipeIn';
    let phaseAt = performance.now();

    const advanceLetter = () => {
      const now = performance.now();
      nextLetterIdx = (letterIdx + 1) % LETTER_SEQUENCE.length;
      if (phase === 'hold' || phase === 'wipeIn') {
        phase = 'wipeOut';
        phaseAt = now;
      }
    };

    const updateGlyphWipe = (glyph: BuiltLatticeGlyph, startWindow: number, endWindow: number, ga: number) => {
      glyph.group.visible = endWindow > 0.005 && ga > 0.01;
      if (!glyph.group.visible) return;

      const softBand = 0.2;
      glyph.vertices.forEach((v) => {
        const enter = Math.max(0, Math.min(1, (endWindow - v.sweep) / softBand));
        const exit = startWindow <= 0 ? 1 : Math.max(0, Math.min(1, (v.sweep - startWindow + softBand) / softBand));
        const vis = enter * exit;
        if (vis <= 0.01) {
          v.mesh.visible = false;
        } else {
          v.mesh.visible = true;
          const sc = v.baseScale * (0.25 + 0.75 * vis);
          v.mesh.scale.setScalar(sc);
          v.mat.opacity = vis * ga;
        }
      });

      glyph.struts.forEach((st) => {
        const enter = Math.max(0, Math.min(1, (endWindow - st.sweep) / softBand));
        const exit = startWindow <= 0 ? 1 : Math.max(0, Math.min(1, (st.sweep - startWindow + softBand) / softBand));
        const vis = enter * exit;
        if (vis <= 0.01) {
          st.mesh.visible = false;
        } else {
          st.mesh.visible = true;
          st.mesh.scale.set(0.48, Math.max(0.05, st.len * vis), 0.48);
          st.mat.opacity = 0.96 * vis * ga;
        }
      });
    };

    // Hero 3-Stage Wipe State Machine (Stage 0 = Astrolabe, Stage 1 = Solutions, Stage 2 = Governance)
    let curHeroStage = propsRef.current.heroSlideIdx ?? 0;
    let leavingHeroStage: number | null = null;
    let stageSwitchAt = -1e9;
    let stageWipeMode: 'cross' | 'sequential' = 'cross';
    let pendingCamReset = false;
    let pendingStage0Reset = false;

    // Raycasting & Hover across the active Hero Stage
    const hit = (): { id: string; sx: number; sy: number; rpx: number } | null => {
      if (!ptr) return null;
      ndc.set((ptr.x / W) * 2 - 1, -(ptr.y / H) * 2 + 1);
      raycaster.setFromCamera(ndc, cam);

      if (curHeroStage === 1 || curHeroStage === 2) {
        const activeCtrl = curHeroStage === 1 ? stage1Ctrl : stage2Ctrl;
        const intersects = raycaster.intersectObjects(activeCtrl.pickMeshes, false);
        for (const h of intersects) {
          const id = h.object.userData.nodeId as string | undefined;
          if (id && activeCtrl.clusterById[id]) {
            const c = activeCtrl.clusterById[id];
            return { id, sx: c.sx, sy: c.sy, rpx: c.rpx };
          }
        }
        let best: SubClusterRuntime | null = null;
        let bd = 1e9;
        activeCtrl.clusters.forEach((c) => {
          if (!c.vis) return;
          const d = Math.hypot(ptr!.x - c.sx, ptr!.y - c.sy);
          const r = Math.max(14, c.rpx * 1.45 + 6);
          if (d < r && c.dist < bd) {
            bd = c.dist;
            best = c;
          }
        });
        return best ? { id: (best as SubClusterRuntime).spec.id, sx: (best as SubClusterRuntime).sx, sy: (best as SubClusterRuntime).sy, rpx: (best as SubClusterRuntime).rpx } : null;
      }

      const intersects = raycaster.intersectObjects(pickMeshes, false);
      for (const h of intersects) {
        const id = h.object.userData.nodeId as string | undefined;
        if (id && clusterById[id]) {
          const c = clusterById[id];
          return { id, sx: c.sx, sy: c.sy, rpx: c.rpx };
        }
      }
      let best: ClusterRuntime | null = null;
      let bd = 1e9;
      clusters.forEach((c) => {
        if (!c.vis) return;
        const d = Math.hypot(ptr!.x - c.sx, ptr!.y - c.sy);
        const r = Math.max(14, c.rpx * 1.45 + 6);
        if (d < r && c.dist < bd) {
          bd = c.dist;
          best = c;
        }
      });
      return best ? { id: (best as ClusterRuntime).spec.id, sx: (best as ClusterRuntime).sx, sy: (best as ClusterRuntime).sy, rpx: (best as ClusterRuntime).rpx } : null;
    };

    const setHover = (h: { id: string; sx: number; sy: number; rpx: number } | null) => {
      const id = h ? h.id : null;
      if (id !== hoverId) {
        hoverId = id;
        el.style.cursor = id ? 'pointer' : '';
      }
      propsRef.current.onHoverTip?.(h && id ? { id, x: h.sx, y: h.sy + h.rpx } : null);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ptr = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
        down.moved = true;
      }
    };
    const onLeave = () => {
      ptr = null;
      if (hoverId) {
        hoverId = null;
        el.style.cursor = '';
        propsRef.current.onHoverTip?.(null);
      }
    };
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
    };
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || d.moved || e.button !== 0 || performance.now() - d.at > 600) return;
      const sb = propsRef.current.storyboard;
      if (sb && !sb.interactiveHero && !sb.interactivePick) return;
      if ((e.target as HTMLElement)?.closest('.s3-lab')) return;
      onMove(e);
      const h = hit();
      if (h) {
        const rect = el.getBoundingClientRect();
        propsRef.current.onPick?.(h.id, {
          x: rect.left + h.sx,
          y: rect.top + h.sy + h.rpx,
        });
      } else {
        propsRef.current.onPick?.(null);
      }
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);

    let lastAppliedOx = propsRef.current.storyboard?.viewOffsetX ?? -0.18;
    let lastAppliedOy = propsRef.current.storyboard?.viewOffsetY ?? 0.01;
    const sbCur = {
      ox: lastAppliedOx,
      oy: lastAppliedOy,
      distScale: propsRef.current.storyboard?.distScale ?? 1.38,
      rotY: propsRef.current.storyboard?.rotY ?? 0,
      elevation: propsRef.current.storyboard?.elevation ?? 0.64,
      opacity: propsRef.current.storyboard?.globalOpacity ?? 1,
    };

    let live = true;
    let seen = true;
    let raf = 0;
    let last = performance.now();
    let heroBaseAz = DEFAULT_AZIMUTH;
    let wasHeroInteractive = true;

    const projectWorld = (
      wp: THREE.Vector3,
      out: { sx: number; sy: number; vis: boolean; dist: number; relDepth: number },
    ) => {
      out.dist = cam.position.distanceTo(wp);
      tmp.copy(wp).sub(centerWorld);
      out.relDepth = tmp.dot(camDir);
      tmp2.copy(wp).project(cam);
      out.sx = (tmp2.x * 0.5 + 0.5) * W;
      out.sy = (-tmp2.y * 0.5 + 0.5) * H;
      out.vis = tmp2.z < 1 && tmp2.z > -1;
    };

    const layoutLabels = (ga: number) => {
      const { selectedId: selId, showNodeLabels: sNodeL, storyboard: sb } = propsRef.current;
      const labelMode = sb?.labelMode ?? 'screen1';
      const hideAll = labelMode === 'none' || !sNodeL || ga < 0.04;

      centerWorld.set(0, 4, 0).applyMatrix4(astrolabeRoot.matrixWorld);
      const centerProj = { sx: 0, sy: 0, vis: false, dist: 0, relDepth: 0 };
      projectWorld(centerWorld, centerProj);

      cam.getWorldDirection(camDir);
      const k = H / 2 / Math.tan((cam.fov * Math.PI) / 360);

      clusterLabs.forEach((entry) => {
        const c = entry.c;
        c.grp.getWorldPosition(c.worldPos);
        projectWorld(c.worldPos, c);
        c.rpx = (c.spec.sunSize * k) / Math.max(1, c.dist);

        if (hideAll || !c.vis) {
          entry.el.style.opacity = '0';
          if (entry.on) {
            entry.on = false;
            entry.el.classList.remove('on');
          }
          return;
        }

        const isHot = c.spec.id === selId || c.spec.id === hoverId;
        if (isHot !== entry.hot) {
          entry.hot = isHot;
          entry.el.classList.toggle('hot', isHot);
          entry.w = entry.el.offsetWidth || 68;
          entry.h = entry.el.offsetHeight || 20;
        }
        const lw = entry.w || entry.el.offsetWidth || 68;
        const lh = entry.h || entry.el.offsetHeight || 20;

        const depthNorm = Math.max(0, Math.min(1, c.relDepth / 155));
        const backFade = isHot ? 1 : 1 - depthNorm * 0.72;
        const domFocusFade = c.on ? 1 : 0.24;
        const labelAlpha = Math.max(0, Math.min(1, ga * backFade * domFocusFade));

        const dx = c.sx - centerProj.sx;
        const dy = c.sy - centerProj.sy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const gap = Math.max(11, c.rpx + 9);

        let px = c.sx + ux * (gap + lw * 0.45) - lw * 0.5;
        let py = c.sy + uy * (gap + lh * 0.45) - lh * 0.5;

        const minX = W >= 1024 && sb?.interactiveHero ? W * 0.45 : 10;
        px = Math.max(minX, Math.min(W - lw - 14, px));
        py = Math.max(76, Math.min(H - lh - 18, py));

        entry.el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
        entry.el.style.opacity = labelAlpha.toFixed(3);
        const interactive = labelAlpha > 0.32;
        if (interactive !== entry.on) {
          entry.on = interactive;
          entry.el.classList.toggle('on', interactive);
        }
      });
    };

    const frame = (ts: number) => {
      raf = 0;
      if (!live) return;
      const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
      last = ts;

      const {
        selectedId: selId,
        focusDom: fDom,
        scope: curScope,
        flow: curFlow,
        autoRotate: rot,
        storyboard: sb,
      } = propsRef.current;

      const lerpAlpha = 1 - Math.exp(-dt * 4.5);

      if (sb) {
        sbCur.ox += (sb.viewOffsetX - sbCur.ox) * lerpAlpha;
        sbCur.oy += (sb.viewOffsetY - sbCur.oy) * lerpAlpha;
        sbCur.distScale += (sb.distScale - sbCur.distScale) * lerpAlpha;
        sbCur.rotY += (sb.rotY - sbCur.rotY) * lerpAlpha;
        sbCur.elevation += (sb.elevation - sbCur.elevation) * lerpAlpha;
        sbCur.opacity += (sb.globalOpacity - sbCur.opacity) * lerpAlpha;

        if (Math.abs(sbCur.ox - lastAppliedOx) > 0.0002 || Math.abs(sbCur.oy - lastAppliedOy) > 0.0002) {
          lastAppliedOx = sbCur.ox;
          lastAppliedOy = sbCur.oy;
          const xScale = W >= 1024 ? 1 : W >= 640 ? 0.72 : 0.28;
          const yScale = W >= 640 ? 1 : 0.72;
          const effOx = sbCur.ox * xScale;
          const effOy = sbCur.oy * yScale;
          if (Math.abs(effOx) > 0.0004 || Math.abs(effOy) > 0.0004) {
            cam.setViewOffset(W, H, W * effOx, H * effOy, W, H);
          } else {
            cam.clearViewOffset();
          }
          cam.updateProjectionMatrix();
        }

        const settledAtHero = Math.abs(sbCur.distScale - sb.distScale) < 0.04;
        const isInteractiveHero = !!sb.interactiveHero && !tween && (wasHeroInteractive || settledAtHero);
        controls.enabled = isInteractiveHero;

        if (!sb.interactiveHero && tween) {
          tween = null;
          cam.fov = FOV;
          cam.updateProjectionMatrix();
        }

        if (isInteractiveHero) {
          const curR = cam.position.length();
          if (curR > 1) heroBaseAz = Math.atan2(cam.position.x, cam.position.z);
          wasHeroInteractive = true;

          // Camera does NOT auto-rotate (keeps center letter AIMED stationary!);
          // instead, orbitSpinGroup spins outer clusters, star compass & arcs cleanly!
          const idle = !selId && !hoverId && !fDom && !reduce;
          const canResume = !isDragging && ts - dragReleasedAt >= DRAG_RESUME_DELAY_MS;
          if (rot && idle && canResume) {
            autoRotateRamp = Math.min(1, autoRotateRamp + dt / 0.85);
          } else {
            autoRotateRamp = Math.max(0, autoRotateRamp - dt * 4);
          }
          controls.autoRotate = false;
          controls.update();
        } else {
          wasHeroInteractive = false;
          if (!tween) {
            const az = heroBaseAz + sbCur.rotY;
            const elAng = Math.max(0.28, Math.min(0.75, DEFAULT_ELEVATION + (sbCur.elevation - 0.64) * 0.45));
            const dist = Math.max(240, baseDist() * sbCur.distScale);
            tmp.set(
              Math.sin(az) * Math.cos(elAng) * dist,
              8 + Math.sin(elAng) * dist,
              Math.cos(az) * Math.cos(elAng) * dist,
            );
            cam.position.lerp(tmp, lerpAlpha);
            controls.target.copy(homeTarget());
            cam.lookAt(controls.target);
          }
        }
      } else {
        const idle = !selId && !hoverId && !fDom && !reduce;
        const canResume = !isDragging && ts - dragReleasedAt >= DRAG_RESUME_DELAY_MS;
        autoRotateRamp = rot && idle && canResume ? Math.min(1, autoRotateRamp + dt / 0.85) : Math.max(0, autoRotateRamp - dt * 4);
        controls.autoRotate = false;
        controls.update();
      }

      if (tween) {
        const u = Math.min(1, (ts - tween.at) / tween.ms);
        const e = easeInOutCubic(u);
        cam.position.lerpVectors(tween.p0, tween.p1, e);
        controls.target.lerpVectors(tween.t0, tween.t1, e);
        if (tween.intro) {
          cam.fov = 50 - (50 - FOV) * e;
          cam.updateProjectionMatrix();
        }
        if (u >= 1) tween = null;
      }

      const ga = sb ? Math.max(0, Math.min(1, sbCur.opacity)) : 1;

      // Sync Stage 0 / 1 / 2 transitions with L-to-R wipe-in & erase-out (camera stays fixed in place;
      // if user rotated/zoomed the previous stage, wipe out first, silently snap camera at blank seam, then wipe in default view)
      const desiredStage = propsRef.current.heroSlideIdx ?? 0;
      if (desiredStage !== curHeroStage) {
        leavingHeroStage = curHeroStage;
        curHeroStage = desiredStage;
        stageSwitchAt = ts;
        tween = null;
        if (hoverId) {
          hoverId = null;
          el.style.cursor = '';
          propsRef.current.onHoverTip?.(null);
        }
        if (isCameraOffHome()) {
          stageWipeMode = 'sequential';
          pendingCamReset = true;
        } else {
          stageWipeMode = 'cross';
          pendingCamReset = false;
          if (curHeroStage === 1) stage1Ctrl.resetOrientation();
          else if (curHeroStage === 2) stage2Ctrl.resetOrientation();
        }
        pendingStage0Reset = false;
      }

      const stageElapsed = Math.max(0, ts - stageSwitchAt);
      const SEAM_MS = 420;
      const totalSeqMs = 1080;

      const applyStage0DefaultReset = () => {
        orbitSpinGroup.rotation.y = 0;
        outerRingsGroup.rotation.y = 0;
        letterIdx = 0;
        nextLetterIdx = 1;
        phase = 'wipeIn';
        phaseAt = ts;
        propsRef.current.onActiveLetterChange?.('A');
      };

      if (reduce) {
        if (pendingCamReset) {
          snapCameraToHome();
          pendingCamReset = false;
        }
        if (pendingStage0Reset && curHeroStage === 0) {
          applyStage0DefaultReset();
          pendingStage0Reset = false;
        }
        if (curHeroStage === 1) stage1Ctrl.resetOrientation();
        else if (curHeroStage === 2) stage2Ctrl.resetOrientation();
        leavingHeroStage = null;
        stageWipeMode = 'cross';
      } else if (stageWipeMode === 'sequential') {
        if (stageElapsed >= SEAM_MS) {
          if (pendingCamReset) {
            snapCameraToHome();
            pendingCamReset = false;
          }
          if (pendingStage0Reset && curHeroStage === 0) {
            applyStage0DefaultReset();
            pendingStage0Reset = false;
          }
          if (curHeroStage === 1 && leavingHeroStage !== null) stage1Ctrl.resetOrientation();
          else if (curHeroStage === 2 && leavingHeroStage !== null) stage2Ctrl.resetOrientation();
        }
        if (leavingHeroStage !== null && stageElapsed >= totalSeqMs) {
          leavingHeroStage = null;
          stageWipeMode = 'cross';
        }
      } else if (leavingHeroStage !== null && stageElapsed >= 900) {
        leavingHeroStage = null;
      }

      const getStageWindow = (stageNum: number): { start: number; end: number } => {
        if (leavingHeroStage === null || reduce) {
          return stageNum === curHeroStage ? { start: 0, end: 1.25 } : { start: 1.25, end: 1.25 };
        }
        if (stageWipeMode === 'sequential') {
          if (stageElapsed < SEAM_MS) {
            if (stageNum === leavingHeroStage) {
              const u = Math.min(1, stageElapsed / SEAM_MS);
              return { start: easeInOutCubic(u) * 1.25, end: 1.25 };
            }
            return { start: 1.25, end: 1.25 };
          }
          if (stageNum === curHeroStage) {
            const u = Math.min(1, (stageElapsed - SEAM_MS) / (totalSeqMs - SEAM_MS));
            return { start: 0, end: easeOutExpo(u) * 1.25 };
          }
          return { start: 1.25, end: 1.25 };
        }
        if (stageNum === curHeroStage) {
          const u = Math.min(1, stageElapsed / 880);
          return { start: 0, end: easeOutExpo(u) * 1.25 };
        }
        if (stageNum === leavingHeroStage) {
          const u = Math.min(1, stageElapsed / 660);
          return { start: easeInOutCubic(u) * 1.25, end: 1.25 };
        }
        return { start: 1.25, end: 1.25 };
      };

      const w0 = getStageWindow(0);
      const w1 = getStageWindow(1);
      const w2 = getStageWindow(2);

      const stage0SweepVis = (xWorld: number): number => {
        const sw = Math.max(0, Math.min(1, (xWorld + 155) / 310));
        const enter = Math.max(0, Math.min(1, (w0.end - sw) / 0.22));
        const exit = w0.start <= 0 ? 1 : Math.max(0, Math.min(1, (sw - w0.start + 0.22) / 0.22));
        return enter * exit;
      };
      const stage0CenterVis = stage0SweepVis(0);
      const ga0 = ga * stage0CenterVis;

      astrolabeRoot.visible = w0.end > 0.01 && w0.start < 1.24 && ga > 0.01;

      // Auto-rotation spins outer rings, 14 clusters, star compass & curved arcs around stationary center letter!
      if (!reduce && astrolabeRoot.visible) {
        if (autoRotateRamp > 0.005) {
          orbitSpinGroup.rotation.y += dt * 0.075 * autoRotateRamp;
        }
        outerRingsGroup.rotation.y -= dt * 0.015;
        clusters.forEach((c) => {
          c.sats.forEach((sat) => {
            const a = sat.angle0 + ts * 0.0008 * sat.speed;
            sat.mesh.position.x = Math.cos(a) * sat.radius;
            sat.mesh.position.z = Math.sin(a) * sat.radius;
          });
        });
      }

      // =========================================================================
      // A -> I -> M -> E -> D Individual Wipe-In / Wipe-Out Loop
      // =========================================================================
      let startW = 0;
      let endW = 1;

      if (!reduce) {
        if (phase === 'wipeIn') {
          const u = Math.min(1, (ts - phaseAt) / LETTER_WIPE_IN_MS);
          endW = easeOutExpo(u) * 1.22;
          startW = 0;
          if (u >= 1) {
            phase = 'hold';
            phaseAt = ts;
          }
        } else if (phase === 'hold') {
          startW = 0;
          endW = 1.25;
          if (ts - phaseAt >= LETTER_HOLD_MS) {
            nextLetterIdx = (letterIdx + 1) % LETTER_SEQUENCE.length;
            phase = 'wipeOut';
            phaseAt = ts;
          }
        } else if (phase === 'wipeOut') {
          const u = Math.min(1, (ts - phaseAt) / LETTER_WIPE_OUT_MS);
          startW = easeInOutCubic(u) * 1.25;
          endW = 1.25;
          if (u >= 1) {
            phase = 'gap';
            phaseAt = ts;
            endW = 0;
          }
        } else if (phase === 'gap') {
          endW = 0;
          if (ts - phaseAt >= LETTER_GAP_MS) {
            letterIdx = nextLetterIdx;
            propsRef.current.onActiveLetterChange?.(LETTER_SEQUENCE[letterIdx]);
            phase = 'wipeIn';
            phaseAt = ts;
          }
        }
      }

      const activeChar = LETTER_SEQUENCE[letterIdx];
      LETTER_SEQUENCE.forEach((ch) => {
        if (ch === activeChar && astrolabeRoot.visible) {
          updateGlyphWipe(builtGlyphs[ch], startW, endW, ga0);
        } else {
          updateGlyphWipe(builtGlyphs[ch], 0, 0, 0);
        }
      });

      // Highlighting & global opacity modulation across 14 clusters & curved links
      const hiDomSet =
        sb?.highlightDoms && sb.highlightDoms.length
          ? new Set(sb.highlightDoms)
          : fDom
            ? new Set([fDom])
            : null;
      const act = curHeroStage === 0 ? selId || hoverId : null;
      const peerSet = new Set<string>();
      if (act) {
        peerSet.add(act);
        curvedLinks.forEach((lk) => {
          if (lk.kind === 'peer' && lk.b) {
            if (lk.a.spec.id === act) peerSet.add(lk.b.spec.id);
            if (lk.b.spec.id === act) peerSet.add(lk.a.spec.id);
          }
        });
      }

      if (astrolabeRoot.visible) {
        clusters.forEach((c) => {
          c.on = act
            ? peerSet.has(c.spec.id) || !!propsRef.current.model.nbr[act]?.has(c.spec.id)
            : hiDomSet
              ? hiDomSet.has(c.spec.dom)
              : true;
          const targetDim = c.on ? 1 : 0.22;
          c.dim += (targetDim - c.dim) * lerpAlpha;
          const isHot = c.spec.id === selId || c.spec.id === hoverId ? 1 : 0;
          const wv = stage0SweepVis(c.localPos.x);
          const alpha = ga * wv;

          c.grp.visible = alpha > 0.015;
          c.grp.scale.setScalar(0.25 + 0.75 * wv);

          c.sunMat.uniforms.uDim.value = c.dim;
          c.sunMat.uniforms.uHi.value = isHot;
          c.sunMat.uniforms.uGlobalAlpha.value = alpha;
          c.sats.forEach((s) => {
            s.mat.uniforms.uDim.value = c.dim;
            s.mat.uniforms.uHi.value = isHot;
            s.mat.uniforms.uGlobalAlpha.value = alpha;
          });
          c.ringMats.forEach((rm, ri) => {
            rm.opacity = (ri === 0 ? 0.38 : 0.22) * c.dim * alpha;
          });
          c.glow.material.opacity = 0.24 * c.dim * (1 + isHot * 0.9) * alpha;
          const gs = c.spec.sunSize * 5.2 * (1 + isHot * 0.35);
          c.glow.scale.set(gs, gs, 1);
        });

        trayMats.forEach((tm) => {
          tm.mat.opacity = tm.base * ga0;
        });
        trayAuraGlow.material.opacity = 0.1 * ga0;
        (nebulaDust.material as THREE.PointsMaterial).opacity = 0.24 * ga0;

        // Update Curved Line Segments Colors + Dimming + Scope
        curvedLinks.forEach((lk, li) => {
          const showExtra = !lk.isExtra || curScope === 'all';
          const midX = lk.b ? (lk.a.localPos.x + lk.b.localPos.x) * 0.5 : lk.a.localPos.x * 0.6;
          const wv = stage0SweepVis(midX);
          let k = 0;
          if (showExtra && wv > 0.02) {
            if (act) {
              if (lk.kind === 'peer' && lk.b) {
                k = lk.a.spec.id === act || lk.b.spec.id === act ? 0.96 : 0.05;
              } else {
                k = lk.a.spec.id === act ? 0.98 : 0.06;
              }
            } else {
              const dimMul = lk.b ? Math.min(lk.a.dim, lk.b.dim) : lk.a.dim;
              k = (lk.kind === 'center' ? 0.48 : lk.isExtra ? 0.34 : 0.46) * dimMul;
            }
          }
          k *= ga * wv;

          for (let s = 0; s < ARC_SEGS; s++) {
            const t0 = s / ARC_SEGS;
            const t1 = (s + 1) / ARC_SEGS;
            const c0r = lk.ca.r + (lk.cb.r - lk.ca.r) * t0;
            const c0g = lk.ca.g + (lk.cb.g - lk.ca.g) * t0;
            const c0b = lk.ca.b + (lk.cb.b - lk.ca.b) * t0;
            const c1r = lk.ca.r + (lk.cb.r - lk.ca.r) * t1;
            const c1g = lk.ca.g + (lk.cb.g - lk.ca.g) * t1;
            const c1b = lk.ca.b + (lk.cb.b - lk.ca.b) * t1;

            const baseIdx = (li * ARC_SEGS + s) * 6;
            liveColArr[baseIdx] = c0r * k;
            liveColArr[baseIdx + 1] = c0g * k;
            liveColArr[baseIdx + 2] = c0b * k;
            liveColArr[baseIdx + 3] = c1r * k;
            liveColArr[baseIdx + 4] = c1g * k;
            liveColArr[baseIdx + 5] = c1b * k;
          }
        });
        linksColBuf.needsUpdate = true;

        // Flowing Data Sparks along Curved Arcs
        const spPos = sparksGeo.attributes.position.array as Float32Array;
        const spCol = sparksGeo.attributes.color.array as Float32Array;
        let spIdx = 0;
        if (curFlow && !reduce) {
          curvedLinks.forEach((lk, li) => {
            if (lk.isExtra && curScope !== 'all') return;
            const midX = lk.b ? (lk.a.localPos.x + lk.b.localPos.x) * 0.5 : lk.a.localPos.x * 0.6;
            const wv = stage0SweepVis(midX);
            if (wv < 0.08) return;
            const hot =
              act &&
              (lk.a.spec.id === act || (lk.b && lk.b.spec.id === act));
            if (act && !hot) return;

            const baseFade = (hot ? 1.15 : lk.kind === 'center' ? 0.85 : 0.72) * ga * wv;
            const pts = linkPoints[li];
            for (let j = 0; j < sparksPerLink; j++) {
              const speed = hot ? 0.00032 : 0.00018;
              const t = (ts * speed + lk.seed + j * 0.5) % 1;
              const segF = t * ARC_SEGS;
              const si = Math.min(ARC_SEGS - 1, Math.floor(segF));
              const frac = segF - si;
              tmp.lerpVectors(pts[si], pts[si + 1], frac);

              const fade = Math.sin(Math.PI * t) * baseFade;
              const cr = lk.ca.r + (lk.cb.r - lk.ca.r) * t;
              const cg = lk.ca.g + (lk.cb.g - lk.ca.g) * t;
              const cb = lk.ca.b + (lk.cb.b - lk.ca.b) * t;

              spPos[spIdx * 3] = tmp.x;
              spPos[spIdx * 3 + 1] = tmp.y;
              spPos[spIdx * 3 + 2] = tmp.z;
              spCol[spIdx * 3] = (cr * 0.7 + 0.3) * fade;
              spCol[spIdx * 3 + 1] = (cg * 0.7 + 0.3) * fade;
              spCol[spIdx * 3 + 2] = (cb * 0.7 + 0.3) * fade;
              spIdx++;
            }
          });
        }
        sparksGeo.setDrawRange(0, spIdx);
        sparksGeo.attributes.position.needsUpdate = true;
        sparksGeo.attributes.color.needsUpdate = true;
        sparksMat.opacity = ga0;

        if (selId && clusterById[selId] && curHeroStage === 0) {
          const c = clusterById[selId];
          selRing.visible = true;
          selRing.position.copy(c.localPos);
          const pulse = c.spec.sunSize * (3.9 + 0.25 * Math.sin(ts * 0.0045));
          selRing.scale.set(pulse, pulse, 1);
          selRing.material.opacity = 0.85 * ga0;
        } else {
          selRing.visible = false;
        }
      }

      // Update Stage 1 (Solutions) & Stage 2 (Data Governance) 3D models + labels
      const showNodeL = propsRef.current.showNodeLabels !== false && sb?.labelMode !== 'none';
      const isHeroInteractive = !!sb?.interactiveHero;
      stage1Ctrl.update({
        dt,
        ts,
        autoRotateRamp,
        curFlow,
        wipeStart: w1.start,
        wipeEnd: w1.end,
        ga,
        selId: curHeroStage === 1 ? selId : null,
        hoverId: curHeroStage === 1 ? hoverId : null,
        showLabels: showNodeL,
        interactiveHero: isHeroInteractive,
        width: W,
        height: H,
        cam,
        camDir,
        centerWorld,
        projectWorld,
      });
      stage2Ctrl.update({
        dt,
        ts,
        autoRotateRamp,
        curFlow,
        wipeStart: w2.start,
        wipeEnd: w2.end,
        ga,
        selId: curHeroStage === 2 ? selId : null,
        hoverId: curHeroStage === 2 ? hoverId : null,
        showLabels: showNodeL,
        interactiveHero: isHeroInteractive,
        width: W,
        height: H,
        cam,
        camDir,
        centerWorld,
        projectWorld,
      });

      bloom.strength = 0.2 * ga;
      (farStars.material as THREE.PointsMaterial).opacity = 0.44 * ga;
      if (!reduce) {
        if (autoRotateRamp > 0.005) {
          farStars.rotation.y += dt * 0.012 * autoRotateRamp;
          nearStars.rotation.y -= dt * 0.016 * autoRotateRamp;
        }
        (nearStars.material as THREE.PointsMaterial).opacity =
          (0.62 + 0.2 * Math.sin(ts * 0.0014)) * ga;
      } else {
        (nearStars.material as THREE.PointsMaterial).opacity = 0.62 * ga;
      }

      if (isSoftwareGl) {
        renderer.render(scene, cam);
      } else {
        composer.render();
      }

      layoutLabels(ga0);

      const allowHover = !sb || sb.interactiveHero || sb.interactivePick;
      if (ptr && !down && allowHover) setHover(hit());
      else if (!allowHover && hoverId) setHover(null);

      if (seen && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (live && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const resize = () => {
      if (!el || !renderer) return;
      W = Math.max(1, el.clientWidth);
      H = Math.max(1, el.clientHeight);
      renderer.setSize(W, H);
      composer.setSize(W, H);
      bloom.resolution.set(W, H);
      linksMat.resolution.set(W, H);
      stage1Ctrl.setResolution(W, H);
      stage2Ctrl.setResolution(W, H);
      cam.aspect = W / H;
      const ox = propsRef.current.storyboard ? sbCur.ox : -0.18;
      const oy = propsRef.current.storyboard ? sbCur.oy : 0.01;
      const xScale = W >= 1024 ? 1 : W >= 640 ? 0.72 : 0.28;
      const yScale = W >= 640 ? 1 : 0.72;
      const effOx = ox * xScale;
      const effOy = oy * yScale;
      if (Math.abs(effOx) > 0.0004 || Math.abs(effOy) > 0.0004) {
        cam.setViewOffset(W, H, W * effOx, H * effOy, W, H);
      } else {
        cam.clearViewOffset();
      }
      cam.updateProjectionMatrix();
    };

    const ro = new ResizeObserver(() => {
      resize();
      kick();
    });
    ro.observe(el);

    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((es) => {
        seen = es[0].isIntersecting;
        kick();
      });
      io.observe(el);
    }
    document.addEventListener('visibilitychange', kick);

    ctrlRef.current = {
      resetView: resetCamera,
      nextLetter: advanceLetter,
      setZoomEnabled: (enabled: boolean) => {
        controls.enableZoom = enabled;
      },
    };

    resize();
    kick();
    requestAnimationFrame(() => setReady(true));

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', kick);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      propsRef.current.onHoverTip?.(null);
      controls.dispose();
      scene.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
      });
      Object.values(TX).forEach((t) => t.dispose());
      composer.dispose();
      bloom.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labLayer.remove();
      ctrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    ctrlRef.current?.setZoomEnabled(zoomEnabled);
  }, [zoomEnabled]);

  useEffect(() => {
    if (resetSignal > 0) {
      ctrlRef.current?.resetView();
    }
  }, [resetSignal]);

  useEffect(() => {
    if (amToggleSignal > 0) {
      ctrlRef.current?.nextLetter();
    }
  }, [amToggleSignal]);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#0B192C] p-6 text-center">
        <div className="text-sm font-medium text-[#33D2CF]">WebGL 三维引擎初始化受限</div>
        <p className="mt-2 max-w-md text-xs text-slate-400">
          当前环境未检测到可用 GPU 上下文，请启用浏览器硬件加速以体验 3D 医药本体星盘。
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full touch-pan-y transition-opacity duration-700 ${
        ready ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
