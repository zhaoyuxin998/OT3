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
请帮我将「模组一：3D 医药知识图谱星图」集成到当前 React + Vite + TypeScript 项目中，并按以下规则严格保持 3D 渲染与交互逻辑完整：

1. 依赖与源码拷贝：
   - 确保已安装 `three@^0.187.0` 与 `@types/three@^0.187.0`；
   - 完整拷贝 `src/components/PharmaGalaxy3D.tsx`、`src/components/LuoshuAstrolabe3D.tsx`、`src/components/HeroSubScenes3D.ts`、`src/components/GalaxyTooltipCard.tsx` 以及 `src/data/ontologyData.ts`；
   - 将 `.s3-labs`、`.s3-lab`、`.s3-lab.on`、`.s3-lab.hot`、`.s3-dom`、`.font-mono-num` 样式完整写入全局 CSS（`src/index.css`），并将页面容器背景设置为 `#0B192C`。

2. 正确挂载方式：
   - 通过 `<PharmaGalaxy3D heroSlideIdx={0} storyboard={{ viewOffsetX: 0, viewOffsetY: 0.02, distScale: 1.38, rotY: 0, elevation: 0.64, globalOpacity: 1, highlightDoms: null, labelMode: 'screen1', interactiveHero: true, interactivePick: true }} ... />` 挂载；
   - 若需要左右分栏布局（左侧放文案、右侧放星图），只需把 `storyboard.viewOffsetX` 调为 `-0.18`。

3. 安全替换节点文案（重要，防止破坏连线与拾取）：
   - 如需修改 14 个节点的显示文案，**仅允许修改 `LuoshuAstrolabe3D.tsx` 中 `CLUSTER_SPECS` 数组每一项的 `label` 字段**；
   - **严禁修改 `CLUSTER_SPECS[i].id`、`dom` 或 `PRIMARY_CHORDS` / `EXTRA_CHORDS` 中的英文 ID**（例如 `Target`、`Drug`、`Pipeline`、`ClinicalTrial` 等），否则会导致 3D 贝塞尔弧线断连以及 `ONTOLOGY_MODEL.byId[id]` 悬浮卡片无法匹配；
   - 如需修改悬浮卡片展示文案，请在 `src/data/ontologyData.ts` 对应节点中同步更新中文名称 `l`，或重写 `GalaxyTooltipCard.tsx` 的 UI 映射表。
   - 严禁删改 `LuoshuAstrolabe3D.tsx` 中 `LineMaterial.resolution` 在 `ResizeObserver` 中的同步逻辑与 `useEffect` cleanup 释放逻辑，避免窗口缩放线条消失或 WebGL 内存泄漏。
```
