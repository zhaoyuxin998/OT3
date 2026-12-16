## 独立版入口

双击 **dist/index.html**（浏览器需支持 WebGL 2），无需安装或联网。preview.png 为实际运行截图。演示药名、年份和数量均为模拟，不是原站数据。离线只展示单药模块；问题航线仅实时模式显示。

- 只看三维：舞台右上角「全屏」。逐年点亮：左下「播放一生」。若只看到二维，请检查浏览器硬件加速和 WebGL 2。
- 原件：original/ 下保留两个 Vue 文件、CHECK.md 和后端接口参考（依赖原项目图服务与权限，不是独立后端）。src/Universe3D.vue 与原件一致。src/Page.vue 调整了宿主路径、离线提示与航线入口。styles/ 按原站顺序加载，standalone.css 取消原平台顶栏留白和负边距。
- 重新构建：Node 24，npm install，然后 npm run build。依赖版本与本次本机构建一致。无需把 node_modules 随目录复制。
- 实时模式：将 dist/index.html 放在原接口同源且已登录的环境，地址加 ?live=1#/ontoexplore（可追加 ?id=药物编号）。main.js 默认使用同源 fetch；需要原站专有鉴权时接入原 App.api。未联调生产数据。

---

# 一个药的宇宙 · PHARMA LIFE（单药三维视图）模块

从 `aimed-ontology` 仓库单独拉出的「本体探索 → 一个药的宇宙」模块（截图里中心恒星是药名、
五条发光轨道逐层点亮、底部时间轴 + 播放一生 + 右侧药物档案的那个页面）。

- 来源仓库：`/Users/liuwei/Downloads/work/project/fire_project/aimed-ontology`
- 提取时的提交：`caf7aab8`（main，已推送 origin）
- 原始路径：`frontend/src/pages/ontoexplore/`

## 文件清单

```
src/Universe3D.vue  三维宇宙（516 行，自包含）：深空星空（三层会闪的远星 + 银河带与星云）；
                    药物是中心发光恒星；本体五层是五条倾角不同的发光轨道，慢慢公转；
                    行星 = 一组对象（大小按数量、颜色按层），行星周围小点云是示例对象，
                    中心到行星是弯曲光带、有光点流动；播放时每层在第一件事发生那年点亮
                    （光沿轨道扫一圈）；全屏 + 时间轴 + 里程碑字幕 + 一生小结
src/Page.vue        宿主页（764 行）：药物搜索与快捷药、右侧药物档案（Dossier）、
                    五段生命线（LIFELINE）、时间轴与「播放一生」控制、年份推进、
                    选中行星联动、二维回退（d3 画）、航线模式（tab: route）
deps/app.js         原项目的 useApp（Page 用了 App.api / App.crumb / App.replaceQ / App.ontoDomains）
deps/schema.js      App.ontoDomains 的来源（DOMAIN 名称表 + DOM_OF 归域映射）
```

## 模块接口

`Universe3D.vue` 的 props / events（全部由 `Page.vue` 喂）：

| prop | 说明 |
|---|---|
| `model` | `Page.vue` 的 `layout()` 产物：rings（五层轨道）/ planets（行星 + 点亮年份）/ yMin / yMax / 里程碑 ms / 每年试验数 hist / groups |
| `year` `playing` | 当前年份、是否在播放（播放时逐年推进） |
| `sel` | 右栏当前选中的行星（联动高亮） |
| `info` | 时间轴说明文字 |

events：`pick(k, f)`（点行星看明细）、`play` / `seek(年)`（全屏时间轴）、
`fail`（建不起 WebGL 时让父页面退回二维）。

`Universe3D.vue` 只依赖 vue + three.js（OrbitControls、EffectComposer / RenderPass /
UnrealBloomPass / OutputPass），**不 import 任何项目内文件**，可以原样搬进任何 Vue 3 项目，
自己准备 `model` 就能跑。

## 宿主页的后端接口（Page.vue 依赖）

```
GET /api/explore/universe?id=...    药物的宇宙数据（layout() 的输入）
GET /api/explore/drugs?q=...        药物搜索
GET /api/ontology                   本体规格（业务域星云、二维图用）
GET /api/explore/questions          相关问题（航线模式用）
```

以及 `App.ontoDomains`（`deps/schema.js`）。在别的项目接入时需要提供这几个接口的等价数据，
或者直接改 `Page.vue` 里的取数部分。

## 运行依赖

- Vue 3（`<script setup>` SFC）
- three.js（Universe3D）
- d3（Page.vue 的二维回退与航线模式）
