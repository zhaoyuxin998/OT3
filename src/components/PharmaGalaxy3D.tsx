import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import {
  lg,
  type OntologyLink,
  type OntologyModel,
  type OntologyNode,
} from '../data/ontologyData';
import LuoshuAstrolabe3D from './LuoshuAstrolabe3D';

export interface GalaxyTooltip {
  id: string;
  x: number;
  y: number;
}

export interface GalaxyStoryboardState {
  galaxyScale?: number;
  sceneFloat?: number;
  domWeights?: Record<string, number> | null;
  viewOffsetX: number;
  viewOffsetY: number;
  distScale: number;
  rotY: number;
  elevation: number;
  globalOpacity: number;
  highlightDoms: string[] | null;
  highlightNodes?: string[] | null;
  highlightOrbitDoms?: string[] | null;
  focusPairFrom?: string[] | null;
  focusPairTo?: string[] | null;
  focusPairT?: number;
  labelMode: 'screen1' | 'focusedCluster' | 'focusedNodesOnly' | 'spotlight' | 'none';
  labelDoms?: string[] | null;
  labelNodes?: string[] | null;
  maxNodeLabels?: number;
  interactiveHero?: boolean;
  interactivePick?: boolean;
}

export interface PharmaGalaxy3DProps {
  model: OntologyModel;
  selectedId: string | null;
  focusDom: string | null;
  scope: 'top' | 'all';
  flow: boolean;
  autoRotate: boolean;
  zoomEnabled?: boolean;
  scrollProgress?: number;
  highlightEdge?: { a: string; b: string } | null;
  showDomLabels?: boolean;
  showNodeLabels?: boolean;
  resetSignal?: number;
  viewOffsetX?: number;
  viewOffsetY?: number;
  scaleFactor?: number;
  fitToContainer?: boolean;
  flyOnFocus?: boolean;
  skipIntro?: boolean;
  transparentBg?: boolean;
  compactLabels?: boolean;
  labelVariant?: 'default' | 'compact' | 'modal';
  storyboard?: GalaxyStoryboardState | null;
  heroSlideIdx?: number;
  amToggleSignal?: number;
  onActiveLetterChange?: (letter: 'A' | 'I' | 'M' | 'E' | 'D') => void;
  onPick?: (id: string | null, anchor?: { x: number; y: number }) => void;
  onEmptyClick?: () => void;
  onFocusDom?: (dom: string, anchor?: { x: number; y: number }) => void;
  onHoverTip?: (tip: GalaxyTooltip | null) => void;
  onTargetScreenPos?: (pos: { x: number; y: number; r: number } | null) => void;
}

interface SysCluster {
  d: string;
  name: string;
  c: THREE.Color;
  hex: string;
  pos: THREE.Vector3;
  q: THREE.Quaternion;
  rad: number;
  rr: number[];
  n: number;
  on: boolean;
  aura?: THREE.Sprite;
  orbits: THREE.Line[];
}

interface SimNode {
  id: string;
  l: string;
  p: boolean;
  n: number;
  dom: string;
  s: SysCluster;
  r: number;
  ring: number;
  ph: number;
  om: number;
  sun: boolean;
  pos: THREE.Vector3;
  dim: number;
  on: boolean;
  seed: number;
  sx: number;
  sy: number;
  rpx: number;
  vis: boolean;
  dist: number;
  g?: THREE.Group;
  ball?: THREE.Mesh;
  mat?: THREE.ShaderMaterial;
  glow?: THREE.Sprite;
  glowK: number;
  glowO: number;
  pring?: THREE.MeshBasicMaterial;
  ghost?: THREE.Sprite;
}

interface SimLink {
  l: OntologyLink;
  a: SimNode;
  b: SimNode;
  ca: THREE.Color;
  cb: THREE.Color;
  t: number;
  strong: boolean;
  ph: number;
}

interface LineBucket {
  o: LineSegments2;
  g: LineSegmentsGeometry;
  m: LineMaterial;
  pos: THREE.InterleavedBuffer;
  col: THREE.InterleavedBuffer;
  list: [SimLink, number, number][];
}

interface LabEntry {
  n: SimNode;
  el: HTMLDivElement;
  w: number;
  h: number;
  on: boolean;
  pr: number;
  slot: number;
  hot: boolean;
}

interface DomLabEntry {
  s: SysCluster;
  el: HTMLButtonElement;
  w: number;
  h: number;
  on: boolean;
}

const SEG = 24;
const FOV = 40;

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
  vec3 base = uCol * (0.8 + 0.34 * band);
  float fres = pow(1.0 - nv, 2.4);
  vec3 lit = base * (0.16 + 1.25 * d) + mix(uCol, vec3(1.0), 0.5) * fres * (0.2 + 0.75 * d);
  lit += vec3(pow(max(dot(N, normalize(L + V)), 0.0), 36.0) * 0.32);
  vec3 sun = uCol * (0.95 + 0.75 * pow(nv, 1.5)) + vec3(0.28) * pow(nv, 4.0);
  vec3 litCol = mix(lit, sun, uSun) * (1.0 + uHi * 0.22);
  vec3 c = mix(uBg, litCol, clamp(uDim, 0.0, 1.0) * uGlobalAlpha);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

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

export default function PharmaGalaxy3D(props: PharmaGalaxy3DProps) {
  if (props.storyboard) {
    return <LuoshuAstrolabe3D {...props} />;
  }
  return <PharmaGalaxyLegacy3D {...props} />;
}

function PharmaGalaxyLegacy3D({
  model,
  selectedId,
  focusDom,
  scope,
  flow,
  autoRotate,
  zoomEnabled = true,
  scrollProgress = 0,
  highlightEdge = null,
  showDomLabels = true,
  showNodeLabels = true,
  resetSignal = 0,
  viewOffsetX = 0,
  viewOffsetY = 0,
  scaleFactor = 0.98,
  fitToContainer = false,
  flyOnFocus = true,
  skipIntro = false,
  transparentBg = false,
  compactLabels = false,
  labelVariant,
  storyboard = null,
  onPick,
  onEmptyClick,
  onFocusDom,
  onHoverTip,
  onTargetScreenPos,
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
    scrollProgress,
    highlightEdge,
    showDomLabels,
    showNodeLabels,
    viewOffsetX,
    viewOffsetY,
    scaleFactor,
    fitToContainer,
    skipIntro,
    transparentBg,
    compactLabels,
    labelVariant,
    storyboard,
    onPick,
    onEmptyClick,
    onFocusDom,
    onHoverTip,
    onTargetScreenPos,
  });
  propsRef.current = {
    model,
    selectedId,
    focusDom,
    scope,
    flow,
    autoRotate,
    zoomEnabled,
    scrollProgress,
    highlightEdge,
    showDomLabels,
    showNodeLabels,
    viewOffsetX,
    viewOffsetY,
    scaleFactor,
    fitToContainer,
    skipIntro,
    transparentBg,
    compactLabels,
    labelVariant,
    storyboard,
    onPick,
    onEmptyClick,
    onFocusDom,
    onHoverTip,
    onTargetScreenPos,
  };

  const sceneCtrlRef = useRef<{
    markDirty: () => void;
    flyToSelection: (id: string | null) => void;
    flyToDomain: (dom: string | null) => void;
    resetView: () => void;
    setZoomEnabled: (enabled: boolean) => void;
    syncViewport: () => void;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();
    const rnd = mulberry(20261115);
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;
    const PR = (n: OntologyNode) => (n.p ? 4 : 3 + 2 * lg(n.n));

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
    renderer.setClearColor(0x000000, propsRef.current.transparentBg ? 0 : 1);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.className = 'block w-full h-full outline-none';
    el.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = propsRef.current.transparentBg ? null : new THREE.Color(0x0b192c);

    // Subtle studio lighting rig complementing custom Fresnel sphere shaders
    scene.add(new THREE.AmbientLight(0xdff7f7, 0.35));
    scene.add(new THREE.HemisphereLight(0x33d2cf, 0x0b192c, 0.4));
    const keyLight = new THREE.DirectionalLight(0xa8a9fa, 0.65);
    keyLight.position.set(-220, 320, 260);
    scene.add(keyLight);

    const cam = new THREE.PerspectiveCamera(FOV, W / H, 2, 12000);
    const controls = new OrbitControls(cam, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 1.25;
    controls.enableZoom = propsRef.current.zoomEnabled;
    controls.enablePan = propsRef.current.zoomEnabled;
    controls.minDistance = 50;
    controls.maxDistance = 3200;
    controls.autoRotateSpeed = 0.32;
    controls.maxPolarAngle = Math.PI * 0.86;

    // Procedural Textures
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
          [0, 0.9],
          [0.12, 0.5],
          [0.34, 0.14],
          [0.65, 0.03],
          [1, 0],
        ]),
      ),
      soft: makeTex(
        radial([
          [0, 0.5],
          [0.4, 0.16],
          [1, 0],
        ]),
      ),
      star: makeTex(
        radial([
          [0, 1],
          [0.1, 0.9],
          [0.28, 0.25],
          [0.6, 0.04],
          [1, 0],
        ]),
        64,
      ),
      dash: makeTex((g) => {
        g.strokeStyle = 'rgba(255,255,255,.95)';
        g.lineWidth = 6;
        g.setLineDash([11, 9]);
        g.beginPath();
        g.arc(64, 64, 50, 0, Math.PI * 2);
        g.stroke();
      }),
      ring: makeTex((g) => {
        g.strokeStyle = 'rgba(255,255,255,.95)';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(128, 128, 122, 0, Math.PI * 2);
        g.stroke();
      }, 256),
    };

    const makeSprite = (
      map: THREE.Texture,
      color: THREE.Color,
      opacity: number,
      additive = true,
    ) =>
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

    // Layout (Deterministic sunflower phyllotaxis + collision relaxation)
    const M = propsRef.current.model;
    const aff: Record<string, number> = {};
    M.draw.forEach((l) => {
      const a = M.byId[l.f].dom;
      const b = M.byId[l.t].dom;
      if (a === b) return;
      if (a === 'rd') aff[b] = (aff[b] || 0) + 1;
      if (b === 'rd') aff[a] = (aff[a] || 0) + 1;
    });
    const centre = M.doms.find((d) => d.d === 'rd') || M.doms[0];
    const order = [
      centre,
      ...M.doms
        .filter((d) => d !== centre)
        .sort((a, b) => (aff[b.d] || 0) - (aff[a.d] || 0) || b.ns.length - a.ns.length),
    ];

    const sys: SysCluster[] = [];
    const N: SimNode[] = [];
    const byId: Record<string, SimNode> = {};

    order.forEach((d, i) => {
      const r = i ? 94 * Math.sqrt(i + 0.75) : 0;
      const th = i * 2.399963 + 0.5;
      const pos = new THREE.Vector3(Math.cos(th) * r, i ? gauss() * 40 : 0, Math.sin(th) * r);
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(gauss() * 0.5, rnd() * 6.28, gauss() * 0.5),
      );
      const sun = d.ns[0] && !d.ns[0].p ? d.ns[0] : null;
      const rest = d.ns.filter((n) => n !== sun);
      const rings =
        rest.length <= 7
          ? [rest]
          : [
              rest.slice(0, Math.round(rest.length * 0.36)),
              rest.slice(Math.round(rest.length * 0.36)),
            ];
      const sunR = sun ? PR(sun) : 0;
      const r1 = Math.max(34, sunR + 20);
      const rr = [r1, r1 + 27];
      const s: SysCluster = {
        d: d.d,
        name: d.name,
        c: new THREE.Color(d.c),
        hex: d.c,
        pos,
        q,
        rad: rest.length ? rr[rings.length - 1] + 8 : sunR + 8,
        rr: rr.slice(0, rings.length),
        n: d.ns.length,
        on: true,
        orbits: [],
      };
      sys.push(s);

      const addNode = (n: OntologyNode, ring: number, ph: number, om: number) => {
        const o: SimNode = {
          id: n.id,
          l: n.l,
          p: n.p,
          n: n.n,
          dom: d.d,
          s,
          r: PR(n),
          ring,
          ph,
          om,
          sun: n === sun,
          pos: new THREE.Vector3(),
          dim: 1,
          on: true,
          seed: rnd(),
          sx: 0,
          sy: 0,
          rpx: 0,
          vis: false,
          dist: 0,
          glowK: 3.8,
          glowO: 0.07,
        };
        N.push(o);
        byId[n.id] = o;
      };

      if (sun) addNode(sun, 0, 0, 0);
      rings.forEach((ns, k) => {
        const p0 = rnd() * 6.28;
        const dir = k % 2 ? -1 : 1;
        ns.forEach((n, j) =>
          addNode(n, rr[k], p0 + (j / ns.length) * Math.PI * 2, (dir * 0.03) / (k + 1)),
        );
      });
    });

    for (let it = 0; it < 80; it++) {
      for (let i = 0; i < sys.length; i++) {
        for (let j = i + 1; j < sys.length; j++) {
          const a = sys[i];
          const b = sys[j];
          const dx = b.pos.x - a.pos.x;
          const dz = b.pos.z - a.pos.z;
          const d = Math.hypot(dx, dz) || 1;
          const need = a.rad + b.rad + 26;
          if (d >= need) continue;
          const m = (need - d) / d;
          const ka = i ? 0.5 : 0;
          const kb = i ? 0.5 : 1;
          a.pos.x -= dx * m * ka;
          a.pos.z -= dz * m * ka;
          b.pos.x += dx * m * kb;
          b.pos.z += dz * m * kb;
        }
      }
    }

    const ext = Math.max(...sys.map((s) => Math.hypot(s.pos.x, s.pos.z) + s.rad)) + 14;
    const yExt = Math.max(...sys.map((s) => Math.abs(s.pos.y) + s.rad * 0.65)) + 30;
    const LK: SimLink[] = M.draw.map((l) => {
      const a = byId[l.f];
      const b = byId[l.t];
      return {
        l,
        a,
        b,
        ca: a.s.c,
        cb: b.s.c,
        t: l.p ? 0 : lg(l.n) / lg(M.maxL),
        strong: M.strong.has(l),
        ph: rnd(),
      };
    });

    let T = 0;
    const place = (n: SimNode) => {
      if (n.ring) {
        const a = n.ph + n.om * T;
        n.pos
          .set(Math.cos(a) * n.ring, 0, Math.sin(a) * n.ring)
          .applyQuaternion(n.s.q)
          .add(n.s.pos);
      } else {
        n.pos.copy(n.s.pos);
      }
    };

    // Backdrop: Distant stars + dual-arm spiral dust mapped to AIMed Mint (#0B9E9B -> #33D2CF) & Indigo (#5B57D9 -> #A8A9FA)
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

    const skyFill =
      (r0: number, dr: number) =>
      (_i: number, v: [number, number, number], c: THREE.Color) => {
        const u = rnd() * 2 - 1;
        const th = rnd() * 6.283;
        const r = r0 + rnd() * dr;
        const s = Math.sqrt(1 - u * u);
        v[0] = Math.cos(th) * s * r;
        v[1] = u * r;
        v[2] = Math.sin(th) * s * r;
        const x = rnd();
        if (x < 0.35) {
          c.set('#33D2CF').lerp(new THREE.Color('#ffffff'), 0.45 + rnd() * 0.4);
        } else {
          c.set('#A8A9FA').lerp(new THREE.Color('#ffffff'), 0.35 + rnd() * 0.45);
        }
      };

    const farStars = makePoints(4200, skyFill(2600, 1800), 2.6, 0.48, false);
    farStars.visible = !propsRef.current.transparentBg;
    scene.add(farStars);
    const nearStars = makePoints(260, skyFill(2300, 1500), 4.8, 0.72, false);
    nearStars.visible = !propsRef.current.transparentBg;
    scene.add(nearStars);

    const galaxyRoot = new THREE.Group();
    galaxyRoot.scale.setScalar(propsRef.current.storyboard?.galaxyScale ?? 1);
    scene.add(galaxyRoot);

    const mintCore = new THREE.Color('#33D2CF');
    const indigoArm = new THREE.Color('#5B57D9');
    const R1 = ext * 1.5;
    const dust = makePoints(
      15000,
      (i, v, c) => {
        const t = Math.pow(rnd(), 0.62);
        const r = 26 + t * R1;
        const a =
          (i % 2) * Math.PI + 2.3 * Math.log(1 + r / 70) + gauss() * (0.85 - 0.45 * t);
        v[0] = Math.cos(a) * r;
        v[1] = gauss() * (22 - 15 * t) - 6;
        v[2] = Math.sin(a) * r;
        c.copy(mintCore)
          .lerp(indigoArm, Math.min(1, t * 1.2 + rnd() * 0.25))
          .multiplyScalar(0.24 + rnd() * 0.56);
      },
      3.4,
      0.56,
      true,
    );
    galaxyRoot.add(dust);

    const coreGlow = makeSprite(TX.soft, new THREE.Color('#0B9E9B'), 0.036);
    coreGlow.scale.set(ext * 1.15, ext * 1.15, 1);
    coreGlow.renderOrder = -2;
    galaxyRoot.add(coreGlow);

    // Build planetary systems, spheres, rings, dashed sprites
    const sphereGeo = new THREE.SphereGeometry(1, 44, 30);
    const ballMeshes: THREE.Mesh[] = [];

    sys.forEach((s) => {
      const aura = makeSprite(TX.soft, s.c, 0.055);
      aura.position.copy(s.pos);
      aura.scale.set(s.rad * 3.4, s.rad * 3.4, 1);
      aura.renderOrder = -1;
      galaxyRoot.add(aura);
      s.aura = aura;

      s.orbits = s.rr.map((r) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 128; i++) {
          const a = (i / 128) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        }
        const o = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({
            color: s.c,
            transparent: true,
            opacity: 0.3,
            depthWrite: false,
          }),
        );
        o.position.copy(s.pos);
        o.quaternion.copy(s.q);
        galaxyRoot.add(o);
        return o;
      });
    });

    N.forEach((n) => {
      const g = new THREE.Group();
      n.g = g;
      if (n.p) {
        n.ghost = makeSprite(
          TX.dash,
          n.s.c.clone().lerp(new THREE.Color('#A8A9FA'), 0.35),
          0.6,
          false,
        );
        n.ghost.scale.set(n.r * 2.2, n.r * 2.2, 1);
        g.add(n.ghost);
      } else {
        const bgCol = new THREE.Color(0x0b192c);
        n.mat = new THREE.ShaderMaterial({
          vertexShader: VS,
          fragmentShader: FS,
          uniforms: {
            uCol: { value: n.s.c },
            uBg: { value: bgCol },
            uDim: { value: 1 },
            uSun: { value: n.sun ? 1 : 0 },
            uSeed: { value: n.seed },
            uHi: { value: 0 },
            uGlobalAlpha: { value: 1 },
          },
        });
        const ball = new THREE.Mesh(sphereGeo, n.mat);
        ball.scale.setScalar(n.r);
        ball.rotation.set(gauss() * 0.5, rnd() * 6.28, gauss() * 0.5);
        ball.userData.nodeId = n.id;
        g.add(ball);
        n.ball = ball;
        ballMeshes.push(ball);

        n.glowK = n.sun ? 5.6 : 3.8;
        n.glowO = n.sun ? 0.17 : 0.07;
        n.glow = makeSprite(TX.glow, n.s.c, n.glowO);
        n.glow.scale.set(n.r * n.glowK, n.r * n.glowK, 1);
        g.add(n.glow);

        if (n.n >= 5e5) {
          const rm = new THREE.MeshBasicMaterial({
            color: n.s.c.clone().lerp(new THREE.Color('#ffffff'), 0.35),
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const ring = new THREE.Group();
          ring.add(
            new THREE.Mesh(new THREE.RingGeometry(n.r * 1.5, n.r * 1.58, 80), rm),
            new THREE.Mesh(new THREE.RingGeometry(n.r * 1.66, n.r * 1.92, 80), rm),
          );
          ring.rotation.set(Math.PI / 2 + gauss() * 0.45, gauss() * 0.4, 0);
          g.add(ring);
          n.pring = rm;
        }
      }
      place(n);
      g.position.copy(n.pos);
      galaxyRoot.add(g);
    });

    const makeLineBucket = (width: number): LineBucket => {
      const g = new LineSegmentsGeometry();
      const max = LK.length * SEG;
      g.setPositions(new Float32Array(max * 6));
      g.setColors(new Float32Array(max * 6));
      g.instanceCount = 0;
      const m = new LineMaterial({
        linewidth: width,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      m.resolution.set(W, H);
      const o = new LineSegments2(g, m);
      o.frustumCulled = false;
      galaxyRoot.add(o);
      return {
        o,
        g,
        m,
        pos: (g.attributes.instanceStart as THREE.InterleavedBufferAttribute).data,
        col: (g.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data,
        list: [],
      };
    };

    const thin = makeLineBucket(1.15);
    const thick = makeLineBucket(2.3);

    const sparksGeo = new THREE.BufferGeometry();
    sparksGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(900 * 3), 3));
    sparksGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(900 * 3), 3));
    const sparks = new THREE.Points(
      sparksGeo,
      new THREE.PointsMaterial({
        map: TX.glow,
        size: 15,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sparks.frustumCulled = false;
    sparksGeo.setDrawRange(0, 0);
    galaxyRoot.add(sparks);

    const selRing = makeSprite(TX.ring, new THREE.Color('#ffffff'), 0.85, false);
    selRing.visible = false;
    selRing.material.depthTest = false;
    galaxyRoot.add(selRing);

    // Post-processing
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.45, 0.82);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    // State & Helpers
    const tmp = new THREE.Vector3();
    const tmp2 = new THREE.Vector3();
    const ca = new THREE.Vector3();
    const cb = new THREE.Vector3();
    const cc = new THREE.Vector3();
    const _lookFrom = new THREE.Vector3();
    const _lookTo = new THREE.Vector3();
    const _desiredLook = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const centroidOf = (doms: string[] | null | undefined, out: THREE.Vector3) => {
      if (!doms || !doms.length) return out.set(0, 0, 0);
      out.set(0, 0, 0);
      let count = 0;
      for (let i = 0; i < sys.length; i++) {
        if (doms.includes(sys[i].d)) {
          out.add(sys[i].pos);
          count++;
        }
      }
      const gs = propsRef.current.storyboard?.galaxyScale ?? 1;
      if (count > 0) out.multiplyScalar(gs / count);
      return out;
    };

    let hoverId: string | null = null;
    let dirty = true;
    let tween: {
      p0: THREE.Vector3;
      p1: THREE.Vector3;
      t0: THREE.Vector3;
      t1: THREE.Vector3;
      at: number;
      ms: number;
      intro?: boolean;
    } | null = null;
    let ptr: { x: number; y: number } | null = null;
    let down: { x: number; y: number; at: number; moved: boolean } | null = null;
    let userEngaged = false;
    let lastScrollProg = propsRef.current.scrollProgress || 0;

    const elev = () => {
      if (propsRef.current.fitToContainer) {
        return Math.max(0.56, Math.min(0.84, 0.56 + (1.75 - W / H) * 0.28));
      }
      return Math.max(0.6, Math.min(0.96, 0.62 + (1.75 - W / H) * 0.42));
    };
    const baseDist = () => {
      const v = Math.tan((FOV * Math.PI) / 360);
      const hz = v * (W / H);
      if (propsRef.current.fitToContainer) {
        const elAng = elev();
        const fill = 0.78;
        const cosE = Math.cos(elAng);
        const sinE = Math.sin(elAng);
        const dHoriz = Math.hypot(ext / (hz * fill), ext * cosE);
        const dVert = ext * cosE + (ext * sinE + yExt * cosE) / (v * fill);
        return Math.max(dHoriz, dVert, ext / (v * fill));
      }
      return Math.max(ext / hz, (ext * Math.sin(elev()) + 70) / v);
    };
    const homeDist = () =>
      baseDist() * (propsRef.current.storyboard?.distScale ?? propsRef.current.scaleFactor ?? 0.98);
    const homePos = (az: number, k = 1) => {
      const EL = propsRef.current.storyboard?.elevation ?? elev();
      const d = homeDist() * k;
      return new THREE.Vector3(
        Math.sin(az) * Math.cos(EL) * d,
        Math.sin(EL) * d,
        Math.cos(az) * Math.cos(EL) * d,
      );
    };
    const azimuth = () =>
      Math.atan2(cam.position.x - controls.target.x, cam.position.z - controls.target.z);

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

    const viewDir = () => {
      tmp.copy(cam.position).sub(controls.target).normalize();
      if (tmp.y < 0.3) {
        tmp.y = 0.3;
        tmp.normalize();
      }
      return tmp.clone();
    };

    const flyNode = (n: SimNode) => {
      const ps = [...propsRef.current.model.nbr[n.id]]
        .filter((i) => i !== n.id)
        .map((i) => byId[i].pos);
      const t = n.pos.clone();
      if (ps.length) {
        const c = new THREE.Vector3();
        ps.forEach((p) => c.add(p));
        t.lerp(c.multiplyScalar(1 / ps.length), 0.42);
      }
      const maxR = Math.max(
        n.s.rad * 0.7,
        ...ps.map((p) => p.distanceTo(t)),
        n.pos.distanceTo(t),
      ) + 26;
      const half = Math.min(
        (FOV * Math.PI) / 360,
        Math.atan(Math.tan((FOV * Math.PI) / 360) * (W / H)),
      );
      fly(
        t.clone().addScaledVector(viewDir(), Math.max(190, Math.min(homeDist(), maxR / Math.sin(half)))),
        t,
        1150,
      );
    };

    const flyDom = (s: SysCluster) => {
      const d = viewDir();
      fly(s.pos.clone().addScaledVector(d, s.rad * 3.3 + 170), s.pos.clone(), 1150);
    };

    const resetCamera = () => {
      fly(homePos(propsRef.current.transparentBg ? 0.5 : azimuth()), new THREE.Vector3(0, 0, 0), 1150);
    };

    controls.addEventListener('start', () => {
      tween = null;
      userEngaged = true;
    });

    // Intro sweep
    if (reduce || propsRef.current.skipIntro) {
      cam.position.copy(homePos(0.5));
      controls.target.set(0, 0, 0);
    } else {
      cam.position.copy(homePos(-0.9, 3.4));
      cam.position.y *= 1.7;
      cam.fov = 74;
      cam.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      fly(homePos(0.5), new THREE.Vector3(0, 0, 0), 2200, true);
    }

    // Labels overlay
    const labLayer = document.createElement('div');
    const effLabVariant =
      propsRef.current.labelVariant ?? (propsRef.current.compactLabels ? 'compact' : 'default');
    labLayer.className =
      effLabVariant === 'compact'
        ? 's3-labs s3-labs-compact'
        : effLabVariant === 'modal'
          ? 's3-labs s3-labs-modal'
          : 's3-labs';
    el.appendChild(labLayer);

    const domLabs: DomLabEntry[] = sys.map((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 's3-dom';
      const dot = document.createElement('i');
      dot.style.background = s.hex;
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(s.name));
      btn.title = '聚焦「' + s.name + '」星团';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rect = btn.getBoundingClientRect();
        propsRef.current.onFocusDom?.(s.d, {
          x: rect.left + rect.width / 2,
          y: rect.bottom,
        });
      });
      labLayer.appendChild(btn);
      return { s, el: btn, w: 0, h: 0, on: false };
    });

    const labs: LabEntry[] = N.map((n) => {
      const div = document.createElement('div');
      div.className = 's3-lab' + (n.p ? ' plan' : '');
      div.textContent = n.l;
      div.title = '查看「' + n.l + '」本体详情';
      div.addEventListener('click', (e) => {
        e.stopPropagation();
        const rect = div.getBoundingClientRect();
        propsRef.current.onPick?.(n.id, {
          x: rect.left + rect.width / 2,
          y: rect.bottom,
        });
      });
      labLayer.appendChild(div);
      return { n, el: div, w: 0, h: 0, on: false, pr: 0, slot: 0, hot: false };
    });

    const measureLabels = () => {
      if (!labLayer.isConnected) return;
      [...domLabs, ...labs].forEach((x) => {
        x.w = x.el.offsetWidth;
        x.h = x.el.offsetHeight;
      });
    };
    measureLabels();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(measureLabels).catch(() => {});
    }

    const project = (p: THREE.Vector3, out: { sx: number; sy: number; vis: boolean; dist: number }) => {
      const gs = propsRef.current.storyboard?.galaxyScale ?? 1;
      tmp2.copy(p).multiplyScalar(gs);
      out.dist = cam.position.distanceTo(tmp2);
      tmp2.project(cam);
      out.sx = (tmp2.x * 0.5 + 0.5) * W;
      out.sy = (-tmp2.y * 0.5 + 0.5) * H;
      out.vis = tmp2.z < 1 && tmp2.z > -1;
    };

    const layoutLabels = () => {
      const {
        selectedId: selId,
        focusDom: fDom,
        showDomLabels: sDomL,
        showNodeLabels: sNodeL,
        storyboard: sb,
      } = propsRef.current;

      const gs = sb?.galaxyScale ?? 1;
      const labelMode = sb?.labelMode ?? 'screen1';
      const maxNodeLabels = sb?.maxNodeLabels ?? 4;
      const sbDoms = sb?.highlightDoms;
      const sbLabelDoms = sb?.labelDoms;
      const sbLabelNodes = sb?.labelNodes;
      const hiDomSet = sbDoms && sbDoms.length ? new Set(sbDoms) : fDom ? new Set([fDom]) : null;
      const labelDomSet = sbLabelDoms ? new Set(sbLabelDoms) : hiDomSet;
      const labelNodeSet = sbLabelNodes ? new Set(sbLabelNodes) : null;

      const k = H / 2 / Math.tan((cam.fov * Math.PI) / 360);
      const act = selId || hoverId;
      const boxes: [number, number, number, number][] = [];
      const discs: SimNode[] = [];

      N.forEach((n) => {
        project(n.pos, n);
        n.rpx = (n.r * gs * k) / Math.max(1, n.dist);
        if (
          n.vis &&
          n.rpx > 3 &&
          ((labelMode !== 'spotlight' && labelMode !== 'focusedCluster') || n.on)
        ) {
          discs.push(n);
        }
      });

      const sbWeights = sb?.domWeights;
      const sf = sb?.sceneFloat ?? 0;
      const screen1Fade = sbWeights ? Math.max(0, Math.min(1, 1 - (sf - 0.15) / 0.35)) : 1;

      const put = (
        x: { el: HTMLElement; w: number; h: number; on: boolean },
        show: boolean,
        px: number,
        py: number,
        opacityMul = 1,
      ) => {
        const effShow = show && opacityMul > 0.02;
        if (effShow) {
          x.el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
          boxes.push([px - 3, py - 1, px + x.w + 3, py + x.h + 1]);
        }
        if (sbWeights) {
          x.el.style.opacity = effShow ? opacityMul.toFixed(3) : '0';
        } else if (x.el.style.opacity) {
          x.el.style.opacity = '';
        }
        const interactiveOn = effShow && (!sbWeights || opacityMul > 0.35);
        if (interactiveOn !== x.on) {
          x.on = interactiveOn;
          x.el.classList.toggle('on', interactiveOn);
        }
      };

      // Screen 3: hide all labels cleanly to prevent clutter
      if (labelMode === 'none') {
        domLabs.forEach((x) => put(x, false, 0, 0));
        labs.forEach((x) => {
          if (x.n.id === hoverId && sNodeL && x.n.vis) {
            put(x, true, x.n.sx - x.w / 2, x.n.sy + x.n.rpx + 5);
          } else {
            put(x, false, 0, 0);
          }
        });
        return;
      }

      const free = (x: number, y: number, w: number, h: number, self?: SimNode) => {
        for (const b of boxes) {
          if (x < b[2] && x + w > b[0] && y < b[3] && y + h > b[1]) return false;
        }
        for (const n of discs) {
          if (n === self) continue;
          const cx = Math.max(x, Math.min(n.sx, x + w));
          const cy = Math.max(y, Math.min(n.sy, y + h));
          const r = n.rpx * 0.92;
          if ((cx - n.sx) ** 2 + (cy - n.sy) ** 2 < r * r) return false;
        }
        return true;
      };

      const orderLabs = labs
        .map((x) => {
          const n = x.n;
          x.pr =
            (n.id === selId ? 1e4 : 0) +
            (n.id === hoverId ? 5e3 : 0) +
            (act && n.on ? 300 : 0) +
            (hiDomSet && hiDomSet.has(n.dom) ? 140 : 0) +
            (n.p ? -2.5 : lg(n.n)) +
            (n.sun ? 1.2 : 0) +
            (x.on ? 0.9 : 0) +
            Math.min(6, n.rpx * 0.35);
          return x;
        })
        .sort((a, b) => b.pr - a.pr);

      orderLabs.forEach((x) => {
        const hot = x.pr >= 5e3;
        if (hot !== x.hot) {
          x.hot = hot;
          x.el.classList.toggle('hot', hot);
          x.w = x.el.offsetWidth;
          x.h = x.el.offsetHeight;
        }
      });

      orderLabs
        .filter((x) => x.hot)
        .forEach((x) => {
          const n = x.n;
          put(x, sNodeL && n.vis, n.sx - x.w / 2, n.sy + n.rpx + 5);
        });

      const tmpProj = { sx: 0, sy: 0, vis: false, dist: 0 };
      domLabs.forEach((x) => {
        const s = x.s;
        const dw = sbWeights ? (sbWeights[s.d] ?? 0.25) : s.on ? 1 : 0.25;
        let domAlpha = 1;
        if (sbWeights) {
          const spotAlpha = Math.max(0, Math.min(1, (dw - 0.45) / 0.42));
          domAlpha = labelMode === 'screen1' ? Math.max(screen1Fade * 0.92, spotAlpha) : spotAlpha;
          if (domAlpha <= 0.02 && (!act || !s.on)) {
            put(x, false, 0, 0, 0);
            return;
          }
        } else if (
          (labelMode === 'focusedNodesOnly' || labelMode === 'focusedCluster') &&
          (!hiDomSet || !hiDomSet.has(s.d))
        ) {
          put(x, false, 0, 0);
          return;
        } else if (labelMode === 'spotlight' && (!labelDomSet || !labelDomSet.has(s.d))) {
          put(x, false, 0, 0);
          return;
        }
        project(s.pos, tmpProj);
        const rp = ((s.rad * gs * k) / Math.max(1, tmpProj.dist)) * 0.82;
        const px = Math.max(12, Math.min(W - x.w - 12, tmpProj.sx - x.w / 2));
        let py = tmpProj.sy - rp - x.h - 4;
        if (py < 12) py = tmpProj.sy + rp + 4;
        if (propsRef.current.fitToContainer || propsRef.current.transparentBg) {
          py = Math.max(12, Math.min(H - x.h - 12, py));
        }
        let show =
          sDomL && tmpProj.vis && px > -x.w && px < W && py > -x.h && py < H;
        if (show && labelMode !== 'spotlight' && labelMode !== 'focusedCluster' && !free(px, py, x.w, x.h)) {
          py = tmpProj.sy + rp + 4;
          if (propsRef.current.fitToContainer || propsRef.current.transparentBg) {
            py = Math.max(12, Math.min(H - x.h - 12, py));
          }
          show = py < H && free(px, py, x.w, x.h);
        }
        put(x, show, px, py, act && s.on ? 1 : domAlpha);
        x.el.classList.toggle('dimmed', !s.on && (!sbWeights || dw < 0.45));
      });

      let shownFocusedCount = 0;
      let shownCompactCount = 0;
      const isCompactMode = !!propsRef.current.compactLabels && !act;
      const perDomCount: Record<string, number> = {};
      const perDomLimit = hiDomSet && hiDomSet.size > 1 ? Math.max(1, Math.ceil(maxNodeLabels / hiDomSet.size)) : maxNodeLabels;

      orderLabs.forEach((x) => {
        if (x.hot) return;
        const n = x.n;
        const dw = sbWeights ? (sbWeights[n.dom] ?? 0.25) : n.on ? 1 : 0.25;
        let nodeAlpha = 0.92;
        if (sbWeights) {
          const spotAlpha = Math.max(0, Math.min(1, (dw - 0.45) / 0.42)) * 0.94;
          nodeAlpha = labelMode === 'screen1' ? Math.max(screen1Fade * 0.92, spotAlpha) : spotAlpha;
        }
        if (labelMode === 'spotlight') {
          if (!labelNodeSet || !labelNodeSet.has(n.id) || !n.vis) {
            put(x, false, 0, 0, 0);
            return;
          }
          const g = Math.max(4, n.rpx) + 5;
          const px = Math.max(12, Math.min(W - x.w - 12, n.sx - x.w / 2));
          const py = Math.max(12, Math.min(H - x.h - 12, n.sy + g));
          const inFrame = n.sx > -24 && n.sx < W + 24 && n.sy > -24 && n.sy < H + 24;
          put(x, sNodeL && inFrame && free(px - 2, py, x.w + 4, x.h, n), px, py, nodeAlpha);
          return;
        }
        if (labelMode === 'focusedCluster') {
          if (sbWeights) {
            if (nodeAlpha <= 0.02) {
              put(x, false, 0, 0, 0);
              return;
            }
          } else if (!hiDomSet || !hiDomSet.has(n.dom)) {
            put(x, false, 0, 0, 0);
            return;
          }
        }
        if (labelMode === 'focusedNodesOnly') {
          if (
            !hiDomSet ||
            !hiDomSet.has(n.dom) ||
            n.p ||
            shownFocusedCount >= maxNodeLabels ||
            (perDomCount[n.dom] || 0) >= perDomLimit
          ) {
            put(x, false, 0, 0, 0);
            return;
          }
        }
        if (isCompactMode && shownCompactCount >= 14) {
          put(x, false, 0, 0, 0);
          return;
        }
        const activeOrLit = sbWeights ? nodeAlpha > 0.02 || !!act : n.on;
        const minRpx = labelMode === 'focusedCluster' ? 1.8 : isCompactMode ? 3.5 : 2.6;
        let show =
          sNodeL &&
          n.vis &&
          activeOrLit &&
          n.sx > 0 &&
          n.sx < W &&
          n.sy > 0 &&
          n.sy < H &&
          (n.rpx > minRpx || !!act);
        let px = 0;
        let py = 0;
        if (show) {
          const g = n.rpx + 4;
          const slots: [number, number][] = [
            [n.sx - x.w / 2, n.sy + g],
            [n.sx + g + 1, n.sy - x.h / 2],
            [n.sx - g - 1 - x.w, n.sy - x.h / 2],
            [n.sx - x.w / 2, n.sy - g - x.h],
          ];
          const tryOrder = x.slot ? [x.slot, 0, 1, 2, 3] : [0, 1, 2, 3];
          show = false;
          for (const idx of tryOrder) {
            const [ax, ay] = slots[idx];
            if (
              propsRef.current.transparentBg &&
              (ax < 6 || ay < 6 || ax + x.w > W - 6 || ay + x.h > H - 6)
            ) {
              continue;
            }
            if (free(ax - 2, ay, x.w + 4, x.h, n)) {
              px = ax;
              py = ay;
              x.slot = idx;
              show = true;
              break;
            }
          }
        }
        if (show && labelMode === 'focusedNodesOnly') {
          shownFocusedCount += 1;
          perDomCount[n.dom] = (perDomCount[n.dom] || 0) + 1;
        }
        if (show && isCompactMode) {
          shownCompactCount += 1;
        }
        put(x, show, px, py, nodeAlpha);
      });
    };

    const restyle = () => {
      dirty = false;
      const {
        model: curM,
        selectedId: selId,
        focusDom: fd,
        scope: curScope,
        highlightEdge: hi,
        storyboard: sb,
      } = propsRef.current;

      const sbDoms = sb?.highlightDoms;
      const sbNodes = sb?.highlightNodes;
      const sbOrbitDoms = sb?.highlightOrbitDoms;
      const hiDomSet = sbDoms && sbDoms.length ? new Set(sbDoms) : fd ? new Set([fd]) : null;
      const hiNodeSet = sbNodes && sbNodes.length ? new Set(sbNodes) : null;
      const hiOrbitDomSet = sbOrbitDoms && sbOrbitDoms.length ? new Set(sbOrbitDoms) : hiDomSet;
      const act = selId || hoverId;
      N.forEach((n) => {
        n.on = act
          ? curM.nbr[act].has(n.id)
          : hiNodeSet
            ? hiNodeSet.has(n.id)
            : hiDomSet
              ? hiDomSet.has(n.dom)
              : true;
      });
      sys.forEach((s) => {
        s.on = act
          ? [...curM.nbr[act]].some((i) => byId[i].dom === s.d)
          : hiOrbitDomSet
            ? hiOrbitDomSet.has(s.d)
            : true;
      });

      thin.list = [];
      thick.list = [];
      const isHi = (k: SimLink) =>
        hi && ((k.l.f === hi.a && k.l.t === hi.b) || (k.l.f === hi.b && k.l.t === hi.a));

      const hasSpotlight = !!(hiDomSet || hiNodeSet);

      LK.forEach((k) => {
        const touch = act && (k.l.f === act || k.l.t === act);
        const base = k.l.p ? 0.07 : 0.1 + 0.5 * k.t;
        if (isHi(k)) {
          thick.list.push([k, 1.5, 0.55]);
          return;
        }
        if (selId) {
          if (k.l.f === selId || k.l.t === selId) {
            thick.list.push([k, (k.l.p ? 0.22 : 0.36 + 0.6 * k.t) * (hi ? 0.4 : 1), 0]);
          }
          return;
        }
        if (touch) {
          thick.list.push([k, k.l.p ? 0.22 : 0.36 + 0.6 * k.t, 0]);
          return;
        }
        if (sb?.domWeights) {
          if (curScope !== 'top' || k.strong || k.a.dom === k.b.dom) {
            thin.list.push([k, base, 0]);
          }
          return;
        }
        if (hasSpotlight) {
          const bothLit = k.a.on && k.b.on;
          const eitherLit = k.a.on || k.b.on;
          const sameLitDom = hiDomSet && hiDomSet.has(k.a.dom) && hiDomSet.has(k.b.dom);
          if (bothLit || (sameLitDom && k.strong)) {
            if (k.a.dom !== k.b.dom || k.strong) {
              thick.list.push([k, k.l.p ? 0.18 : 0.32 + 0.52 * k.t, 0.08]);
            } else {
              thin.list.push([k, base * 0.9, 0]);
            }
          } else if (eitherLit && k.strong) {
            thin.list.push([k, base * (hiDomSet && hiDomSet.size === 1 ? 0.1 : 0.28), 0]);
          } else if (curScope !== 'top' || k.strong) {
            thin.list.push([k, base * 0.25, 0]);
          }
          return;
        }
        const show = curScope !== 'top' || k.strong;
        if (show) thin.list.push([k, base * (act ? 0.22 : hi ? 0.4 : 1), 0]);
      });

      selRing.visible = !!selId;
    };

    const bez = (t: number, out: THREE.Vector3) => {
      const u = 1 - t;
      out.set(
        u * u * ca.x + 2 * u * t * cc.x + t * t * cb.x,
        u * u * ca.y + 2 * u * t * cc.y + t * t * cb.y,
        u * u * ca.z + 2 * u * t * cc.z + t * t * cb.z,
      );
    };

    const ctrl = (k: SimLink) => {
      ca.copy(k.a.pos);
      cb.copy(k.b.pos);
      const d = ca.distanceTo(cb);
      cc.copy(ca).add(cb).multiplyScalar(0.5);
      cc.y += Math.max(9, d * (k.a.s === k.b.s ? 0.4 : 0.25));
    };

    const fillLines = (L: LineBucket) => {
      const P = L.pos.array as Float32Array;
      const C = L.col.array as Float32Array;
      const sbWeights = propsRef.current.storyboard?.domWeights;
      const modulateContinuous = !!(sbWeights && !propsRef.current.selectedId && !hoverId && !propsRef.current.highlightEdge);
      let o = 0;
      L.list.forEach(([k, I, wh]) => {
        ctrl(k);
        let effI = I;
        if (modulateContinuous) {
          const avgDim = (k.a.dim + k.b.dim) * 0.5;
          const hotBoost = k.a.dim > 0.7 && k.b.dim > 0.7 ? (k.strong ? 1.45 : 1.18) : 1.0;
          effI = I * avgDim * hotBoost;
        }
        let px = ca.x;
        let py = ca.y;
        let pz = ca.z;
        let pr = k.ca.r;
        let pg = k.ca.g;
        let pb = k.ca.b;
        for (let i = 1; i <= SEG; i++) {
          const t = i / SEG;
          bez(t, tmp);
          const e = Math.min(1, Math.sin(Math.PI * t) * 2.4 + 0.25);
          const r = k.ca.r + (k.cb.r - k.ca.r) * t;
          const g = k.ca.g + (k.cb.g - k.ca.g) * t;
          const b = k.ca.b + (k.cb.b - k.ca.b) * t;
          const nr = (r + (1 - r) * wh) * effI * e;
          const ng = (g + (1 - g) * wh) * effI * e;
          const nb = (b + (1 - b) * wh) * effI * e;
          P[o] = px;
          P[o + 1] = py;
          P[o + 2] = pz;
          P[o + 3] = tmp.x;
          P[o + 4] = tmp.y;
          P[o + 5] = tmp.z;
          C[o] = pr;
          C[o + 1] = pg;
          C[o + 2] = pb;
          C[o + 3] = nr;
          C[o + 4] = ng;
          C[o + 5] = nb;
          if (i === 1) {
            C[o] = nr * 0.3;
            C[o + 1] = ng * 0.3;
            C[o + 2] = nb * 0.3;
          }
          px = tmp.x;
          py = tmp.y;
          pz = tmp.z;
          pr = nr;
          pg = ng;
          pb = nb;
          o += 6;
        }
      });
      L.g.instanceCount = o / 6;
      L.pos.needsUpdate = true;
      L.col.needsUpdate = true;
    };

    const fillSparks = (ts: number) => {
      const g = sparks.geometry;
      const P = g.attributes.position.array as Float32Array;
      const C = g.attributes.color.array as Float32Array;
      let o = 0;
      if (propsRef.current.flow && !tween?.intro) {
        const src = thick.list.length ? thick.list : thin.list;
        for (const [k] of src) {
          if (k.l.p || !k.l.n || (!thick.list.length && !k.strong)) continue;
          const cnt = Math.max(1, Math.min(4, Math.round(lg(k.l.n) - 2.2)));
          ctrl(k);
          for (let j = 0; j < cnt && o < 900 * 3; j++) {
            const t = (ts * 0.00011 * (0.7 + k.ph * 0.6) + k.ph + j / cnt) % 1;
            const f = Math.min(1, Math.sin(Math.PI * t) * 3);
            bez(t, tmp);
            P[o] = tmp.x;
            P[o + 1] = tmp.y;
            P[o + 2] = tmp.z;
            C[o] = (k.cb.r * 0.7 + 0.3) * f;
            C[o + 1] = (k.cb.g * 0.7 + 0.3) * f;
            C[o + 2] = (k.cb.b * 0.7 + 0.3) * f;
            o += 3;
          }
        }
      }
      g.setDrawRange(0, o / 3);
      g.attributes.position.needsUpdate = true;
      g.attributes.color.needsUpdate = true;
    };

    // Raycaster + Screen-Space Proximity Fallback Hit Test
    const isPickableNode = (n: SimNode) => {
      const sb = propsRef.current.storyboard;
      if (sb?.domWeights) {
        return (sb.domWeights[n.dom] ?? 0) >= 0.45 || (!!propsRef.current.selectedId && n.on);
      }
      const hiDoms = sb?.highlightDoms;
      if (!hiDoms || !hiDoms.length) return true;
      return n.on || hiDoms.includes(n.dom);
    };

    const hit = (): SimNode | null => {
      if (!ptr) return null;
      ndc.set((ptr.x / W) * 2 - 1, -(ptr.y / H) * 2 + 1);
      raycaster.setFromCamera(ndc, cam);
      const intersects = raycaster.intersectObjects(ballMeshes, false);
      for (const hitObj of intersects) {
        const hitId = hitObj.object.userData.nodeId as string | undefined;
        const hitNode = hitId ? byId[hitId] : undefined;
        if (hitNode && isPickableNode(hitNode)) return hitNode;
      }
      let best: SimNode | null = null;
      let bd = 1e9;
      N.forEach((n) => {
        if (!n.vis || !isPickableNode(n)) return;
        const d = Math.hypot(ptr!.x - n.sx, ptr!.y - n.sy);
        const r = Math.max(9, n.rpx * 1.25 + 3);
        if (d < r && n.dist < bd) {
          bd = n.dist;
          best = n;
        }
      });
      return best;
    };

    const setHover = (n: SimNode | null) => {
      const id = n ? n.id : null;
      if (id !== hoverId) {
        hoverId = id;
        dirty = true;
      }
      if (!down?.moved) {
        el.style.cursor = id ? 'pointer' : propsRef.current.onEmptyClick ? 'pointer' : '';
      }
      propsRef.current.onHoverTip?.(n && id ? { id, x: n.sx, y: n.sy + n.rpx } : null);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ptr = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
        down.moved = true;
        el.style.cursor = 'grabbing';
      }
    };
    const onLeave = () => {
      ptr = null;
      if (hoverId) {
        hoverId = null;
        dirty = true;
        propsRef.current.onHoverTip?.(null);
      }
      el.style.cursor = '';
    };
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
    };
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      el.style.cursor = hoverId || propsRef.current.onEmptyClick ? 'pointer' : '';
      if (!d || d.moved || e.button !== 0 || performance.now() - d.at > 600) return;
      const curSb = propsRef.current.storyboard;
      if (curSb && !curSb.interactiveHero && !curSb.interactivePick) return;
      if ((e.target as HTMLElement)?.closest('.s3-dom, .s3-lab')) return;
      onMove(e);
      const n = hit();
      if (n) {
        const elRect = el.getBoundingClientRect();
        propsRef.current.onPick?.(n.id, {
          x: elRect.left + n.sx,
          y: elRect.top + n.sy + n.rpx,
        });
      } else {
        propsRef.current.onPick?.(null);
        propsRef.current.onEmptyClick?.();
      }
    };

    const onWheelForward = (e: WheelEvent) => {
      if (!controls.enableZoom) return;
      if (e.target !== renderer.domElement) {
        e.preventDefault();
        renderer.domElement.dispatchEvent(
          new WheelEvent('wheel', {
            deltaX: e.deltaX,
            deltaY: e.deltaY,
            deltaZ: e.deltaZ,
            deltaMode: e.deltaMode,
            clientX: e.clientX,
            clientY: e.clientY,
            ctrlKey: e.ctrlKey,
            shiftKey: e.shiftKey,
            altKey: e.altKey,
            metaKey: e.metaKey,
          }),
        );
      }
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('wheel', onWheelForward, { passive: false });

    let live = true;
    let seen = true;
    let raf = 0;
    let last = performance.now();
    let heroBaseAz = 0.5;
    let wasHeroInteractive = true;
    let lastAppliedOx = propsRef.current.storyboard?.viewOffsetX ?? (propsRef.current.viewOffsetX || 0);
    let lastAppliedOy = propsRef.current.storyboard?.viewOffsetY ?? (propsRef.current.viewOffsetY || 0);
    const sbCur = {
      ox: lastAppliedOx,
      oy: lastAppliedOy,
      distScale: propsRef.current.storyboard?.distScale ?? (propsRef.current.scaleFactor ?? 0.98),
      rotY: propsRef.current.storyboard?.rotY ?? 0,
      elevation: propsRef.current.storyboard?.elevation ?? elev(),
      opacity: propsRef.current.storyboard?.globalOpacity ?? 1,
      lookAt: new THREE.Vector3(0, 0, 0),
    };
    let lastTargetAnchor: { key: string; x: number; y: number; r: number } | null = null;
    const domProjOut = { sx: 0, sy: 0, vis: false, dist: 0 };

    const frame = (ts: number) => {
      raf = 0;
      if (!live) return;
      const dt = Math.min(0.05, (ts - last) / 1000 || 0);
      last = ts;

      const {
        selectedId: selId,
        focusDom: fDom,
        autoRotate: rot,
        scrollProgress: sProg,
        storyboard: sb,
      } = propsRef.current;

      const idle = !selId && !hoverId && !reduce;
      if (idle && !sb) T += dt;

      const lerpAlpha = 1 - Math.exp(-dt * 4.2);

      if (sb) {
        const targetGScale = sb.galaxyScale ?? 1;
        galaxyRoot.scale.setScalar(
          galaxyRoot.scale.x + (targetGScale - galaxyRoot.scale.x) * lerpAlpha,
        );
        sbCur.ox += (sb.viewOffsetX - sbCur.ox) * lerpAlpha;
        sbCur.oy += (sb.viewOffsetY - sbCur.oy) * lerpAlpha;
        sbCur.distScale += (sb.distScale - sbCur.distScale) * lerpAlpha;
        sbCur.rotY += (sb.rotY - sbCur.rotY) * lerpAlpha;
        sbCur.elevation += (sb.elevation - sbCur.elevation) * lerpAlpha;
        sbCur.opacity += (sb.globalOpacity - sbCur.opacity) * lerpAlpha;

        centroidOf(sb.focusPairFrom, _lookFrom);
        centroidOf(sb.focusPairTo, _lookTo);
        _desiredLook.copy(_lookFrom).lerp(_lookTo, sb.focusPairT ?? 0);
        sbCur.lookAt.lerp(_desiredLook, lerpAlpha);

        if (
          Math.abs(sbCur.ox - lastAppliedOx) > 0.0002 ||
          Math.abs(sbCur.oy - lastAppliedOy) > 0.0002
        ) {
          lastAppliedOx = sbCur.ox;
          lastAppliedOy = sbCur.oy;
          const xScale = W >= 1024 ? 1 : W >= 640 ? 0.72 : 0.35;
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

        const settledAtHero =
          sbCur.lookAt.lengthSq() < 4 &&
          Math.abs(sbCur.distScale - sb.distScale) < 0.04;
        const isInteractiveHero = !!sb.interactiveHero && !tween && (wasHeroInteractive || settledAtHero);
        controls.enabled = isInteractiveHero;

        if (!sb.interactiveHero && tween) {
          tween = null;
          cam.fov = FOV;
          cam.updateProjectionMatrix();
        }

        if (isInteractiveHero) {
          const curR = cam.position.length();
          if (curR > 1) {
            heroBaseAz = Math.atan2(cam.position.x, cam.position.z);
          }
          wasHeroInteractive = true;
          controls.autoRotate = rot && idle && !fDom;
          controls.update();
        } else {
          wasHeroInteractive = false;
          if (!tween) {
            const az = heroBaseAz + sbCur.rotY;
            const elAng = Math.max(0.24, Math.min(1.25, sbCur.elevation));
            const dist = Math.max(120, baseDist() * sbCur.distScale);
            tmp
              .set(
                Math.sin(az) * Math.cos(elAng) * dist,
                Math.sin(elAng) * dist,
                Math.cos(az) * Math.cos(elAng) * dist,
              )
              .add(sbCur.lookAt);
            cam.position.lerp(tmp, lerpAlpha);
            controls.target.copy(sbCur.lookAt);
            cam.lookAt(sbCur.lookAt);
          }
        }
      } else {
        // Legacy mode (used by /ontology workbench)
        if (typeof sProg === 'number' && Math.abs(sProg - lastScrollProg) > 0.0005) {
          const delta = sProg - lastScrollProg;
          lastScrollProg = sProg;
          if (!tween && !userEngaged) {
            const offset = cam.position.clone().sub(controls.target);
            offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -delta * Math.PI * 1.15);
            cam.position.copy(controls.target).add(offset);
          }
        }
        controls.autoRotate = rot && idle && !tween && !fDom;
        controls.update();
      }

      if (tween) {
        const u = Math.min(1, (ts - tween.at) / tween.ms);
        const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        cam.position.lerpVectors(tween.p0, tween.p1, e);
        controls.target.lerpVectors(tween.t0, tween.t1, e);
        if (tween.intro) {
          cam.fov = 74 - (74 - FOV) * e;
          cam.updateProjectionMatrix();
        }
        if (u >= 1) tween = null;
      }

      const ga = sb ? Math.max(0.0, Math.min(1, sbCur.opacity)) : 1;
      bloom.strength = 0.3 * ga;
      thin.m.opacity = ga;
      thick.m.opacity = ga;
      (sparks.material as THREE.PointsMaterial).opacity = ga;
      (coreGlow.material as THREE.SpriteMaterial).opacity = 0.036 * ga;
      (dust.material as THREE.PointsMaterial).opacity = 0.56 * ga;
      (farStars.material as THREE.PointsMaterial).opacity = 0.48 * Math.max(0.12, ga);

      const actId = selId || hoverId;
      const sbWeights = sb?.domWeights;
      N.forEach((n) => {
        if (n.ring && idle && !sb) {
          place(n);
          n.g?.position.copy(n.pos);
        }
        let to: number;
        if (sbWeights) {
          if (actId) {
            to = n.on ? 1 : 0.18;
          } else {
            const baseW = sbWeights[n.dom] ?? 0.25;
            to =
              baseW < 0.35 && !reduce
                ? baseW + 0.035 * Math.sin(ts * 0.0018 + n.seed * 6.28)
                : baseW;
          }
        } else {
          to = n.on ? 1 : 0.08;
        }
        n.dim += (to - n.dim) * lerpAlpha;
        const hot = n.id === selId || n.id === hoverId ? 1 : 0;
        if (n.mat) {
          n.mat.uniforms.uDim.value = n.dim;
          n.mat.uniforms.uHi.value += (hot - n.mat.uniforms.uHi.value) * 0.2;
          n.mat.uniforms.uGlobalAlpha.value = ga;
          if (n.glow) {
            n.glow.material.opacity = n.glowO * n.dim * (1 + hot * 0.5) * ga;
            const gs = n.r * n.glowK * (1 + hot * 0.25);
            n.glow.scale.set(gs, gs, 1);
          }
          if (n.pring) n.pring.opacity = 0.24 * n.dim * ga;
        }
        if (n.ghost) {
          n.ghost.material.opacity = 0.6 * n.dim * ga;
        }
      });

      sys.forEach((s, idx) => {
        const baseW = sbWeights ? (sbWeights[s.d] ?? 0.25) : 0.08;
        const to = sbWeights
          ? actId
            ? s.on
              ? 1
              : 0.18
            : baseW < 0.35 && !reduce
              ? baseW + 0.035 * Math.sin(ts * 0.0018 + idx * 1.1)
              : baseW
          : s.on
            ? 1
            : 0.08;
        if (s.aura) {
          s.aura.material.opacity += (0.055 * to * ga - s.aura.material.opacity) * lerpAlpha;
        }
        s.orbits.forEach((o) => {
          const mat = o.material as THREE.LineBasicMaterial;
          mat.opacity += (0.3 * to * ga - mat.opacity) * lerpAlpha;
        });
      });

      if (dirty) restyle();
      fillLines(thin);
      fillLines(thick);
      fillSparks(ts);

      if (selRing.visible && selId && byId[selId]) {
        const n = byId[selId];
        const s = n.r * (3.2 + 0.18 * Math.sin(ts * 0.004));
        selRing.position.copy(n.pos);
        selRing.scale.set(s, s, 1);
      }

      if (!reduce) {
        (nearStars.material as THREE.PointsMaterial).opacity =
          (0.7 + 0.2 * Math.sin(ts * 0.0013)) * Math.max(0.28, ga);
        if (!sb) dust.rotation.y -= dt * 0.006;
      }

      if (isSoftwareGl || propsRef.current.transparentBg) {
        renderer.render(scene, cam);
      } else {
        composer.render();
      }
      layoutLabels();

      const targetCb = propsRef.current.onTargetScreenPos;
      if (targetCb) {
        if (selId && byId[selId]) {
          const tn = byId[selId];
          if (tn.vis) {
            const key = `n:${selId}`;
            if (
              !lastTargetAnchor ||
              lastTargetAnchor.key !== key ||
              Math.abs(lastTargetAnchor.x - tn.sx) > 1.2 ||
              Math.abs(lastTargetAnchor.y - tn.sy) > 1.2 ||
              Math.abs(lastTargetAnchor.r - tn.rpx) > 1.2
            ) {
              lastTargetAnchor = { key, x: tn.sx, y: tn.sy, r: tn.rpx };
              targetCb({ x: tn.sx, y: tn.sy, r: tn.rpx });
            }
          }
        } else if (fDom) {
          const tsCluster = sys.find((x) => x.d === fDom);
          if (tsCluster) {
            project(tsCluster.pos, domProjOut);
            if (domProjOut.vis) {
              const k = H / 2 / Math.tan((cam.fov * Math.PI) / 360);
              const gs = propsRef.current.storyboard?.galaxyScale ?? 1;
              const dr = Math.min(80, ((tsCluster.rad * gs * k) / Math.max(1, domProjOut.dist)) * 0.45);
              const key = `d:${fDom}`;
              if (
                !lastTargetAnchor ||
                lastTargetAnchor.key !== key ||
                Math.abs(lastTargetAnchor.x - domProjOut.sx) > 1.2 ||
                Math.abs(lastTargetAnchor.y - domProjOut.sy) > 1.2
              ) {
                lastTargetAnchor = { key, x: domProjOut.sx, y: domProjOut.sy, r: dr };
                targetCb({ x: domProjOut.sx, y: domProjOut.sy, r: dr });
              }
            }
          }
        } else if (lastTargetAnchor !== null) {
          lastTargetAnchor = null;
          targetCb(null);
        }
      }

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
      cam.aspect = W / H;
      const ox = propsRef.current.storyboard ? sbCur.ox : propsRef.current.viewOffsetX || 0;
      const oy = propsRef.current.storyboard ? sbCur.oy : propsRef.current.viewOffsetY || 0;
      const xScale = W >= 1024 ? 1 : W >= 640 ? 0.72 : 0.35;
      const yScale = W >= 640 ? 1 : 0.72;
      const effOx = ox * xScale;
      const effOy = oy * yScale;
      if (Math.abs(effOx) > 0.0004 || Math.abs(effOy) > 0.0004) {
        cam.setViewOffset(W, H, W * effOx, H * effOy, W, H);
      } else {
        cam.clearViewOffset();
      }
      cam.updateProjectionMatrix();
      if (!propsRef.current.storyboard) {
        if (tween?.intro) {
          tween.p1.copy(homePos(0.5));
        } else if (
          !userEngaged &&
          !tween &&
          !propsRef.current.selectedId &&
          !propsRef.current.focusDom
        ) {
          cam.position.copy(homePos(azimuth()));
          controls.target.set(0, 0, 0);
        }
      }
      thin.m.resolution.set(W, H);
      thick.m.resolution.set(W, H);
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

    sceneCtrlRef.current = {
      markDirty: () => {
        dirty = true;
      },
      flyToSelection: (id: string | null) => {
        if (id && byId[id]) {
          place(byId[id]);
          flyNode(byId[id]);
        }
      },
      flyToDomain: (dom: string | null) => {
        if (dom) {
          const s = sys.find((x) => x.d === dom);
          if (s) flyDom(s);
        } else if (!propsRef.current.selectedId) {
          resetCamera();
        }
      },
      resetView: () => {
        userEngaged = false;
        resetCamera();
      },
      setZoomEnabled: (enabled: boolean) => {
        controls.enableZoom = enabled;
        controls.enablePan = enabled;
        if (enabled) {
          tween = null;
        }
      },
      syncViewport: () => {
        resize();
        kick();
      },
    };

    resize();
    dirty = true;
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
      el.removeEventListener('wheel', onWheelForward);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      propsRef.current.onHoverTip?.(null);
      propsRef.current.onTargetScreenPos?.(null);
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
      sceneCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneCtrlRef.current?.markDirty();
  }, [
    selectedId,
    focusDom,
    scope,
    highlightEdge,
    storyboard?.highlightDoms?.join(','),
    storyboard?.highlightNodes?.join(','),
    storyboard?.highlightOrbitDoms?.join(','),
  ]);

  useEffect(() => {
    if (!flyOnFocus) return;
    if (selectedId) {
      sceneCtrlRef.current?.flyToSelection(selectedId);
    }
  }, [selectedId, flyOnFocus]);

  useEffect(() => {
    if (!flyOnFocus) return;
    if (!selectedId) {
      sceneCtrlRef.current?.flyToDomain(focusDom);
    }
  }, [focusDom, selectedId, flyOnFocus]);

  useEffect(() => {
    sceneCtrlRef.current?.setZoomEnabled(zoomEnabled);
  }, [zoomEnabled]);

  useEffect(() => {
    sceneCtrlRef.current?.syncViewport();
  }, [viewOffsetX, viewOffsetY, scaleFactor, fitToContainer]);

  useEffect(() => {
    if (resetSignal > 0) {
      sceneCtrlRef.current?.resetView();
    }
  }, [resetSignal]);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#0B192C] p-6 text-center">
        <div className="text-sm font-medium text-[#33D2CF]">WebGL 三维引擎初始化受限</div>
        <p className="mt-2 max-w-md text-xs text-slate-400">
          当前环境未检测到可用 GPU 上下文，请启用浏览器硬件加速以体验 3D 医药本体星图。
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full transition-opacity duration-700 ${
        zoomEnabled ? 'touch-none' : 'touch-pan-y'
      } ${ready ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
