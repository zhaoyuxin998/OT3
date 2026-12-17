# 模组二：三大业务路径星轨（Business Path Star Trails Skill）

> 对应项目 3D 源码：`src/components/HeroSubScenes3D.ts`（`createSolutionsStage`）+ `src/components/LuoshuAstrolabe3D.tsx`（Stage 1 调度容器）
> 核心特征：三大全周期医药业务节点（**研发立项 · 出海FTO · 商业化**）独立 3D 雕塑模型 + 刻度星盘底座 + 多股渐变发光贝塞尔星轨

---

## 1. 模组定位与视觉参数

### 1.1 模组定位
用于展示企业级全周期业务解决方案的 **3 节点空间路径星轨模组**。节点按照从左下向右上递进的立体空间动线排列，每个节点拥有专属程序化 3D 雕塑、精密星盘基座与环绕卫星，三者之间通过多股流光贝塞尔弧线连通，象征「早研立项 → 出海 FTO 专利评估 → 上市商业化」的全链路推理路径。

### 1.2 核心结构与节点空间参数（`createSolutionsStage`）
1. **三大节点布局（`specs`）与各自 3D 雕塑**
   - **节点 1：`Pipeline`（研发立项）**
     - 空间坐标：`[-124, -20, 48]`，主球半径 `10.6`，颜色 `#33D2CF`，双轨道倍率 `[3.25, 4.35]`，`4` 颗卫星球，底座半径 `54`（`#33D2CF` / `#60A5FA`）。
     - **专属 3D 雕塑（玻璃分子球棍模型 `molGroup`）**：由 `6` 条 `branchDirs` 定向分支圆柱（`MeshPhysicalMaterial`，`#8BF7F3`，`clearcoat: 1`）与末端玻璃原子球（半径 `5.0 ~ 6.8`）+ 内部发光珍珠核（`#D4FFFD`，`opacity: 0.65`）组成，绕 Y 轴缓慢自转并做正弦上下悬浮。
   - **节点 2：`FtoOpinion`（出海FTO）**
     - 空间坐标：`[0, 10, 0]`，主球半径 `9.2`，颜色 `#7CE7E5`，双轨道倍率 `[4.25, 5.35]`，`4` 颗卫星球，底座半径 `57`（`#5EEAD4` / `#8F91F8`）。
     - **专属 3D 雕塑（测地线三角网格专利球 `geoGroup`）**：基于 `IcosahedronGeometry(30.5, 1)` 提取无重复边与顶点，边线带从 `#5EEAD4` 到 `#B5B8FA` 的水平顶点渐变色，内嵌半透明晶体多面体外壳（`#6D7EF5`）及全部顶点发光珠（`1.75` 半径）。
   - **节点 3：`Approval`（商业化）**
     - 空间坐标：`[124, 34, -44]`，主球半径 `8.4`，颜色 `#A8A9FA`，双轨道倍率 `[4.35, 5.55]`，`4` 颗卫星球，底座半径 `57`（`#7CE7E5` / `#A8A9FA`）。
     - **专属 3D 雕塑（多面体半透明水晶簇 `crystalGroup`）**：由 4 组六棱柱 + 双锥尖端构成的主副晶柱簇，搭配 `EdgesGeometry(g, 18)` 亮色棱线轮廓（`#D6F8FF` / `#C9FFFC` / `#E2DCFF` / `#D4EEFF`）。
2. **三座精密刻度星盘底座（`addAstrolabePedestal`）**
   - 每个节点下方 `y - 28` 处均配备同心圆环 + 48 根径向刻度线 + 4 根正交外准星刻度，以正反交替方向自转（`+0.14` / `-0.12` / `+0.15 rad/s`）。
3. **跨节点多股星轨弧线与流光粒子**
   - 主连线 `chords`（3 条直连）+ 多股上下包络贝塞尔彩带 `extraArcs`（5 条大弧度双色光带），使用 `LineSegments2`（`linewidth: 1.9`，`AdditiveBlending`）绘制，每条弧线配 2 颗游走流光粒子（`PointsMaterial`，`size: 16`）。
4. **标签布局模式**
   - `labelPlacement: 'below'`，`labelBelowPx: 88`，`labelRadiusWorld: 56`，标签固定锚定在每个节点星盘正下方，避免遮挡中央雕塑。

### 1.3 双色渐变配色值
- **画布背景色**：`#0B192C`
- **研发立项（青绿段）**：主球 `#33D2CF`、球棍与原子球 `#8BF7F3` / `#7DF6F1`、自发光 `#13A9A6` / `#14B8A6`、核心高光 `#D4FFFD`
- **出海 FTO（青蓝紫过渡段）**：主球 `#7CE7E5`、测地线渐变为 `#5EEAD4 → #B5B8FA`、壳体 `#6D7EF5`、底座辅色 `#8F91F8`
- **商业化（科技紫段）**：主球 `#A8A9FA`、水晶棱柱主体 `#A8A9FA` / `#7CE7E5` / `#B5B8FA` / `#8F91F8`，棱线高光 `#D6F8FF` / `#E2DCFF` / `#D4EEFF`

### 1.4 光效、动画特征与交互方式
- **复合光效**：继承宿主场景 4 盏工作室灯光 + 自定义 `ShaderMaterial` 菲涅尔星球核心 + `UnrealBloomPass(0.2, 0.38, 0.88)` 柔光泛光。
- **动态动画**：
  - 整体 `spinGroup` 以 `0.085 rad/s` 缓缓旋转；
  - 3 座模型各自按不同相位做 `±2.0` 的呼吸起伏并自转，卫星球沿双倾角轨道公转；
  - 支持从左向右 X 轴扫入/擦除过场（`wipeVisibilityAt`）。
- **交互方式**：
  - 鼠标悬停或点击节点/底座标签触发高亮聚焦（其余节点降暗至 `0.36` 亮度，相关弧线提亮至 `0.98`）；
  - 支持左键拖拽多角度旋转查看；**注意**：`FtoOpinion` 在基础 `ONTOLOGY_MODEL.byId` 中默认无对应词条（`Pipeline`、`Approval` 有对应词条），若直接接入 `GalaxyTooltipCard` 需为 `FtoOpinion` 补充映射或自定义提示卡。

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
- **方式 A（推荐：直接通过总控组件切换 `heroSlideIdx={1}` 复用，零改造成本）**：
  1. `src/components/HeroSubScenes3D.ts`（含 `createSolutionsStage` 与 `buildStageCommon`）
  2. `src/components/LuoshuAstrolabe3D.tsx`（承载 WebGLRenderer、Composer、OrbitControls、Raycaster 与 Stage 1 调度）
  3. `src/components/PharmaGalaxy3D.tsx`（对外统一入口组件及 props 类型）
  4. `src/data/ontologyData.ts`（提供 `ONTOLOGY_MODEL` 传给 `PharmaGalaxy3D`）
  5. `src/index.css`（`.s3-labs`、`.s3-lab` 样式）
- **方式 B（纯轻量化剥离：不依赖 102 节点星图代码，仅调用 `createSolutionsStage`）**：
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

下面给出 **完全独立挂载 `createSolutionsStage`** 的极简 React/TSX Demo（无需挂载 `LuoshuAstrolabe3D` 与 `ontologyData.ts`，可直接复制验证三大业务路径星轨）：

```tsx
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { createSolutionsStage } from './components/HeroSubScenes3D';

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

export default function BusinessPathMinimalDemo() {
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
    cam.position.set(-70, 285, 390);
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

    let seedVal = 123456;
    const rnd = () => ((seedVal = (seedVal * 16807) % 2147483647) - 1) / 2147483646;

    const stage = createSolutionsStage({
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
          当前选中业务节点：<span className="font-mono text-[#33D2CF]">{selectedId}</span>
        </div>
      )}
    </div>
  );
}
```

---

## 5. AI 一键复用 Prompt

```text
请帮我将「模组二：三大业务路径星轨（研发立项 / 出海FTO / 商业化）」集成到当前 React + Vite + TypeScript 项目中：

1. 依赖与源码拷贝：
   - 确保已安装 `three@^0.187.0` 与 `@types/three@^0.187.0`；
   - 复制 `src/components/HeroSubScenes3D.ts`，并在全局 CSS 中完整加入 `.s3-labs`、`.s3-lab`、`.s3-lab.on`、`.s3-lab.hot` 样式（页面容器背景使用 `#0B192C`）；
   - 如果项目已经同时集成 `PharmaGalaxy3D.tsx` 与 `LuoshuAstrolabe3D.tsx`，可直接传入 `heroSlideIdx={1}` 激活该模组；如果是独立页面使用，请按独立渲染器示例直接调用 `createSolutionsStage(ctx)` 并在每帧调用 `stage.update(...)`（其中 `wipeStart: 0, wipeEnd: 1.25, ga: 1`）。

2. 安全替换节点文案与配色（重要）：
   - 在 `src/components/HeroSubScenes3D.ts` 的 `createSolutionsStage` 中，3 个业务节点定义在 `specs` 数组中（默认 ID 为 `Pipeline`、`FtoOpinion`、`Approval`）；
   - **仅修改每个节点的 `label`（例如改为你的业务阶段名称）与 `color`**；
   - **严禁修改 `specs[i].id`、`chords` 或 `extraArcs` 中的 `aId` / `bId`**，否则会破坏节点间的 3D 贝塞尔弧线高亮关联与流光粒子索引；
   - 注意保留 `stage.setResolution(width, height)` 的 `ResizeObserver` 调用，否则 `LineSegments2` 宽线条在窗口尺寸变化后会出现粗细异常。
```
