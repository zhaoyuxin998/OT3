import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  formatPharmaCount,
  type PharmaPlanetNode,
  type PharmaUniverseModel,
} from '../data/pharmaLifeDemo';

export interface PharmaUniverseCanvasProps {
  model: PharmaUniverseModel;
  year: number;
  playing: boolean;
  active: boolean;
  activeRingIdx: number | null;
  selectedPlanet: PharmaPlanetNode | null;
  onSelectPlanet: (planet: PharmaPlanetNode | null) => void;
}

interface ActivePlanetTip {
  planet: PharmaPlanetNode;
  x: number;
  y: number;
  shownCount: number;
  pinned: boolean;
}

interface PlaybackCaption {
  id: number;
  title: string;
  subtitle: string;
  color: string;
}

const TILT: ReadonlyArray<[number, number]> = [
  [0.0, 0.0],
  [0.13, 0.5],
  [-0.11, 1.2],
  [0.19, 2.1],
  [-0.16, 2.9],
];
const RS = 1.12;
const OUTER = 405 * RS;

const STAR_VS = `attribute float aSize; attribute float aPh; attribute vec3 aColor;
uniform float uTime, uPR, uTw;
varying vec3 vC; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPR;
  float tw = 0.5 + 0.5 * sin(uTime * (0.5 + fract(aPh * 7.13) * 1.9) + aPh * 6.2831);
  vA = 1.0 - uTw * tw * 0.8;
  vC = aColor;
}`;

const STAR_FS = `uniform sampler2D uTex; uniform float uOp;
varying vec3 vC; varying float vA;
void main(){
  float a = texture2D(uTex, gl_PointCoord).a * vA * uOp;
  gl_FragColor = vec4(vC, a);
}`;

const SAT_VS = `attribute vec3 aCenter; attribute vec3 aColor; attribute float aLit; attribute float aSeed;
uniform float uTime, uYear, uFlashT, uFlashOn, uPR, uSpin;
varying vec3 vC; varying float vA; varying float vF;
void main(){
  float lit = step(aLit, uYear + 0.5);
  float isNew = 1.0 - step(0.5, abs(aLit - uYear));
  float fl = isNew * uFlashOn * exp(-max(uTime - uFlashT, 0.0) * 1.8);
  float a = uTime * uSpin * (0.4 + aSeed * 1.2);
  float c = cos(a), s = sin(a);
  vec3 o = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
  vec4 mv = modelViewMatrix * vec4(aCenter + o, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (3.4 + 9.0 * fl) * uPR * (560.0 / max(1.0, -mv.z));
  vA = mix(0.08, 0.9, lit);
  vF = fl;
  vC = mix(aColor, vec3(1.0), clamp(fl, 0.0, 1.0) * 0.55);
}`;

const SAT_FS = `uniform sampler2D uTex;
varying vec3 vC; varying float vA; varying float vF;
void main(){
  float t = texture2D(uTex, gl_PointCoord).a;
  gl_FragColor = vec4(vC * (1.0 + vF * 2.5), t * clamp(vA + vF, 0.0, 1.0));
}`;

const FLOW_VS = `attribute vec3 aCtrl; attribute vec3 aColor; attribute float aPh; attribute float aLit;
uniform float uTime, uYear, uPR, uFlow;
varying vec3 vC; varying float vA;
void main(){
  float t = fract(uTime * 0.07 * (0.7 + aPh * 0.6) + aPh);
  vec3 p = 2.0 * (1.0 - t) * t * aCtrl + t * t * position;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 3.2 * uPR * (560.0 / max(1.0, -mv.z));
  vA = step(aLit, uYear + 0.5) * sin(3.14159 * t) * 0.85 * uFlow;
  vC = aColor;
}`;

const FLOW_FS = `uniform sampler2D uTex;
varying vec3 vC; varying float vA;
void main(){
  gl_FragColor = vec4(vC * 1.3, texture2D(uTex, gl_PointCoord).a * vA);
}`;

const RING_VS = `varying vec2 vP;
void main(){
  vP = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const RING_FS = `uniform vec3 uColor; uniform float uR, uW, uReveal, uLevel, uDash, uHi, uTime;
varying vec2 vP;
void main(){
  float d = (length(vP) - uR) / uW;
  float a = atan(vP.y, vP.x) / 6.28318 + 0.5;
  float core = exp(-d * d * 70.0);
  float halo = exp(-d * d * 5.0) * 0.16;
  float dash = uDash > 0.5 ? step(0.45, fract(a * 220.0)) : 1.0;
  float shown = uReveal >= 1.0 ? 1.0 : 1.0 - smoothstep(uReveal - 0.006, uReveal, a);
  float hx = (a - uReveal) * 70.0;
  float head = uReveal > 0.0 && uReveal < 1.0 ? exp(-hx * hx) : 0.0;
  float sw = 0.5 + 0.5 * sin(a * 6.28318 * 2.0 - uTime * 0.35);
  sw = sw * sw * sw * sw * sw * sw;
  float lv = shown * uLevel;
  float br = 0.07 * core * dash + lv * ((core * (0.42 + 0.3 * uHi) + halo) * dash + 0.22 * sw * core);
  vec3 col = uColor * br + mix(uColor, vec3(1.0), 0.6) * head * (core * 1.4 + halo * 0.5);
  gl_FragColor = vec4(col, 1.0);
}`;

const PL_VS = `varying vec3 vN; varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const PL_FS = `uniform vec3 uColor; uniform float uLevel, uHi;
varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN);
  vec3 L = normalize(-vW);
  vec3 V = normalize(cameraPosition - vW);
  float day = max(dot(n, L), 0.0);
  float rim = pow(1.0 - max(dot(n, V), 0.0), 2.6);
  vec3 base = uColor * (0.12 + 0.78 * day) + uColor * rim * (0.55 + 0.6 * uHi);
  vec3 ghost = uColor * (0.06 + rim * 0.18);
  gl_FragColor = vec4(mix(ghost, base, uLevel), 1.0);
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

function makeCanvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  size = 128,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function curvePts(P: THREE.Vector3, n = 48): [THREE.Vector3[], THREE.Vector3] {
  const len = Math.hypot(P.x, P.z) || 1;
  const ctrl = new THREE.Vector3(
    P.x / 2 - (P.z / len) * len * 0.14,
    P.y / 2 + len * 0.1,
    P.z / 2 + (P.x / len) * len * 0.14,
  );
  const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), ctrl, P.clone());
  return [cv.getPoints(n), ctrl];
}

const easeOutCubic = (k: number) => 1 - Math.pow(1 - k, 3);

export function PharmaUniverseCanvas({
  model,
  year,
  playing,
  active,
  activeRingIdx,
  selectedPlanet,
  onSelectPlanet,
}: PharmaUniverseCanvasProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const centerLabelRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [tip, setTip] = useState<ActivePlanetTip | null>(null);
  const [captions, setCaptions] = useState<PlaybackCaption[]>([]);

  const propsRef = useRef({
    model,
    year,
    playing,
    active,
    activeRingIdx,
    selectedPlanet,
    onSelectPlanet,
  });
  propsRef.current = {
    model,
    year,
    playing,
    active,
    activeRingIdx,
    selectedPlanet,
    onSelectPlanet,
  };

  const sceneActionsRef = useRef<{
    rebuildWorld: (m: PharmaUniverseModel) => void;
    applyYear: (y: number, step: boolean) => void;
    syncPlaybackLoop: () => void;
  } | null>(null);

  const prevYearRef = useRef<number | null>(null);
  const prevPlayingRef = useRef(playing);
  const capIdRef = useRef(0);

  const pushCaption = (title: string, subtitle: string, color: string) => {
    const id = ++capIdRef.current;
    setCaptions((prev) => [...prev.slice(-1), { id, title, subtitle, color }]);
    window.setTimeout(() => {
      setCaptions((prev) => prev.filter((item) => item.id !== id));
    }, 2400);
  };

  useEffect(() => {
    const container = boxRef.current;
    if (!container) return;

    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const initW = container.clientWidth || 960;
    const initH = container.clientHeight || 520;

    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = 'block w-full h-full outline-none touch-pan-y';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b192c);

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 1, 14000);
    const fitDist = () => {
      const hv = Math.tan((42 * Math.PI) / 360);
      const hh = hv * (camera.aspect || 1.4);
      return 1.18 * Math.max((OUTER + 40) / hh, (OUTER * 0.72) / hv);
    };
    const sph = new THREE.Spherical(fitDist(), 0.94, 0.6);
    camera.position.setFromSpherical(sph);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.55;
    // CRITICAL REQUIREMENT: Never hijack page scroll
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minDistance = 160;
    controls.maxDistance = 2600;
    controls.autoRotateSpeed = 0.28;

    const UNI = {
      uTime: { value: 0 },
      uYear: { value: propsRef.current.year },
      uFlashT: { value: -99 },
      uFlashOn: { value: 0 },
      uPR: { value: dpr },
      uFlow: { value: reduce ? 0 : 1 },
    };

    const makeShader = (
      vs: string,
      fs: string,
      extra: Record<string, THREE.IUniform> = {},
      opt: Partial<THREE.ShaderMaterialParameters> = {},
    ) =>
      new THREE.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: fs,
        uniforms: { ...UNI, ...extra },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        ...opt,
      });

    // Procedural Textures (Zero 404 Dependencies)
    const starTex = makeCanvasTexture((g, w) => {
      const h = w / 2;
      const r = g.createRadialGradient(h, h, 0, h, h, h);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.06, 'rgba(255,255,255,.95)');
      r.addColorStop(0.16, 'rgba(255,255,255,.35)');
      r.addColorStop(0.4, 'rgba(255,255,255,.06)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, w, w);
      g.globalCompositeOperation = 'lighter';
      (
        [
          [w, 1.2],
          [1.2, w],
        ] as const
      ).forEach(([x, y]) => {
        const l = g.createRadialGradient(h, h, 0, h, h, h);
        l.addColorStop(0, 'rgba(255,255,255,.5)');
        l.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = l;
        g.fillRect(h - x / 2, h - y / 2, x, y);
      });
    }, 128);

    const dotTex = makeCanvasTexture((g, w) => {
      const h = w / 2;
      const r = g.createRadialGradient(h, h, 0, h, h, h);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.3, 'rgba(255,255,255,.9)');
      r.addColorStop(0.55, 'rgba(255,255,255,.25)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, w, w);
    }, 64);

    const glowTex = makeCanvasTexture((g, w) => {
      const h = w / 2;
      const r = g.createRadialGradient(h, h, 0, h, h, h);
      r.addColorStop(0, 'rgba(255,255,255,.55)');
      r.addColorStop(0.35, 'rgba(255,255,255,.14)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, w, w);
    }, 128);

    const cloudTex: THREE.CanvasTexture[] = [];
    for (let k = 0; k < 4; k++) {
      cloudTex.push(
        makeCanvasTexture((g, w) => {
          const h = w / 2;
          for (let i = 0; i < 65; i++) {
            const a = Math.random() * Math.PI * 2;
            const d = Math.pow(Math.random(), 0.7) * h * 0.62;
            const x = h + Math.cos(a) * d;
            const y = h + Math.sin(a) * d * (0.55 + k * 0.12);
            const rad = 18 + Math.random() * 58;
            const q = g.createRadialGradient(x, y, 0, x, y, rad);
            q.addColorStop(0, `rgba(255,255,255,${0.016 + Math.random() * 0.026})`);
            q.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = q;
            g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
          g.globalCompositeOperation = 'destination-in';
          const m = g.createRadialGradient(h, h, h * 0.2, h, h, h);
          m.addColorStop(0, 'rgba(0,0,0,1)');
          m.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = m;
          g.fillRect(0, 0, w, w);
        }, 256),
      );
    }

    const makeSprite = (map: THREE.CanvasTexture, color: string | THREE.Color, opacity: number) =>
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          color: color instanceof THREE.Color ? color : new THREE.Color(color),
          transparent: true,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );

    // Deep-Space Starfield & Nebula Band
    const sky = new THREE.Group();
    const tmpVec = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const addStarCloud = (
      count: number,
      place: () => [number, number, number],
      hue: () => [number, number, number],
      size: () => number,
      tw: number,
      op: number,
    ) => {
      const p = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const sz = new Float32Array(count);
      const ph = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        p.set(place(), i * 3);
        tmpColor.setHSL(...hue());
        col.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
        sz[i] = size();
        ph[i] = Math.random();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
      g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
      g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
      const m = makeShader(STAR_VS, STAR_FS, {
        uTex: { value: starTex },
        uTw: { value: reduce ? 0 : tw },
        uOp: { value: op },
      });
      const pts = new THREE.Points(g, m);
      pts.frustumCulled = false;
      sky.add(pts);
    };

    const shellPlace = (r0: number, rs: number) => () => {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const r = r0 + Math.random() * rs;
      const s = Math.sqrt(1 - u * u);
      return [Math.cos(th) * s * r, u * r, Math.sin(th) * s * r] as [number, number, number];
    };
    const starHue = (): [number, number, number] => {
      const x = Math.random();
      if (x < 0.16) return [0.49, 0.72, 0.76];
      if (x < 0.34) return [0.66, 0.68, 0.82];
      return [0.6, 0.14, 0.85 + Math.random() * 0.14];
    };

    addStarCloud(4200, shellPlace(3000, 2200), starHue, () => 1.1 + Math.random() * 1.3, 0.35, 0.68);
    addStarCloud(800, shellPlace(2800, 1800), starHue, () => 2.3 + Math.random() * 1.5, 0.58, 0.85);
    addStarCloud(80, shellPlace(2600, 1500), starHue, () => 4.8 + Math.random() * 3.6, 0.75, 0.96);

    const bandTilt = new THREE.Euler(0.62, 0, 0.38);
    addStarCloud(
      5800,
      () => {
        const th = Math.random() * Math.PI * 2;
        const r = 3300 + Math.random() * 1500;
        const y = (Math.random() + Math.random() + Math.random() - 1.5) * 260;
        tmpVec.set(Math.cos(th) * r, y, Math.sin(th) * r).applyEuler(bandTilt);
        return [tmpVec.x, tmpVec.y, tmpVec.z];
      },
      () => {
        const x = Math.random();
        return x < 0.6 ? [0.58, 0.34, 0.7] : x < 0.86 ? [0.7, 0.35, 0.68] : [0.49, 0.55, 0.72];
      },
      () => 1 + Math.random() * 1.1,
      0.24,
      0.52,
    );

    const bandColors = ['#2d6b8f', '#4e489c', '#207a8a', '#6859a8', '#336b99'];
    for (let i = 0; i < 18; i++) {
      const th = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
      const r = 3600 + Math.random() * 700;
      tmpVec.set(Math.cos(th) * r, (Math.random() - 0.5) * 260, Math.sin(th) * r).applyEuler(bandTilt);
      const s = makeSprite(cloudTex[i % 4], bandColors[i % 5], 0.045 + Math.random() * 0.025);
      s.position.copy(tmpVec);
      const k = 1500 + Math.random() * 1000;
      s.scale.set(k, k * 0.55, 1);
      s.material.rotation = Math.random() * 6.28;
      sky.add(s);
    }
    scene.add(sky);

    // Post-processing Composer (Hardware GPU) vs Direct Renderer (Software WebGL)
    let composer: EffectComposer | null = null;
    let bloom: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloom = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.88, 0.48, 0.62);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
    }

    interface RingRuntime {
      ri: number;
      lit: number | null;
      title: string;
      col: string;
      planetNames: string;
      tg: THREE.Group;
      spin: THREE.Group;
      rm: THREE.ShaderMaterial;
      r: number;
      reveal: number;
      revealT0: number;
      w: number;
    }

    interface PlanetRuntime {
      P: PharmaPlanetNode;
      ring: RingRuntime;
      grp: THREE.Group;
      ball: THREE.Mesh;
      pm: THREE.ShaderMaterial;
      halo: THREE.Sprite;
      hit: THREE.Mesh;
      lm: THREE.LineBasicMaterial;
      rad: number;
      level: number;
      pop: number;
    }

    let world: THREE.Group | null = null;
    let rings: RingRuntime[] = [];
    let planets: PlanetRuntime[] = [];
    let centerRig: { cgl: THREE.Sprite; cfar: THREE.Sprite } | null = null;
    let hoverPl: PlanetRuntime | null = null;
    let userHold = 0;
    let recenter = false;
    let introAt = reduce ? 0 : 0.0001;
    if (introAt) {
      camera.fov = 76;
      camera.updateProjectionMatrix();
    }

    const disposeWorld = () => {
      if (!world) return;
      world.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      scene.remove(world);
      world = null;
      rings = [];
      planets = [];
      centerRig = null;
      hoverPl = null;
    };

    const applyYear = (y: number, step: boolean) => {
      UNI.uYear.value = y;
      const now = UNI.uTime.value;
      if (step) {
        UNI.uFlashT.value = now;
        UNI.uFlashOn.value = 1;
      } else {
        UNI.uFlashOn.value = 0;
      }
      rings.forEach((g) => {
        const on = g.lit !== null && g.lit <= y;
        if (step && g.lit === y) {
          pushCaption(`第 ${g.ri + 1} 轨点亮 · ${g.title}`, g.planetNames, g.col);
          if (!reduce) {
            g.reveal = 0;
            g.revealT0 = now;
          }
        } else if (!step || !on) {
          g.reveal = on ? 1 : 0;
        }
      });
      planets.forEach((p) => {
        if (step && p.P.lit === y && !reduce) p.pop = now;
      });
      if (step) {
        propsRef.current.model.ms
          .filter((m) => m[0] === y)
          .forEach((m) => pushCaption(`${m[0]} · ${m[1]}`, '', m[2]));
      }
    };

    const rebuildWorld = (M: PharmaUniverseModel) => {
      disposeWorld();
      world = new THREE.Group();
      scene.add(world);
      const white = new THREE.Color('#ffffff');

      const cg = new THREE.Group();
      const cm = new THREE.Mesh(
        new THREE.SphereGeometry(13, 36, 24),
        new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9fffb').multiplyScalar(1.5) }),
      );
      const cs = makeSprite(starTex, '#ffffff', 0.95);
      const cgl = makeSprite(glowTex, '#5eead4', 0.52);
      const cfar = makeSprite(glowTex, '#2dd4bf', 0.15);
      cs.scale.set(145, 145, 1);
      cgl.scale.set(145, 145, 1);
      cfar.scale.set(520, 520, 1);
      cg.add(cfar, cgl, cm, cs);
      world.add(cg);
      centerRig = { cgl, cfar };

      M.rings.forEach((R, ri) => {
        const tg = new THREE.Group();
        const spin = new THREE.Group();
        const r = R.r * RS;
        const col = new THREE.Color(R.col);
        const tilt = TILT[ri] ?? [0, 0];
        tg.rotation.set(tilt[0], tilt[1], 0, 'YXZ');
        tg.add(spin);
        world!.add(tg);

        const rg = new THREE.RingGeometry(r - 7, r + 7, 320, 1);
        rg.rotateX(-Math.PI / 2);
        const rm = makeShader(
          RING_VS,
          RING_FS,
          {
            uColor: { value: col },
            uR: { value: r },
            uW: { value: 7 },
            uReveal: { value: 1 },
            uLevel: { value: 1 },
            uDash: { value: ri === 4 ? 1 : 0 },
            uHi: { value: 0 },
          },
          { side: THREE.DoubleSide },
        );
        const band = new THREE.Mesh(rg, rm);
        band.renderOrder = -1;
        spin.add(band);

        const ringRuntime: RingRuntime = {
          ri,
          lit: R.lit,
          title: R.title,
          col: R.col,
          planetNames: R.planets.map((p) => p.label).slice(0, 4).join(' · '),
          tg,
          spin,
          rm,
          r,
          reveal: 1,
          revealT0: 0,
          w: reduce ? 0 : 0.016 / (1 + ri * 0.55),
        };

        const sat = {
          p: [] as number[],
          c: [] as number[],
          lit: [] as number[],
          seed: [] as number[],
          ctr: [] as number[],
        };
        const flow = {
          p: [] as number[],
          c: [] as number[],
          ctrl: [] as number[],
          ph: [] as number[],
          lit: [] as number[],
        };

        R.planets.forEach((P) => {
          const c = new THREE.Color(P.col);
          const pos = new THREE.Vector3(Math.cos(P.am) * r, 0, Math.sin(P.am) * r);
          const rad = P.pr * 0.62;

          const grp = new THREE.Group();
          grp.position.copy(pos);
          spin.add(grp);

          const pm = makeShader(
            PL_VS,
            PL_FS,
            {
              uColor: { value: c.clone().lerp(white, 0.12) },
              uLevel: { value: 1 },
              uHi: { value: 0 },
            },
            { transparent: false, depthWrite: true, blending: THREE.NormalBlending },
          );
          const ball = new THREE.Mesh(new THREE.SphereGeometry(rad, 32, 22), pm);
          const halo = makeSprite(glowTex, c, 0.3);
          halo.scale.setScalar(rad * 6);
          const hit = new THREE.Mesh(
            new THREE.SphereGeometry(Math.max(rad * 1.9, 10), 12, 8),
            new THREE.MeshBasicMaterial({
              transparent: true,
              opacity: 0,
              depthWrite: false,
              colorWrite: false,
            }),
          );
          grp.add(halo, ball, hit);

          const [cp, ctrl] = curvePts(pos);
          const lc = new Float32Array(cp.length * 3);
          cp.forEach((_, idx) => {
            const k = 0.18 + 0.82 * (idx / (cp.length - 1));
            lc.set([c.r * k, c.g * k, c.b * k], idx * 3);
          });
          const lg = new THREE.BufferGeometry().setFromPoints(cp);
          lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
          const lm = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.32,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          spin.add(new THREE.Line(lg, lm));

          P.satLit.forEach((yVal, j) => {
            const u = 1 - 2 * ((j + 0.5) / Math.max(P.satLit.length, 1));
            const th = j * 2.39996;
            const rr = rad * 1.25 + 3 + Math.sqrt(j + 1) * 1.7;
            const s = Math.sqrt(Math.max(0, 1 - u * u));
            sat.p.push(Math.cos(th) * s * rr, u * rr * 0.45, Math.sin(th) * s * rr);
            sat.ctr.push(pos.x, pos.y, pos.z);
            const cc = c.clone().lerp(white, Math.random() * 0.28);
            sat.c.push(cc.r, cc.g, cc.b);
            sat.lit.push(yVal);
            sat.seed.push(Math.random());
          });

          const nf = 1 + Math.round(Math.log10(P.cnt + 1) * 1.4);
          for (let i = 0; i < nf; i++) {
            flow.p.push(pos.x, pos.y, pos.z);
            flow.ctrl.push(ctrl.x, ctrl.y, ctrl.z);
            flow.c.push(c.r, c.g, c.b);
            flow.ph.push(Math.random());
            flow.lit.push(P.lit);
          }

          const plRuntime: PlanetRuntime = {
            P,
            ring: ringRuntime,
            grp,
            ball,
            pm,
            halo,
            hit,
            lm,
            rad,
            level: 1,
            pop: -99,
          };
          hit.userData.pl = plRuntime;
          planets.push(plRuntime);
        });

        if (sat.p.length) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(sat.p, 3));
          g.setAttribute('aCenter', new THREE.Float32BufferAttribute(sat.ctr, 3));
          g.setAttribute('aColor', new THREE.Float32BufferAttribute(sat.c, 3));
          g.setAttribute('aLit', new THREE.Float32BufferAttribute(sat.lit, 1));
          g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sat.seed, 1));
          const pts = new THREE.Points(
            g,
            makeShader(SAT_VS, SAT_FS, {
              uTex: { value: dotTex },
              uSpin: { value: reduce ? 0 : 0.35 },
            }),
          );
          pts.frustumCulled = false;
          spin.add(pts);
        }

        if (flow.p.length) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(flow.p, 3));
          g.setAttribute('aCtrl', new THREE.Float32BufferAttribute(flow.ctrl, 3));
          g.setAttribute('aColor', new THREE.Float32BufferAttribute(flow.c, 3));
          g.setAttribute('aPh', new THREE.Float32BufferAttribute(flow.ph, 1));
          g.setAttribute('aLit', new THREE.Float32BufferAttribute(flow.lit, 1));
          const pts = new THREE.Points(
            g,
            makeShader(FLOW_VS, FLOW_FS, { uTex: { value: dotTex } }),
          );
          pts.frustumCulled = false;
          spin.add(pts);
        }

        rings.push(ringRuntime);
      });

      applyYear(propsRef.current.year, false);
    };

    rebuildWorld(propsRef.current.model);

    // Raycaster & Pointer Interaction
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const tmp = new THREE.Vector3();
    const tmp2 = new THREE.Vector3();
    let mouseIn = false;
    let mouseDirty = false;
    let downAt: [number, number] | null = null;
    let lastTipKey = '';

    const setMouse = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
    };

    const pickAt = (): PlanetRuntime | null => {
      ray.setFromCamera(mouse, camera);
      const hits = ray.intersectObjects(
        planets.map((p) => p.hit),
        false,
      );
      return hits.length ? (hits[0].object.userData.pl as PlanetRuntime) : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      setMouse(e);
      mouseIn = true;
      mouseDirty = true;
    };
    const onPointerLeave = () => {
      mouseIn = false;
      mouseDirty = true;
    };
    const onPointerDown = (e: PointerEvent) => {
      downAt = [e.clientX, e.clientY];
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!downAt) return;
      const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5;
      downAt = null;
      if (moved) return;
      setMouse(e);
      const hitPl = pickAt();
      if (hitPl) {
        const curSel = propsRef.current.selectedPlanet;
        propsRef.current.onSelectPlanet(
          curSel?.id === hitPl.P.id ? null : hitPl.P,
        );
      } else if (propsRef.current.selectedPlanet) {
        propsRef.current.onSelectPlanet(null);
      }
    };

    const onControlsStart = () => {
      userHold = UNI.uTime.value + 5;
    };
    controls.addEventListener('start', onControlsStart);

    const cv = renderer.domElement;
    cv.addEventListener('pointermove', onPointerMove);
    cv.addEventListener('pointerleave', onPointerLeave);
    cv.addEventListener('pointerdown', onPointerDown);
    cv.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      composer?.setSize(w, h);
      bloom?.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Loop Lifecycle gated by IntersectionObserver (`active`)
    let alive = true;
    let frameId = 0;
    let lastT = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!alive) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (!alive || !propsRef.current.active) {
        frameId = 0;
        return;
      }

      const W = container.clientWidth;
      const H = container.clientHeight;
      if (!W || !H) {
        frameId = requestAnimationFrame(tick);
        return;
      }

      const nowT = performance.now();
      const dt = lastT ? Math.min(0.05, (nowT - lastT) / 1000) : 0.016;
      lastT = nowT;

      const t = (UNI.uTime.value += dt);
      const cur = propsRef.current;
      const y = cur.year;

      if (introAt) {
        const k = Math.min(1, (t - introAt) / 2.2);
        camera.fov = 76 - 34 * easeOutCubic(k);
        camera.updateProjectionMatrix();
        if (k >= 1) introAt = 0;
      }

      const litOuter = rings.reduce(
        (m, g) => (g.lit !== null && g.lit <= y ? Math.max(m, g.r) : m),
        0,
      );
      if (cur.playing && !reduce && t > userHold) {
        sph.setFromVector3(tmp.copy(camera.position).sub(controls.target));
        const rD = fitDist() * (0.45 + (0.55 * Math.max(litOuter, 110)) / OUTER);
        const phD = 0.92 + 0.14 * Math.sin(t * 0.13);
        sph.radius += (rD - sph.radius) * 0.014;
        sph.phi += (phD - sph.phi) * 0.012;
        sph.theta += dt * 0.08;
        camera.position.copy(controls.target).add(tmp.setFromSpherical(sph));
      }

      const selPlanetRuntime = cur.selectedPlanet
        ? planets.find((p) => p.P.id === cur.selectedPlanet!.id) || null
        : null;
      if (selPlanetRuntime && !cur.playing) {
        selPlanetRuntime.grp.getWorldPosition(tmp2);
        controls.target.lerp(tmp2.multiplyScalar(0.55), 0.045);
        recenter = true;
      } else if (recenter || cur.playing) {
        controls.target.lerp(tmp2.set(0, 0, 0), 0.045);
        if (controls.target.lengthSq() < 1) recenter = false;
      }

      controls.autoRotate = !isSoftwareGl && !reduce && !cur.playing && !selPlanetRuntime;
      controls.update();

      rings.forEach((g) => {
        g.spin.rotation.y += dt * g.w;
      });

      if (!reduce && centerRig) {
        const s = 1 + 0.06 * Math.sin(t * 1.6);
        centerRig.cgl.scale.set(145 * s, 145 * s, 1);
        centerRig.cfar.material.opacity = 0.14 + 0.03 * Math.sin(t * 0.9);
      }

      if (mouseDirty) {
        mouseDirty = false;
        const p = mouseIn ? pickAt() : null;
        if (p !== hoverPl) {
          hoverPl = p;
          cv.style.cursor = p ? 'pointer' : 'grab';
        }
      }

      rings.forEach((g) => {
        const on = g.lit !== null && g.lit <= y;
        if (g.reveal < 1 && on && g.revealT0) {
          g.reveal = Math.min(1, (t - g.revealT0) / 1.6);
          g.rm.uniforms.uReveal.value = easeOutCubic(g.reveal);
        } else {
          g.rm.uniforms.uReveal.value = on ? 1 : 0;
        }
        const isRingActive =
          (hoverPl && hoverPl.ring === g) ||
          cur.activeRingIdx === g.ri ||
          (selPlanetRuntime && selPlanetRuntime.ring === g);
        g.rm.uniforms.uHi.value += ((isRingActive ? 1 : 0) - g.rm.uniforms.uHi.value) * 0.1;
      });

      planets.forEach((p) => {
        const on = p.P.lit <= y;
        const tgt = on ? 1 : 0;
        const hi =
          p === hoverPl ||
          p === selPlanetRuntime ||
          (cur.activeRingIdx !== null && p.ring.ri === cur.activeRingIdx);
        p.level += (tgt - p.level) * (cur.playing ? 0.1 : 0.25);
        const pop = Math.exp(-Math.max(0, t - p.pop) * 2.6);
        p.pm.uniforms.uLevel.value = p.level;
        p.pm.uniforms.uHi.value = hi ? 1 : 0;
        p.ball.scale.setScalar(1 + 0.9 * pop);
        p.halo.material.opacity = (0.04 + 0.3 * p.level) * (hi ? 2 : 1) + pop * 0.9;
        p.halo.scale.setScalar(p.rad * (hi ? 8 : 6) * (1 + pop * 1.4));
        p.lm.opacity = 0.05 + 0.3 * p.level + (hi ? 0.35 : 0);
      });

      // Central star subtle DOM label projection
      if (centerLabelRef.current) {
        tmp.set(0, 0, 0).project(camera);
        if (tmp.z <= 1) {
          const sx = ((tmp.x + 1) / 2) * W;
          const sy = ((1 - tmp.y) / 2) * H;
          const offset = Math.round(3200 / Math.max(320, camera.position.distanceTo(controls.target)) + 16);
          centerLabelRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy + offset).toFixed(1)}px, 0) translateX(-50%)`;
          centerLabelRef.current.style.opacity = '1';
        } else {
          centerLabelRef.current.style.opacity = '0';
        }
      }

      // Single floating 1px hairline glass card ONLY on hovered or clicked planet
      const activeTipTarget = hoverPl || selPlanetRuntime;
      if (activeTipTarget) {
        activeTipTarget.grp.getWorldPosition(tmp);
        tmp.project(camera);
        if (tmp.z <= 1) {
          const sx = ((tmp.x + 1) / 2) * W;
          const sy = ((1 - tmp.y) / 2) * H;
          const shownCount =
            y >= cur.model.yMax || !activeTipTarget.P.exact
              ? activeTipTarget.P.lit <= y
                ? activeTipTarget.P.cnt
                : 0
              : activeTipTarget.P.itemLit.filter((v) => v <= y).length;
          const key = `${activeTipTarget.P.id}|${Math.round(sx / 2)}|${Math.round(sy / 2)}|${shownCount}|${hoverPl ? 'h' : 's'}`;
          if (key !== lastTipKey) {
            lastTipKey = key;
            setTip({
              planet: activeTipTarget.P,
              x: sx,
              y: sy,
              shownCount,
              pinned: !hoverPl && !!selPlanetRuntime,
            });
          }
        } else if (lastTipKey !== '') {
          lastTipKey = '';
          setTip(null);
        }
      } else if (lastTipKey !== '') {
        lastTipKey = '';
        setTip(null);
      }

      if (composer && !isSoftwareGl) {
        composer.render(dt);
      } else {
        renderer.render(scene, camera);
      }

      if (!alive || !propsRef.current.active) {
        frameId = 0;
        return;
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const syncPlaybackLoop = () => {
      if (!alive) return;
      if (propsRef.current.active && !frameId) {
        lastT = 0;
        frameId = requestAnimationFrame(tick);
      } else if (!propsRef.current.active && frameId) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        frameId = 0;
      }
    };

    sceneActionsRef.current = {
      rebuildWorld,
      applyYear,
      syncPlaybackLoop,
    };

    syncPlaybackLoop();

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlsStart);
      cv.removeEventListener('pointermove', onPointerMove);
      cv.removeEventListener('pointerleave', onPointerLeave);
      cv.removeEventListener('pointerdown', onPointerDown);
      cv.removeEventListener('pointerup', onPointerUp);
      cv.removeEventListener('webglcontextlost', onContextLost);
      disposeWorld();
      sky.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      [starTex, dotTex, glowTex, ...cloudTex].forEach((tx) => tx.dispose());
      controls.dispose();
      bloom?.dispose();
      composer?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      cv.remove();
      sceneActionsRef.current = null;
    };
  }, []);

  // Pause/resume RAF cleanly whenever IntersectionObserver toggles `active`
  useEffect(() => {
    sceneActionsRef.current?.syncPlaybackLoop();
  }, [active]);

  // Rebuild world cleanly on flagship drug change
  useEffect(() => {
    setTip(null);
    setCaptions([]);
    prevYearRef.current = year;
    sceneActionsRef.current?.rebuildWorld(model);
  }, [model]);

  // Sync year transitions + ring sweep reveal
  useEffect(() => {
    const prev = prevYearRef.current;
    prevYearRef.current = year;
    const isStep = playing && prev !== null && year === prev + 1;
    sceneActionsRef.current?.applyYear(year, isStep);
  }, [year, playing]);

  // Opening playback caption when playback begins
  useEffect(() => {
    const wasPlaying = prevPlayingRef.current;
    prevPlayingRef.current = playing;
    if (playing && !wasPlaying) {
      pushCaption(`${model.name} · 全生命周期`, `${model.yMin} — ${model.yMax}`, '#5eead4');
    }
  }, [playing, model.name, model.yMin, model.yMax]);

  if (webglFailed) {
    return (
      <div className="relative flex h-[430px] sm:h-[480px] lg:h-[520px] w-full flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0B192C]/80 px-6 text-center">
        <div className="text-sm font-semibold text-[#5eead4]">{model.name}</div>
        <div className="mt-1 text-xs text-slate-300">{model.en} · 五轨证据图谱</div>
        <div className="mt-5 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-5">
          {model.rings.map((r) => (
            <div
              key={r.ri}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-white">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: r.col }}
                />
                <span>{r.title}</span>
              </div>
              <div className="mt-1 font-mono text-xs text-slate-300 tabular-nums">
                {r.planets.length} 个集群
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Clamp tooltip position inside the canvas bounds
  const boxW = boxRef.current?.clientWidth ?? 1000;
  const boxH = boxRef.current?.clientHeight ?? 520;
  const tipCardW = 224;
  const tipCardH = 128;
  const tipLeft = tip
    ? tip.x + tipCardW + 24 > boxW
      ? Math.max(12, tip.x - tipCardW - 18)
      : Math.min(boxW - tipCardW - 12, tip.x + 18)
    : 0;
  const tipTop = tip
    ? Math.max(12, Math.min(boxH - tipCardH - 12, tip.y - tipCardH / 2))
    : 0;

  return (
    <div className="relative h-[420px] sm:h-[470px] lg:h-[510px] w-full overflow-hidden select-none">
      {/* 3D WebGL Canvas Mount */}
      <div ref={boxRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Seamless Radial & Edge Vignette blending into #0B192C deep space */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 52%, rgba(11, 25, 44, 0.72) 84%, #0B192C 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#0B192C] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B192C] to-transparent"
      />

      {/* Quiet Central Star Label */}
      <div
        ref={centerLabelRef}
        className="pointer-events-none absolute left-0 top-0 text-center transition-opacity duration-200"
        style={{ opacity: 0 }}
      >
        <div className="text-sm sm:text-[15px] font-semibold tracking-wide text-white drop-shadow-[0_2px_10px_rgba(11,25,44,0.95)]">
          {model.name}
        </div>
        <div className="text-[11px] text-[#8fd9cb]/90 drop-shadow-[0_2px_8px_rgba(11,25,44,0.95)]">
          {model.en}
        </div>
      </div>

      {/* Transient Playback Caption (only appears briefly during year-by-year play) */}
      {captions.length > 0 && (
        <div className="pointer-events-none absolute left-1/2 top-5 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 text-center">
          {captions.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-white/10 bg-[#0B192C]/75 px-4 py-1.5 backdrop-blur-md"
            >
              <div
                className="text-xs sm:text-sm font-semibold tracking-wider"
                style={{ color: c.color }}
              >
                {c.title}
              </div>
              {c.subtitle && (
                <div className="mt-0.5 text-[11px] text-slate-300">{c.subtitle}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Subtle Hover / Click Floating 1px Hairline Glass Card (2-3 Core Metrics) */}
      {tip && (
        <div
          style={{
            transform: `translate3d(${tipLeft}px, ${tipTop}px, 0)`,
            width: `${tipCardW}px`,
          }}
          className="pointer-events-auto absolute left-0 top-0 z-20 rounded-xl border border-white/15 bg-[#08172B]/88 p-3.5 shadow-[0_18px_40px_-14px_rgba(2,8,20,0.85)] backdrop-blur-xl transition-transform duration-150 ease-out"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5 truncate">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: tip.planet.col }}
              />
              <span className="truncate">{tip.planet.ringTitle}</span>
            </span>
            {tip.pinned && (
              <button
                type="button"
                onClick={() => onSelectPlanet(null)}
                className="cursor-pointer text-[10px] text-slate-400 hover:text-white shrink-0"
              >
                关闭
              </button>
            )}
          </div>

          <div className="mt-1 text-sm font-semibold text-white truncate">
            {tip.planet.label}
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5">
            <div>
              <div className="font-mono-num text-sm font-bold text-[#33D2CF] tabular-nums">
                {formatPharmaCount(tip.shownCount)}
              </div>
              <div className="text-[10px] text-slate-400">关联记录</div>
            </div>
            <div>
              <div className="font-mono-num text-sm font-bold text-white tabular-nums">
                {tip.planet.lit}
              </div>
              <div className="text-[10px] text-slate-400">点亮年份</div>
            </div>
            <div>
              <div className="font-mono-num text-sm font-bold text-[#A8A9FA] tabular-nums">
                {tip.planet.ringSharePct}%
              </div>
              <div className="text-[10px] text-slate-400">轨道占比</div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Interaction Hint */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px] text-slate-400/80 whitespace-nowrap">
        左键拖拽旋转视角 · 悬停或点击节点查看指标
      </div>
    </div>
  );
}
