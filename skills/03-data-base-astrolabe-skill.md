# 模组三：数据底座与推理星盘（Data Base & Reasoning Astrolabe Skill）

> 对应项目 3D 源码：`src/components/HeroSubScenes3D.ts`（`createGovernanceStage`）+ `src/components/LuoshuAstrolabe3D.tsx`（Stage 2 调度容器）
> 核心特征：三层纵向金字塔推演结构（**顶部测地线发光推理球体 + 中部宽幅刻度星盘环 + 底部沉淀星环与向上漏斗流光曲线**）

---

## 1. 模组定位与视觉参数

### 1.1 模组定位
用于呈现底层医药大数据治理与上层智能体推理引擎的 **三层纵向立体星盘模组**。通过「底层数据沉淀 → 中层刻度星盘对齐 → 顶层图谱推理核心」的三层纵深架构与自下而上的流光粒子曲线，直观表达“千万级实数沉淀治理驱动毫秒级图谱推演”。

### 1.2 三层立体架构与核心结构（`createGovernanceStage`）
整体根节点固定前倾 `rootTiltX: -0.52`（约 `-30°`）并放大 `rootScale: 1.28`，绕 Y 轴朝向 `rotY(p, Math.PI - 0.18)` 以便在 45° 英雄视口下完整呈现三层层次：
1. **顶层：推理核心与双冠节点（`y = +58`）**
   - **顶部发光测地线核心（`graphCore`，半径 `21`）**：
     - 由 `IcosahedronGeometry(21, 1)` 构建无重复棱线网络，采用 `LineSegments2` + `LineMaterial(linewidth: 2.05, AdditiveBlending)` 绘制从 `#33D2CF` 到 `#A8A9FA` 的渐变高亮棱柱；
     - 内部叠加半透明晶体多面体外壳（`#3B82F6`，`opacity: 0.14`）、径向柔光晕（`TX.glow`，`#5EEAD4`，缩放 `66 × 66`）以及全部测地线顶点上的 Fresnel 发光球珠（`1.75` 半径）；
     - 动画：绕 Y 轴以 `0.18 rad/s` 自转，并沿 Y 轴做 `±1.4` 微幅正弦悬浮。
   - **双冠节点**：`Target`（`毫秒级图谱推演`，`#33D2CF`）与 `Endpoint`（`领域推理算法`，`#A8A9FA`），通过弧线直接汇入中央测地线球体。
2. **中层：宽幅同心刻度星盘平台（`midDial`，`y = -8`）**
   - **多层刻度星环（`buildAstrolabeTier`）**：外环斜切发光圆环 `R = 96`（`#3CC7C6`）、内衬细线环 `R = 88.3`、虚线中轨 `R = 78`（`#52DFDD`）、内孔环 `R = 56`、靛紫内圈 `R = 46`（`#8F91F8`），搭配 `56` 根外圈刻度 + `36` 根内圈刻度 + `4` 根正交外准星，以 `+0.08 rad/s` 慢速顺时针自转。
   - **4 大核心节点 + 1 颗无标签平衡副簇**：`Patent`（全球专利数据 `#5CCDF6`）、`Standard`（102 类医药本体 `#33D2CF`）、`ClinicalTrial`（临床试验数据 `#A8A9FA`）、`Approval`（监管与审评 `#8F91F8`），以及前右翼无标签迷你星团（`#7CE7E5`，`sunSize: 3.1`）。
3. **底层：沉淀基座刻度星盘环（`botDial`，`y = -66`）**
   - **沉淀刻度环**：外环 `R = 66`（`#5EEAD4`）、虚线轨 `R = 52`、内孔环 `R = 38`、靛紫内圈 `R = 31`（`#6E8EE6`），搭配 `44` 根刻度线，以 `-0.11 rad/s` 逆时针反向自转（与中盘形成优雅差速旋转）。
   - **2 大核心节点 + 4 组沉积卫星簇**：`Drug`（千万级实数沉淀 `#2DD4BF`）、`DrugLabel`（自动化清洗质控 `#7C79F2`），外加 4 组环绕底盘分布的无标签沉积迷你星团（`#33D2CF` / `#8F91F8` / `#5CCDF6` / `#5EEAD4`）。
4. **双曲线上行数据流光曲线（`streamArcs` & `chords`）**
   - 包含 `18` 条节点直连弦（`chords`）与 `17` 条底层穿孔向上汇聚至顶层测地线球体的双曲流光曲线（`streamArcs`），每条流光线上有 `2` 颗 `AdditiveBlending` 能量光点循环上涌。

### 1.3 双色渐变配色值
- **画布背景色**：`#0B192C`
- **数据治理薄荷青（Cyan-Mint）**：`#2DD4BF`（底层沉淀）、`#33D2CF`（本体/推演核心）、`#3CC7C6`（中层外环）、`#52DFDD`（虚线轨道）、`#5EEAD4`（顶核光晕/底环）、`#5CCDF6`（专利天青）、`#7CE7E5`（中层平衡副簇）
- **算法推理科技紫（Indigo-Violet）**：`#3B82F6`（晶体内核底色）、`#6E8EE6`（底环内圈）、`#7C79F2`（清洗质控）、`#8F91F8`（监管审评/中环内圈）、`#A8A9FA`（临床/算法节点及顶核渐变终色）、`#B5B8FA` / `#C4C5FF`（上行汇聚光带高亮终色）

### 1.4 光效、动画特征与交互方式
- **差速星环与流光矩阵**：中盘顺转（`+0.08`）、底盘逆转（`-0.11`）、顶层测地线球自转（`+0.18`）、整体 `spinGroup` 缓缓公转（`+0.085`），配合粒子沿曲线向上涌动，呈现强层次机械精密感。
- **后处理与着色器**：所有核心节点、迷你卫星簇及测地线顶点均共享 Fresnel 条纹 `ShaderMaterial`，并叠加 `UnrealBloomPass(0.2, 0.38, 0.88)`。
- **标签布局与交互**：
  - 使用 `labelPlacement: 'radial'`（径向向外弹出标签，随深度 `relDepth` 自动淡出，避免前后标签重叠）；
  - 支持鼠标左键拖拽多角度旋转查看，支持悬停高亮上行光路与点击触发 `onPick`。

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
- **方式 A（通过总控组件 `heroSlideIdx={2}` 复用）**：
  1. `src/components/HeroSubScenes3D.ts`（含 `createGovernanceStage` 与 `buildStageCommon`）
  2. `src/components/LuoshuAstrolabe3D.tsx`
  3. `src/components/PharmaGalaxy3D.tsx`
  4. `src/data/ontologyData.ts`（注意：8 个节点 ID 中 `Target`、`Patent`、`ClinicalTrial`、`Approval`、`Drug` 在默认 `ONTOLOGY_MODEL` 中存在；`Endpoint`、`Standard`、`DrugLabel` 为阶段语义节点，可在提示卡中按需兜底映射）
  5. `src/index.css`（`.s3-labs`、`.s3-lab` 样式）
- **方式 B（纯轻量化独立挂载 `createGovernanceStage`）**：
  1. `src/components/HeroSubScenes3D.ts`
  2. `src/index.css`（`.s3-labs`、`.s3-lab` 样式）

### 3.2 `src/index.css` 依赖样式段（完整保留）
```css
@layer base {
  html {
    scroll-behavior: smooth;
    font-family: "DM Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
    background-color: #0B192C;
    color: #E6F1F5;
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
```

---

### 3.3 完整源码内嵌（单文件自包含 · 零省略）

#### 3.3.1 `src/components/HeroSubScenes3D.ts`（完整源码）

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

---

## 4. 最小可用调用示例

下面给出 **完全独立调用 `createGovernanceStage`** 的最小可运行 React/TSX Demo（已内置完整 Fresnel 着色器、Bloom 后处理、多分辨率 `LineMaterial` 同步及资源销毁逻辑）：

```tsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createGovernanceStage } from './components/HeroSubScenes3D';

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

export default function DataBaseAstrolabeMinimalDemo() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedId;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let W = Math.max(1, el.clientWidth);
    let H = Math.max(1, el.clientHeight);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.className = 'block h-full w-full outline-none';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b192c);
    scene.add(new THREE.AmbientLight(0xdff7f7, 0.42));
    scene.add(new THREE.HemisphereLight(0x33d2cf, 0x0b192c, 0.35));
    const key = new THREE.DirectionalLight(0xa8a9fa, 0.72);
    key.position.set(-220, 320, 260);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x33d2cf, 0.38);
    fill.position.set(220, 140, -210);
    scene.add(fill);

    const cam = new THREE.PerspectiveCamera(40, W / H, 2, 12000);
    cam.position.set(-72, 290, 410);
    const controls = new OrbitControls(cam, renderer.domElement);
    controls.target.set(0, 8, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.update();

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.2, 0.38, 0.88);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    const makeTex = (draw: (g: CanvasRenderingContext2D, w: number) => void, w = 128) => {
      const c = document.createElement('canvas');
      c.width = c.height = w;
      const g = c.getContext('2d');
      if (g) draw(g, w);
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
    const tx = {
      glow: makeTex(radial([[0, 0.92], [0.14, 0.5], [0.36, 0.14], [0.68, 0.02], [1, 0]])),
      soft: makeTex(radial([[0, 0.54], [0.4, 0.16], [1, 0]])),
      ring: makeTex((g) => {
        g.strokeStyle = 'rgba(255,255,255,.95)';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(128, 128, 122, 0, Math.PI * 2);
        g.stroke();
      }, 256),
    };

    const labLayer = document.createElement('div');
    labLayer.className = 's3-labs';
    el.appendChild(labLayer);

    const bgColor = new THREE.Color(0x0b192c);
    const unitSphereGeo = new THREE.SphereGeometry(1, 24, 18);
    const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1);

    let seedVal = 987654;
    const rnd = () => ((seedVal = (seedVal * 16807) % 2147483647) - 1) / 2147483646;

    const stage = createGovernanceStage({
      scene,
      labLayer,
      unitSphereGeo,
      unitCylGeo,
      makeShaderMat: (color, seed, isSun) =>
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
        }),
      makeSprite: (map, color, opacity, additive = true) =>
        new THREE.Sprite(
          new THREE.SpriteMaterial({
            map,
            color,
            transparent: true,
            opacity,
            blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
            depthWrite: false,
          }),
        ),
      tx,
      width: W,
      height: H,
      rnd,
      reduce: false,
      onPickLabel: (id) => setSelectedId((prev) => (prev === id ? null : id)),
    });

    const tmp = new THREE.Vector3();
    const tmp2 = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const centerWorld = new THREE.Vector3();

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

    const resize = () => {
      W = Math.max(1, el.clientWidth);
      H = Math.max(1, el.clientHeight);
      renderer.setSize(W, H);
      composer.setSize(W, H);
      bloom.resolution.set(W, H);
      stage.setResolution(W, H);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let raf = 0;
    let last = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
      last = ts;
      controls.update();
      stage.update({
        dt,
        ts,
        autoRotateRamp: 1,
        curFlow: true,
        wipeStart: 0,
        wipeEnd: 1.25,
        ga: 1,
        selId: selectedRef.current,
        hoverId: null,
        showLabels: true,
        interactiveHero: false,
        width: W,
        height: H,
        cam,
        camDir,
        centerWorld,
        projectWorld,
      });
      composer.render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
      });
      Object.values(tx).forEach((t) => t.dispose());
      composer.dispose();
      bloom.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labLayer.remove();
    };
  }, []);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#0B192C]">
      <div ref={hostRef} className="h-full w-full" />
      {selectedId && (
        <div className="fixed bottom-6 left-6 z-20 rounded-lg border border-[#33D2CF]/35 bg-[#0B192C]/90 px-4 py-2 text-xs text-white">
          当前选中星盘节点：<span className="font-mono text-[#33D2CF]">{selectedId}</span>
        </div>
      )}
    </div>
  );
}
```

---

## 5. AI 一键复用 Prompt

```text
本文档为「单文件自包含 Skill」，已完整内嵌「模组三：数据底座与推理星盘（顶部发光球体 + 底部多层星环）」所需的完整核心源码 `HeroSubScenes3D.ts`、CSS 样式与独立调用组件源码（无需额外源码附件）。请按以下步骤在当前 React + Vite + TypeScript 项目中 1:1 还原：

1. 安装依赖：
   - 确保已安装 `three@^0.187.0` 与 `@types/three@^0.187.0`。

2. 完整还原源码与样式：
   - 从本文档「3.3 完整源码内嵌」提取并原样写入 `src/components/HeroSubScenes3D.ts`（包含 `createGovernanceStage` 三层星盘推演架构、顶部测地线晶体核心、中层宽幅星环、底层沉淀星环与上行双曲流光曲线）；
   - 将「3.2 依赖样式段」完整写入 `src/index.css`（确保包含 `.s3-labs`、`.s3-lab`、`.s3-lab.on`、`.s3-lab.hot`）。

3. 挂载独立组件：
   - 直接复制「4. 最小可用调用示例」中的 `DataBaseAstrolabeMinimalDemo` 组件并渲染即可 1:1 还原数据底座与推理星盘。

4. 安全替换节点文案（重要）：
   - 在 `src/components/HeroSubScenes3D.ts` 的 `createGovernanceStage` 中，8 个层级节点定义于 `specs` 数组（`Target`、`Endpoint`、`Patent`、`Standard`、`ClinicalTrial`、`Approval`、`Drug`、`DrugLabel`）；
   - **仅允许修改每个对象的 `label` 与 `color`**；**严禁更改 `id`、`rotY(...)` 坐标参数、`chords` 或 `streamArcs` 中的 `aId` / `bId`**，否则会导致底层向顶层测地线球体上涌的能量流光断开或点击高亮失效。
```
