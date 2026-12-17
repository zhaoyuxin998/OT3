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
请帮我将「模组三：数据底座与推理星盘（顶部发光球体 + 底部多层星环）」集成到当前 React + Vite + TypeScript 项目中：

1. 依赖与源码拷贝：
   - 确保已安装 `three@^0.187.0` 与 `@types/three@^0.187.0`；
   - 复制 `src/components/HeroSubScenes3D.ts`，并在全局 CSS 中完整粘贴 `.s3-labs`、`.s3-lab`、`.s3-lab.on`、`.s3-lab.hot` 样式（画布外层背景使用 `#0B192C`）；
   - 如果项目已挂载 `PharmaGalaxy3D.tsx` / `LuoshuAstrolabe3D.tsx`，直接传入 `heroSlideIdx={2}` 即可切换为该模组；如独立页面复用，请按最小调用示例初始化 WebGLRenderer + EffectComposer + UnrealBloomPass 并调用 `createGovernanceStage(ctx)`。

2. 安全替换节点文案（重要，防止破坏三层流光连线）：
   - 在 `src/components/HeroSubScenes3D.ts` 的 `createGovernanceStage` 中，8 个层级节点定义于 `specs` 数组：
     - 顶层推理双冠：`Target`、`Endpoint`
     - 中层星盘：`Patent`、`Standard`、`ClinicalTrial`、`Approval`
     - 底层沉淀：`Drug`、`DrugLabel`
   - **仅允许修改每个对象的 `label`（显示文本）与 `color`**；
   - **严禁更改 `id`、坐标 `rotY(...)` 参数、`chords` 或 `streamArcs` 中的 `aId` / `bId` 绑定**，否则会导致底层向顶层测地线球体上涌的能量流光断开或点击选中失去关联高亮；
   - 请务必保留 `graphCore.userData.syncShaders` 与 `stage.setResolution(W, H)` 的每帧同步逻辑，否则顶层测地线球体的发光顶点珠与粗线条在缩放或过场时会透明失效。
```
