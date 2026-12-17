# 模组一：3D 医药知识图谱星图（Pharma Galaxy & AIMed Astrolabe Skill）

> 对应项目 3D 入口：`src/components/PharmaGalaxy3D.tsx`、`src/components/LuoshuAstrolabe3D.tsx`
> 核心特征：中心立体晶格字母（`A → I → M → e → d`）+ 多圈刻度星盘底座 + 14 大医药核心节点双倾角星轨簇与渐变流光贝塞尔连线

---

## 1. 模组定位与视觉参数

### 1.1 模组定位
用于官网首屏（Hero Slide 1）及知识图谱全景展示的 **3D 医药本体星盘引擎**。组件对外统一暴露 `PharmaGalaxy3D`：
- 当传入 `storyboard` 配置时，自动路由至 `LuoshuAstrolabe3D`（呈现**中心 3D 晶格字母 + 精密星盘底座 + 14 个核心节点环绕星轨**）；
- 当省略 `storyboard`（或传入 `storyboard={null}`）时，渲染 `PharmaGalaxyLegacy3D`（呈现完整的 `ONTOLOGY_MODEL` 102 类医药本体全景星系）。

### 1.2 核心结构拆解（`LuoshuAstrolabe3D`）
1. **中心 3D 晶格字母（`centerLetterGroup`）**
   - 位置与倾角：`position: (0, -6.5, 2)`，`rotation.x: -Math.PI / 2 + (14 * Math.PI) / 180`（水平略微前倾，稳卧于星盘中央）。
   - 拓扑构造：`createTrussTopology(letter)` 程序化生成 `A`、`I`、`M`、`E`、`D` 五个大写立体桁架字母（厚度 `depth = 9.0`），由顶点球（`MeshPhysicalMaterial`，`baseScale: 1.52`，`clearcoat: 0.8`）与三角斜撑圆柱（`MeshStandardMaterial`，截面半径 `0.48`）组成。
   - 独立旋转控制：放置于 `astrolabeRoot` 下而非 `orbitSpinGroup`，自动旋转时字母保持正面朝向观察者，仅外围星环与节点簇绕其公转；用户左键拖拽 `OrbitControls` 时可多角度检视。
   - 擦除切换状态机：`A → I → M → E → D` 单字母左向右依次擦除显现（`LETTER_WIPE_IN_MS = 900`，`LETTER_HOLD_MS = 2600`，`LETTER_WIPE_OUT_MS = 560`，`LETTER_GAP_MS = 90`）。
2. **精密刻度星盘底座与同心星环（`starTrayGroup` / `starCompassGroup` / `outerRingsGroup`）**
   - 内盘双环托盘（`y = -10`）：外环 `TorusGeometry(55, 0.78, 14, 120)`，内环 `TorusGeometry(39, 0.58, 12, 96)`。
   - 8 向星芒罗盘与 48 刻度线（`y = -9.75`，随 `orbitSpinGroup` 缓慢自转）。
   - 外围 4 层同心水平星环（`y = -4`，半径 `98` / `128 (虚线)` / `154` / `172`），以 `-0.015 rad/s` 反向慢速旋转。
3. **14 个核心节点星团（`CLUSTER_SPECS`）**
   - 14 个核心实体按极坐标分布于半径 `126 ~ 162` 的三维空间，每个节点包含：
     - **Fresnel 条纹发光主球**（自定义 `ShaderMaterial`，`VS`/`FS` 含法线菲涅尔边缘高光 + 表面流光条纹 `band`）；
     - **径向 Additive 柔光晕**（`TX.glow` Sprite）；
     - **双倾角轨道环**（`ringRadii = [sunSize * 2.15, sunSize * 3.15]`）与 `2 ~ 5` 颗绕行小卫星球；
     - **透明碰撞球体**（`hitMesh`，半径 `Math.max(sunSize * 2.6, 12)`），保障鼠标悬停与点击拾取精准度。
   - 14 个默认核心节点 ID 与标签：`Target`（靶点）、`Drug`（药物）、`Literature`（文献）、`Pipeline`（研发管线）、`ClinicalTrial`（临床试验）、`Indication`（适应症）、`Approval`（上市批准）、`Reimbursement`（医保与价格）、`Hospital`（医院）、`Doctor`（医生）、`MedicalDevice`（医疗器械）、`DeviceRegistration`（器械注册证）、`Patent`（专利）、`Company`（企业）。
4. **3D 渐变贝塞尔弧线与流光粒子（`LineSegments2` + `Points`）**
   - 含 `25` 条 `PRIMARY_CHORDS` + `10` 条 `EXTRA_CHORDS`（`scope="all"` 时显示）+ `14` 条向心汇聚至星盘内环的弧线（`ARC_SEGS = 22`）；
   - 每条弧线由 `2` 颗 `AdditiveBlending` 亮斑粒子沿 `QuadraticBezierCurve3` 循环穿梭流动（受 `flow` 属性控制）。

### 1.3 双色渐变配色值与场景底色
- **画布背景与雾效底色**：`#0B192C`（深邃宇宙蓝黑，`uBg = 0x0b192c`）
- **AIMed 医学薄荷青渐变（Mint-Cyan）**：
  - 主色与高亮：`#0B9E9B`（深青底核）、`#2DD4BF` / `#33D2CF`（标准医学青）、`#38DFDC` / `#5EEAD4`（亮青）、`#4BF0EB` / `#56FFF7`（晶格与外环霓虹青）
  - 辅助天青：`#5CCDF6`（文献节点）
- **洞察靛紫渐变（Indigo-Violet）**：
  - 主色与高亮：`#5B57D9` / `#6D68F5`（深靛紫）、`#7C79F2` / `#818CF8` / `#8F91F8`（科技紫）、`#9698FA` / `#9D9FF9` / `#A8A9FA` / `#B5B8FA` / `#C4C5FF`（晶格高光与浅紫光晕）
- **星盘环与星尘点缀**：`#3CC7C6`、`#52DFDD`（虚线环）、`#38A8BA`、`#6E8EE6`、`#1E3A6E`（托盘底晕）

### 1.4 光效、动画特征与交互方式
- **灯光系统**：`AmbientLight(0xdff7f7, 0.42)` + `HemisphereLight(0x33d2cf, 0x0b192c, 0.35)` + `DirectionalLight(0xa8a9fa, 0.72)` 主光 + `DirectionalLight(0x33d2cf, 0.38)` 补光。
- **后处理管线**：`EffectComposer` → `RenderPass` → `UnrealBloomPass(resolution, strength=0.2, radius=0.38, threshold=0.88)` → `OutputPass`（检测为软件 WebGL 如 SwiftShader 时自动降级直出 `renderer.render`，保证兼容性）。
- **相机与视口偏移**：透视相机 `FOV = 40`，默认仰角 `45°`、方位角 `-12°`；通过 `cam.setViewOffset` 支持 `viewOffsetX`（如 `-0.18` 将星盘居中偏右放置，给左侧文案留白）。
- **交互方式**：
  - `OrbitControls` 左键阻尼旋转（`enablePan = false`，默认 `enableZoom = false` 避免劫持网页滚轮；拖拽松手 `1500ms` 后自动平滑恢复公转）；
  - `Raycaster` + 屏幕空间邻近兜底拾取，支持节点 `hover` 高亮连线 + 悬浮提示卡（`GalaxyTooltipCard`）+ 点击 `onPick`；
  - DOM 悬浮文字层（`.s3-labs` / `.s3-lab`）按深度渐隐（`relDepth`），点击标签同样触发 `onPick`；
  - 外部控制信号：`resetSignal`（复位视角与阶段）、`amToggleSignal`（手动切换 `A → I → M → E → D` 字母）、`flow`（流光粒子开关）、`autoRotate`（自动旋转开关）、`zoomEnabled`（滚轮缩放开关）。

---

## 2. 精确依赖清单

### 2.1 npm 包与 `package.json` 准确版本
```json
{
  "dependencies": {
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "three": "^0.187.0"
  },
  "devDependencies": {
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@types/three": "^0.187.0",
    "typescript": "^7.0.2"
  }
}
```
> 若复用悬浮提示卡内的辅助图标或按钮，项目同时安装了 `"lucide-react": "^0.546.0"` 与 `"tailwindcss": "^4.3.3"`（`@tailwindcss/vite": "^4.3.3"`）。

### 2.2 Three.js 扩展模块路径（ESM）
```ts
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
```

---

## 3. 必带文件与样式清单

### 3.1 必带源码与数据文件路径
1. `src/components/PharmaGalaxy3D.tsx`（3D 星图总控入口、类型定义 `PharmaGalaxy3DProps` / `GalaxyStoryboardState` / `GalaxyTooltip`、全量 102 节点模式）
2. `src/components/LuoshuAstrolabe3D.tsx`（模组一核心实现：中心 `AIMed` 晶格字母 + 星盘底座 + 14 核心节点与弧线 + 3 屏切换调度）
3. `src/components/HeroSubScenes3D.ts`（被 `LuoshuAstrolabe3D.tsx` 静态导入的子场景模块，打包时需一并携带）
4. `src/components/GalaxyTooltipCard.tsx`（可选：节点悬浮提示卡片 UI）
5. `src/data/ontologyData.ts`（提供 `ONTOLOGY_MODEL`、`OntologyModel`、`fmt`、`lg` 等 102 类医药本体结构与邻接关系，用于 `onHoverTip` / `onPick` 详情查询）
6. `src/index.css`（包含 `.s3-labs` 悬浮标签样式及基础排版类 `.font-mono-num`）

### 3.2 `src/index.css` 依赖样式段（完整保留）
```css
@layer base {
  html {
    scroll-behavior: smooth;
    font-family: "DM Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    background-color: #0B192C;
    color: #E6F1F5;
  }

  .font-mono-num {
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }
}

/* 3D Galaxy Stage DOM Labels (ported 1:1 from Stage3D.vue) */
.s3-labs {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.s3-lab,
.s3-dom {
  position: absolute;
  left: 0;
  top: 0;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.28s ease;
  will-change: transform, opacity;
}

.s3-lab {
  font-size: 14.5px;
  line-height: 19px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #eef6ff;
  text-shadow:
    0 0 5px rgba(11, 25, 44, 0.98),
    0 0 11px rgba(11, 25, 44, 0.94),
    0 1px 4px rgba(2, 8, 20, 1);
}

.s3-lab.plan {
  color: #8ea5c2;
}

.s3-lab.on {
  opacity: 0.95;
  pointer-events: auto;
  cursor: pointer;
}

.s3-lab.on:hover {
  color: #ffffff;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.s3-lab.hot {
  color: #ffffff;
  font-weight: 800;
  font-size: 16px;
  line-height: 21px;
  opacity: 1;
  text-shadow:
    0 0 8px rgba(51, 210, 207, 0.45),
    0 0 12px rgba(11, 25, 44, 0.98);
}

.s3-dom {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: none;
  padding: 2px 5px;
  margin: 0;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  letter-spacing: 0.18em;
  color: #eef5fb;
  cursor: pointer;
  text-shadow:
    0 0 5px #0b192c,
    0 0 12px #0b192c;
}

.s3-dom i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
  box-shadow: 0 0 8px currentColor;
}

.s3-dom.on {
  opacity: 1;
  pointer-events: auto;
}

.s3-dom.on.dimmed {
  opacity: 0.28;
}

.s3-dom:hover {
  color: #ffffff;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.s3-labs-compact .s3-dom {
  font-size: 10.5px;
  line-height: 14px;
  letter-spacing: 0.1em;
  padding: 1px 4px;
  gap: 5px;
}

.s3-labs-compact .s3-dom i {
  width: 5.5px;
  height: 5.5px;
}

.s3-labs-compact .s3-lab {
  font-size: 11.5px;
  line-height: 15px;
  letter-spacing: 0.01em;
}

.s3-labs-compact .s3-lab.hot {
  font-size: 13px;
  line-height: 17px;
}

.s3-labs-modal .s3-dom {
  font-size: 10.5px;
  line-height: 14px;
  letter-spacing: 0.08em;
  padding: 1px 4px;
  gap: 5px;
}

.s3-labs-modal .s3-dom i {
  width: 5.5px;
  height: 5.5px;
}

.s3-labs-modal .s3-lab {
  font-size: 11.5px;
  line-height: 15px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.s3-labs-modal .s3-lab.hot {
  font-size: 13px;
  line-height: 17px;
  font-weight: 700;
}
```

---

### 3.3 完整源码内嵌（单文件自包含 · 零省略）

#### 3.3.1 `src/components/PharmaGalaxy3D.tsx`（完整源码）

```tsx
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
```

#### 3.3.2 `src/components/LuoshuAstrolabe3D.tsx`（完整源码）

```tsx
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

        const minX =
          W >= 1024 && sb?.interactiveHero && (sb.viewOffsetX ?? 0) < -0.05 ? W * 0.45 : 14;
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
```

#### 3.3.3 `src/components/HeroSubScenes3D.ts`（完整源码）

```ts
import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

export interface SubClusterSpec {
  id: string;
  label: string;
  pos: [number, number, number];
  sunSize: number;
  color: string;
  satCount: number;
  ringTiltX: number;
  ringTiltZ: number;
  ringRadiiMul?: [number, number];
  glowOpacity?: number;
  hitRadius?: number;
  isPrimary?: boolean;
}

export interface SubClusterRuntime {
  spec: SubClusterSpec;
  grp: THREE.Group;
  orbitFrame: THREE.Group;
  sunMesh: THREE.Mesh;
  sunMat: THREE.ShaderMaterial;
  sats: Array<{
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    radius: number;
    angle0: number;
    speed: number;
  }>;
  ringMats: THREE.LineBasicMaterial[];
  glow: THREE.Sprite;
  color: THREE.Color;
  worldPos: THREE.Vector3;
  localPos: THREE.Vector3;
  sweep: number;
  sx: number;
  sy: number;
  rpx: number;
  vis: boolean;
  dist: number;
  relDepth: number;
  dim: number;
  labEl: HTMLDivElement;
  labW: number;
  labH: number;
  labOn: boolean;
  labHot: boolean;
}

export interface SubSceneBuildContext {
  scene: THREE.Scene;
  labLayer: HTMLDivElement;
  unitSphereGeo: THREE.SphereGeometry;
  unitCylGeo: THREE.CylinderGeometry;
  makeShaderMat: (color: THREE.Color, seed: number, isSun: boolean) => THREE.ShaderMaterial;
  makeSprite: (map: THREE.Texture, color: THREE.Color, opacity: number, additive?: boolean) => THREE.Sprite;
  tx: { glow: THREE.Texture; soft: THREE.Texture; ring: THREE.Texture };
  width: number;
  height: number;
  rnd: () => number;
  reduce: boolean;
  onPickLabel: (id: string, anchor: { x: number; y: number }) => void;
}

export interface SubSceneController {
  root: THREE.Group;
  spinGroup: THREE.Group;
  clusters: SubClusterRuntime[];
  clusterById: Record<string, SubClusterRuntime>;
  pickMeshes: THREE.Mesh[];
  setResolution: (w: number, h: number) => void;
  measureLabels: () => void;
  resetOrientation: () => void;
  update: (params: {
    dt: number;
    ts: number;
    autoRotateRamp: number;
    curFlow: boolean;
    wipeStart: number;
    wipeEnd: number;
    ga: number;
    selId: string | null;
    hoverId: string | null;
    showLabels: boolean;
    interactiveHero: boolean;
    width: number;
    height: number;
    cam: THREE.PerspectiveCamera;
    camDir: THREE.Vector3;
    centerWorld: THREE.Vector3;
    projectWorld: (
      wp: THREE.Vector3,
      out: { sx: number; sy: number; vis: boolean; dist: number; relDepth: number },
    ) => void;
  }) => void;
}

const wipeVisibilityAt = (sweep: number, wipeStart: number, wipeEnd: number): number => {
  const band = 0.22;
  const enter = Math.max(0, Math.min(1, (wipeEnd - sweep) / band));
  const exit = wipeStart <= 0 ? 1 : Math.max(0, Math.min(1, (sweep - wipeStart + band) / band));
  return enter * exit;
};

const sweepFromX = (x: number): number => Math.max(0, Math.min(1, (x + 185) / 370));

interface CurvedArc {
  aPos: THREE.Vector3;
  bPos: THREE.Vector3;
  aId: string;
  bId: string;
  ca: THREE.Color;
  cb: THREE.Color;
  pts: THREE.Vector3[];
  sweep: number;
  seed: number;
  baseWeight: number;
}

interface WipeableMeshItem {
  mesh: THREE.Object3D;
  mat: THREE.Material & { opacity: number };
  baseOpacity: number;
  sweep: number;
  baseScale: THREE.Vector3;
}

interface StageBuildOptions {
  showGuideRings?: boolean;
  labelPlacement?: 'radial' | 'below';
  labelBelowPx?: number;
  labelRadiusWorld?: number;
  spinMode?: 'continuous' | 'sway';
  swayMaxRad?: number;
  rootTiltX?: number;
  rootScale?: number;
  initialSpinY?: number;
  extraLineMats?: LineMaterial[];
}

function buildStageCommon(
  ctx: SubSceneBuildContext,
  specs: SubClusterSpec[],
  chordPairs: Array<[string, string, number]>,
  extraArcs: Array<{
    p0: [number, number, number];
    p2: [number, number, number];
    ctrlOffset: [number, number, number];
    ca: string;
    cb: string;
    aId?: string;
    bId?: string;
    weight?: number;
  }>,
  buildSculptures: (
    spinGroup: THREE.Group,
    wipeables: WipeableMeshItem[],
    onFrame: (dt: number, ts: number, autoRotateRamp: number) => void,
  ) => void,
  options: StageBuildOptions = {},
): SubSceneController {
  const {
    showGuideRings = true,
    labelPlacement = 'radial',
    labelBelowPx = 68,
    labelRadiusWorld = 36,
    spinMode = 'continuous',
    swayMaxRad = 0.22,
    rootTiltX = 0,
    rootScale = 1,
    initialSpinY = 0,
    extraLineMats = [],
  } = options;
  const {
    scene,
    labLayer,
    unitSphereGeo,
    makeShaderMat,
    makeSprite,
    tx,
    width,
    height,
    rnd,
    reduce,
    onPickLabel,
  } = ctx;

  const root = new THREE.Group();
  root.visible = false;
  root.rotation.x = rootTiltX;
  root.scale.setScalar(rootScale);
  scene.add(root);

  const spinGroup = new THREE.Group();
  spinGroup.rotation.y = initialSpinY;
  root.add(spinGroup);

  const pickMeshes: THREE.Mesh[] = [];
  const wipeables: WipeableMeshItem[] = [];
  const sculptureAnimators: Array<(dt: number, ts: number, autoRotateRamp: number) => void> = [];

  // Subtle ambient orbital guide rings (optional per stage)
  const guideMats: Array<{ mat: THREE.LineBasicMaterial; base: number; sweep: number }> = [];
  if (showGuideRings) {
    [92, 138, 168].forEach((radius, idx) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, (idx - 1) * 8, Math.sin(a) * radius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const baseOp = idx === 1 ? 0.28 : 0.18;
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(idx === 2 ? '#8F91F8' : '#33D2CF'),
        transparent: true,
        opacity: baseOp,
        depthWrite: false,
      });
      const loop = new THREE.LineLoop(geo, mat);
      loop.rotation.x = idx === 0 ? 0.08 : idx === 2 ? -0.1 : 0;
      spinGroup.add(loop);
      guideMats.push({ mat, base: baseOp, sweep: 0.5 });
    });
  }

  // Build planetary clusters (exact Hospital / Indication multi-sphere orbital style)
  const clusters: SubClusterRuntime[] = specs.map((spec) => {
    const localPos = new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]);
    const grp = new THREE.Group();
    grp.position.copy(localPos);
    spinGroup.add(grp);

    const seed = rnd();
    const color = new THREE.Color(spec.color);

    const sunMat = makeShaderMat(color, seed, true);
    const sunMesh = new THREE.Mesh(unitSphereGeo, sunMat);
    sunMesh.scale.setScalar(spec.sunSize);
    sunMesh.userData.nodeId = spec.id;
    grp.add(sunMesh);
    pickMeshes.push(sunMesh);

    const baseGlowOp = spec.glowOpacity ?? (spec.isPrimary ? 0.34 : 0.24);
    const glow = makeSprite(tx.glow, color, baseGlowOp);
    const glowScale = spec.sunSize * (spec.isPrimary ? 5.8 : 5.1);
    glow.scale.set(glowScale, glowScale, 1);
    grp.add(glow);

    const orbitFrame = new THREE.Group();
    orbitFrame.rotation.set(spec.ringTiltX, rnd() * Math.PI, spec.ringTiltZ);
    grp.add(orbitFrame);

    const ringMats: THREE.LineBasicMaterial[] = [];
    const mul = spec.ringRadiiMul ?? [2.15, 3.15];
    const ringRadii = [spec.sunSize * mul[0], spec.sunSize * mul[1]];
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
        opacity: ri === 0 ? 0.42 : 0.24,
      });
      ringMats.push(rMat);
      orbitFrame.add(new THREE.LineLoop(rGeo, rMat));
    });

    const sats: SubClusterRuntime['sats'] = [];
    for (let i = 0; i < spec.satCount; i++) {
      const satCol = color
        .clone()
        .lerp(new THREE.Color(i % 2 === 0 ? '#5EEAD4' : '#A8A9FA'), 0.22 + rnd() * 0.22);
      const satMat = makeShaderMat(satCol, rnd(), false);
      const satMesh = new THREE.Mesh(unitSphereGeo, satMat);
      const satSize = Math.min(4.8, spec.sunSize * (0.34 + rnd() * 0.24));
      satMesh.scale.setScalar(satSize);
      satMesh.userData.nodeId = spec.id;
      const rOrbit = ringRadii[i % 2] * (0.9 + rnd() * 0.16);
      const a0 = (i / spec.satCount) * Math.PI * 2 + rnd() * 0.6;
      satMesh.position.set(Math.cos(a0) * rOrbit, (rnd() - 0.5) * 2.2, Math.sin(a0) * rOrbit);
      orbitFrame.add(satMesh);
      pickMeshes.push(satMesh);
      sats.push({
        mesh: satMesh,
        mat: satMat,
        radius: rOrbit,
        angle0: a0,
        speed: (i % 2 === 0 ? 0.18 : -0.12) * (0.8 + rnd() * 0.4),
      });
    }

    // Invisible collider for effortless clicking/hovering
    const hitMesh = new THREE.Mesh(
      unitSphereGeo,
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        colorWrite: false,
      }),
    );
    hitMesh.scale.setScalar(spec.hitRadius ?? Math.max(spec.sunSize * 2.8, 14));
    hitMesh.userData.nodeId = spec.id;
    grp.add(hitMesh);
    pickMeshes.push(hitMesh);

    const labEl = document.createElement('div');
    labEl.className = 's3-lab';
    labEl.textContent = spec.label;
    labEl.title = `查看「${spec.label}」本体详情`;
    labEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = labEl.getBoundingClientRect();
      onPickLabel(spec.id, {
        x: rect.left + rect.width / 2,
        y: rect.bottom,
      });
    });
    labLayer.appendChild(labEl);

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
      sweep: sweepFromX(localPos.x),
      sx: 0,
      sy: 0,
      rpx: 0,
      vis: false,
      dist: 0,
      relDepth: 0,
      dim: 1,
      labEl,
      labW: 0,
      labH: 0,
      labOn: false,
      labHot: false,
    };
  });

  const clusterById: Record<string, SubClusterRuntime> = {};
  clusters.forEach((c) => {
    if (!clusterById[c.spec.id]) clusterById[c.spec.id] = c;
  });

  // Build bespoke domain 3D sculptures
  buildSculptures(spinGroup, wipeables, (dt, ts, autoRotateRamp) => {
    sculptureAnimators.forEach((fn) => fn(dt, ts, autoRotateRamp));
  });

  // Curved Bezier Arcs + Flowing Sparks
  const ARC_SEGS = 24;
  const curvedArcs: CurvedArc[] = [];

  chordPairs.forEach(([idA, idB, weight], idx) => {
    const a = clusters.find((c) => c.spec.id === idA || c.spec.label === idA);
    const b = clusters.find((c) => c.spec.id === idB || c.spec.label === idB);
    if (!a || !b) return;
    const mid = new THREE.Vector3().addVectors(a.localPos, b.localPos).multiplyScalar(0.5);
    const len = a.localPos.distanceTo(b.localPos);
    const tang = new THREE.Vector3(-(b.localPos.z - a.localPos.z), 0, b.localPos.x - a.localPos.x);
    if (tang.lengthSq() > 0.001) tang.normalize();
    const ctrl = mid
      .clone()
      .addScaledVector(tang, (idx % 2 === 0 ? 1 : -1) * Math.min(22, len * 0.12))
      .add(new THREE.Vector3(0, 12 + Math.min(24, len * 0.14), 0));
    const curve = new THREE.QuadraticBezierCurve3(a.localPos.clone(), ctrl, b.localPos.clone());
    curvedArcs.push({
      aPos: a.localPos,
      bPos: b.localPos,
      aId: a.spec.id,
      bId: b.spec.id,
      ca: a.color,
      cb: b.color,
      pts: curve.getPoints(ARC_SEGS),
      sweep: sweepFromX(mid.x),
      seed: rnd(),
      baseWeight: weight,
    });
  });

  extraArcs.forEach((ea) => {
    const p0 = new THREE.Vector3(...ea.p0);
    const p2 = new THREE.Vector3(...ea.p2);
    const ctrl = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5).add(new THREE.Vector3(...ea.ctrlOffset));
    const curve = new THREE.QuadraticBezierCurve3(p0, ctrl, p2);
    const midX = (p0.x + p2.x) * 0.5;
    curvedArcs.push({
      aPos: p0,
      bPos: p2,
      aId: ea.aId ?? '',
      bId: ea.bId ?? '',
      ca: new THREE.Color(ea.ca),
      cb: new THREE.Color(ea.cb),
      pts: curve.getPoints(ARC_SEGS),
      sweep: sweepFromX(midX),
      seed: rnd(),
      baseWeight: ea.weight ?? 0.56,
    });
  });

  const totalSegs = curvedArcs.length * ARC_SEGS;
  const posArr = new Float32Array(totalSegs * 6);
  const colArr = new Float32Array(totalSegs * 6);
  curvedArcs.forEach((arc, ai) => {
    for (let s = 0; s < ARC_SEGS; s++) {
      const idx = (ai * ARC_SEGS + s) * 6;
      posArr[idx] = arc.pts[s].x;
      posArr[idx + 1] = arc.pts[s].y;
      posArr[idx + 2] = arc.pts[s].z;
      posArr[idx + 3] = arc.pts[s + 1].x;
      posArr[idx + 4] = arc.pts[s + 1].y;
      posArr[idx + 5] = arc.pts[s + 1].z;
    }
  });

  const linksGeo = new LineSegmentsGeometry();
  linksGeo.setPositions(posArr);
  linksGeo.setColors(colArr);
  const linksColBuf = (linksGeo.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data;
  const liveColArr = linksColBuf.array as Float32Array;

  const linksMat = new LineMaterial({
    linewidth: 1.9,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    resolution: new THREE.Vector2(width, height),
  });
  const linksMesh = new LineSegments2(linksGeo, linksMat);
  linksMesh.frustumCulled = false;
  spinGroup.add(linksMesh);

  // Flowing Sparks
  const sparksPerArc = 2;
  const sparkTotal = curvedArcs.length * sparksPerArc;
  const sparksGeo = new THREE.BufferGeometry();
  sparksGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparkTotal * 3), 3));
  sparksGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sparkTotal * 3), 3));
  const sparksMat = new THREE.PointsMaterial({
    map: tx.glow,
    size: 16,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.Points(sparksGeo, sparksMat);
  sparks.frustumCulled = false;
  spinGroup.add(sparks);

  const selRing = makeSprite(tx.ring, new THREE.Color('#ffffff'), 0.85, false);
  selRing.visible = false;
  selRing.material.depthTest = false;
  spinGroup.add(selRing);

  let swayPhase = 0;
  const tmp = new THREE.Vector3();
  const measureLabels = () => {
    clusters.forEach((c) => {
      c.labW = c.labEl.offsetWidth;
      c.labH = c.labEl.offsetHeight;
    });
  };
  requestAnimationFrame(measureLabels);

  return {
    root,
    spinGroup,
    clusters,
    clusterById,
    pickMeshes,
    setResolution: (w, h) => {
      linksMat.resolution.set(w, h);
      extraLineMats.forEach((m) => m.resolution.set(w, h));
    },
    measureLabels,
    resetOrientation: () => {
      spinGroup.rotation.y = initialSpinY;
      swayPhase = 0;
    },
    update: ({
      dt,
      ts,
      autoRotateRamp,
      curFlow,
      wipeStart,
      wipeEnd,
      ga,
      selId,
      hoverId,
      showLabels,
      interactiveHero,
      width: W,
      height: H,
      cam,
      camDir,
      centerWorld,
      projectWorld,
    }) => {
      const stageVisible = wipeEnd > 0.01 && wipeStart < 1.24 && ga > 0.01;
      root.visible = stageVisible;

      if (!stageVisible) {
        clusters.forEach((c) => {
          c.labEl.style.opacity = '0';
          if (c.labOn) {
            c.labOn = false;
            c.labEl.classList.remove('on');
          }
        });
        return;
      }

      if (!reduce) {
        if (autoRotateRamp > 0.005) {
          if (spinMode === 'sway') {
            swayPhase += dt * 0.42 * autoRotateRamp;
            spinGroup.rotation.y = Math.sin(swayPhase) * swayMaxRad;
          } else {
            spinGroup.rotation.y += dt * 0.085 * autoRotateRamp;
          }
        }
        clusters.forEach((c) => {
          c.sats.forEach((sat) => {
            const a = sat.angle0 + ts * 0.00085 * sat.speed;
            sat.mesh.position.x = Math.cos(a) * sat.radius;
            sat.mesh.position.z = Math.sin(a) * sat.radius;
          });
        });
        sculptureAnimators.forEach((fn) => fn(dt, ts, autoRotateRamp));
      }

      // Guide rings fade with overall wipe
      const stageSweepAvg = wipeVisibilityAt(0.5, wipeStart, wipeEnd);
      guideMats.forEach((gm) => {
        gm.mat.opacity = gm.base * stageSweepAvg * ga;
      });

      // Bespoke 3D sculptures wipe-in / wipe-out per X-sweep
      wipeables.forEach((w) => {
        const v = wipeVisibilityAt(w.sweep, wipeStart, wipeEnd);
        w.mesh.visible = v > 0.02;
        if (w.mesh.visible) {
          w.mat.opacity = w.baseOpacity * v * ga;
          const sc = 0.2 + 0.8 * v;
          w.mesh.scale.set(w.baseScale.x * sc, w.baseScale.y * sc, w.baseScale.z * sc);
        }
      });

      const act = selId || hoverId;
      const lerpA = 1 - Math.exp(-dt * 6);

      // Update Clusters
      clusters.forEach((c) => {
        const wv = wipeVisibilityAt(c.sweep, wipeStart, wipeEnd);
        const targetDim = act ? (c.spec.id === act ? 1 : 0.36) : 1;
        c.dim += (targetDim - c.dim) * lerpA;
        const isHot = c.spec.id === selId || c.spec.id === hoverId ? 1 : 0;
        const alpha = wv * ga;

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
          rm.opacity = (ri === 0 ? 0.42 : 0.24) * c.dim * alpha;
        });
        const baseGlow = c.spec.glowOpacity ?? (c.spec.isPrimary ? 0.34 : 0.24);
        c.glow.material.opacity = baseGlow * c.dim * (1 + isHot * 0.85) * alpha;
        const gs = c.spec.sunSize * (c.spec.isPrimary ? 5.8 : 5.1) * (1 + isHot * 0.3);
        c.glow.scale.set(gs, gs, 1);
      });

      // Update Bezier Arcs with L-to-R wipe
      curvedArcs.forEach((arc, ai) => {
        const wv = wipeVisibilityAt(arc.sweep, wipeStart, wipeEnd);
        const hot = act && (arc.aId === act || arc.bId === act);
        const k = (act ? (hot ? 0.98 : 0.14) : arc.baseWeight) * wv * ga;
        for (let s = 0; s < ARC_SEGS; s++) {
          const t0 = s / ARC_SEGS;
          const t1 = (s + 1) / ARC_SEGS;
          const baseIdx = (ai * ARC_SEGS + s) * 6;
          liveColArr[baseIdx] = (arc.ca.r + (arc.cb.r - arc.ca.r) * t0) * k;
          liveColArr[baseIdx + 1] = (arc.ca.g + (arc.cb.g - arc.ca.g) * t0) * k;
          liveColArr[baseIdx + 2] = (arc.ca.b + (arc.cb.b - arc.ca.b) * t0) * k;
          liveColArr[baseIdx + 3] = (arc.ca.r + (arc.cb.r - arc.ca.r) * t1) * k;
          liveColArr[baseIdx + 4] = (arc.ca.g + (arc.cb.g - arc.ca.g) * t1) * k;
          liveColArr[baseIdx + 5] = (arc.ca.b + (arc.cb.b - arc.ca.b) * t1) * k;
        }
      });
      linksColBuf.needsUpdate = true;

      // Update Flowing Sparks
      const spPos = sparksGeo.attributes.position.array as Float32Array;
      const spCol = sparksGeo.attributes.color.array as Float32Array;
      let spIdx = 0;
      if (curFlow && !reduce) {
        curvedArcs.forEach((arc) => {
          const wv = wipeVisibilityAt(arc.sweep, wipeStart, wipeEnd);
          if (wv < 0.08) return;
          const hot = act && (arc.aId === act || arc.bId === act);
          if (act && !hot) return;
          const baseFade = (hot ? 1.15 : 0.85) * wv * ga;
          for (let j = 0; j < sparksPerArc; j++) {
            const speed = hot ? 0.00032 : 0.0002;
            const t = (ts * speed + arc.seed + j * 0.5) % 1;
            const segF = t * ARC_SEGS;
            const si = Math.min(ARC_SEGS - 1, Math.floor(segF));
            const frac = segF - si;
            tmp.lerpVectors(arc.pts[si], arc.pts[si + 1], frac);
            const fade = Math.sin(Math.PI * t) * baseFade;
            const cr = arc.ca.r + (arc.cb.r - arc.ca.r) * t;
            const cg = arc.ca.g + (arc.cb.g - arc.ca.g) * t;
            const cb = arc.ca.b + (arc.cb.b - arc.ca.b) * t;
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
      sparksMat.opacity = ga;

      if (selId && clusterById[selId]) {
        const c = clusterById[selId];
        selRing.visible = true;
        selRing.position.copy(c.localPos);
        const pulse = c.spec.sunSize * (3.9 + 0.25 * Math.sin(ts * 0.0045));
        selRing.scale.set(pulse, pulse, 1);
        selRing.material.opacity = 0.85 * ga;
      } else {
        selRing.visible = false;
      }

      // Layout Labels with Hospital/Indication-style enlarged bold .s3-lab + L-to-R wipe
      centerWorld.set(0, 6, 0).applyMatrix4(root.matrixWorld);
      const centerProj = { sx: 0, sy: 0, vis: false, dist: 0, relDepth: 0 };
      projectWorld(centerWorld, centerProj);

      cam.getWorldDirection(camDir);
      const kProj = H / 2 / Math.tan((cam.fov * Math.PI) / 360);

      clusters.forEach((c) => {
        c.grp.getWorldPosition(c.worldPos);
        projectWorld(c.worldPos, c);
        c.rpx = (c.spec.sunSize * kProj) / Math.max(1, c.dist);
        const wv = wipeVisibilityAt(c.sweep, wipeStart, wipeEnd);

        if (!showLabels || !c.vis || wv < 0.05 || ga < 0.05) {
          c.labEl.style.opacity = '0';
          if (c.labOn) {
            c.labOn = false;
            c.labEl.classList.remove('on');
          }
          return;
        }

        const isHot = c.spec.id === selId || c.spec.id === hoverId;
        if (isHot !== c.labHot) {
          c.labHot = isHot;
          c.labEl.classList.toggle('hot', isHot);
          c.labW = c.labEl.offsetWidth || 72;
          c.labH = c.labEl.offsetHeight || 20;
        }
        const lw = c.labW || c.labEl.offsetWidth || 72;
        const lh = c.labH || c.labEl.offsetHeight || 20;

        const depthNorm = Math.max(0, Math.min(1, c.relDepth / 155));
        const backFade = isHot ? 1 : 1 - depthNorm * 0.68;
        const labelAlpha = Math.max(0, Math.min(1, wv * ga * backFade * (act && !isHot ? 0.52 : 1)));

        let px: number;
        let py: number;
        if (labelPlacement === 'below') {
          const belowOffset = Math.max(labelBelowPx, (labelRadiusWorld * kProj) / Math.max(1, c.dist));
          px = c.sx - lw * 0.5;
          py = c.sy + belowOffset;
        } else {
          const dx = c.sx - centerProj.sx;
          const dy = c.sy - centerProj.sy;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const gap = Math.max(12, c.rpx + 10);
          px = c.sx + ux * (gap + lw * 0.45) - lw * 0.5;
          py = c.sy + uy * (gap + lh * 0.45) - lh * 0.5;
        }
        const minX = W >= 1024 && interactiveHero ? W * 0.45 : 10;
        px = Math.max(minX, Math.min(W - lw - 14, px));
        py = Math.max(76, Math.min(H - lh - 18, py));

        c.labEl.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
        c.labEl.style.opacity = labelAlpha.toFixed(3);
        const interactive = labelAlpha > 0.32;
        if (interactive !== c.labOn) {
          c.labOn = interactive;
          c.labEl.classList.toggle('on', interactive);
        }
      });
    },
  };
}

// =========================================================================
// STAGE 1: 全周期医药业务解决方案 (仅 3 个核心节点：研发立项 · 出海FTO · 商业化)
//   - 节点样式对齐第一屏右侧节点 (Fresnel 核心 + 双倾角轨道环 + 绕行卫星球 + 粗体白字标签)
//   - 节点图形参考图二：玻璃分子球棍模型 / 测地线专利网络球 / 多面体水晶簇 + 各自星盘底座
//   - 三者之间采用现有 LineSegments2 + 流光粒子曲线相互连接
// =========================================================================
export function createSolutionsStage(ctx: SubSceneBuildContext): SubSceneController {
  const posRd: [number, number, number] = [-124, -20, 48];
  const posFto: [number, number, number] = [0, 10, 0];
  const posComm: [number, number, number] = [124, 34, -44];

  const specs: SubClusterSpec[] = [
    {
      id: 'Pipeline',
      label: '研发立项',
      pos: posRd,
      sunSize: 10.6,
      color: '#33D2CF',
      satCount: 4,
      ringTiltX: 0.44,
      ringTiltZ: -0.26,
      ringRadiiMul: [3.25, 4.35],
      glowOpacity: 0.28,
      hitRadius: 46,
      isPrimary: true,
    },
    {
      id: 'FtoOpinion',
      label: '出海FTO',
      pos: posFto,
      sunSize: 9.2,
      color: '#7CE7E5',
      satCount: 4,
      ringTiltX: 0.34,
      ringTiltZ: 0.24,
      ringRadiiMul: [4.25, 5.35],
      glowOpacity: 0.14,
      hitRadius: 48,
      isPrimary: true,
    },
    {
      id: 'Approval',
      label: '商业化',
      pos: posComm,
      sunSize: 8.4,
      color: '#A8A9FA',
      satCount: 4,
      ringTiltX: -0.36,
      ringTiltZ: 0.3,
      ringRadiiMul: [4.35, 5.55],
      glowOpacity: 0.22,
      hitRadius: 48,
      isPrimary: true,
    },
  ];

  // Primary direct chords between the 3 nodes
  const chords: Array<[string, string, number]> = [
    ['Pipeline', 'FtoOpinion', 0.94],
    ['FtoOpinion', 'Approval', 0.94],
    ['Pipeline', 'Approval', 0.48],
  ];

  // Multi-strand sweeping curved Bezier ribbons matching Image 2's glowing arcs
  const extraArcs = [
    {
      p0: posRd,
      p2: posFto,
      ctrlOffset: [-8, 52, -34] as [number, number, number],
      ca: '#33D2CF',
      cb: '#7CE7E5',
      aId: 'Pipeline',
      bId: 'FtoOpinion',
      weight: 0.78,
    },
    {
      p0: posRd,
      p2: posFto,
      ctrlOffset: [10, -40, 36] as [number, number, number],
      ca: '#5EEAD4',
      cb: '#9698FA',
      aId: 'Pipeline',
      bId: 'FtoOpinion',
      weight: 0.72,
    },
    {
      p0: posFto,
      p2: posComm,
      ctrlOffset: [-6, 54, -30] as [number, number, number],
      ca: '#7CE7E5',
      cb: '#A8A9FA',
      aId: 'FtoOpinion',
      bId: 'Approval',
      weight: 0.78,
    },
    {
      p0: posFto,
      p2: posComm,
      ctrlOffset: [10, -38, 34] as [number, number, number],
      ca: '#8F91F8',
      cb: '#C4C5FF',
      aId: 'FtoOpinion',
      bId: 'Approval',
      weight: 0.72,
    },
    {
      p0: posRd,
      p2: posComm,
      ctrlOffset: [0, -68, 58] as [number, number, number],
      ca: '#33D2CF',
      cb: '#A8A9FA',
      aId: 'Pipeline',
      bId: 'Approval',
      weight: 0.44,
    },
  ];

  let animTick: ((dt: number, ts: number, ramp: number) => void) | null = null;

  const ctrl = buildStageCommon(
    ctx,
    specs,
    chords,
    extraArcs,
    (spinGroup, wipeables) => {
      const registerWipe = (
        mesh: THREE.Object3D,
        mat: THREE.Material & { opacity: number },
        baseOpacity: number,
        xWorld: number,
      ) => {
        wipeables.push({
          mesh,
          mat,
          baseOpacity,
          sweep: sweepFromX(xWorld),
          baseScale: mesh.scale.clone(),
        });
      };

      // Shared precision astrolabe tick-ring pedestal builder (Image 2 dials)
      const addAstrolabePedestal = (
        center: [number, number, number],
        radius: number,
        primaryHex: string,
        secondaryHex: string,
      ) => {
        const dial = new THREE.Group();
        dial.position.set(center[0], center[1] - 28, center[2]);
        spinGroup.add(dial);

        const outerMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        });
        const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.52, 8, 96), outerMat);
        outerTorus.rotation.x = Math.PI / 2;
        dial.add(outerTorus);
        registerWipe(outerTorus, outerMat, 0.56, center[0]);

        const midMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(secondaryHex),
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
        });
        const midTorus = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.36, 8, 84), midMat);
        midTorus.rotation.x = Math.PI / 2;
        dial.add(midTorus);
        registerWipe(midTorus, midMat, 0.4, center[0]);

        const innerRingPts: THREE.Vector3[] = [];
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          innerRingPts.push(new THREE.Vector3(Math.cos(a) * radius * 0.56, 0, Math.sin(a) * radius * 0.56));
        }
        const innerMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        });
        const innerLoop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(innerRingPts), innerMat);
        dial.add(innerLoop);
        registerWipe(innerLoop, innerMat, 0.34, center[0]);

        // 48 radial dial tick marks + 4 outer reticle ticks
        const tickPts: number[] = [];
        for (let i = 0; i < 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const r0 = i % 4 === 0 ? radius * 0.8 : radius * 0.85;
          const r1 = radius * 0.96;
          tickPts.push(Math.cos(a) * r0, 0, Math.sin(a) * r0, Math.cos(a) * r1, 0, Math.sin(a) * r1);
        }
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          const r0 = radius * 1.03;
          const r1 = radius * 1.24;
          tickPts.push(Math.cos(a) * r0, 0, Math.sin(a) * r0, Math.cos(a) * r1, 0, Math.sin(a) * r1);
        }
        const ticksGeo = new THREE.BufferGeometry();
        ticksGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPts, 3));
        const ticksMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        });
        const ticksMesh = new THREE.LineSegments(ticksGeo, ticksMat);
        dial.add(ticksMesh);
        registerWipe(ticksMesh, ticksMat, 0.52, center[0]);

        return dial;
      };

      const dialRd = addAstrolabePedestal(posRd, 54, '#33D2CF', '#60A5FA');
      const dialFto = addAstrolabePedestal(posFto, 57, '#5EEAD4', '#8F91F8');
      const dialComm = addAstrolabePedestal(posComm, 57, '#7CE7E5', '#A8A9FA');

      // ---------------------------------------------------------------------
      // NODE 1 (研发立项): Glass Molecular Ball-and-Stick Sculpture (Image 2 left)
      // ---------------------------------------------------------------------
      const molGroup = new THREE.Group();
      molGroup.position.set(...posRd);
      spinGroup.add(molGroup);

      const up = new THREE.Vector3(0, 1, 0);
      const branchDirs: Array<{ dir: [number, number, number]; len: number; rSphere: number }> = [
        { dir: [-0.78, 0.56, 0.28], len: 27.5, rSphere: 6.4 },
        { dir: [0.82, 0.44, -0.35], len: 26.8, rSphere: 6.1 },
        { dir: [-0.62, -0.54, 0.56], len: 25.5, rSphere: 6.5 },
        { dir: [0.76, -0.44, 0.48], len: 28.5, rSphere: 6.8 },
        { dir: [0.08, 0.88, -0.42], len: 23.2, rSphere: 5.2 },
        { dir: [-0.22, -0.78, -0.58], len: 22.6, rSphere: 5.0 },
      ];

      branchDirs.forEach((b) => {
        const vDir = new THREE.Vector3(...b.dir).normalize();
        const endPt = vDir.clone().multiplyScalar(b.len);

        const strutMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#8BF7F3'),
          emissive: new THREE.Color('#13A9A6'),
          emissiveIntensity: 0.45,
          roughness: 0.14,
          metalness: 0.12,
          clearcoat: 1,
          transparent: true,
          opacity: 0.82,
        });
        const strut = new THREE.Mesh(ctx.unitCylGeo, strutMat);
        strut.position.copy(endPt).multiplyScalar(0.5);
        strut.quaternion.setFromUnitVectors(up, vDir);
        strut.scale.set(1.95, b.len, 1.95);
        molGroup.add(strut);
        registerWipe(strut, strutMat, 0.82, posRd[0] + endPt.x * 0.5);

        const orbMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#7DF6F1'),
          emissive: new THREE.Color('#14B8A6'),
          emissiveIntensity: 0.44,
          roughness: 0.1,
          metalness: 0.08,
          clearcoat: 1,
          transparent: true,
          opacity: 0.84,
        });
        const orb = new THREE.Mesh(ctx.unitSphereGeo, orbMat);
        orb.position.copy(endPt);
        orb.scale.setScalar(b.rSphere);
        molGroup.add(orb);
        registerWipe(orb, orbMat, 0.84, posRd[0] + endPt.x);

        // Luminous inner core pearl inside each glass atom
        const coreMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color('#D4FFFD'),
          transparent: true,
          opacity: 0.65,
        });
        const core = new THREE.Mesh(ctx.unitSphereGeo, coreMat);
        core.position.copy(endPt);
        core.scale.setScalar(b.rSphere * 0.44);
        molGroup.add(core);
        registerWipe(core, coreMat, 0.65, posRd[0] + endPt.x);
      });

      // ---------------------------------------------------------------------
      // NODE 2 (出海FTO): Geodesic Triangulated Network Sphere (Image 2 center)
      // ---------------------------------------------------------------------
      const geoGroup = new THREE.Group();
      geoGroup.position.set(...posFto);
      spinGroup.add(geoGroup);

      const icoGeo = new THREE.IcosahedronGeometry(30.5, 1);
      const icoPos = icoGeo.attributes.position;
      const uniqueVerts: THREE.Vector3[] = [];
      const vertIndexMap = new Map<string, number>();

      const getVertIndex = (v: THREE.Vector3): number => {
        const k = `${v.x.toFixed(2)}_${v.y.toFixed(2)}_${v.z.toFixed(2)}`;
        const found = vertIndexMap.get(k);
        if (found !== undefined) return found;
        const idx = uniqueVerts.length;
        uniqueVerts.push(v.clone());
        vertIndexMap.set(k, idx);
        return idx;
      };

      const uniqueEdges: Array<[number, number]> = [];
      const edgeSeen = new Set<string>();
      const pushEdge = (ia: number, ib: number) => {
        if (ia === ib) return;
        const k = ia < ib ? `${ia}_${ib}` : `${ib}_${ia}`;
        if (edgeSeen.has(k)) return;
        edgeSeen.add(k);
        uniqueEdges.push([ia, ib]);
      };

      for (let i = 0; i < icoPos.count; i += 3) {
        const ia = getVertIndex(new THREE.Vector3().fromBufferAttribute(icoPos, i));
        const ib = getVertIndex(new THREE.Vector3().fromBufferAttribute(icoPos, i + 1));
        const ic = getVertIndex(new THREE.Vector3().fromBufferAttribute(icoPos, i + 2));
        pushEdge(ia, ib);
        pushEdge(ib, ic);
        pushEdge(ic, ia);
      }

      const cyanSide = new THREE.Color('#5EEAD4');
      const violetSide = new THREE.Color('#B5B8FA');

      // Vertex-colored geodesic edge lines (clean volumetric gradient cyan -> violet)
      const edgePositions = new Float32Array(uniqueEdges.length * 6);
      const edgeColors = new Float32Array(uniqueEdges.length * 6);
      uniqueEdges.forEach(([ia, ib], ei) => {
        const va = uniqueVerts[ia];
        const vb = uniqueVerts[ib];
        const ta = Math.max(0, Math.min(1, (va.x + 31) / 62));
        const tb = Math.max(0, Math.min(1, (vb.x + 31) / 62));
        const ca = cyanSide.clone().lerp(violetSide, ta);
        const cb = cyanSide.clone().lerp(violetSide, tb);
        const o = ei * 6;
        edgePositions[o] = va.x;
        edgePositions[o + 1] = va.y;
        edgePositions[o + 2] = va.z;
        edgePositions[o + 3] = vb.x;
        edgePositions[o + 4] = vb.y;
        edgePositions[o + 5] = vb.z;
        edgeColors[o] = ca.r;
        edgeColors[o + 1] = ca.g;
        edgeColors[o + 2] = ca.b;
        edgeColors[o + 3] = cb.r;
        edgeColors[o + 4] = cb.g;
        edgeColors[o + 5] = cb.b;
      });
      const geoNetBuf = new THREE.BufferGeometry();
      geoNetBuf.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
      geoNetBuf.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3));
      const geoNetMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
      });
      const geoNetMesh = new THREE.LineSegments(geoNetBuf, geoNetMat);
      geoGroup.add(geoNetMesh);
      registerWipe(geoNetMesh, geoNetMat, 0.85, posFto[0]);

      // Translucent geodesic faceted inner shell for subtle crystalline volume
      const geoShellMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#6D7EF5'),
        emissive: new THREE.Color('#1B4B72'),
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.1,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      });
      const geoShell = new THREE.Mesh(icoGeo, geoShellMat);
      geoGroup.add(geoShell);
      registerWipe(geoShell, geoShellMat, 0.12, posFto[0]);

      // Glowing vertex beads on every geodesic intersection
      uniqueVerts.forEach((v) => {
        const t = Math.max(0, Math.min(1, (v.x + 31) / 62));
        const col = cyanSide.clone().lerp(violetSide, t);
        const beadMat = new THREE.MeshPhysicalMaterial({
          color: col,
          emissive: col.clone().multiplyScalar(0.75),
          emissiveIntensity: 0.78,
          roughness: 0.14,
          transparent: true,
          opacity: 0.94,
        });
        const bead = new THREE.Mesh(ctx.unitSphereGeo, beadMat);
        bead.position.copy(v);
        bead.scale.setScalar(1.75);
        geoGroup.add(bead);
        registerWipe(bead, beadMat, 0.94, posFto[0] + v.x);
      });

      // ---------------------------------------------------------------------
      // NODE 3 (商业化): Faceted Translucent Crystal Prism Cluster (Image 2 right)
      // ---------------------------------------------------------------------
      const crystalGroup = new THREE.Group();
      crystalGroup.position.set(...posComm);
      spinGroup.add(crystalGroup);

      const addCrystalPrism = (
        radius: number,
        bodyH: number,
        tipH: number,
        pos: [number, number, number],
        rot: [number, number, number],
        bodyHex: string,
        emHex: string,
        edgeHex: string,
      ) => {
        const shard = new THREE.Group();
        shard.position.set(...pos);
        shard.rotation.set(...rot);
        crystalGroup.add(shard);

        const bodyGeo = new THREE.CylinderGeometry(radius, radius * 0.92, bodyH, 6, 1);
        const topGeo = new THREE.ConeGeometry(radius, tipH, 6, 1);
        topGeo.translate(0, bodyH * 0.5 + tipH * 0.5, 0);
        const botGeo = new THREE.ConeGeometry(radius * 0.92, tipH * 0.85, 6, 1);
        botGeo.rotateX(Math.PI);
        botGeo.translate(0, -(bodyH * 0.5 + tipH * 0.425), 0);

        const mat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(bodyHex),
          emissive: new THREE.Color(emHex),
          emissiveIntensity: 0.52,
          roughness: 0.1,
          metalness: 0.16,
          clearcoat: 1,
          flatShading: true,
          transparent: true,
          opacity: 0.72,
        });

        const parts = [bodyGeo, topGeo, botGeo];
        parts.forEach((g) => {
          const m = new THREE.Mesh(g, mat);
          shard.add(m);
          registerWipe(m, mat, 0.72, posComm[0] + pos[0]);

          const edgeMat = new THREE.LineBasicMaterial({
            color: new THREE.Color(edgeHex),
            transparent: true,
            opacity: 0.78,
          });
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 18), edgeMat);
          shard.add(edges);
          registerWipe(edges, edgeMat, 0.78, posComm[0] + pos[0]);
        });
      };

      // Tall central faceted crystal + flanking left/right/front crystal shards
      addCrystalPrism(10.8, 26, 16, [0, 4.5, 0], [0.06, 0.25, 0], '#A8A9FA', '#5B57D9', '#D6F8FF');
      addCrystalPrism(7.8, 19, 12.5, [-14, -2, 3], [0.14, 0.5, 0.42], '#7CE7E5', '#20B2AF', '#C9FFFC');
      addCrystalPrism(8.0, 20.5, 13, [14, -1.5, -3], [-0.14, -0.4, -0.44], '#B5B8FA', '#6D68F5', '#E2DCFF');
      addCrystalPrism(6.2, 14, 9.5, [2.2, -5.8, 11], [0.34, 0.1, -0.2], '#8F91F8', '#3B82F6', '#D4EEFF');

      animTick = (dt, ts) => {
        dialRd.rotation.y += dt * 0.14;
        dialFto.rotation.y -= dt * 0.12;
        dialComm.rotation.y += dt * 0.15;

        molGroup.rotation.y += dt * 0.26;
        molGroup.position.y = posRd[1] + Math.sin(ts * 0.0014) * 2.0;

        geoGroup.rotation.y -= dt * 0.2;
        geoGroup.rotation.x = Math.sin(ts * 0.0009) * 0.12;
        geoGroup.position.y = posFto[1] + Math.sin(ts * 0.0014 + 1.4) * 2.0;

        crystalGroup.rotation.y += dt * 0.22;
        crystalGroup.position.y = posComm[1] + Math.sin(ts * 0.0014 + 2.8) * 2.0;
      };
    },
    {
      showGuideRings: false,
      labelPlacement: 'below',
      labelBelowPx: 88,
      labelRadiusWorld: 56,
      rootScale: 1,
      initialSpinY: 0,
    },
  );

  const origUpdate = ctrl.update;
  ctrl.update = (params) => {
    if (!ctx.reduce && animTick && params.ga > 0.01 && params.wipeEnd > 0.01) {
      animTick(params.dt, params.ts, params.autoRotateRamp);
    }
    origUpdate(params);
  };
  return ctrl;
}

// =========================================================================
// STAGE 2: 医药数据治理与本体算法 (千万级实数沉淀与治理 · 驱动毫秒级图谱推演)
//   - 整体布局严格对齐图一：三层纵向架构
//       1) 顶层 (y = +96)：测地线晶体推演核心 + 「毫秒级图谱推演」「领域推理算法」双冠节点
//       2) 中层 (y = -8)：宽幅同心刻度星盘环 + 「全球专利数据」「102 类医药本体」「临床试验数据」「监管与审评」
//       3) 底层 (y = -108)：沉淀基座刻度星盘环 + 「千万级实数沉淀」「自动化清洗质控」及沉积卫星簇
//   - 节点样式与整体线条严格对齐图二：
//       - 每个节点采用 Fresnel 条纹发光球 + 光晕 + 双倾角轨道环 + 绕行卫星球 + 无框粗体白字标签
//       - 全部连线采用 LineSegments2 渐变流光弧线 + 沿曲线流动的光点粒子 (Points)
// =========================================================================
export function createGovernanceStage(ctx: SubSceneBuildContext): SubSceneController {
  // Align default Stage 2 pose to Figure 2 orientation at rotY = 0 (for clean L-to-R wipe & radial labels)
  const rotY = (p: [number, number, number], ang = Math.PI - 0.18): [number, number, number] => {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return [
      Math.round((p[0] * c + p[2] * s) * 10) / 10,
      p[1],
      Math.round((-p[0] * s + p[2] * c) * 10) / 10,
    ];
  };

  // Compressed 3-tier vertical layout (fits comfortably inside fixed 45° hero viewport without camera pitch shift)
  const specs: SubClusterSpec[] = [
    // Top Crown Tier (flanking the central geodesic inference sphere at y = +58)
    { id: 'Target', label: '毫秒级图谱推演', pos: rotY([-56, 58, 12]), sunSize: 4.5, color: '#33D2CF', satCount: 4, ringTiltX: 0.34, ringTiltZ: -0.24, ringRadiiMul: [2.25, 3.25], isPrimary: true },
    { id: 'Endpoint', label: '领域推理算法', pos: rotY([56, 58, -12]), sunSize: 4.4, color: '#A8A9FA', satCount: 4, ringTiltX: -0.32, ringTiltZ: 0.24, ringRadiiMul: [2.25, 3.25], isPrimary: true },

    // Middle Astrolabe Ring Tier (wide horizontal dial platform y = -8, R = 96)
    { id: 'Patent', label: '全球专利数据', pos: rotY([-64, -2, -62]), sunSize: 4.5, color: '#5CCDF6', satCount: 4, ringTiltX: 0.36, ringTiltZ: -0.22, ringRadiiMul: [2.2, 3.2] },
    { id: 'Standard', label: '102 类医药本体', pos: rotY([-90, -5, 32]), sunSize: 5.0, color: '#33D2CF', satCount: 5, ringTiltX: -0.34, ringTiltZ: 0.26, ringRadiiMul: [2.25, 3.3], isPrimary: true },
    { id: 'ClinicalTrial', label: '临床试验数据', pos: rotY([64, -2, -62]), sunSize: 4.6, color: '#A8A9FA', satCount: 4, ringTiltX: -0.36, ringTiltZ: 0.22, ringRadiiMul: [2.2, 3.2] },
    { id: 'Approval', label: '监管与审评', pos: rotY([88, -5, 32]), sunSize: 4.5, color: '#8F91F8', satCount: 4, ringTiltX: 0.32, ringTiltZ: -0.28, ringRadiiMul: [2.2, 3.2] },

    // Bottom Base Ring Tier (sedimentation & cleansing platform y = -66, R = 66)
    { id: 'Drug', label: '千万级实数沉淀', pos: rotY([-56, -62, 20]), sunSize: 4.9, color: '#2DD4BF', satCount: 5, ringTiltX: 0.38, ringTiltZ: -0.24, ringRadiiMul: [2.25, 3.3], isPrimary: true },
    { id: 'DrugLabel', label: '自动化清洗质控', pos: rotY([56, -62, 18]), sunSize: 4.6, color: '#7C79F2', satCount: 5, ringTiltX: -0.34, ringTiltZ: 0.28, ringRadiiMul: [2.2, 3.2], isPrimary: true },
  ];

  const chords: Array<[string, string, number]> = [
    // Middle Ring lateral & cross chords (Image 2 curved web)
    ['Standard', 'Patent', 0.84],
    ['Patent', 'ClinicalTrial', 0.78],
    ['ClinicalTrial', 'Approval', 0.84],
    ['Approval', 'Standard', 0.56],
    ['Standard', 'ClinicalTrial', 0.6],
    ['Patent', 'Approval', 0.6],

    // Bottom Ring chords
    ['Drug', 'DrugLabel', 0.8],

    // Bottom Tier -> Middle Tier vertical streams
    ['Drug', 'Standard', 0.88],
    ['Drug', 'Patent', 0.78],
    ['DrugLabel', 'Approval', 0.88],
    ['DrugLabel', 'ClinicalTrial', 0.78],
    ['Drug', 'ClinicalTrial', 0.54],
    ['DrugLabel', 'Patent', 0.54],

    // Middle Tier -> Top Crown nodes
    ['Standard', 'Target', 0.82],
    ['Patent', 'Target', 0.84],
    ['ClinicalTrial', 'Endpoint', 0.84],
    ['Approval', 'Endpoint', 0.82],
    ['Target', 'Endpoint', 0.72],
  ];

  // Hyperbolic upward data-stream curves matching Image 1's vertical flow in Image 2's glowing arc style
  const topCoreCenter: [number, number, number] = [0, 58, 0];
  const streamArcs: Array<{
    p0: [number, number, number];
    p2: [number, number, number];
    ctrlOffset: [number, number, number];
    ca: string;
    cb: string;
    aId?: string;
    bId?: string;
    weight?: number;
  }> = [
    // Crown nodes into Top Geodesic Core
    { p0: rotY([-56, 58, 12]), p2: rotY([-16, 58, 5]), ctrlOffset: rotY([-3, 12, 4]), ca: '#33D2CF', cb: '#7CE7E5', aId: 'Target', bId: 'Target', weight: 0.92 },
    { p0: rotY([56, 58, -12]), p2: rotY([16, 58, -5]), ctrlOffset: rotY([3, 12, -4]), ca: '#A8A9FA', cb: '#C4C5FF', aId: 'Endpoint', bId: 'Endpoint', weight: 0.92 },

    // Bottom ring sedimentary points sweeping up through Middle aperture into Middle Tier clusters
    { p0: rotY([-32, -63, -42]), p2: rotY([-64, -2, -62]), ctrlOffset: rotY([12, -4, 14]), ca: '#2DD4BF', cb: '#5CCDF6', aId: 'Drug', bId: 'Patent', weight: 0.68 },
    { p0: rotY([32, -63, -42]), p2: rotY([64, -2, -62]), ctrlOffset: rotY([-12, -4, 14]), ca: '#60A5FA', cb: '#A8A9FA', aId: 'DrugLabel', bId: 'ClinicalTrial', weight: 0.68 },
    { p0: rotY([0, -62, 50]), p2: rotY([24, -6, 74]), ctrlOffset: rotY([-8, -3, -14]), ca: '#33D2CF', cb: '#8F91F8', aId: 'Drug', bId: 'Approval', weight: 0.64 },
    { p0: rotY([0, -64, -52]), p2: rotY([0, -8, -54]), ctrlOffset: rotY([10, 0, 18]), ca: '#5EEAD4', cb: '#9D9FF9', aId: 'Drug', bId: 'ClinicalTrial', weight: 0.62 },
    { p0: rotY([-56, -62, 20]), p2: rotY([0, -9, 50]), ctrlOffset: rotY([10, -3, -12]), ca: '#2DD4BF', cb: '#7CE7E5', aId: 'Drug', bId: 'Standard', weight: 0.72 },
    { p0: rotY([56, -62, 18]), p2: rotY([0, -9, 50]), ctrlOffset: rotY([-10, -3, -12]), ca: '#7C79F2', cb: '#B5B8FA', aId: 'DrugLabel', bId: 'Approval', weight: 0.72 },
    // Back arc of Bottom Ring connecting the two bottom clusters smoothly
    { p0: rotY([-56, -62, 20]), p2: rotY([56, -62, 18]), ctrlOffset: rotY([0, -3, -68]), ca: '#2DD4BF', cb: '#7C79F2', aId: 'Drug', bId: 'DrugLabel', weight: 0.66 },

    // Middle Tier & Inner Aperture funneling up into Top Geodesic Core
    { p0: rotY([-90, -5, 32]), p2: rotY([-10, 42, 8]), ctrlOffset: rotY([26, -3, -12]), ca: '#33D2CF', cb: '#7CE7E5', aId: 'Standard', bId: 'Target', weight: 0.86 },
    { p0: rotY([-64, -2, -62]), p2: rotY([-9, 43, -10]), ctrlOffset: rotY([20, -4, 20]), ca: '#5CCDF6', cb: '#8FEFEA', aId: 'Patent', bId: 'Target', weight: 0.82 },
    { p0: rotY([64, -2, -62]), p2: rotY([9, 43, -10]), ctrlOffset: rotY([-20, -4, 20]), ca: '#A8A9FA', cb: '#C4C5FF', aId: 'ClinicalTrial', bId: 'Endpoint', weight: 0.82 },
    { p0: rotY([88, -5, 32]), p2: rotY([10, 42, 8]), ctrlOffset: rotY([-26, -3, -12]), ca: '#8F91F8', cb: '#B5B8FA', aId: 'Approval', bId: 'Endpoint', weight: 0.86 },
    { p0: rotY([24, -6, 74]), p2: rotY([6, 41, 11]), ctrlOffset: rotY([-10, -4, -24]), ca: '#7CE7E5', cb: '#A8A9FA', aId: 'Approval', bId: 'Endpoint', weight: 0.72 },
    { p0: rotY([-38, -8, -32]), p2: rotY([-4, 40, -4]), ctrlOffset: rotY([12, -5, 10]), ca: '#33D2CF', cb: '#5EEAD4', aId: 'Patent', bId: 'Target', weight: 0.74 },
    { p0: rotY([38, -8, -32]), p2: rotY([4, 40, -4]), ctrlOffset: rotY([-12, -5, 10]), ca: '#8F91F8', cb: '#C4C5FF', aId: 'ClinicalTrial', bId: 'Endpoint', weight: 0.74 },
    { p0: rotY([0, -8, 50]), p2: rotY([0, 40, 10]), ctrlOffset: rotY([0, -6, -16]), ca: '#5EEAD4', cb: '#A8A9FA', aId: 'Standard', bId: 'Endpoint', weight: 0.72 },
  ];

  // LineMaterial for the Top Geodesic Core thick glowing edges (synced with canvas resolution)
  const geoCoreLineMat = new LineMaterial({
    linewidth: 2.05,
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    resolution: new THREE.Vector2(ctx.width, ctx.height),
  });

  let animTick: ((dt: number, ts: number, autoRotateRamp: number) => void) | null = null;

  const ctrl = buildStageCommon(
    ctx,
    specs,
    chords,
    streamArcs,
    (spinGroup, wipeables) => {
      const registerWipe = (
        mesh: THREE.Object3D,
        mat: THREE.Material & { opacity: number },
        baseOpacity: number,
        xWorld: number,
      ) => {
        wipeables.push({
          mesh,
          mat,
          baseOpacity,
          sweep: sweepFromX(xWorld),
          baseScale: mesh.scale.clone(),
        });
      };

      // Helper to build Image-2-style precision concentric astrolabe dial platforms
      const buildAstrolabeTier = (
        yPos: number,
        outerR: number,
        midDashedR: number,
        innerR: number,
        accentInnerR: number,
        tickCount: number,
        primaryHex: string,
        secondaryHex: string,
      ) => {
        const dial = new THREE.Group();
        dial.position.set(0, yPos, 0);
        spinGroup.add(dial);

        // Outer beveled luminous torus
        const outerMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        });
        const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.68, 10, 128), outerMat);
        outerTorus.rotation.x = Math.PI / 2;
        dial.add(outerTorus);
        registerWipe(outerTorus, outerMat, 0.62, 0);

        // Secondary crisp ring just inside outer rim
        const rimPts: THREE.Vector3[] = [];
        for (let i = 0; i < 128; i++) {
          const a = (i / 128) * Math.PI * 2;
          rimPts.push(new THREE.Vector3(Math.cos(a) * (outerR * 0.92), 0, Math.sin(a) * (outerR * 0.92)));
        }
        const rimMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        });
        const rimLoop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(rimPts), rimMat);
        dial.add(rimLoop);
        registerWipe(rimLoop, rimMat, 0.36, 0);

        // Dashed middle orbital ring
        const dashPts: THREE.Vector3[] = [];
        for (let i = 0; i < 140; i++) {
          const a = (i / 140) * Math.PI * 2;
          dashPts.push(new THREE.Vector3(Math.cos(a) * midDashedR, 0, Math.sin(a) * midDashedR));
        }
        const dashMat = new THREE.LineDashedMaterial({
          color: new THREE.Color('#52DFDD'),
          dashSize: 5.5,
          gapSize: 4.5,
          transparent: true,
          opacity: 0.44,
          depthWrite: false,
        });
        const dashLoop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(dashPts), dashMat);
        dashLoop.computeLineDistances();
        dial.add(dashLoop);
        registerWipe(dashLoop, dashMat, 0.44, 0);

        // Inner aperture torus
        const innerMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        });
        const innerTorus = new THREE.Mesh(new THREE.TorusGeometry(innerR, 0.58, 10, 108), innerMat);
        innerTorus.rotation.x = Math.PI / 2;
        dial.add(innerTorus);
        registerWipe(innerTorus, innerMat, 0.56, 0);

        // Accent indigo inner ring
        const accMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(secondaryHex),
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        });
        const accTorus = new THREE.Mesh(new THREE.TorusGeometry(accentInnerR, 0.44, 8, 96), accMat);
        accTorus.rotation.x = Math.PI / 2;
        dial.add(accTorus);
        registerWipe(accTorus, accMat, 0.48, 0);

        // Precision engraved dial tick marks (Image 1 & Image 2 astrolabe graduation)
        const tickPts: number[] = [];
        for (let i = 0; i < tickCount; i++) {
          const a = (i / tickCount) * Math.PI * 2;
          const r0 = i % 4 === 0 ? outerR * 0.8 : outerR * 0.855;
          const r1 = outerR * 0.975;
          tickPts.push(Math.cos(a) * r0, 0, Math.sin(a) * r0, Math.cos(a) * r1, 0, Math.sin(a) * r1);
        }
        // Inner aperture ticks
        const innerTickCount = Math.round(tickCount * 0.65);
        for (let i = 0; i < innerTickCount; i++) {
          const a = (i / innerTickCount) * Math.PI * 2;
          const r0 = accentInnerR * 1.02;
          const r1 = innerR * 0.98;
          tickPts.push(Math.cos(a) * r0, 0, Math.sin(a) * r0, Math.cos(a) * r1, 0, Math.sin(a) * r1);
        }
        // 4 outer cardinal reticle hairlines
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          tickPts.push(
            Math.cos(a) * (outerR * 1.04),
            0,
            Math.sin(a) * (outerR * 1.04),
            Math.cos(a) * (outerR * 1.15),
            0,
            Math.sin(a) * (outerR * 1.15),
          );
        }
        const ticksGeo = new THREE.BufferGeometry();
        ticksGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPts, 3));
        const ticksMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        });
        const ticksMesh = new THREE.LineSegments(ticksGeo, ticksMat);
        dial.add(ticksMesh);
        registerWipe(ticksMesh, ticksMat, 0.5, 0);

        return dial;
      };

      // Helper to add unlabelled mini Image-2 planetary sub-clusters for bottom/middle ring richness
      const addAccentMiniCluster = (
        pos: [number, number, number],
        colorHex: string,
        sunSize: number,
        satCount: number,
        tiltX: number,
        tiltZ: number,
      ) => {
        const g = new THREE.Group();
        g.position.set(...pos);
        spinGroup.add(g);

        const col = new THREE.Color(colorHex);
        const sunMat = ctx.makeShaderMat(col, ctx.rnd(), true);
        const sun = new THREE.Mesh(ctx.unitSphereGeo, sunMat);
        sun.scale.setScalar(sunSize);
        g.add(sun);

        const glow = ctx.makeSprite(ctx.tx.glow, col, 0.22);
        glow.scale.set(sunSize * 5.0, sunSize * 5.0, 1);
        g.add(glow);

        const oFrame = new THREE.Group();
        oFrame.rotation.set(tiltX, ctx.rnd() * Math.PI, tiltZ);
        g.add(oFrame);

        const r1 = sunSize * 2.15;
        const rPts: THREE.Vector3[] = [];
        for (let i = 0; i < 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          rPts.push(new THREE.Vector3(Math.cos(a) * r1, 0, Math.sin(a) * r1));
        }
        const rMat = new THREE.LineBasicMaterial({
          color: col.clone().lerp(new THREE.Color('#ffffff'), 0.25),
          transparent: true,
          opacity: 0.34,
        });
        oFrame.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(rPts), rMat));
        registerWipe(oFrame, rMat, 0.34, pos[0]);

        const miniSats: Array<{ mesh: THREE.Mesh; radius: number; a0: number; speed: number; mat: THREE.ShaderMaterial }> = [];
        for (let i = 0; i < satCount; i++) {
          const sCol = col.clone().lerp(new THREE.Color(i % 2 === 0 ? '#5EEAD4' : '#A8A9FA'), 0.25);
          const sMat = ctx.makeShaderMat(sCol, ctx.rnd(), false);
          const sMesh = new THREE.Mesh(ctx.unitSphereGeo, sMat);
          sMesh.scale.setScalar(sunSize * (0.38 + ctx.rnd() * 0.2));
          const a0 = (i / satCount) * Math.PI * 2;
          sMesh.position.set(Math.cos(a0) * r1, 0, Math.sin(a0) * r1);
          oFrame.add(sMesh);
          miniSats.push({ mesh: sMesh, radius: r1, a0, speed: (i % 2 === 0 ? 0.16 : -0.12), mat: sMat });
        }

        return { g, sunMat, glow, miniSats, x: pos[0] };
      };

      // 1. Middle Wide Horizontal Astrolabe Dial (y = -8, R = 96)
      const midDial = buildAstrolabeTier(-8, 96, 78, 56, 46, 56, '#3CC7C6', '#8F91F8');

      // 2. Bottom Base Astrolabe Dial (y = -66, R = 66)
      const botDial = buildAstrolabeTier(-66, 66, 52, 38, 31, 44, '#5EEAD4', '#6E8EE6');

      // Subtle unlabelled Image-2 planetary sub-clusters for balanced 5-point middle ring & sedimentary bottom ring
      const miniClusters = [
        // 5th subtle cluster on front-right of middle ring (balances Image 1 pentagon)
        addAccentMiniCluster(rotY([24, -6, 74]), '#7CE7E5', 3.1, 3, 0.34, -0.24),
        // Sedimentary base clusters around the bottom ring
        addAccentMiniCluster(rotY([-32, -63, -42]), '#33D2CF', 2.9, 3, 0.3, 0.25),
        addAccentMiniCluster(rotY([32, -63, -42]), '#8F91F8', 2.9, 3, -0.32, -0.22),
        addAccentMiniCluster(rotY([0, -64, -52]), '#5CCDF6', 2.7, 2, 0.28, 0.3),
        addAccentMiniCluster(rotY([0, -62, 50]), '#5EEAD4', 2.9, 3, -0.26, 0.2),
      ];

      // 3. Top Central Geodesic Inference Core (y = +58, R = 21)
      const graphCore = new THREE.Group();
      graphCore.position.set(...topCoreCenter);
      spinGroup.add(graphCore);

      const coreRadius = 21;
      const icoGeo = new THREE.IcosahedronGeometry(coreRadius, 1);
      const icoPos = icoGeo.attributes.position;
      const uniqueVerts: THREE.Vector3[] = [];
      const vertMap = new Map<string, number>();

      const getVIdx = (v: THREE.Vector3): number => {
        const k = `${v.x.toFixed(2)}_${v.y.toFixed(2)}_${v.z.toFixed(2)}`;
        const found = vertMap.get(k);
        if (found !== undefined) return found;
        const idx = uniqueVerts.length;
        uniqueVerts.push(v.clone());
        vertMap.set(k, idx);
        return idx;
      };

      const uniqueEdges: Array<[number, number]> = [];
      const edgeSeen = new Set<string>();
      const pushEdge = (ia: number, ib: number) => {
        if (ia === ib) return;
        const k = ia < ib ? `${ia}_${ib}` : `${ib}_${ia}`;
        if (edgeSeen.has(k)) return;
        edgeSeen.add(k);
        uniqueEdges.push([ia, ib]);
      };

      for (let i = 0; i < icoPos.count; i += 3) {
        const ia = getVIdx(new THREE.Vector3().fromBufferAttribute(icoPos, i));
        const ib = getVIdx(new THREE.Vector3().fromBufferAttribute(icoPos, i + 1));
        const ic = getVIdx(new THREE.Vector3().fromBufferAttribute(icoPos, i + 2));
        pushEdge(ia, ib);
        pushEdge(ib, ic);
        pushEdge(ic, ia);
      }

      const cyanSide = new THREE.Color('#33D2CF');
      const violetSide = new THREE.Color('#A8A9FA');

      // Thick LineSegments2 geodesic struts matching Image 2's luminous line style
      const edgePosArr = new Float32Array(uniqueEdges.length * 6);
      const edgeColArr = new Float32Array(uniqueEdges.length * 6);
      uniqueEdges.forEach(([ia, ib], ei) => {
        const va = uniqueVerts[ia];
        const vb = uniqueVerts[ib];
        const ta = Math.max(0, Math.min(1, (va.x + coreRadius) / (coreRadius * 2)));
        const tb = Math.max(0, Math.min(1, (vb.x + coreRadius) / (coreRadius * 2)));
        const ca = cyanSide.clone().lerp(violetSide, ta);
        const cb = cyanSide.clone().lerp(violetSide, tb);
        const o = ei * 6;
        edgePosArr[o] = va.x;
        edgePosArr[o + 1] = va.y;
        edgePosArr[o + 2] = va.z;
        edgePosArr[o + 3] = vb.x;
        edgePosArr[o + 4] = vb.y;
        edgePosArr[o + 5] = vb.z;
        edgeColArr[o] = ca.r;
        edgeColArr[o + 1] = ca.g;
        edgeColArr[o + 2] = ca.b;
        edgeColArr[o + 3] = cb.r;
        edgeColArr[o + 4] = cb.g;
        edgeColArr[o + 5] = cb.b;
      });
      const geoSegs = new LineSegmentsGeometry();
      geoSegs.setPositions(edgePosArr);
      geoSegs.setColors(edgeColArr);
      const geoNetMesh = new LineSegments2(geoSegs, geoCoreLineMat);
      graphCore.add(geoNetMesh);
      registerWipe(geoNetMesh, geoCoreLineMat, 0.94, 0);

      // Subtle crystalline translucent inner polyhedral shell
      const coreShellMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#3B82F6'),
        emissive: new THREE.Color('#135A7A'),
        emissiveIntensity: 0.36,
        roughness: 0.18,
        metalness: 0.12,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      });
      const coreShell = new THREE.Mesh(icoGeo, coreShellMat);
      graphCore.add(coreShell);
      registerWipe(coreShell, coreShellMat, 0.14, 0);

      // Soft radial core aura matching Image 2's luminous glow
      const coreAura = ctx.makeSprite(ctx.tx.glow, new THREE.Color('#5EEAD4'), 0.24);
      coreAura.scale.set(66, 66, 1);
      graphCore.add(coreAura);
      registerWipe(coreAura, coreAura.material, 0.24, 0);

      // Fresnel-style glowing spheres on every geodesic vertex (Image 2 sphere brilliance)
      const vertexShaderMats: Array<{ mat: THREE.ShaderMaterial; x: number }> = [];
      uniqueVerts.forEach((v) => {
        const t = Math.max(0, Math.min(1, (v.x + coreRadius) / (coreRadius * 2)));
        const vCol = cyanSide.clone().lerp(violetSide, t);
        const vMat = ctx.makeShaderMat(vCol, ctx.rnd(), true);
        const bead = new THREE.Mesh(ctx.unitSphereGeo, vMat);
        bead.position.copy(v);
        bead.scale.setScalar(1.75);
        graphCore.add(bead);
        vertexShaderMats.push({ mat: vMat, x: v.x });
      });

      animTick = (dt, ts, autoRotateRamp) => {
        midDial.rotation.y += dt * 0.08 * autoRotateRamp;
        botDial.rotation.y -= dt * 0.11 * autoRotateRamp;
        graphCore.rotation.y += dt * 0.18 * autoRotateRamp;
        graphCore.position.y = topCoreCenter[1] + Math.sin(ts * 0.0014) * 1.4;

        // Sync mini clusters & geodesic vertex shader wipe/opacity via a clean stage visibility read
        miniClusters.forEach((mc) => {
          mc.miniSats.forEach((ms) => {
            const a = ms.a0 + ts * 0.00085 * ms.speed;
            ms.mesh.position.x = Math.cos(a) * ms.radius;
            ms.mesh.position.z = Math.sin(a) * ms.radius;
          });
        });
      };

      // Attach shader opacity sync hook on graphCore's custom userData so outer update can sync shader uniforms
      graphCore.userData.syncShaders = (wvAtX: (x: number) => number, ga: number) => {
        vertexShaderMats.forEach((vm) => {
          const wv = wvAtX(vm.x);
          vm.mat.uniforms.uGlobalAlpha.value = wv * ga;
        });
        miniClusters.forEach((mc) => {
          const wv = wvAtX(mc.x);
          const alpha = wv * ga;
          mc.g.visible = alpha > 0.015;
          mc.g.scale.setScalar(0.25 + 0.75 * wv);
          mc.sunMat.uniforms.uGlobalAlpha.value = alpha;
          mc.glow.material.opacity = 0.22 * alpha;
          mc.miniSats.forEach((ms) => {
            ms.mat.uniforms.uGlobalAlpha.value = alpha;
          });
        });
      };
    },
    {
      showGuideRings: false,
      labelPlacement: 'radial',
      spinMode: 'continuous',
      rootTiltX: -0.52,
      rootScale: 1.28,
      initialSpinY: 0,
      extraLineMats: [geoCoreLineMat],
    },
  );

  const origUpdate = ctrl.update;
  ctrl.update = (params) => {
    const graphCoreObj = ctrl.spinGroup.children.find((ch) => typeof ch.userData.syncShaders === 'function');
    if (graphCoreObj) {
      graphCoreObj.userData.syncShaders(
        (x: number) => wipeVisibilityAt(sweepFromX(x), params.wipeStart, params.wipeEnd),
        params.ga,
      );
    }
    if (!ctx.reduce && animTick && params.ga > 0.01 && params.wipeEnd > 0.01) {
      animTick(params.dt, params.ts, params.autoRotateRamp);
    }
    origUpdate(params);
  };
  return ctrl;
}
```

#### 3.3.4 `src/components/GalaxyTooltipCard.tsx`（完整源码）

```tsx
import type { GalaxyTooltip } from './PharmaGalaxy3D';
import type { OntologyModel } from '../data/ontologyData';

interface GalaxyTooltipCardProps {
  tip: GalaxyTooltip | null;
  model: OntologyModel;
  containerWidth: number;
  containerHeight: number;
}

export default function GalaxyTooltipCard({
  tip,
  model,
  containerWidth,
  containerHeight,
}: GalaxyTooltipCardProps) {
  if (!tip || !model.byId[tip.id]) return null;
  const node = model.byId[tip.id];
  const dom = model.domOf[node.dom];
  const degreeCount = model.deg[node.id] || 0;

  const left = Math.max(12, Math.min(tip.x + 16, Math.max(12, containerWidth - 248)));
  const top =
    tip.y > containerHeight - 140
      ? Math.max(12, tip.y - 118)
      : Math.max(12, tip.y + 18);

  return (
    <div
      className="pointer-events-none absolute z-30 min-w-[186px] max-w-[236px] rounded-lg border border-[#33D2CF]/35 bg-[#0B192C]/95 px-3 py-2.5 shadow-[0_14px_34px_rgba(3,10,20,0.72)]"
      style={{ left: `${left}px`, top: `${top}px` }}
    >
      {/* Row 1: Entity Chinese Name */}
      <div className="text-[13px] font-semibold leading-tight text-white">{node.l}</div>
      {/* Row 2: Entity Key */}
      <div className="mt-0.5 font-mono-num text-[11px] leading-tight text-slate-400">
        {node.id}
      </div>
      {/* Row 3: Business Domain */}
      <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-200">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: dom.c }}
        />
        <span>{dom.name}</span>
      </div>
      {/* Row 4: Object & Relationship Stats */}
      <div className="mt-1 font-mono-num text-[11.5px] text-slate-300">
        {node.p ? '规划中 · 暂未物化' : `对象 ${node.n.toLocaleString()}`} · {degreeCount} 种关系
      </div>
    </div>
  );
}
```

#### 3.3.5 `src/data/ontologyData.ts`（完整源码）

```ts
// 1:1 Port of galaxy.js + full real ontology dataset D from 本体三维星图预览_20261111.html
// Color palette mapped strictly to AIMed dual brand gradients:
//   - Medical Mint-Cyan Gradient: #0B9E9B -> #33D2CF
//   - Insight Indigo-Violet Gradient: #5B57D9 -> #A8A9FA

export interface RawTypeEntry {
  l: string;
  p: boolean;
  n: number;
}

export interface RawRelEntry {
  k: string;
  f: string;
  t: string;
  l: string;
  p: boolean;
  n: number;
}

export interface OntologyNode {
  id: string;
  l: string;
  p: boolean;
  n: number;
  dom: string;
}

export interface OntologyLink {
  k: string;
  f: string;
  t: string;
  l: string;
  p: boolean;
  n: number;
  sl: boolean;
}

export interface OntologyDomain {
  d: string;
  name: string;
  c: string;
  tone: 'mint' | 'indigo';
  ns: OntologyNode[];
  k: number;
  kp: number;
  n: number;
}

export interface OntologyModel {
  nodes: OntologyNode[];
  byId: Record<string, OntologyNode>;
  links: OntologyLink[];
  draw: OntologyLink[];
  strong: Set<OntologyLink>;
  nbr: Record<string, Set<string>>;
  deg: Record<string, number>;
  doms: OntologyDomain[];
  domOf: Record<string, OntologyDomain>;
  stat: {
    doms: number;
    types: number;
    planned: number;
    objs: number;
    links: number;
    rels: number;
  };
  maxN: number;
  maxL: number;
  version: string;
}

export const ORDER = [
  'rd',
  'biomed',
  'clinical',
  'ip',
  'market',
  'cmc',
  'policy',
  'content',
  'network',
  'party',
  'capital',
  'event',
  'tech',
  'device',
] as const;

export const DOMAIN_META: Record<string, { name: string; c: string; tone: 'mint' | 'indigo' }> = {
  // 医疗薄荷青渐变 (#0B9E9B -> #33D2CF) — 核心生命科学、研发、临床、生产与器械轴
  rd: { name: '药物研发', c: '#0B9E9B', tone: 'mint' },
  biomed: { name: '生物医学基础', c: '#13A9A6', tone: 'mint' },
  clinical: { name: '临床试验', c: '#1BB5B2', tone: 'mint' },
  cmc: { name: '生产与质量', c: '#22C0BD', tone: 'mint' },
  market: { name: '注册与市场', c: '#2ACBC8', tone: 'mint' },
  device: { name: '医疗器械', c: '#17B0AD', tone: 'mint' },
  tech: { name: '技术与产品', c: '#33D2CF', tone: 'mint' },

  // 睿智靛紫渐变 (#5B57D9 -> #A8A9FA) — 知识产权、政策监管、医学网络、资本与机构轴
  ip: { name: '知识产权', c: '#5B57D9', tone: 'indigo' },
  policy: { name: '政策与监管', c: '#6B67DF', tone: 'indigo' },
  network: { name: '医学网络与安全', c: '#7A76E5', tone: 'indigo' },
  content: { name: '内容与合规', c: '#8986EC', tone: 'indigo' },
  party: { name: '人与机构', c: '#9694F2', tone: 'indigo' },
  capital: { name: '产业资本', c: '#A8A9FA', tone: 'indigo' },
  event: { name: '事件与评估', c: '#736FE3', tone: 'indigo' },
};

const FIX: Record<string, string> = {
  RwdSource: 'clinical',
  ToxicityResult: 'biomed',
  DrugEvent: 'rd',
  IpIntel: 'ip',
  TcmMaterial: 'rd',
  TcmFormulation: 'rd',
  Grant: 'biomed',
};

export const fmt = (n: number): string =>
  n >= 1e8
    ? (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + ' 亿'
    : n >= 1e4
      ? (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' 万'
      : (n || 0).toLocaleString();

export const lg = (n: number): number => Math.log10((n || 0) + 1);

export const RAW_ONTOLOGY: {
  version: string;
  types: Record<string, RawTypeEntry>;
  rels: RawRelEntry[];
  dom: Record<string, string>;
} = {
  version: '0.1.108',
  types: {
    Company: { l: '企业', p: false, n: 12064 },
    Person: { l: '股东及董监高', p: false, n: 21006 },
    Patent: { l: '专利', p: false, n: 649786 },
    RiskEvent: { l: '风险事件', p: false, n: 68679 },
    Product: { l: '产品', p: false, n: 928 },
    Policy: { l: '政策', p: false, n: 52604 },
    Standard: { l: '标准', p: false, n: 18155 },
    Investor: { l: '投资机构', p: false, n: 15740 },
    FinancingEvent: { l: '融资事件', p: false, n: 29668 },
    Target: { l: '靶点', p: false, n: 11503 },
    Compound: { l: '化合物', p: false, n: 5138 },
    Drug: { l: '药物', p: false, n: 158635 },
    Pipeline: { l: '研发管线', p: false, n: 29871 },
    Indication: { l: '适应症', p: false, n: 5602 },
    Mechanism: { l: '作用机制', p: false, n: 1817 },
    ClinicalTrial: { l: '临床试验', p: false, n: 737147 },
    Endpoint: { l: '终点指标', p: false, n: 1782667 },
    PatentFamily: { l: '专利族', p: false, n: 425384 },
    Markush: { l: '通式结构', p: true, n: 0 },
    FtoOpinion: { l: 'FTO 结论', p: false, n: 15 },
    Deal: { l: 'BD 交易', p: false, n: 9979 },
    Approval: { l: '上市批准', p: false, n: 21102 },
    Reimbursement: { l: '医保与价格', p: false, n: 3902 },
    Doctor: { l: '医生', p: false, n: 1770200 },
    Hospital: { l: '医院', p: false, n: 43383 },
    AcademicEvent: { l: '学术活动', p: false, n: 4216 },
    Literature: { l: '文献', p: false, n: 15065 },
    AdverseEvent: { l: '不良事件术语', p: false, n: 14770 },
    SafetyReport: { l: '个例安全报告', p: true, n: 0 },
    SafetySignal: { l: '安全信号', p: false, n: 595234 },
    HealthAgency: { l: '医药主管部门', p: false, n: 1000 },
    VolumeProcurement: { l: '集中带量采购', p: false, n: 14 },
    Guideline: { l: '指南', p: false, n: 2595 },
    ComplianceRule: { l: '规则', p: true, n: 0 },
    PatentListing: { l: '专利登记与独占', p: false, n: 8301 },
    RegulatoryApplication: { l: '注册申请', p: false, n: 28315 },
    DrugLabel: { l: '说明书', p: false, n: 138001 },
    CrystalForm: { l: '晶型', p: true, n: 0 },
    MarketingContent: { l: '内容与营销主张', p: true, n: 0 },
    ClientSolution: { l: '客户方案', p: true, n: 0 },
    SalesRecord: { l: '销量', p: true, n: 0 },
    Department: { l: '科室', p: false, n: 581461 },
    Expert: { l: '医药专家', p: false, n: 7894 },
    ResearchInstitution: { l: '科研机构', p: false, n: 12086 },
    Society: { l: '医药社会组织', p: false, n: 971 },
    MedicalDevice: { l: '医疗器械', p: false, n: 532490 },
    DeviceRegistration: { l: '器械注册证', p: false, n: 591127 },
    DeviceCategory: { l: '器械分类目录', p: false, n: 7140 },
    DeviceModel: { l: '规格型号', p: false, n: 1584249 },
    DeviceAdverseEvent: { l: '器械不良事件', p: false, n: 70526 },
    DeviceRecall: { l: '器械召回', p: false, n: 15136 },
    PriceRecord: { l: '价格', p: true, n: 0 },
    Exclusivity: { l: '独占与保护期', p: false, n: 1635 },
    PolicyClause: { l: '法规条款', p: true, n: 0 },
    PolicyEvent: { l: '政策事件', p: true, n: 0 },
    Disease: { l: '疾病', p: false, n: 5119 },
    BiologicMolecule: { l: '生物大分子', p: false, n: 589 },
    MedicalCase: { l: '病例', p: true, n: 0 },
    Gene: { l: '基因', p: false, n: 8596 },
    Protein: { l: '蛋白', p: false, n: 11430 },
    Pathway: { l: '通路', p: false, n: 2994 },
    ProteinDomain: { l: '蛋白结构域', p: false, n: 3953 },
    BioAssay: { l: '生物活性实验', p: false, n: 102786 },
    ActivityResult: { l: '活性数据', p: false, n: 119361 },
    CellLine: { l: '细胞系', p: false, n: 2129 },
    Taxonomy: { l: '物种', p: false, n: 4224 },
    Anatomy: { l: '组织解剖', p: false, n: 782 },
    Conference: { l: '学术会议', p: false, n: 13669 },
    PopSciContent: { l: '科普内容', p: false, n: 243118 },
    Consultation: { l: '问诊记录', p: true, n: 0 },
    AccessMetric: { l: '访问数据', p: true, n: 0 },
    Grant: { l: '科研资助', p: false, n: 103151 },
    Biomarker: { l: '生物标志物', p: false, n: 41 },
    PreclinicalStudy: { l: '临床前研究', p: true, n: 0 },
    TrialResult: { l: '试验结果', p: false, n: 8751 },
    RegulatoryDesignation: { l: '特殊审评资格', p: false, n: 15335 },
    ReviewEvent: { l: '审评事件', p: false, n: 13924 },
    DrugProduct: { l: '药品制剂', p: false, n: 127344 },
    ManufacturingSite: { l: '生产场地', p: false, n: 85171 },
    GmpInspection: { l: 'GMP 检查', p: true, n: 0 },
    DmfFiling: { l: '原辅包登记', p: true, n: 0 },
    ReimbursementCatalog: { l: '医保目录', p: false, n: 2 },
    HospitalListing: { l: '挂网与进院', p: true, n: 0 },
    PaymentGroup: { l: 'DRG / DIP 分组', p: false, n: 18531 },
    PrescriptionStat: { l: '处方统计', p: true, n: 0 },
    SalesRep: { l: '医药代表', p: true, n: 0 },
    InteractionRecord: { l: '互动记录', p: true, n: 0 },
    RetailOutlet: { l: '零售终端', p: true, n: 0 },
    PatientPopulation: { l: '患者人群', p: false, n: 215 },
    RiskManagementPlan: { l: '风险管理计划', p: true, n: 0 },
    LabelChange: { l: '说明书变更', p: true, n: 0 },
    DrugRecall: { l: '药品召回', p: false, n: 18075 },
    PatentLegalEvent: { l: '专利法律事件', p: false, n: 966178 },
    HonorariumRecord: { l: '劳务与讲课费', p: true, n: 0 },
    PaymentDisclosure: { l: '利益冲突披露', p: true, n: 0 },
    SanctionRecord: { l: '处罚记录', p: false, n: 2969 },
    DrugEvent: { l: '药物研发动态', p: false, n: 434796 },
    IpIntel: { l: '知识产权情报', p: false, n: 5020 },
    TcmMaterial: { l: '中药材', p: false, n: 1910 },
    TcmFormulation: { l: '中成药', p: false, n: 1607 },
    ToxicityResult: { l: '毒理结果', p: false, n: 48486 },
    RwdSource: { l: '真实世界数据源', p: false, n: 76 },
  },
  rels: [
    { k: 'HOLDS', f: 'Company', t: 'Company', l: '持股', p: false, n: 878 },
    { k: 'OWNS_PATENT', f: 'Patent', t: 'Company', l: '专利权人', p: false, n: 409455 },
    { k: 'RISK_PARTY', f: 'RiskEvent', t: 'Company', l: '风险当事人', p: false, n: 68679 },
    { k: 'PERSON_COMPANY', f: 'Person', t: 'Company', l: '任职 / 持股', p: false, n: 21040 },
    { k: 'MAKES', f: 'Company', t: 'Product', l: '生产 / 提供', p: false, n: 928 },
    { k: 'DRAFTED', f: 'Company', t: 'Standard', l: '起草', p: false, n: 1206 },
    { k: 'INVESTED_IN', f: 'Investor', t: 'FinancingEvent', l: '参与投资', p: false, n: 51614 },
    { k: 'FINANCED', f: 'FinancingEvent', t: 'Company', l: '融资方', p: false, n: 4759 },
    { k: 'ACTS_ON', f: 'Drug', t: 'Target', l: '作用于', p: false, n: 46719 },
    { k: 'HAS_MECHANISM', f: 'Drug', t: 'Mechanism', l: '作用机制', p: false, n: 10545 },
    { k: 'MECHANISM_TARGET', f: 'Mechanism', t: 'Target', l: '机制靶点', p: true, n: 0 },
    { k: 'ACTIVE_INGREDIENT', f: 'Drug', t: 'Compound', l: '活性成分', p: false, n: 5188 },
    { k: 'TARGET_INDICATION', f: 'Target', t: 'Indication', l: '靶点关联疾病', p: false, n: 11384 },
    { k: 'PIPELINE_DRUG', f: 'Pipeline', t: 'Drug', l: '管线药物', p: false, n: 29850 },
    { k: 'PIPELINE_INDICATION', f: 'Pipeline', t: 'Indication', l: '管线适应症', p: false, n: 60482 },
    { k: 'PIPELINE_OWNER', f: 'Pipeline', t: 'Company', l: '管线持有方', p: false, n: 23638 },
    { k: 'TRIAL_DRUG', f: 'ClinicalTrial', t: 'Drug', l: '试验药物', p: false, n: 240042 },
    { k: 'TRIAL_INDICATION', f: 'ClinicalTrial', t: 'Indication', l: '试验适应症', p: false, n: 1226466 },
    { k: 'TRIAL_SPONSOR', f: 'ClinicalTrial', t: 'Company', l: '申办方', p: false, n: 110122 },
    { k: 'TRIAL_SITE', f: 'ClinicalTrial', t: 'Hospital', l: '试验中心', p: false, n: 225278 },
    { k: 'TRIAL_PI', f: 'ClinicalTrial', t: 'Doctor', l: '主要研究者', p: true, n: 0 },
    { k: 'TRIAL_ENDPOINT', f: 'ClinicalTrial', t: 'Endpoint', l: '终点指标', p: false, n: 1782667 },
    { k: 'FAMILY_MEMBER', f: 'Patent', t: 'PatentFamily', l: '属于专利族', p: false, n: 649921 },
    { k: 'PATENT_COVERS', f: 'Patent', t: 'Compound', l: '覆盖化合物', p: false, n: 330527 },
    { k: 'PATENT_DRUG', f: 'Patent', t: 'Drug', l: '保护药物', p: false, n: 336152 },
    { k: 'MARKUSH_OF', f: 'Markush', t: 'Patent', l: '出自专利', p: true, n: 0 },
    { k: 'MARKUSH_COVERS', f: 'Markush', t: 'Compound', l: '通式覆盖化合物', p: true, n: 0 },
    { k: 'FTO_DRUG', f: 'FtoOpinion', t: 'Drug', l: '评估药物', p: false, n: 15 },
    { k: 'FTO_PATENT', f: 'FtoOpinion', t: 'Patent', l: '风险专利', p: false, n: 1 },
    { k: 'DEAL_DRUG', f: 'Deal', t: 'Drug', l: '交易药物', p: false, n: 12309 },
    { k: 'DEAL_PARTY', f: 'Deal', t: 'Company', l: '交易方', p: false, n: 19902 },
    { k: 'APPROVAL_DRUG', f: 'Approval', t: 'Drug', l: '批准药物', p: false, n: 21102 },
    { k: 'APPROVAL_INDICATION', f: 'Approval', t: 'Indication', l: '批准适应症', p: false, n: 123131 },
    { k: 'APPROVAL_HOLDER', f: 'Approval', t: 'Company', l: '上市许可持有人', p: false, n: 61190 },
    { k: 'REIMB_DRUG', f: 'Reimbursement', t: 'Drug', l: '医保药品', p: false, n: 1880 },
    { k: 'PRACTICES_AT', f: 'Doctor', t: 'Hospital', l: '执业医院', p: false, n: 1821846 },
    { k: 'EVENT_SPEAKER', f: 'AcademicEvent', t: 'Doctor', l: '讲者', p: false, n: 473 },
    { k: 'EVENT_SPONSOR', f: 'AcademicEvent', t: 'Company', l: '主办药企', p: true, n: 0 },
    { k: 'EVENT_DRUG', f: 'AcademicEvent', t: 'Drug', l: '活动涉及药物', p: true, n: 0 },
    { k: 'LIT_DRUG', f: 'Literature', t: 'Drug', l: '文献涉及药物', p: false, n: 12386 },
    { k: 'LIT_TARGET', f: 'Literature', t: 'Target', l: '文献涉及靶点', p: true, n: 0 },
    { k: 'LIT_TRIAL', f: 'Literature', t: 'ClinicalTrial', l: '报告试验结果', p: true, n: 0 },
    { k: 'LIT_AUTHOR', f: 'Literature', t: 'Doctor', l: '作者', p: true, n: 0 },
    { k: 'ICSR_DRUG', f: 'SafetyReport', t: 'Drug', l: '可疑药物', p: true, n: 0 },
    { k: 'ICSR_EVENT', f: 'SafetyReport', t: 'AdverseEvent', l: '报告事件', p: true, n: 0 },
    { k: 'ICSR_MAH', f: 'SafetyReport', t: 'Company', l: '报告持有人', p: true, n: 0 },
    { k: 'ICSR_LIT', f: 'SafetyReport', t: 'Literature', l: '文献来源', p: true, n: 0 },
    { k: 'SIGNAL_DRUG', f: 'SafetySignal', t: 'Drug', l: '信号药物', p: false, n: 595234 },
    { k: 'SIGNAL_EVENT', f: 'SafetySignal', t: 'AdverseEvent', l: '信号事件', p: false, n: 595234 },
    { k: 'PRODUCT_DRUG', f: 'Product', t: 'Drug', l: '对应药物', p: true, n: 0 },
    { k: 'AGENCY_PARENT', f: 'HealthAgency', t: 'HealthAgency', l: '上级主管部门', p: true, n: 0 },
    { k: 'POLICY_ISSUER', f: 'Policy', t: 'HealthAgency', l: '发布部门', p: false, n: 4244 },
    { k: 'POLICY_DRUG', f: 'Policy', t: 'Drug', l: '政策涉及药物', p: true, n: 0 },
    { k: 'POLICY_INDICATION', f: 'Policy', t: 'Indication', l: '政策涉及疾病', p: true, n: 0 },
    { k: 'REIMB_ISSUER', f: 'Reimbursement', t: 'HealthAgency', l: '医保目录发布部门', p: false, n: 3902 },
    { k: 'APPROVAL_ISSUER', f: 'Approval', t: 'HealthAgency', l: '批准部门', p: false, n: 6661 },
    { k: 'HOSPITAL_AUTHORITY', f: 'Hospital', t: 'HealthAgency', l: '主管卫健委', p: true, n: 0 },
    { k: 'VBP_ORGANIZER', f: 'VolumeProcurement', t: 'HealthAgency', l: '集采组织部门', p: true, n: 0 },
    { k: 'VBP_DRUG', f: 'VolumeProcurement', t: 'Drug', l: '集采品种', p: false, n: 472 },
    { k: 'VBP_WINNER', f: 'VolumeProcurement', t: 'Company', l: '中选企业', p: false, n: 1430 },
    { k: 'FORM_OF', f: 'CrystalForm', t: 'Compound', l: '晶型所属化合物', p: true, n: 0 },
    { k: 'PATENT_FORM', f: 'Patent', t: 'CrystalForm', l: '保护晶型', p: true, n: 0 },
    { k: 'PATENT_INDICATION', f: 'Patent', t: 'Indication', l: '用途专利保护适应症', p: false, n: 223707 },
    { k: 'LIT_INDICATION', f: 'Literature', t: 'Indication', l: '文献讲哪个病', p: true, n: 0 },
    { k: 'GUIDELINE_INDICATION', f: 'Guideline', t: 'Indication', l: '指南针对疾病', p: false, n: 2226 },
    { k: 'GUIDELINE_DRUG', f: 'Guideline', t: 'Drug', l: '指南推荐药物', p: true, n: 0 },
    { k: 'GUIDELINE_CITES', f: 'Guideline', t: 'Literature', l: '推荐条目引用文献', p: true, n: 0 },
    { k: 'RULE_SOURCE', f: 'ComplianceRule', t: 'Policy', l: '规则出自条款', p: true, n: 0 },
    { k: 'LISTING_PATENT', f: 'PatentListing', t: 'Patent', l: '登记的专利', p: false, n: 281 },
    { k: 'LISTING_DRUG', f: 'PatentListing', t: 'Drug', l: '登记的药品', p: false, n: 6880 },
    { k: 'LISTING_RULE', f: 'PatentListing', t: 'ComplianceRule', l: '适用规则', p: true, n: 0 },
    { k: 'APPLICATION_DECLARES', f: 'RegulatoryApplication', t: 'PatentListing', l: '专利声明', p: false, n: 8301 },
    { k: 'APPLICATION_DRUG', f: 'RegulatoryApplication', t: 'Drug', l: '申报药物', p: false, n: 23115 },
    { k: 'APPLICANT', f: 'RegulatoryApplication', t: 'Company', l: '申请人', p: false, n: 14669 },
    { k: 'APPLICATION_INDICATION', f: 'RegulatoryApplication', t: 'Indication', l: '申报适应症', p: true, n: 0 },
    { k: 'APPLICATION_TRIAL', f: 'RegulatoryApplication', t: 'ClinicalTrial', l: '申报依据的试验', p: true, n: 0 },
    { k: 'APPLICATION_APPROVAL', f: 'RegulatoryApplication', t: 'Approval', l: '获得批准', p: true, n: 0 },
    { k: 'LABEL_DRUG', f: 'DrugLabel', t: 'Drug', l: '说明书所属药物', p: false, n: 26395 },
    { k: 'LABEL_APPROVAL', f: 'DrugLabel', t: 'Approval', l: '说明书对应批准', p: true, n: 0 },
    { k: 'LABEL_INDICATION', f: 'DrugLabel', t: 'Indication', l: '说明书适应症', p: true, n: 0 },
    { k: 'CLAIM_DRUG', f: 'MarketingContent', t: 'Drug', l: '主张涉及药物', p: true, n: 0 },
    { k: 'CLAIM_INDICATION', f: 'MarketingContent', t: 'Indication', l: '所属治疗领域', p: true, n: 0 },
    { k: 'CLAIM_LIT', f: 'MarketingContent', t: 'Literature', l: '证据：文献段落', p: true, n: 0 },
    { k: 'CLAIM_GUIDELINE', f: 'MarketingContent', t: 'Guideline', l: '证据：指南推荐', p: true, n: 0 },
    { k: 'CLAIM_LABEL', f: 'MarketingContent', t: 'DrugLabel', l: '证据：说明书章节', p: true, n: 0 },
    { k: 'CLAIM_RULE', f: 'MarketingContent', t: 'ComplianceRule', l: '合规检查', p: true, n: 0 },
    { k: 'CONTENT_CUSTOMER', f: 'MarketingContent', t: 'Company', l: '内容所属客户', p: true, n: 0 },
    { k: 'EVENT_CONTENT', f: 'AcademicEvent', t: 'MarketingContent', l: '活动使用内容', p: true, n: 0 },
    { k: 'EVENT_PARTICIPANT', f: 'AcademicEvent', t: 'Doctor', l: '参与医生', p: true, n: 0 },
    { k: 'SOLUTION_CUSTOMER', f: 'ClientSolution', t: 'Company', l: '方案所属客户', p: true, n: 0 },
    { k: 'SOLUTION_COMPOUND', f: 'ClientSolution', t: 'Compound', l: '客户分子', p: true, n: 0 },
    { k: 'SOLUTION_FORM', f: 'ClientSolution', t: 'CrystalForm', l: '客户晶型', p: true, n: 0 },
    { k: 'SOLUTION_INDICATION', f: 'ClientSolution', t: 'Indication', l: '方案用途', p: true, n: 0 },
    { k: 'FTO_SOLUTION', f: 'FtoOpinion', t: 'ClientSolution', l: 'FTO 评估对象', p: true, n: 0 },
    { k: 'SALES_DRUG', f: 'SalesRecord', t: 'Drug', l: '销售药品', p: true, n: 0 },
    { k: 'SALES_HOSPITAL', f: 'SalesRecord', t: 'Hospital', l: '卖到哪家医院', p: true, n: 0 },
    { k: 'DEPT_OF', f: 'Department', t: 'Hospital', l: '所属医院', p: false, n: 581461 },
    { k: 'DOCTOR_DEPT', f: 'Doctor', t: 'Department', l: '所在科室', p: false, n: 2639134 },
    { k: 'DEPT_AREA', f: 'Department', t: 'Indication', l: '科室疾病领域', p: true, n: 0 },
    { k: 'DOCTOR_SPECIALTY', f: 'Doctor', t: 'Indication', l: '医生擅长病种', p: false, n: 936873 },
    { k: 'EXPERT_IS_DOCTOR', f: 'Expert', t: 'Doctor', l: '对应医生', p: true, n: 0 },
    { k: 'EXPERT_AT_HOSPITAL', f: 'Expert', t: 'Hospital', l: '任职医院', p: false, n: 358 },
    { k: 'EXPERT_AT_INSTITUTION', f: 'Expert', t: 'ResearchInstitution', l: '任职科研机构', p: false, n: 13 },
    { k: 'EXPERT_AREA', f: 'Expert', t: 'Indication', l: '专家领域', p: true, n: 0 },
    { k: 'EXPERT_GUIDELINE', f: 'Expert', t: 'Guideline', l: '指南执笔', p: true, n: 0 },
    { k: 'EXPERT_SOCIETY', f: 'Expert', t: 'Society', l: '学会任职', p: false, n: 1876 },
    { k: 'EXPERT_ADVISES', f: 'Expert', t: 'Company', l: '顾问', p: true, n: 0 },
    { k: 'LIT_EXPERT', f: 'Literature', t: 'Expert', l: '文献作者（专家）', p: true, n: 0 },
    { k: 'EVENT_EXPERT', f: 'AcademicEvent', t: 'Expert', l: '活动讲者（专家）', p: false, n: 7636 },
    { k: 'INSTITUTION_PARENT', f: 'ResearchInstitution', t: 'ResearchInstitution', l: '上级机构', p: false, n: 2572 },
    { k: 'INSTITUTION_HOSPITAL', f: 'ResearchInstitution', t: 'Hospital', l: '附属医院', p: false, n: 3058 },
    { k: 'INSTITUTION_OWNS_PATENT', f: 'Patent', t: 'ResearchInstitution', l: '专利权人（科研机构）', p: false, n: 123531 },
    { k: 'INSTITUTION_TARGET', f: 'ResearchInstitution', t: 'Target', l: '研究靶点', p: true, n: 0 },
    { k: 'INSTITUTION_TRIAL', f: 'ClinicalTrial', t: 'ResearchInstitution', l: '参与试验', p: false, n: 2284 },
    { k: 'INSTITUTION_DEAL', f: 'Deal', t: 'ResearchInstitution', l: '交易方（科研机构）', p: true, n: 0 },
    { k: 'LIT_INSTITUTION', f: 'Literature', t: 'ResearchInstitution', l: '作者单位', p: true, n: 0 },
    { k: 'GUIDELINE_SOCIETY', f: 'Guideline', t: 'Society', l: '发布学会', p: false, n: 3143 },
    { k: 'EVENT_SOCIETY', f: 'AcademicEvent', t: 'Society', l: '主办社会组织', p: true, n: 0 },
    { k: 'SOCIETY_MEMBER', f: 'Society', t: 'Company', l: '会员企业', p: true, n: 0 },
    { k: 'SOCIETY_SUPERVISOR', f: 'Society', t: 'HealthAgency', l: '业务主管单位', p: true, n: 0 },
    { k: 'SOCIETY_FUNDS_TRIAL', f: 'Society', t: 'ClinicalTrial', l: '资助试验', p: true, n: 0 },
    { k: 'SOCIETY_FUNDS_INSTITUTION', f: 'Society', t: 'ResearchInstitution', l: '资助科研机构', p: true, n: 0 },
    { k: 'REGISTRATION_DEVICE', f: 'DeviceRegistration', t: 'MedicalDevice', l: '注册的器械', p: false, n: 590633 },
    { k: 'REGISTRANT', f: 'DeviceRegistration', t: 'Company', l: '注册人', p: false, n: 9936 },
    { k: 'REGISTRATION_ISSUER', f: 'DeviceRegistration', t: 'HealthAgency', l: '发证部门', p: false, n: 399075 },
    { k: 'DEVICE_CATEGORY', f: 'MedicalDevice', t: 'DeviceCategory', l: '所属分类', p: false, n: 362159 },
    { k: 'CATEGORY_PARENT', f: 'DeviceCategory', t: 'DeviceCategory', l: '上级分类', p: false, n: 6883 },
    { k: 'MODEL_OF', f: 'DeviceModel', t: 'MedicalDevice', l: '型号所属器械', p: false, n: 1584249 },
    { k: 'DEVICE_INDICATION', f: 'MedicalDevice', t: 'Indication', l: '适用范围（疾病）', p: true, n: 0 },
    { k: 'DEVICE_STANDARD', f: 'MedicalDevice', t: 'Standard', l: '执行标准', p: true, n: 0 },
    { k: 'PATENT_DEVICE', f: 'Patent', t: 'MedicalDevice', l: '保护器械', p: true, n: 0 },
    { k: 'TRIAL_DEVICE', f: 'ClinicalTrial', t: 'MedicalDevice', l: '试验器械', p: true, n: 0 },
    { k: 'APPLICATION_DEVICE', f: 'RegulatoryApplication', t: 'MedicalDevice', l: '申报器械', p: true, n: 0 },
    { k: 'DAE_DEVICE', f: 'DeviceAdverseEvent', t: 'MedicalDevice', l: '涉及器械', p: false, n: 14897 },
    { k: 'DAE_HOSPITAL', f: 'DeviceAdverseEvent', t: 'Hospital', l: '报告医院', p: true, n: 0 },
    { k: 'RECALL_DEVICE', f: 'DeviceRecall', t: 'MedicalDevice', l: '召回器械', p: false, n: 136 },
    { k: 'RECALL_COMPANY', f: 'DeviceRecall', t: 'Company', l: '召回企业', p: false, n: 1413 },
    { k: 'VBP_DEVICE', f: 'VolumeProcurement', t: 'MedicalDevice', l: '集采耗材', p: true, n: 0 },
    { k: 'SALES_DEVICE', f: 'SalesRecord', t: 'MedicalDevice', l: '销售器械', p: true, n: 0 },
    { k: 'POLICY_DEVICE', f: 'Policy', t: 'MedicalDevice', l: '政策涉及器械', p: true, n: 0 },
    { k: 'DEAL_DEVICE', f: 'Deal', t: 'MedicalDevice', l: '交易器械', p: true, n: 0 },
    { k: 'DEVICE_DRUG', f: 'MedicalDevice', t: 'Drug', l: '药械组合 / 伴随诊断', p: true, n: 0 },
    { k: 'DEVICE_TARGET', f: 'MedicalDevice', t: 'Target', l: '检测靶点', p: true, n: 0 },
    { k: 'PRICE_DRUG', f: 'PriceRecord', t: 'Drug', l: '药品价格', p: true, n: 0 },
    { k: 'PRICE_DEVICE', f: 'PriceRecord', t: 'MedicalDevice', l: '器械价格', p: true, n: 0 },
    { k: 'PRICE_COMPANY', f: 'PriceRecord', t: 'Company', l: '报价企业', p: true, n: 0 },
    { k: 'PRICE_ISSUER', f: 'PriceRecord', t: 'HealthAgency', l: '公布部门', p: true, n: 0 },
    { k: 'PRICE_PROCUREMENT', f: 'PriceRecord', t: 'VolumeProcurement', l: '来自集采', p: true, n: 0 },
    { k: 'EXCLUSIVITY_DRUG', f: 'Exclusivity', t: 'Drug', l: '独占药物', p: false, n: 1406 },
    { k: 'EXCLUSIVITY_LISTING', f: 'Exclusivity', t: 'PatentListing', l: '所在登记', p: false, n: 10430 },
    { k: 'EXCLUSIVITY_APPLICATION', f: 'Exclusivity', t: 'RegulatoryApplication', l: '触发申请', p: false, n: 1635 },
    { k: 'EXCLUSIVITY_PATENT', f: 'Exclusivity', t: 'Patent', l: '补充保护的专利', p: true, n: 0 },
    { k: 'CLAUSE_OF', f: 'PolicyClause', t: 'Policy', l: '所属法规', p: true, n: 0 },
    { k: 'RULE_CLAUSE', f: 'ComplianceRule', t: 'PolicyClause', l: '规则出自条款（条款级）', p: true, n: 0 },
    { k: 'POLICY_EVENT_OF', f: 'PolicyEvent', t: 'Policy', l: '事件所属政策', p: true, n: 0 },
    { k: 'POLICY_EVENT_AGENCY', f: 'PolicyEvent', t: 'HealthAgency', l: '事件发布部门', p: true, n: 0 },
    { k: 'POLICY_AMENDS', f: 'Policy', t: 'Policy', l: '修订 / 废止', p: true, n: 0 },
    { k: 'INDICATION_DISEASE', f: 'Indication', t: 'Disease', l: '对应疾病', p: false, n: 3478 },
    { k: 'DISEASE_PARENT', f: 'Disease', t: 'Disease', l: '上级疾病', p: false, n: 5099 },
    { k: 'LIT_DISEASE', f: 'Literature', t: 'Disease', l: '文献涉及疾病', p: true, n: 0 },
    { k: 'GUIDELINE_DISEASE', f: 'Guideline', t: 'Disease', l: '指南针对疾病（主数据）', p: false, n: 2261 },
    { k: 'TRIAL_CONDITION', f: 'ClinicalTrial', t: 'Disease', l: '试验疾病', p: false, n: 1081154 },
    { k: 'TARGET_DISEASE', f: 'Target', t: 'Disease', l: '靶点关联疾病（主数据）', p: true, n: 0 },
    { k: 'DISEASE_ANATOMY', f: 'Disease', t: 'Anatomy', l: '病变部位', p: true, n: 0 },
    { k: 'DRUG_BIOLOGIC', f: 'Drug', t: 'BiologicMolecule', l: '活性成分（生物大分子）', p: false, n: 402 },
    { k: 'BIOSIMILAR_OF', f: 'Drug', t: 'Drug', l: '生物类似药参照药', p: true, n: 0 },
    { k: 'BIOLOGIC_TARGET', f: 'BiologicMolecule', t: 'Target', l: '结合靶点', p: true, n: 0 },
    { k: 'PATENT_BIOLOGIC', f: 'Patent', t: 'BiologicMolecule', l: '保护生物大分子', p: true, n: 0 },
    { k: 'APPLICATION_AGENCY', f: 'RegulatoryApplication', t: 'HealthAgency', l: '受理机构', p: false, n: 28315 },
    { k: 'LABEL_AGENCY', f: 'DrugLabel', t: 'HealthAgency', l: '说明书核准机构', p: false, n: 138001 },
    { k: 'LISTING_AGENCY', f: 'PatentListing', t: 'HealthAgency', l: '登记机构', p: false, n: 8301 },
    { k: 'CASE_DISEASE', f: 'MedicalCase', t: 'Disease', l: '病例疾病', p: true, n: 0 },
    { k: 'CASE_DRUG', f: 'MedicalCase', t: 'Drug', l: '病例用药', p: true, n: 0 },
    { k: 'CASE_DEVICE', f: 'MedicalCase', t: 'MedicalDevice', l: '病例用械', p: true, n: 0 },
    { k: 'CASE_HOSPITAL', f: 'MedicalCase', t: 'Hospital', l: '病例医院', p: true, n: 0 },
    { k: 'CASE_DOCTOR', f: 'MedicalCase', t: 'Doctor', l: '病例医生', p: true, n: 0 },
    { k: 'EVENT_CASE', f: 'AcademicEvent', t: 'MedicalCase', l: '活动病例', p: true, n: 0 },
    { k: 'CASE_LIT', f: 'MedicalCase', t: 'Literature', l: '病例出处', p: true, n: 0 },
    { k: 'SAFETY_CASE', f: 'SafetyReport', t: 'MedicalCase', l: '安全报告对应病例', p: true, n: 0 },
    { k: 'GENE_ENCODES', f: 'Gene', t: 'Protein', l: '编码蛋白', p: false, n: 5103 },
    { k: 'TARGET_GENE', f: 'Target', t: 'Gene', l: '靶点基因', p: false, n: 7045 },
    { k: 'TARGET_PROTEIN', f: 'Target', t: 'Protein', l: '靶点蛋白', p: false, n: 3541 },
    { k: 'PROTEIN_DOMAIN', f: 'Protein', t: 'ProteinDomain', l: '含结构域', p: false, n: 21544 },
    { k: 'PROTEIN_PATHWAY', f: 'Protein', t: 'Pathway', l: '参与通路（蛋白）', p: false, n: 78927 },
    { k: 'GENE_PATHWAY', f: 'Gene', t: 'Pathway', l: '参与通路（基因）', p: false, n: 52698 },
    { k: 'GENE_DISEASE', f: 'Gene', t: 'Disease', l: '基因关联疾病', p: true, n: 0 },
    { k: 'PROTEIN_TAXON', f: 'Protein', t: 'Taxonomy', l: '所属物种', p: false, n: 11389 },
    { k: 'GENE_TAXON', f: 'Gene', t: 'Taxonomy', l: '基因所属物种', p: false, n: 8596 },
    { k: 'COMPOUND_PATHWAY', f: 'Compound', t: 'Pathway', l: '化合物参与通路', p: true, n: 0 },
    { k: 'ASSAY_TARGET', f: 'BioAssay', t: 'Protein', l: '实验靶标', p: false, n: 68242 },
    { k: 'ASSAY_CELLLINE', f: 'BioAssay', t: 'CellLine', l: '实验细胞系', p: false, n: 35130 },
    { k: 'ASSAY_LIT', f: 'BioAssay', t: 'Literature', l: '实验出处', p: true, n: 0 },
    { k: 'RESULT_OF', f: 'ActivityResult', t: 'BioAssay', l: '所属实验', p: false, n: 211753 },
    { k: 'RESULT_COMPOUND', f: 'ActivityResult', t: 'Compound', l: '受试化合物', p: true, n: 0 },
    { k: 'RESULT_BIOLOGIC', f: 'ActivityResult', t: 'BiologicMolecule', l: '受试生物大分子', p: false, n: 2 },
    { k: 'CELLLINE_DISEASE', f: 'CellLine', t: 'Disease', l: '细胞系疾病来源', p: true, n: 0 },
    { k: 'CELLLINE_ANATOMY', f: 'CellLine', t: 'Anatomy', l: '细胞系组织来源', p: false, n: 88 },
    { k: 'CELLLINE_TAXON', f: 'CellLine', t: 'Taxonomy', l: '细胞系物种', p: false, n: 1952 },
    { k: 'LIT_GENE', f: 'Literature', t: 'Gene', l: '文献涉及基因', p: true, n: 0 },
    { k: 'LIT_COMPOUND', f: 'Literature', t: 'Compound', l: '文献涉及化合物', p: true, n: 0 },
    { k: 'LIT_GRANT', f: 'Literature', t: 'Grant', l: '受资助', p: true, n: 0 },
    { k: 'GRANT_INSTITUTION', f: 'Grant', t: 'ResearchInstitution', l: '承担机构', p: false, n: 94187 },
    { k: 'GRANT_EXPERT', f: 'Grant', t: 'Expert', l: '项目负责人', p: true, n: 0 },
    { k: 'CONF_SOCIETY', f: 'Conference', t: 'Society', l: '主办学会', p: false, n: 935 },
    { k: 'CONF_SPEAKER', f: 'Conference', t: 'Expert', l: '会议讲者', p: false, n: 6036 },
    { k: 'CONF_DISEASE', f: 'Conference', t: 'Disease', l: '会议领域', p: true, n: 0 },
    { k: 'LIT_CONFERENCE', f: 'Literature', t: 'Conference', l: '会议摘要出处', p: true, n: 0 },
    { k: 'CONF_SPONSOR', f: 'Conference', t: 'Company', l: '赞助企业', p: true, n: 0 },
    { k: 'POPSCI_DISEASE', f: 'PopSciContent', t: 'Disease', l: '科普疾病', p: false, n: 41645 },
    { k: 'POPSCI_DRUG', f: 'PopSciContent', t: 'Drug', l: '科普药物', p: true, n: 0 },
    { k: 'POPSCI_AUTHOR', f: 'PopSciContent', t: 'Doctor', l: '科普作者 / 审核医生', p: false, n: 129965 },
    { k: 'POPSCI_SPONSOR', f: 'PopSciContent', t: 'Company', l: '科普出品方', p: true, n: 0 },
    { k: 'POPSCI_EVENT', f: 'PopSciContent', t: 'AcademicEvent', l: '所属活动', p: true, n: 0 },
    { k: 'CONSULT_DISEASE', f: 'Consultation', t: 'Disease', l: '问诊疾病', p: true, n: 0 },
    { k: 'CONSULT_DOCTOR', f: 'Consultation', t: 'Doctor', l: '接诊医生', p: true, n: 0 },
    { k: 'CONSULT_HOSPITAL', f: 'Consultation', t: 'Hospital', l: '互联网医院', p: true, n: 0 },
    { k: 'CONSULT_DRUG', f: 'Consultation', t: 'Drug', l: '处方药品', p: true, n: 0 },
    { k: 'METRIC_POPSCI', f: 'AccessMetric', t: 'PopSciContent', l: '访问的科普内容', p: true, n: 0 },
    { k: 'METRIC_CONTENT', f: 'AccessMetric', t: 'MarketingContent', l: '访问的营销内容', p: true, n: 0 },
    { k: 'METRIC_DRUG', f: 'AccessMetric', t: 'Drug', l: '访问涉及药物', p: true, n: 0 },
    { k: 'METRIC_DISEASE', f: 'AccessMetric', t: 'Disease', l: '访问涉及疾病', p: true, n: 0 },
    { k: 'BIOMARKER_GENE', f: 'Biomarker', t: 'Gene', l: '标志物基因', p: false, n: 6 },
    { k: 'BIOMARKER_DISEASE', f: 'Biomarker', t: 'Disease', l: '标志物疾病', p: false, n: 34 },
    { k: 'TRIAL_BIOMARKER', f: 'ClinicalTrial', t: 'Biomarker', l: '试验标志物', p: true, n: 0 },
    { k: 'DEVICE_BIOMARKER', f: 'MedicalDevice', t: 'Biomarker', l: '检测标志物', p: true, n: 0 },
    { k: 'DRUG_BIOMARKER', f: 'Drug', t: 'Biomarker', l: '用药标志物', p: true, n: 0 },
    { k: 'PRECLIN_DRUG', f: 'PreclinicalStudy', t: 'Drug', l: '临床前研究药物', p: true, n: 0 },
    { k: 'PRECLIN_CRO', f: 'PreclinicalStudy', t: 'Company', l: '承担机构', p: true, n: 0 },
    { k: 'PRECLIN_LIT', f: 'PreclinicalStudy', t: 'Literature', l: '研究出处', p: true, n: 0 },
    { k: 'TRIAL_CRO', f: 'ClinicalTrial', t: 'Company', l: 'CRO', p: true, n: 0 },
    { k: 'TRIAL_INVESTIGATOR', f: 'ClinicalTrial', t: 'Doctor', l: '研究者', p: false, n: 152647 },
    { k: 'RESULT_TRIAL', f: 'TrialResult', t: 'ClinicalTrial', l: '结果所属试验', p: false, n: 9114 },
    { k: 'RESULT_ENDPOINT', f: 'TrialResult', t: 'Endpoint', l: '结果终点', p: true, n: 0 },
    { k: 'RESULT_LIT', f: 'TrialResult', t: 'Literature', l: '结果出处（文献）', p: true, n: 0 },
    { k: 'RESULT_CONFERENCE', f: 'TrialResult', t: 'Conference', l: '结果发布会议', p: true, n: 0 },
    { k: 'DESIGNATION_DRUG', f: 'RegulatoryDesignation', t: 'Drug', l: '资格药物', p: false, n: 15334 },
    { k: 'DESIGNATION_INDICATION', f: 'RegulatoryDesignation', t: 'Indication', l: '资格适应症', p: false, n: 4527 },
    { k: 'DESIGNATION_APPLICATION', f: 'RegulatoryDesignation', t: 'RegulatoryApplication', l: '资格对应申请', p: true, n: 0 },
    { k: 'DESIGNATION_AGENCY', f: 'RegulatoryDesignation', t: 'HealthAgency', l: '授予机构', p: false, n: 13673 },
    { k: 'REVIEW_EVENT_OF', f: 'ReviewEvent', t: 'RegulatoryApplication', l: '事件所属申请', p: true, n: 0 },
    { k: 'PRODUCT_OF', f: 'DrugProduct', t: 'Drug', l: '制剂所属药物', p: false, n: 97765 },
    { k: 'PRODUCT_APPROVAL', f: 'DrugProduct', t: 'Approval', l: '制剂批准', p: false, n: 482 },
    { k: 'MANUFACTURED_AT', f: 'DrugProduct', t: 'ManufacturingSite', l: '生产场地', p: true, n: 0 },
    { k: 'MANUFACTURER', f: 'DrugProduct', t: 'Company', l: '生产企业', p: false, n: 110813 },
    { k: 'SITE_OWNER', f: 'ManufacturingSite', t: 'Company', l: '场地所属企业', p: false, n: 535 },
    { k: 'INSPECTION_SITE', f: 'GmpInspection', t: 'ManufacturingSite', l: '受检场地', p: true, n: 0 },
    { k: 'INSPECTION_AGENCY', f: 'GmpInspection', t: 'HealthAgency', l: '检查机构', p: true, n: 0 },
    { k: 'DMF_HOLDER', f: 'DmfFiling', t: 'Company', l: '登记人', p: true, n: 0 },
    { k: 'DMF_COMPOUND', f: 'DmfFiling', t: 'Compound', l: '登记原料药', p: true, n: 0 },
    { k: 'PRODUCT_DMF', f: 'DrugProduct', t: 'DmfFiling', l: '关联审评的原辅包', p: true, n: 0 },
    { k: 'REFERENCE_PRODUCT', f: 'DrugProduct', t: 'DrugProduct', l: '参比制剂', p: true, n: 0 },
    { k: 'REIMB_CATALOG', f: 'Reimbursement', t: 'ReimbursementCatalog', l: '所属医保目录', p: false, n: 3902 },
    { k: 'CATALOG_ISSUER', f: 'ReimbursementCatalog', t: 'HealthAgency', l: '目录发布部门', p: false, n: 2 },
    { k: 'LISTING_PRODUCT', f: 'HospitalListing', t: 'DrugProduct', l: '准入制剂', p: true, n: 0 },
    { k: 'LISTING_HOSPITAL', f: 'HospitalListing', t: 'Hospital', l: '进院医院', p: true, n: 0 },
    { k: 'LISTING_PLATFORM', f: 'HospitalListing', t: 'HealthAgency', l: '挂网平台', p: true, n: 0 },
    { k: 'GROUP_DISEASE', f: 'PaymentGroup', t: 'Disease', l: '病组疾病', p: false, n: 12301 },
    { k: 'GROUP_AGENCY', f: 'PaymentGroup', t: 'HealthAgency', l: '病组发布部门', p: false, n: 10589 },
    { k: 'GROUP_POLICY', f: 'PaymentGroup', t: 'Policy', l: '病组依据政策', p: true, n: 0 },
    { k: 'PRESC_DRUG', f: 'PrescriptionStat', t: 'Drug', l: '处方药品', p: true, n: 0 },
    { k: 'PRESC_HOSPITAL', f: 'PrescriptionStat', t: 'Hospital', l: '处方医院', p: true, n: 0 },
    { k: 'PRESC_DEPT', f: 'PrescriptionStat', t: 'Department', l: '处方科室', p: true, n: 0 },
    { k: 'PRICE_PRODUCT', f: 'PriceRecord', t: 'DrugProduct', l: '制剂价格', p: true, n: 0 },
    { k: 'SALES_PRODUCT', f: 'SalesRecord', t: 'DrugProduct', l: '销售制剂', p: true, n: 0 },
    { k: 'REP_COMPANY', f: 'SalesRep', t: 'Company', l: '所属企业', p: true, n: 0 },
    { k: 'INTERACTION_DOCTOR', f: 'InteractionRecord', t: 'Doctor', l: '互动医生', p: true, n: 0 },
    { k: 'INTERACTION_REP', f: 'InteractionRecord', t: 'SalesRep', l: '互动代表', p: true, n: 0 },
    { k: 'INTERACTION_CONTENT', f: 'InteractionRecord', t: 'MarketingContent', l: '互动内容', p: true, n: 0 },
    { k: 'INTERACTION_DRUG', f: 'InteractionRecord', t: 'Drug', l: '互动产品', p: true, n: 0 },
    { k: 'OUTLET_SELLS', f: 'RetailOutlet', t: 'DrugProduct', l: '终端在售', p: true, n: 0 },
    { k: 'DISTRIBUTES', f: 'Company', t: 'DrugProduct', l: '经销', p: true, n: 0 },
    { k: 'COMPETES_WITH', f: 'Drug', t: 'Drug', l: '竞品', p: true, n: 0 },
    { k: 'POPULATION_DISEASE', f: 'PatientPopulation', t: 'Disease', l: '人群疾病', p: false, n: 197 },
    { k: 'PATIENT_ORG_DISEASE', f: 'Society', t: 'Disease', l: '患者组织关注疾病', p: true, n: 0 },
    { k: 'RMP_DRUG', f: 'RiskManagementPlan', t: 'Drug', l: '计划所属药物', p: true, n: 0 },
    { k: 'RMP_SIGNAL', f: 'RiskManagementPlan', t: 'SafetySignal', l: '计划覆盖信号', p: true, n: 0 },
    { k: 'LABELCHANGE_LABEL', f: 'LabelChange', t: 'DrugLabel', l: '变更的说明书', p: true, n: 0 },
    { k: 'LABELCHANGE_SIGNAL', f: 'LabelChange', t: 'SafetySignal', l: '变更起因（信号）', p: true, n: 0 },
    { k: 'DRUGRECALL_PRODUCT', f: 'DrugRecall', t: 'DrugProduct', l: '召回制剂', p: false, n: 8248 },
    { k: 'DRUGRECALL_COMPANY', f: 'DrugRecall', t: 'Company', l: '召回企业', p: false, n: 3599 },
    { k: 'REPORTED_BY', f: 'SafetyReport', t: 'Doctor', l: '报告人（医生）', p: true, n: 0 },
    { k: 'PLE_PATENT', f: 'PatentLegalEvent', t: 'Patent', l: '涉及专利', p: false, n: 966178 },
    { k: 'PLE_PARTY', f: 'PatentLegalEvent', t: 'Company', l: '当事人', p: true, n: 0 },
    { k: 'PLE_APPLICATION', f: 'PatentLegalEvent', t: 'RegulatoryApplication', l: '涉及申请', p: true, n: 0 },
    { k: 'DOCTOR_DISEASE', f: 'Doctor', t: 'Disease', l: '擅长疾病', p: true, n: 0 },
    { k: 'DOCTOR_GUIDELINE', f: 'Doctor', t: 'Guideline', l: '指南编写', p: true, n: 0 },
    { k: 'DOCTOR_INVENTOR', f: 'Patent', t: 'Doctor', l: '专利发明人', p: true, n: 0 },
    { k: 'DOCTOR_SOCIETY', f: 'Doctor', t: 'Society', l: '学会任职（医生）', p: true, n: 0 },
    { k: 'GRANT_DOCTOR', f: 'Grant', t: 'Doctor', l: '基金负责人（医生）', p: false, n: 16632 },
    { k: 'MENTOR_OF', f: 'Doctor', t: 'Doctor', l: '师承', p: true, n: 0 },
    { k: 'COLLABORATES_WITH', f: 'Doctor', t: 'Doctor', l: '合作者', p: true, n: 0 },
    { k: 'EVENT_ATTENDEE', f: 'AcademicEvent', t: 'Doctor', l: '听众', p: true, n: 0 },
    { k: 'CONTENT_REACH', f: 'MarketingContent', t: 'Doctor', l: '内容触达', p: true, n: 0 },
    { k: 'HONORARIUM_DOCTOR', f: 'HonorariumRecord', t: 'Doctor', l: '收款医生', p: true, n: 0 },
    { k: 'HONORARIUM_PAYER', f: 'HonorariumRecord', t: 'Company', l: '支付方', p: true, n: 0 },
    { k: 'HONORARIUM_EVENT', f: 'HonorariumRecord', t: 'AcademicEvent', l: '对应活动', p: true, n: 0 },
    { k: 'DISCLOSURE_DOCTOR', f: 'PaymentDisclosure', t: 'Doctor', l: '披露医生', p: true, n: 0 },
    { k: 'DISCLOSURE_PAYER', f: 'PaymentDisclosure', t: 'Company', l: '披露支付方', p: true, n: 0 },
    { k: 'SANCTION_DOCTOR', f: 'SanctionRecord', t: 'Doctor', l: '受处罚医生', p: true, n: 0 },
    { k: 'SANCTION_HOSPITAL', f: 'SanctionRecord', t: 'Hospital', l: '受处罚医院', p: true, n: 0 },
    { k: 'SANCTION_COMPANY', f: 'SanctionRecord', t: 'Company', l: '受处罚企业', p: false, n: 2969 },
    { k: 'SANCTION_AGENCY', f: 'SanctionRecord', t: 'HealthAgency', l: '处罚机关', p: false, n: 535 },
    { k: 'COMPANY_TARGET', f: 'Company', t: 'Target', l: '研发靶点', p: false, n: 42739 },
    { k: 'DEVEVENT_DRUG', f: 'DrugEvent', t: 'Drug', l: '动态涉及药物', p: false, n: 434696 },
    { k: 'DEVEVENT_INDICATION', f: 'DrugEvent', t: 'Indication', l: '动态涉及适应症', p: false, n: 1507963 },
    { k: 'DEVEVENT_TARGET', f: 'DrugEvent', t: 'Target', l: '动态涉及靶点', p: false, n: 88690 },
    { k: 'DRUG_INDICATION', f: 'Drug', t: 'Indication', l: '已知适应症', p: false, n: 39520 },
    { k: 'FORMULA_INGREDIENT', f: 'TcmFormulation', t: 'TcmMaterial', l: '处方组成', p: false, n: 12125 },
    { k: 'FORMULA_INDICATION', f: 'TcmFormulation', t: 'Indication', l: '主治', p: false, n: 1007 },
    { k: 'TCM_INDICATION', f: 'TcmMaterial', t: 'Indication', l: '主治', p: false, n: 1900 },
    { k: 'MATERIAL_COMPONENT', f: 'TcmMaterial', t: 'Compound', l: '主要化学成分', p: false, n: 2568 },
    { k: 'FORMULA_DRUG', f: 'TcmFormulation', t: 'Drug', l: '对应药物', p: false, n: 2 },
    { k: 'PATENT_TARGET', f: 'Patent', t: 'Target', l: '涉及靶点', p: false, n: 72621 },
    { k: 'CONF_PARTICIPANT', f: 'Conference', t: 'Doctor', l: '参加会议', p: false, n: 1159273 },
    { k: 'GRANT_HOSPITAL', f: 'Grant', t: 'Hospital', l: '依托医院', p: false, n: 5840 },
    { k: 'PRODUCT_OF_TCM', f: 'DrugProduct', t: 'TcmFormulation', l: '中成药品种', p: false, n: 4325 },
    { k: 'RESULT_DRUG', f: 'ActivityResult', t: 'Drug', l: '受试药物', p: false, n: 119361 },
    { k: 'RESULT_TARGET', f: 'ActivityResult', t: 'Target', l: '作用靶点', p: false, n: 45158 },
    { k: 'EVENT_CONFERENCE', f: 'AcademicEvent', t: 'Conference', l: '所属会议', p: false, n: 4216 },
    { k: 'LABEL_PRODUCT', f: 'DrugLabel', t: 'DrugProduct', l: '对应药品（批准文号）', p: false, n: 42401 },
    { k: 'REVIEW_EVENT_DRUG', f: 'ReviewEvent', t: 'Drug', l: '涉及药物', p: false, n: 13923 },
    { k: 'REVIEW_EVENT_AGENCY', f: 'ReviewEvent', t: 'HealthAgency', l: '审评机构', p: false, n: 11308 },
    { k: 'REGISTRATION_SITE', f: 'DeviceRegistration', t: 'ManufacturingSite', l: '生产场地', p: false, n: 410435 },
    { k: 'GUIDELINE_BIOMARKER', f: 'Guideline', t: 'Biomarker', l: '提到的标志物', p: false, n: 639 },
    { k: 'DRUGRECALL_DRUG', f: 'DrugRecall', t: 'Drug', l: '涉及药物', p: false, n: 2197 },
    { k: 'PATHWAY_PARENT', f: 'Pathway', t: 'Pathway', l: '上级通路', p: false, n: 2905 },
    { k: 'TOX_RESULT_DRUG', f: 'ToxicityResult', t: 'Drug', l: '受试药物', p: false, n: 48486 },
    { k: 'TOX_RESULT_OF', f: 'ToxicityResult', t: 'BioAssay', l: '来自实验', p: false, n: 71476 },
    { k: 'RWD_SOURCE_DISEASE', f: 'RwdSource', t: 'Disease', l: '覆盖疾病', p: false, n: 73 },
    { k: 'RWD_SOURCE_HOSPITAL', f: 'RwdSource', t: 'Hospital', l: '牵头医院', p: false, n: 13 },
    { k: 'TRIAL_RWD_SOURCE', f: 'ClinicalTrial', t: 'RwdSource', l: '使用数据源', p: false, n: 135 },
    { k: 'GROUP_PARENT', f: 'PaymentGroup', t: 'PaymentGroup', l: '上级分组', p: false, n: 5973 },
  ],
  dom: {
    Company: 'party',
    Person: 'party',
    Patent: 'ip',
    RiskEvent: 'event',
    Product: 'tech',
    Policy: 'policy',
    Standard: 'tech',
    Investor: 'capital',
    FinancingEvent: 'capital',
    Target: 'rd',
    Compound: 'rd',
    Drug: 'rd',
    Pipeline: 'rd',
    Indication: 'rd',
    Mechanism: 'rd',
    ClinicalTrial: 'clinical',
    Endpoint: 'clinical',
    PatentFamily: 'ip',
    Markush: 'ip',
    FtoOpinion: 'ip',
    Deal: 'market',
    Approval: 'market',
    Reimbursement: 'market',
    Doctor: 'network',
    Hospital: 'network',
    AcademicEvent: 'network',
    Literature: 'network',
    AdverseEvent: 'network',
    SafetyReport: 'network',
    SafetySignal: 'network',
    HealthAgency: 'policy',
    VolumeProcurement: 'market',
    Guideline: 'content',
    ComplianceRule: 'content',
    PatentListing: 'ip',
    RegulatoryApplication: 'market',
    DrugLabel: 'market',
    CrystalForm: 'rd',
    MarketingContent: 'content',
    ClientSolution: 'ip',
    SalesRecord: 'market',
    Department: 'network',
    Expert: 'network',
    ResearchInstitution: 'party',
    Society: 'party',
    MedicalDevice: 'device',
    DeviceRegistration: 'device',
    DeviceCategory: 'device',
    DeviceModel: 'device',
    DeviceAdverseEvent: 'device',
    DeviceRecall: 'device',
    PriceRecord: 'market',
    Exclusivity: 'ip',
    PolicyClause: 'policy',
    PolicyEvent: 'policy',
    Disease: 'rd',
    BiologicMolecule: 'rd',
    MedicalCase: 'clinical',
    Gene: 'biomed',
    Protein: 'biomed',
    Pathway: 'biomed',
    ProteinDomain: 'biomed',
    BioAssay: 'biomed',
    ActivityResult: 'biomed',
    CellLine: 'biomed',
    Taxonomy: 'biomed',
    Anatomy: 'biomed',
    Conference: 'network',
    PopSciContent: 'content',
    Consultation: 'network',
    AccessMetric: 'content',
    Grant: 'biomed',
    Biomarker: 'rd',
    PreclinicalStudy: 'rd',
    TrialResult: 'clinical',
    RegulatoryDesignation: 'market',
    ReviewEvent: 'market',
    DrugProduct: 'cmc',
    ManufacturingSite: 'cmc',
    GmpInspection: 'cmc',
    DmfFiling: 'cmc',
    ReimbursementCatalog: 'market',
    HospitalListing: 'market',
    PaymentGroup: 'market',
    PrescriptionStat: 'market',
    SalesRep: 'network',
    InteractionRecord: 'network',
    RetailOutlet: 'market',
    PatientPopulation: 'network',
    RiskManagementPlan: 'network',
    LabelChange: 'network',
    DrugRecall: 'network',
    PatentLegalEvent: 'ip',
    HonorariumRecord: 'content',
    PaymentDisclosure: 'content',
    SanctionRecord: 'content',
    DrugEvent: 'rd',
    IpIntel: 'ip',
    TcmMaterial: 'rd',
    TcmFormulation: 'rd',
    ToxicityResult: 'biomed',
    RwdSource: 'clinical',
  },
};

export function buildOntologyModel(): OntologyModel {
  const nodes: OntologyNode[] = Object.entries(RAW_ONTOLOGY.types).map(([id, entry]) => {
    const rawDom = FIX[id] || RAW_ONTOLOGY.dom[id] || 'party';
    const dom = DOMAIN_META[rawDom] ? rawDom : 'party';
    return { id, l: entry.l, p: entry.p, n: entry.n, dom };
  });

  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const links: OntologyLink[] = RAW_ONTOLOGY.rels
    .filter((l) => byId[l.f] && byId[l.t])
    .map((l) => ({
      k: l.k,
      f: l.f,
      t: l.t,
      l: l.l,
      p: l.p,
      n: l.n,
      sl: l.f === l.t,
    }));

  const draw = links.filter((l) => !l.sl);
  const strong = new Set(
    draw
      .filter((l) => !l.p)
      .sort((a, b) => b.n - a.n)
      .slice(0, 80),
  );

  const nbr: Record<string, Set<string>> = {};
  nodes.forEach((n) => {
    nbr[n.id] = new Set([n.id]);
  });
  links.forEach((l) => {
    nbr[l.f].add(l.t);
    nbr[l.t].add(l.f);
  });

  const deg: Record<string, number> = {};
  links.forEach((l) => {
    if (l.sl) {
      deg[l.f] = (deg[l.f] || 0) + 1;
      return;
    }
    deg[l.f] = (deg[l.f] || 0) + 1;
    deg[l.t] = (deg[l.t] || 0) + 1;
  });

  const doms: OntologyDomain[] = ORDER.filter((d) => nodes.some((n) => n.dom === d)).map((d) => {
    const ns = nodes.filter((n) => n.dom === d).sort((a, b) => Number(a.p) - Number(b.p) || b.n - a.n);
    const meta = DOMAIN_META[d];
    return {
      d,
      name: meta.name,
      c: meta.c,
      tone: meta.tone,
      ns,
      k: ns.filter((n) => !n.p).length,
      kp: ns.filter((n) => n.p).length,
      n: ns.reduce((acc, n) => acc + n.n, 0),
    };
  });

  const domOf = Object.fromEntries(doms.map((x) => [x.d, x]));
  const stat = {
    doms: doms.length,
    types: nodes.filter((n) => !n.p).length,
    planned: nodes.filter((n) => n.p).length,
    objs: nodes.reduce((acc, n) => acc + n.n, 0),
    links: links.filter((l) => !l.p).length,
    rels: links.reduce((acc, l) => acc + l.n, 0),
  };

  return {
    nodes,
    byId,
    links,
    draw,
    strong,
    nbr,
    deg,
    doms,
    domOf,
    stat,
    maxN: Math.max(1, ...nodes.map((n) => n.n)),
    maxL: Math.max(1, ...draw.map((l) => l.n)),
    version: RAW_ONTOLOGY.version,
  };
}

export const ONTOLOGY_MODEL = buildOntologyModel();
```

---

## 4. 最小可用调用示例

以下代码已剥离官网多屏滚动、轮播与业务弹窗，仅保留 **模组一（3D 医药知识图谱星图）** 的完整渲染、悬浮提示、点击选中、流光/旋转控制、字母切换与视角复位能力：

```tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import PharmaGalaxy3D, {
  type GalaxyStoryboardState,
  type GalaxyTooltip,
} from './components/PharmaGalaxy3D';
import GalaxyTooltipCard from './components/GalaxyTooltipCard';
import { ONTOLOGY_MODEL } from './data/ontologyData';

export default function PharmaGalaxyMinimalDemo() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 1280, h: 720 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverTip, setHoverTip] = useState<GalaxyTooltip | null>(null);
  const [flow, setFlow] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [zoomEnabled, setZoomEnabled] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [amToggleSignal, setAmToggleSignal] = useState(0);
  const [activeLetter, setActiveLetter] = useState<'A' | 'I' | 'M' | 'E' | 'D'>('A');

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 传入 storyboard 即激活 LuoshuAstrolabe3D（中心立体字母 + 星盘底座 + 14 节点连线）
  // viewOffsetX 设为 0 可将星图置于画布正中；设为 -0.18 可偏向右侧，给左侧标题留白
  const storyboard: GalaxyStoryboardState = useMemo(
    () => ({
      galaxyScale: 1,
      viewOffsetX: 0,
      viewOffsetY: 0.02,
      distScale: 1.38,
      rotY: 0,
      elevation: 0.64,
      globalOpacity: 1,
      highlightDoms: null,
      labelMode: 'screen1',
      interactiveHero: true,
      interactivePick: true,
    }),
    [],
  );

  return (
    <div ref={stageRef} className="relative h-screen w-full overflow-hidden bg-[#0B192C]">
      <PharmaGalaxy3D
        model={ONTOLOGY_MODEL}
        selectedId={selectedId}
        focusDom={null}
        scope="top"
        flow={flow}
        autoRotate={autoRotate}
        zoomEnabled={zoomEnabled}
        resetSignal={resetSignal}
        amToggleSignal={amToggleSignal}
        heroSlideIdx={0}
        storyboard={storyboard}
        onActiveLetterChange={setActiveLetter}
        onPick={(id) => setSelectedId(id)}
        onHoverTip={setHoverTip}
      />

      <GalaxyTooltipCard
        tip={hoverTip && hoverTip.id === selectedId ? null : hoverTip}
        model={ONTOLOGY_MODEL}
        containerWidth={size.w}
        containerHeight={size.h}
      />

      {/* 极简底部调试栏 */}
      <div className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#0B192C]/85 px-4 py-2 text-xs text-slate-200 backdrop-blur-md">
        <span className="font-mono text-[#33D2CF]">字母: {activeLetter}</span>
        <button
          type="button"
          onClick={() => setAmToggleSignal((n) => n + 1)}
          className="cursor-pointer rounded-full bg-white/10 px-2.5 py-1 hover:bg-white/20"
        >
          切换字母
        </button>
        <button
          type="button"
          onClick={() => setFlow((v) => !v)}
          className="cursor-pointer rounded-full bg-white/10 px-2.5 py-1 hover:bg-white/20"
        >
          流光: {flow ? '开' : '关'}
        </button>
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className="cursor-pointer rounded-full bg-white/10 px-2.5 py-1 hover:bg-white/20"
        >
          自转: {autoRotate ? '开' : '关'}
        </button>
        <button
          type="button"
          onClick={() => setZoomEnabled((v) => !v)}
          className="cursor-pointer rounded-full bg-white/10 px-2.5 py-1 hover:bg-white/20"
        >
          缩放: {zoomEnabled ? '开' : '关'}
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setResetSignal((n) => n + 1);
          }}
          className="cursor-pointer rounded-full bg-[#33D2CF]/20 px-2.5 py-1 text-[#33D2CF] hover:bg-[#33D2CF]/30"
        >
          复位
        </button>
      </div>
    </div>
  );
}
```

---

## 5. AI 一键复用 Prompt

```text
本文档为「单文件自包含 Skill」，已完整内嵌「模组一：3D 医药知识图谱星图」所需的全部 5 份源码、CSS 样式与最小调用 Demo（无需额外源码附件）。请按以下步骤在当前 React + Vite + TypeScript 项目中 1:1 还原：

1. 安装依赖：
   - 确保 package.json 中已安装 `three@^0.187.0` 与 `@types/three@^0.187.0`（React 19 / TypeScript）。

2. 完整还原源码与样式：
   - 从本文档「3.3 完整源码内嵌」提取并原样创建以下 5 个文件（严禁删减任何着色器、几何拓扑或释放逻辑）：
     - `src/components/PharmaGalaxy3D.tsx`
     - `src/components/LuoshuAstrolabe3D.tsx`
     - `src/components/HeroSubScenes3D.ts`
     - `src/components/GalaxyTooltipCard.tsx`
     - `src/data/ontologyData.ts`
   - 将「3.2 依赖样式段」完整写入 `src/index.css`，并确保根节点背景色为 `#0B192C`。

3. 挂载与页面集成：
   - 按「4. 最小可用调用示例」创建页面或组件，通过 `<PharmaGalaxy3D heroSlideIdx={0} storyboard={...} ... />` 挂载；
   - 若需要左右分栏布局（左侧放文案、右侧放星图），将 `storyboard.viewOffsetX` 设为 `-0.18`；若需居中展示，设为 `0`。

4. 安全替换节点文案（重要，防止破坏连线与拾取）：
   - 如需修改 14 个核心节点的显示文案，**仅允许修改 `LuoshuAstrolabe3D.tsx` 中 `CLUSTER_SPECS` 数组每一项的 `label` 字段**；
   - **严禁修改 `CLUSTER_SPECS[i].id`、`dom` 或 `PRIMARY_CHORDS` / `EXTRA_CHORDS` 中的英文 ID**，否则会导致 3D 贝塞尔弧线断连以及 `ONTOLOGY_MODEL.byId[id]` 悬浮卡片无法匹配；
   - 如需修改悬浮卡片中文名，请在 `src/data/ontologyData.ts` 对应词条更新 `l` 字段。
```
