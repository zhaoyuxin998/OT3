import { ArrowRight, Compass, Database, Rocket, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface MascotAssistantWidgetProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenOntology: () => void;
}

const MASCOT_PROMPTS = [
  '嗨，我是金小本！想了解 OntoMed 本体星图吗？',
  '点我一下，带你快速检索医药研究记录～',
  '数据底座已校准完毕，随时为你解答！',
] as const;

interface QuickEntry {
  id: string;
  label: string;
  sub: string;
  icon: 'orbit' | 'database' | 'rocket';
}

const QUICK_ENTRIES: readonly QuickEntry[] = [
  {
    id: 'ontology',
    label: '探索三维本体星图',
    sub: '全景医学实体与溯源关系',
    icon: 'orbit',
  },
  {
    id: 'governance',
    label: '查看医药数据治理',
    sub: '校准 · 验真 · 实时更新底座',
    icon: 'database',
  },
  {
    id: 'trial',
    label: '申请产品试用',
    sub: '接入团队研发与循证工作流',
    icon: 'rocket',
  },
];

// Reusable math scratch values (zero GC inside render loop)
const _vec3 = new THREE.Vector3();
const _offsetVec = new THREE.Vector3();
const _spherical = new THREE.Spherical();
const HOME_CAM_POS = new THREE.Vector3(0, 0.06, 5.25);
const HOME_TARGET = new THREE.Vector3(0, -0.1, 0);
const HOME_SPHERICAL = new THREE.Spherical().setFromVector3(
  HOME_CAM_POS.clone().sub(HOME_TARGET),
);

function createTorusDualTextures(maxAnisotropy: number): {
  colorTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 128;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx) {
    // Purple arc: u in [0.125, 0.625] (45° top-right -> 225° bottom-left)
    // Teal arc: u in [0.625, 1.0] & [0.0, 0.125] (bottom-right)
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const inPurple = u >= 0.125 && u <= 0.625;

      if (inPurple) {
        const t = (u - 0.125) / 0.5; // 0..1 across top-left arc
        const crest = Math.sin(t * Math.PI); // brightest at crest
        const r = Math.round(70 + (104 - 70) * crest);
        const g = Math.round(72 + (106 - 72) * crest);
        const b = Math.round(192 + (224 - 192) * crest);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      } else {
        const t = u > 0.625 ? (u - 0.625) / 0.5 : (u + 0.375) / 0.5; // 0..1 across bottom-right arc
        const crest = Math.sin(t * Math.PI * 0.85 + 0.15);
        const r = Math.round(42 + (72 - 42) * crest);
        const g = Math.round(126 + (168 - 126) * crest);
        const b = Math.round(132 + (172 - 132) * crest);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      }
      ctx.fillRect(x, 0, 1, height);
    }

    // Crisp mold seam lines at 45° (u = 0.125) and 225° (u = 0.625)
    const seamPositions = [Math.round(width * 0.125), Math.round(width * 0.625)];
    for (const sx of seamPositions) {
      ctx.fillStyle = 'rgba(20, 26, 48, 0.42)';
      ctx.fillRect(sx - 2, 0, 4, height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(sx + 2, 0, 2, height);
    }
  }

  if (bCtx) {
    bCtx.fillStyle = 'rgb(140, 140, 140)';
    bCtx.fillRect(0, 0, width, height);
    const seamPositions = [Math.round(width * 0.125), Math.round(width * 0.625)];
    for (const sx of seamPositions) {
      bCtx.fillStyle = 'rgb(30, 30, 30)';
      bCtx.fillRect(sx - 2, 0, 4, height);
    }
  }

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.ClampToEdgeWrapping;
  colorTex.anisotropy = maxAnisotropy;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.ClampToEdgeWrapping;
  bumpTex.anisotropy = maxAnisotropy;

  return { colorTex, bumpTex };
}

function createBlushTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.06,
      size * 0.5,
      size * 0.5,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(255, 143, 171, 0.85)');
    grad.addColorStop(0.45, 'rgba(255, 143, 171, 0.52)');
    grad.addColorStop(1, 'rgba(255, 143, 171, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPurpleOrbTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 64;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Cool violet-amethyst vertical gradient matching reference image (no pink/magenta cast)
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0.0, '#9E88F8');
    grad.addColorStop(0.38, '#7A64E4');
    grad.addColorStop(0.75, '#5D52CF');
    grad.addColorStop(1.0, '#4944B4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function MascotAssistantWidget({
  onNavigateSection,
  onOpenOntology,
}: MascotAssistantWidgetProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const hitButtonRef = useRef<HTMLButtonElement | null>(null);

  const [promptIndex, setPromptIndex] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Mutable animation refs read by the WebGL loop without re-creating the scene
  const hoveredRef = useRef(false);
  const hoverSideRef = useRef<'left' | 'right' | 'center'>('center');
  const lookTargetRef = useRef({ x: 0, y: 0 });
  const clickTriggerRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);
  const resetToFrontRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setPrefersReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Rotate prompt text every 9s when bubble is visible and panel isn't distracting user
  useEffect(() => {
    if (!bubbleVisible) return;
    const timer = window.setInterval(() => {
      setPromptIndex((prev) => (prev + 1) % MASCOT_PROMPTS.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [bubbleVisible]);

  // Typewriter effect for current prompt
  useEffect(() => {
    if (!bubbleVisible) return;
    const target = MASCOT_PROMPTS[promptIndex] ?? MASCOT_PROMPTS[0];
    if (prefersReducedMotion) {
      setTypedText(target);
      setIsTyping(false);
      return;
    }

    setTypedText('');
    setIsTyping(true);
    let idx = 0;
    const interval = window.setInterval(() => {
      idx += 1;
      setTypedText(target.slice(0, idx));
      if (idx >= target.length) {
        setIsTyping(false);
        window.clearInterval(interval);
      }
    }, 34);

    return () => window.clearInterval(interval);
  }, [promptIndex, bubbleVisible, prefersReducedMotion]);

  // Global pointer tracking for Lingbao-style gentle look-at
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const mount = canvasMountRef.current;
      if (!mount) return;
      const rect = mount.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const normW = Math.max(window.innerWidth * 0.45, 320);
      const normH = Math.max(window.innerHeight * 0.45, 280);
      const dx = THREE.MathUtils.clamp((e.clientX - cx) / normW, -1, 1);
      const dy = THREE.MathUtils.clamp((e.clientY - cy) / normH, -1, 1);
      lookTargetRef.current.x = dx;
      lookTargetRef.current.y = dy;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Downward page scroll smoothly eases any dragged mascot viewing angle back to front
  useEffect(() => {
    let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const onScroll = () => {
      const currY = window.scrollY;
      if (currY > lastScrollY + 2 && !dragOriginRef.current) {
        resetToFrontRef.current = true;
      }
      lastScrollY = currY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Three.js procedural mascot scene setup
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableTexs: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposableGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposableMats.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposableTexs.push(t);
      return t;
    };

    // Software WebGL detection
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const width = container.clientWidth || 140;
    const height = container.clientHeight || 140;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.pointerEvents = 'none';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    // Studio RoomEnvironment reflection calibrated so saturated vinyl tones stay rich
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.34;
    pmremGenerator.dispose();
    trackTex(envTex);

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
    camera.position.set(0, 0.06, 5.25);
    camera.lookAt(0, -0.1, 0);

    // OrbitControls matching homepage banner 3D models (left-click drag to adjust viewing angle)
    const controls = new OrbitControls(
      camera,
      hitButtonRef.current ?? renderer.domElement,
    );
    controls.target.set(0, -0.1, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = 0.85;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI - 0.22;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: null as unknown as THREE.MOUSE,
      RIGHT: null as unknown as THREE.MOUSE,
    };
    const onControlsStart = () => {
      resetToFrontRef.current = false;
    };
    controls.addEventListener('start', onControlsStart);
    controls.update();

    // Three-point + dual rim lighting for pop against deep #0B1221 / #0B192C background
    const hemiLight = new THREE.HemisphereLight(0xcce4ff, 0x10182b, 0.56);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ec, 1.32);
    keyLight.position.set(3.2, 4.4, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7bc8f0, 0.44);
    fillLight.position.set(-3.5, -1.2, 3.2);
    scene.add(fillLight);

    const rimCyan = new THREE.DirectionalLight(0x66dbe0, 1.45);
    rimCyan.position.set(-3.2, 3.0, -4.3);
    scene.add(rimCyan);

    const rimViolet = new THREE.DirectionalLight(0x948cff, 1.25);
    rimViolet.position.set(3.4, 1.0, -4.1);
    scene.add(rimViolet);

    // ========================
    // Mascot Hierarchy (金小本)
    // ========================
    const mascotRoot = new THREE.Group();
    scene.add(mascotRoot);

    const torsoGroup = new THREE.Group();
    mascotRoot.add(torsoGroup);

    // 1. Primary Dual-Color Torus Body (#5E60D6~#7B7CE8 top-left | #4AA3A6~#5CC4C7 bottom-right)
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const { colorTex, bumpTex } = createTorusDualTextures(maxAniso);
    trackTex(colorTex);
    trackTex(bumpTex);

    const torusGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.27, 44, 108));
    const torusMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: colorTex,
        bumpMap: bumpTex,
        bumpScale: 0.015,
        roughness: 0.35,
        metalness: 0.04,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
      }),
    );
    const torusMesh = new THREE.Mesh(torusGeo, torusMat);
    torsoGroup.add(torusMesh);

    // 2. Dual Glowing Orb Nodes
    // Top-right Purple Inspiration Orb (crisp cool-violet matching reference image)
    const purpleOrbAngle = (43 * Math.PI) / 180;
    const purpleOrbDist = 0.77;
    const purpleOrbTex = trackTex(createPurpleOrbTexture(maxAniso));
    const purpleOrbGeo = trackGeo(new THREE.SphereGeometry(0.215, 32, 24));
    const purpleOrbMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: purpleOrbTex,
        color: 0xffffff,
        emissive: 0x4442cc,
        emissiveIntensity: 0.14,
        roughness: 0.2,
        metalness: 0.05,
        clearcoat: 0.72,
        clearcoatRoughness: 0.14,
      }),
    );
    const purpleOrb = new THREE.Mesh(purpleOrbGeo, purpleOrbMat);
    purpleOrb.position.set(
      Math.cos(purpleOrbAngle) * purpleOrbDist,
      Math.sin(purpleOrbAngle) * purpleOrbDist,
      0.06,
    );
    torsoGroup.add(purpleOrb);

    const purpleOrbLight = new THREE.PointLight(0x7674ff, 0.22, 2.2, 2);
    purpleOrbLight.position.copy(purpleOrb.position).add(_vec3.set(0.08, 0.08, 0.32));
    torsoGroup.add(purpleOrbLight);

    // Bottom-left Teal Orb
    const tealOrbAngle = (223 * Math.PI) / 180;
    const tealOrbDist = 0.78;
    const tealOrbGeo = trackGeo(new THREE.SphereGeometry(0.195, 30, 22));
    const tealOrbMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2d878b,
        emissive: 0x154d50,
        emissiveIntensity: 0.12,
        roughness: 0.25,
        metalness: 0.05,
        clearcoat: 0.52,
        clearcoatRoughness: 0.22,
      }),
    );
    const tealOrb = new THREE.Mesh(tealOrbGeo, tealOrbMat);
    tealOrb.position.set(
      Math.cos(tealOrbAngle) * tealOrbDist,
      Math.sin(tealOrbAngle) * tealOrbDist,
      0.11,
    );
    torsoGroup.add(tealOrb);

    // 3. Center Plump Creamy-White Spherical Face (#F3EBE2 soft ivory vinyl)
    const headGroup = new THREE.Group();
    torsoGroup.add(headGroup);

    const creamMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf3ebe2,
        roughness: 0.35,
        metalness: 0.02,
        clearcoat: 0.16,
        clearcoatRoughness: 0.38,
      }),
    );

    const faceGeo = trackGeo(new THREE.SphereGeometry(0.425, 40, 32));
    const faceMesh = new THREE.Mesh(faceGeo, creamMat);
    faceMesh.scale.set(1, 1, 0.88);
    headGroup.add(faceMesh);

    // Eyes (dark glossy ovals + crisp dual catchlights)
    const eyeBlackMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x181526,
        roughness: 0.1,
        metalness: 0.05,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      }),
    );
    const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const eyeSphereGeo = trackGeo(new THREE.SphereGeometry(0.054, 24, 20));
    const catchBigGeo = trackGeo(new THREE.SphereGeometry(0.016, 12, 10));
    const catchSmallGeo = trackGeo(new THREE.SphereGeometry(0.008, 10, 8));

    const buildEye = (side: -1 | 1): THREE.Group => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.132, 0.045, 0.347);
      eyeGroup.rotation.set(-0.09, side * 0.28, 0);

      const iris = new THREE.Mesh(eyeSphereGeo, eyeBlackMat);
      iris.scale.set(0.86, 1.14, 0.48);
      eyeGroup.add(iris);

      const highlightBig = new THREE.Mesh(catchBigGeo, catchlightMat);
      highlightBig.position.set(-0.014, 0.021, 0.024);
      eyeGroup.add(highlightBig);

      const highlightSmall = new THREE.Mesh(catchSmallGeo, catchlightMat);
      highlightSmall.position.set(0.014, -0.018, 0.023);
      eyeGroup.add(highlightSmall);

      return eyeGroup;
    };

    const leftEyeGroup = buildEye(-1);
    const rightEyeGroup = buildEye(1);
    headGroup.add(leftEyeGroup, rightEyeGroup);

    // Soft Rosy Cheeks (#FF8FAB)
    const blushTex = trackTex(createBlushTexture());
    const blushMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: blushTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const blushGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.09));

    const leftBlush = new THREE.Mesh(blushGeo, blushMat);
    leftBlush.position.set(-0.212, -0.052, 0.324);
    leftBlush.rotation.set(0.12, -0.5, 0.06);

    const rightBlush = new THREE.Mesh(blushGeo, blushMat);
    rightBlush.position.set(0.212, -0.052, 0.324);
    rightBlush.rotation.set(0.12, 0.5, -0.06);
    headGroup.add(leftBlush, rightBlush);

    // Happy Open Smile Mouth + Coral Tongue
    const mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.072, 0.358);
    mouthGroup.rotation.x = 0.19;

    const mouthShape = new THREE.Shape();
    mouthShape.moveTo(-0.072, 0.014);
    mouthShape.quadraticCurveTo(0, -0.002, 0.072, 0.014);
    mouthShape.bezierCurveTo(0.068, -0.056, 0.036, -0.078, 0, -0.078);
    mouthShape.bezierCurveTo(-0.036, -0.078, -0.068, -0.056, -0.072, 0.014);

    const mouthGeo = trackGeo(
      new THREE.ExtrudeGeometry(mouthShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
        curveSegments: 18,
      }),
    );
    const mouthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6a2436,
        roughness: 0.45,
        metalness: 0.0,
      }),
    );
    const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
    mouthMesh.position.z = -0.004;
    mouthGroup.add(mouthMesh);

    const tongueShape = new THREE.Shape();
    tongueShape.moveTo(-0.044, -0.036);
    tongueShape.quadraticCurveTo(0, -0.015, 0.044, -0.036);
    tongueShape.bezierCurveTo(0.036, -0.064, 0.018, -0.072, 0, -0.072);
    tongueShape.bezierCurveTo(-0.018, -0.072, -0.036, -0.064, -0.044, -0.036);

    const tongueGeo = trackGeo(
      new THREE.ExtrudeGeometry(tongueShape, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 2,
        curveSegments: 14,
      }),
    );
    const tongueMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff7b94,
        roughness: 0.36,
        metalness: 0.0,
      }),
    );
    const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
    tongueMesh.position.z = 0.002;
    mouthGroup.add(tongueMesh);
    headGroup.add(mouthGroup);

    // 4. Short Cute Gloved Arms & Hands (pivoted at shoulders)
    const armUpperGeo = trackGeo(new THREE.CapsuleGeometry(0.064, 0.13, 8, 16));
    const cuffGeo = trackGeo(new THREE.TorusGeometry(0.078, 0.024, 12, 24));
    const palmGeo = trackGeo(new THREE.SphereGeometry(0.095, 20, 16));
    const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.034, 0.042, 8, 12));

    const buildArm = (side: -1 | 1): THREE.Group => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.85, -0.08, 0.02);

      const upper = new THREE.Mesh(armUpperGeo, creamMat);
      upper.position.set(0, -0.08, 0);
      shoulder.add(upper);

      const cuff = new THREE.Mesh(cuffGeo, creamMat);
      cuff.position.set(0, -0.17, 0);
      cuff.rotation.x = Math.PI / 2;
      shoulder.add(cuff);

      const palm = new THREE.Mesh(palmGeo, creamMat);
      palm.position.set(0, -0.25, 0.01);
      palm.scale.set(0.95, 1.12, 0.85);
      shoulder.add(palm);

      const thumb = new THREE.Mesh(thumbGeo, creamMat);
      thumb.position.set(-side * 0.075, -0.22, 0.042);
      thumb.rotation.set(0.28, 0, side * 0.65);
      shoulder.add(thumb);

      return shoulder;
    };

    const leftArmPivot = buildArm(-1);
    const rightArmPivot = buildArm(1);
    leftArmPivot.rotation.z = -0.44;
    rightArmPivot.rotation.z = 0.44;
    torsoGroup.add(leftArmPivot, rightArmPivot);

    // 5. Legs & Dark Ink-Blue Shoes (#2A2740)
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.076, 0.08, 0.18, 20));
    const shoeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1f1d35,
        roughness: 0.34,
        metalness: 0.08,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
      }),
    );
    const shoeSoleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x131222,
        roughness: 0.62,
        metalness: 0.05,
      }),
    );
    const shoeBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.112, 0.115, 12, 22));
    const shoeCollarGeo = trackGeo(new THREE.TorusGeometry(0.088, 0.024, 12, 24));
    const shoeSoleGeo = trackGeo(new THREE.CylinderGeometry(0.114, 0.118, 0.036, 22));

    const buildLeg = (side: -1 | 1): THREE.Group => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.31, -0.82, 0.02);

      const leg = new THREE.Mesh(legGeo, creamMat);
      leg.position.set(0, -0.09, 0);
      hip.add(leg);

      const collar = new THREE.Mesh(shoeCollarGeo, shoeMat);
      collar.position.set(0, -0.17, 0.01);
      collar.rotation.x = Math.PI / 2;
      hip.add(collar);

      const shoeBody = new THREE.Mesh(shoeBodyGeo, shoeMat);
      shoeBody.rotation.x = Math.PI / 2;
      shoeBody.scale.set(0.98, 1.04, 0.82);
      shoeBody.position.set(0, -0.24, 0.055);
      hip.add(shoeBody);

      const sole = new THREE.Mesh(shoeSoleGeo, shoeSoleMat);
      sole.scale.set(0.98, 1, 1.38);
      sole.position.set(0, -0.325, 0.055);
      hip.add(sole);

      return hip;
    };

    const leftLegPivot = buildLeg(-1);
    const rightLegPivot = buildLeg(1);
    torsoGroup.add(leftLegPivot, rightLegPivot);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer for crisp HiDPI sizing
    const handleResize = () => {
      const w = container.clientWidth || 140;
      const h = container.clientHeight || 140;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation state variables
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    let smoothLookX = 0;
    let smoothLookY = 0;
    let hoverMix = 0;
    let leftWaveMix = 0;
    let rightWaveMix = 0;

    let nextBlinkAt = 2.6;
    let blinkProgress = -1; // -1 = not blinking

    let lastSeenClickTrigger = clickTriggerRef.current;
    let clickAnimElapsed = -1; // >= 0 while hop+spin active

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const reduced = reducedMotionRef.current;

      // 1. Check click hop trigger
      if (clickTriggerRef.current !== lastSeenClickTrigger) {
        lastSeenClickTrigger = clickTriggerRef.current;
        clickAnimElapsed = reduced ? -1 : 0;
      }

      // 2. Smoothly damp Hover (overall + left/right hand wave) & Mouse Look-at
      const targetHover = hoveredRef.current ? 1 : 0;
      hoverMix = THREE.MathUtils.damp(hoverMix, targetHover, 9, delta);

      const side = hoverSideRef.current;
      const targetLeftWave =
        hoveredRef.current && (side === 'left' || side === 'center') ? 1 : 0;
      const targetRightWave =
        hoveredRef.current && (side === 'right' || side === 'center') ? 1 : 0;
      leftWaveMix = THREE.MathUtils.damp(leftWaveMix, targetLeftWave, 9.5, delta);
      rightWaveMix = THREE.MathUtils.damp(rightWaveMix, targetRightWave, 9.5, delta);

      const targetLX = reduced ? 0 : lookTargetRef.current.x;
      const targetLY = reduced ? 0 : lookTargetRef.current.y;
      smoothLookX = THREE.MathUtils.damp(smoothLookX, targetLX, 6.5, delta);
      smoothLookY = THREE.MathUtils.damp(smoothLookY, targetLY, 6.5, delta);

      // 3. Idle breathing & buoyancy
      const idleFloat = reduced ? 0 : Math.sin(elapsed * 2.15) * 0.055;
      const idleSwayZ = reduced ? 0 : Math.sin(elapsed * 1.15) * 0.045;
      const idleSwayY = reduced ? 0 : Math.cos(elapsed * 0.9) * 0.05;
      const breathScaleY = reduced ? 1 : 1 + Math.sin(elapsed * 2.15 - 0.5) * 0.015;
      const breathScaleXZ = reduced ? 1 : 1 - Math.sin(elapsed * 2.15 - 0.5) * 0.008;

      // 4. Blink scheduling
      let eyeScaleY = 1;
      if (!reduced) {
        if (blinkProgress < 0 && elapsed >= nextBlinkAt) {
          blinkProgress = 0;
          nextBlinkAt = elapsed + 3.2 + Math.random() * 2.4;
        }
        if (blinkProgress >= 0) {
          blinkProgress += delta / 0.17;
          if (blinkProgress >= 1) {
            blinkProgress = -1;
          } else {
            const wave = Math.sin(blinkProgress * Math.PI);
            eyeScaleY = Math.max(0.08, 1 - wave * 0.92);
          }
        }
      }
      leftEyeGroup.scale.y = eyeScaleY;
      rightEyeGroup.scale.y = eyeScaleY;

      // 5. Click hop + graceful 360° spin + landing squash/rebound
      let jumpY = 0;
      let spinY = 0;
      let clickScaleY = 1;
      let clickScaleXZ = 1;
      let clickArmLift = 0;

      if (clickAnimElapsed >= 0) {
        clickAnimElapsed += delta;
        const duration = 1.65;
        const p = Math.min(1, clickAnimElapsed / duration);

        if (p < 0.08) {
          // Anticipation crouch
          const t = p / 0.08;
          jumpY = -0.05 * t;
          clickScaleY = 1 - 0.11 * t;
          clickScaleXZ = 1 + 0.075 * t;
        } else if (p < 0.62) {
          // Joyful airborne hop + graceful turnaround
          const t = (p - 0.08) / 0.54;
          const arc = Math.sin(t * Math.PI);
          jumpY = arc * 0.36;
          clickScaleY = 1 + 0.075 * arc;
          clickScaleXZ = 1 - 0.04 * arc;
          clickArmLift = arc * 0.88;
        } else {
          // Landing spring squash & rebound
          const t = (p - 0.62) / 0.38;
          const dampOsc = Math.exp(-t * 6.0) * Math.sin(t * Math.PI * 2.4);
          const squash = dampOsc * 0.13;
          clickScaleY = 1 - squash;
          clickScaleXZ = 1 + squash * 0.52;
          jumpY = Math.max(0, -squash * 0.09);
        }

        const spinT = THREE.MathUtils.clamp((p - 0.08) / 0.78, 0, 1);
        spinY = easeInOutCubic(spinT) * Math.PI * 2;

        if (p >= 1) {
          clickAnimElapsed = -1;
        }
      }

      // 6. Apply transforms to mascotRoot & torsoGroup & headGroup
      const lookYaw = smoothLookX * 0.34;
      const lookPitch = smoothLookY * 0.24;
      const hoverTiltZ =
        (rightWaveMix - leftWaveMix) * 0.13 +
        Math.min(leftWaveMix, rightWaveMix) * 0.08;

      mascotRoot.position.y = idleFloat + hoverMix * 0.075 + jumpY;
      mascotRoot.rotation.y = idleSwayY + lookYaw * 0.62 + spinY;
      mascotRoot.rotation.x = lookPitch * 0.55;
      mascotRoot.scale.set(
        breathScaleXZ * clickScaleXZ,
        breathScaleY * clickScaleY,
        breathScaleXZ * clickScaleXZ,
      );

      torsoGroup.rotation.z = idleSwayZ + hoverTiltZ;
      headGroup.rotation.y = lookYaw * 0.38;
      headGroup.rotation.x = lookPitch * 0.35;

      // 7. Purple inspiration orb glow & pulse on hover
      const pulse = reduced ? 0 : Math.sin(elapsed * 6.2);
      purpleOrbMat.emissiveIntensity = 0.14 + hoverMix * (0.58 + 0.22 * pulse);
      const orbScale = 1 + hoverMix * (0.11 + 0.045 * pulse);
      purpleOrb.scale.setScalar(orbScale);
      purpleOrbLight.intensity = 0.22 + hoverMix * (1.1 + 0.28 * pulse);

      // 8. Mirrored Left & Right Arms + Legs cute motion
      const armWaveIdle = reduced ? 0 : Math.sin(elapsed * 2.15 + 0.4) * 0.09;
      const hoverWave = reduced ? 0 : Math.sin(elapsed * 9.5) * 0.36;
      const idleArmX = reduced ? 0 : Math.sin(elapsed * 2.15) * 0.06;

      leftArmPivot.rotation.z =
        -0.44 -
        armWaveIdle -
        leftWaveMix * (1.25 + hoverWave) -
        rightWaveMix * 0.14 -
        clickArmLift * 0.85;
      leftArmPivot.rotation.x = idleArmX - leftWaveMix * 0.22;

      rightArmPivot.rotation.z =
        0.44 +
        armWaveIdle +
        rightWaveMix * (1.25 + hoverWave) +
        leftWaveMix * 0.14 +
        clickArmLift * 0.95;
      rightArmPivot.rotation.x = idleArmX - rightWaveMix * 0.22;

      const footKick = reduced ? 0 : Math.sin(elapsed * 2.15) * 0.065;
      leftLegPivot.rotation.x = footKick - (clickAnimElapsed >= 0 ? jumpY * 0.45 : 0);
      rightLegPivot.rotation.x = -footKick - (clickAnimElapsed >= 0 ? jumpY * 0.45 : 0);

      controls.update();

      // Smoothly ease mascot viewing angle back to front after downward scroll
      if (resetToFrontRef.current && !dragOriginRef.current) {
        if (reduced) {
          camera.position.copy(HOME_CAM_POS);
          controls.enableDamping = false;
          controls.update();
          controls.enableDamping = !isSoftwareGl;
          resetToFrontRef.current = false;
        } else {
          _offsetVec.copy(camera.position).sub(controls.target);
          _spherical.setFromVector3(_offsetVec);

          const dTheta = Math.atan2(
            Math.sin(HOME_SPHERICAL.theta - _spherical.theta),
            Math.cos(HOME_SPHERICAL.theta - _spherical.theta),
          );
          const dPhi = HOME_SPHERICAL.phi - _spherical.phi;
          const dRad = HOME_SPHERICAL.radius - _spherical.radius;

          if (
            Math.abs(dTheta) < 0.0025 &&
            Math.abs(dPhi) < 0.0025 &&
            Math.abs(dRad) < 0.005
          ) {
            camera.position.copy(HOME_CAM_POS);
            resetToFrontRef.current = false;
          } else {
            const easeAlpha = 1 - Math.exp(-4.6 * delta);
            _spherical.theta += dTheta * easeAlpha;
            _spherical.phi += dPhi * easeAlpha;
            _spherical.radius += dRad * easeAlpha;
            _offsetVec.setFromSpherical(_spherical);
            camera.position.copy(controls.target).add(_offsetVec);
          }

          controls.enableDamping = false;
          controls.update();
          controls.enableDamping = !isSoftwareGl;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTexs) t.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleMascotClick = () => {
    clickTriggerRef.current += 1;
    setPromptIndex((prev) => (prev + 1) % MASCOT_PROMPTS.length);
    setBubbleVisible(true);
    setPanelOpen((prev) => (bubbleVisible ? !prev : true));
  };

  const handleBubbleClick = () => {
    if (!panelOpen) {
      setPanelOpen(true);
    }
  };

  const handleQuickEntry = (entryId: string) => {
    if (entryId === 'ontology') {
      if (typeof window !== 'undefined' && window.scrollY <= 140) {
        onOpenOntology();
      } else {
        onNavigateSection('chapter-01');
      }
      setPanelOpen(false);
      return;
    }

    if (entryId === 'governance') {
      onNavigateSection('chapter-05');
      setPanelOpen(false);
      return;
    }

    if (entryId === 'trial') {
      onNavigateSection('chapter-trial');
      setPanelOpen(false);
    }
  };

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 pointer-events-none select-none"
      aria-label="金小本 AI 助手挂件"
    >
      <div className="relative w-[124px] h-[124px] sm:w-[140px] sm:h-[140px]">
        {/* Speech Bubble + Expandable Quick Panel (Top-Left of Mascot) */}
        {bubbleVisible && (
          <div
            role={panelOpen ? 'dialog' : 'status'}
            aria-label="金小本助手对话气泡"
            onClick={handleBubbleClick}
            className={`mascot-bubble-enter pointer-events-auto absolute bottom-[112px] right-[72px] sm:bottom-[124px] sm:right-[108px] bg-[#0F172A]/85 border border-white/15 backdrop-blur-md rounded-2xl shadow-[0_18px_44px_-12px_rgba(3,9,24,0.88)] text-slate-100 transition-[width,transform,opacity] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] origin-bottom-right ${
              panelOpen
                ? 'w-[244px] sm:w-[274px] p-3.5'
                : 'w-[220px] sm:w-[248px] px-3.5 py-2.5 cursor-pointer hover:border-[#33D2CF]/45'
            }`}
          >
            {/* Header row inside bubble */}
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-tight text-white">
                <svg
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                  className="w-5 h-5 shrink-0"
                >
                  <defs>
                    <linearGradient
                      id="ontomed-mascot-ring-p"
                      x1="16%"
                      y1="82%"
                      x2="78%"
                      y2="14%"
                    >
                      <stop offset="0%" stopColor="#5E60D6" />
                      <stop offset="100%" stopColor="#8B8CF6" />
                    </linearGradient>
                    <linearGradient
                      id="ontomed-mascot-ring-t"
                      x1="22%"
                      y1="86%"
                      x2="86%"
                      y2="24%"
                    >
                      <stop offset="0%" stopColor="#7CE0D3" />
                      <stop offset="100%" stopColor="#4AA3A6" />
                    </linearGradient>
                    <radialGradient
                      id="ontomed-mascot-orb-p"
                      cx="36%"
                      cy="30%"
                      r="68%"
                    >
                      <stop offset="0%" stopColor="#C4C5FF" />
                      <stop offset="45%" stopColor="#8687F5" />
                      <stop offset="100%" stopColor="#595BD0" />
                    </radialGradient>
                    <radialGradient
                      id="ontomed-mascot-orb-t"
                      cx="36%"
                      cy="30%"
                      r="68%"
                    >
                      <stop offset="0%" stopColor="#B8F7EE" />
                      <stop offset="48%" stopColor="#6CD4C8" />
                      <stop offset="100%" stopColor="#3E9498" />
                    </radialGradient>
                  </defs>
                  {/* Top-left purple eccentric ring arc */}
                  <path
                    d="M 48.97 15.03 A 24 24 0 0 0 15.03 48.97 L 20.51 36.49 A 12 12 0 0 1 37.49 19.51 Z"
                    fill="url(#ontomed-mascot-ring-p)"
                  />
                  {/* Bottom-right medical teal eccentric ring arc */}
                  <path
                    d="M 15.03 48.97 A 24 24 0 0 0 48.97 15.03 L 37.49 19.51 A 12 12 0 0 1 20.51 36.49 Z"
                    fill="url(#ontomed-mascot-ring-t)"
                  />
                  {/* Top-right purple orb node */}
                  <circle cx="44.8" cy="14.6" r="7.8" fill="url(#ontomed-mascot-orb-p)" />
                  {/* Bottom-left teal orb node */}
                  <circle cx="15.4" cy="48.6" r="7.1" fill="url(#ontomed-mascot-orb-t)" />
                </svg>
                <span>金小本 · OntoMed</span>
              </div>
              <button
                type="button"
                aria-label="收起提示气泡"
                onClick={(e) => {
                  e.stopPropagation();
                  setPanelOpen(false);
                  setBubbleVisible(false);
                }}
                className="inline-flex items-center justify-center w-5 h-5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Typewriter message */}
            <p className="text-xs leading-relaxed text-slate-100/95 min-h-[2.4em]">
              {typedText}
              {isTyping && !prefersReducedMotion && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[2px] h-3 ml-0.5 align-middle bg-[#33D2CF]"
                />
              )}
            </p>

            {/* Collapsed subtle hint */}
            {!panelOpen && (
              <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-slate-400">
                <span>点击展开快捷导航</span>
                <ArrowRight className="w-3 h-3 text-[#33D2CF]" />
              </div>
            )}

            {/* Expanded Quick Panel: 3 Shortcut Entry Buttons */}
            {panelOpen && (
              <div className="mt-2.5 pt-2.5 border-t border-white/10 space-y-1.5">
                {QUICK_ENTRIES.map((entry) => {
                  const Icon =
                    entry.icon === 'orbit'
                      ? Compass
                      : entry.icon === 'database'
                        ? Database
                        : Rocket;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickEntry(entry.id);
                      }}
                      className="group w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-gradient-to-r hover:from-[#5E60D6]/25 hover:to-[#4AA3A6]/25 border border-white/8 hover:border-[#33D2CF]/45 text-left transition-all duration-150 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#33D2CF]/12 text-[#33D2CF] group-hover:bg-[#33D2CF]/20">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">
                            {entry.label}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {entry.sub}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-[#33D2CF] group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Speech Bubble Triangle Pointer toward Mascot */}
            <span
              aria-hidden="true"
              className="absolute -bottom-[6px] right-5 w-3 h-3 rotate-45 bg-[#0F172A]/85 border-r border-b border-white/15"
            />
          </div>
        )}

        {/* Interactive 3D Mascot Hit Target + Transparent Alpha Canvas */}
        <button
          ref={hitButtonRef}
          type="button"
          onClick={() => {
            if (suppressNextClickRef.current) {
              suppressNextClickRef.current = false;
              return;
            }
            handleMascotClick();
          }}
          onPointerDown={(e) => {
            if (e.button === 0) {
              dragOriginRef.current = { x: e.clientX, y: e.clientY };
              suppressNextClickRef.current = false;
              setIsDragging(true);
            }
          }}
          onPointerEnter={(e) => {
            hoveredRef.current = true;
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            hoverSideRef.current =
              nx < -0.05 ? 'left' : nx > 0.05 ? 'right' : 'center';
          }}
          onPointerMove={(e) => {
            if (dragOriginRef.current) {
              const moved = Math.hypot(
                e.clientX - dragOriginRef.current.x,
                e.clientY - dragOriginRef.current.y,
              );
              if (moved > 4) {
                suppressNextClickRef.current = true;
              }
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            hoverSideRef.current =
              nx < -0.05 ? 'left' : nx > 0.05 ? 'right' : 'center';
          }}
          onPointerUp={() => {
            dragOriginRef.current = null;
            setIsDragging(false);
            window.requestAnimationFrame(() => {
              suppressNextClickRef.current = false;
            });
          }}
          onPointerCancel={() => {
            dragOriginRef.current = null;
            setIsDragging(false);
            suppressNextClickRef.current = false;
          }}
          onPointerLeave={() => {
            hoveredRef.current = false;
            hoverSideRef.current = 'center';
            if (!dragOriginRef.current) {
              setIsDragging(false);
            }
          }}
          aria-label="金小本 AI 助手（左键拖拽可旋转角度，点击互动或展开快捷菜单）"
          className={`pointer-events-auto relative w-full h-full rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#33D2CF]/70 ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div ref={canvasMountRef} className="w-full h-full pointer-events-none" />

          {contextLost && (
            <div className="absolute inset-3 rounded-full bg-gradient-to-br from-[#5E60D6]/80 to-[#4AA3A6]/80 border border-white/25 flex items-center justify-center text-xs font-bold text-white shadow-lg">
              金小本
            </div>
          )}
        </button>
      </div>
    </div>
  );
}
