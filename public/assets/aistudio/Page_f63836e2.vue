<!-- 本体探索（11-11 用户选 B + C「一个药的宇宙 + 问题航线」，令「接進平台」）：
     ① 一个药的宇宙：选 / 搜一个药，本体各层为轨道，邻居按分期、国家、省份、报告量聚成行星群；时间轴按试验登记、制剂批准、专利登记、BD 交易逐年点亮，带里程碑。
     ② 问题航线：示例业务问题在本体星图上飞行，逐跳镜头靠近并展开命中对象（/api/explore/questions，图库实时、缓存 1 小时）；自定义问题按业务词在本体上规划路径。
     11-12 用户「要设计的更漂亮、要是 3d 的，播放时要全屏，按时间逐层点亮，背景是星空」：宇宙默认三维（Universe3D.vue，three.js 用到才加载；不支持 WebGL 或地址带 view=2d 时用二维）。
     11-15 用户「重新做一个视觉的设计，现在这个还不够有感觉，请你结合业务情况」：整页改成一座「驾驶舱」（同医药本体大屏的深青夜空，占满顶栏以下）——
       宇宙：右边是药物档案（身份、读数、五段业务）；星图下面一条生命线（分子 → 临床 → 注册 → 保护 → 医学网络，随年份逐段点亮）和时间带；二维星图按舞台实际像素重画。
       航线：问题是主角（顶上一条提问栏 + 示例问题），星图上标业务域星云，右边是逐站亮起的航行日志。
     数据：/api/explore/drugs、/api/explore/universe、/api/explore/questions（hsp/explore_universe.py），本体星图用 /api/ontology。 -->
<script setup>
import { ref, shallowRef, computed, onMounted, onUnmounted, nextTick, defineAsyncComponent } from 'vue'
import * as d3 from 'd3'
import { useApp } from '../deps/app.js'

const props = defineProps({ q: { type: Object, default: () => ({}) }, path: { type: String, default: '' } })
const Universe3D = defineAsyncComponent(() => import('./Universe3D.vue'))   // 三维宇宙（含 three.js）用到才加载
const App = useApp()
App.crumb(['底座', '本体探索'])
const q = props.q || {}

const tab = ref(q.tab === 'route' ? 'route' : 'universe')
const error = ref('')
const drugs = ref([])
const kw = ref('')
const curId = ref(q.id || '')
const loadingU = ref(false)
const qsList = ref([])
const qSel = ref(-1)
const qText = ref('')
const qErr = ref('')
const qSide = ref(null)
const sideB = ref(null)
const yearTxt = ref('')
const tlInfo = ref('')
const playing = ref(false)
const stageSel = ref(-1)          // 生命线上选中的一段（-1 = 没选）
const hop = ref(-1)               // 航线飞到第几站（-1 没起飞；= 站数 表示飞完）
const hopN = ref([])              // 当前这一站正在跳的数字
const uniEl = ref(null), stageEl = ref(null), routeEl = ref(null), routeBox = ref(null), sliderEl = ref(null), sideEl = ref(null)
const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
let alive = true, timer = null, ro = null, roT = null
onUnmounted(() => { alive = false; if (timer) clearTimeout(timer); clearTimeout(roT); ro && ro.disconnect() })
// 三维 / 二维：浏览器支持 WebGL 时默认三维；地址 view=2d 或三维出错时用二维
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))) } catch (e) { return false } })()
const view = ref(webgl && q.view !== '2d' ? '3d' : '2d')
const model = shallowRef(null)
const yearR = ref(0)
const u3d = ref(null)
const selKey = computed(() => (sideB.value && sideB.value.k ? { k: sideB.value.k, f: sideB.value.f || null } : null))
const uq = () => (view.value === '2d' && webgl ? { tab: 'universe', id: curId.value, view: '2d' } : { tab: 'universe', id: curId.value })
function setView(v) { view.value = v; App.replaceQ && App.replaceQ('/ontoexplore', uq()); if (v === '2d') nextTick(() => draw2d(true)) }

const fmt = (n) => (n >= 1e4 ? (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' 万' : (n || 0).toLocaleString())
const yearOf = (s) => (s && /^\d{4}/.test(s) ? +s.slice(0, 4) : null)
function stars(svg, w, h, k, seed) { const rnd = d3.randomLcg(seed); svg.append('g').attr('class', 'ox-stars').selectAll('circle').data(d3.range(k)).join('circle').attr('cx', () => rnd() * w).attr('cy', () => rnd() * h).attr('r', () => rnd() * 1.1 + 0.2).attr('fill', '#fff').attr('opacity', () => rnd() * 0.45 + 0.08) }
function glowDef(svg, id, sd) { svg.append('defs').append('filter').attr('id', id).attr('x', '-100%').attr('y', '-100%').attr('width', '300%').attr('height', '300%').append('feGaussianBlur').attr('stdDeviation', sd) }

// ================= 一个药的宇宙 =================
const PH = (p) => { p = (p || '').toString(); if (/IV|4|四/.test(p)) return 'IV 期'; if (/III|3|三/.test(p)) return 'III 期'; if (/II|2|二/.test(p)) return 'II 期'; if (/I|1|一/.test(p)) return 'I 期'; if (/观察|observ/i.test(p)) return '观察性'; return '其他' }
const SIG = (c) => (c >= 1000 ? '≥1000 例' : c >= 100 ? '100–999 例' : '<100 例')
// 五段业务（也是五条轨道）：分子 → 临床 → 注册上市 → 保护与安全 → 医学网络
const RINGS = [
  { r: 95, name: '分 子 与 适 应 症', g: [['Target', '#5eead4'], ['Mechanism', '#5eead4'], ['Indication', '#86efac']] },
  { r: 180, name: '研 发 与 临 床', g: [['ClinicalTrial', '#60a5fa', (r) => PH(r.ph)], ['DrugEvent', '#93c5fd']] },
  { r: 262, name: '注 册 与 上 市', g: [['Approval', '#fbbf24', (r) => r.j || '其他'], ['RegulatoryApplication', '#fcd34d'], ['ReviewEvent', '#fde68a', (r) => r.j || '其他'], ['RegulatoryDesignation', '#fbbf24'], ['DrugProduct', '#fdba74'], ['Reimbursement', '#f59e0b'], ['Deal', '#fcd34d']] },
  { r: 338, name: '保 护 与 安 全', g: [['PatentListing', '#c4b5fd'], ['Exclusivity', '#a78bfa'], ['SafetySignal', '#f87171', (r) => SIG(r.c || 0)]] },
  { r: 405, name: '医 学 网 络 （ 经 试 验 ）', g: [['Hospital', '#f9a8d4', (r) => r.p || '其他'], ['Doctor', '#f472b6'], ['Company', '#93c5fd']] },
]
const NUM = ['①', '②', '③', '④', '⑤']
const DATED = { ClinicalTrial: 'dt', DrugProduct: 'dt', RegulatoryApplication: 'dt', Deal: 'dt', PatentListing: 'dt' }
let uni, gR, gS, gD, gP, gC, cur = null, year, yMin, yMax, d2w = 0, d2h = 0
const tot = (U, k) => (k in U.second ? U.second[k] : U.totals[k] ?? U.groups[k]?.rows.length ?? 0)

function initUni() { uni = d3.select(uniEl.value) }
async function loadDrug(id) {
  if (!id) return
  loadingU.value = true; error.value = ''
  try {
    const U = await App.api('/api/explore/universe?id=' + encodeURIComponent(id))
    if (!alive) return
    curId.value = id; App.replaceQ && App.replaceQ('/ontoexplore', uq())
    drawDrug(U)
  } catch (e) { if (alive && !e.silent) error.value = e.message } finally { loadingU.value = false }
}
// 布局（二维、三维共用）：每层轨道上的行星（分面聚成群）、示例小点与它们的点亮年份
// 点亮年份：有日期的对象按自己的年份；行星取群里最早的年份；没有年份的行星跟着所在层亮。
// 层的起点 = 层里最早的年份；没有年份的层：分子与适应症从第一年起，注册与上市跟研发，保护与安全跟注册，医学网络（经试验）跟研发与临床
// 档案用的三样也在这里算：facts（靶点 / 作用机制 / 适应症的名字）、vitals（读数）、stages（五段业务各有哪几类、多少项、自己最早的年份）——都只取接口给的数，不估算
function layout(U) {
  const ys = [], G = U.groups
  Object.entries(DATED).forEach(([k, f]) => (G[k]?.rows || []).forEach((r) => { const y = yearOf(r[f]); if (y && y > 1990 && y <= 2026) ys.push(y) }))
  const y0 = Math.min(...ys, 2010), ms = milestones(U), y1 = Math.max(...ys, 2025, ...ms.map((x) => x[0]).filter((y) => y <= 2045))
  const cl = (y) => Math.min(y1, Math.max(y0, y))
  const rings = RINGS.map((R, ri) => {
    const gs = R.g.filter(([k]) => tot(U, k) > 0), span = Math.PI * 2 / Math.max(gs.length, 1), planets = [], notes = []
    gs.forEach(([k, col, facet], gi) => {
      const a0 = -Math.PI / 2 + gi * span + span * 0.1 + ri * 0.55, a1 = a0 + span * 0.8, rows = G[k]?.rows || []
      const clusters = facet ? d3.groups(rows, facet).sort((x, y) => y[1].length - x[1].length).slice(0, 6) : [[G[k]?.label || k, rows]]
      const total = d3.sum(clusters, (c) => c[1].length) || 1, yr = (row) => yearOf(row[DATED[k]])
      let acc = 0
      clusters.forEach(([fname, items]) => {
        const share = clusters.length > 1 ? items.length / total : 1, am = a0 + (a1 - a0) * (acc + share / 2); acc += share
        const cnt = facet ? items.length : tot(U, k)
        planets.push({ id: k + '|' + (facet ? fname : ''), k, f: facet ? fname : null, label: facet ? fname : (G[k]?.label || k), cnt, col, am, pr: Math.min(26, 5 + 3.4 * Math.log10(cnt + 1)),
          items: items.map(yr), sats: items.slice(0, k === 'ClinicalTrial' ? 260 : 40).map(yr), exact: items.length === cnt })
      })
      if (facet && rows.length < tot(U, k)) notes.push({ a: a1 + 0.05, a0: a0 - 0.05, text: `（示例 ${rows.length} / ${fmt(tot(U, k))}）` })
    })
    return { name: R.name, title: R.name.replace(/ /g, ''), r: R.r, col: R.g[0][1], planets, notes }
  })
  const L = rings.map((R) => d3.min(R.planets.flatMap((p) => p.items.filter(Boolean).map(cl))))
  const own = L.slice()                                  // 这一层自己有日期的最早年份（没有就不写「起」）
  L[0] = L[0] ?? y0; L[1] = L[1] ?? L[0]; L[2] = L[2] ?? L[1]; L[3] = L[3] ?? L[2]; L[4] = L[1]
  rings.forEach((R, ri) => {
    R.lit = R.planets.length ? L[ri] : null
    R.planets.forEach((p) => { p.lit = d3.min(p.items.filter(Boolean).map(cl)) ?? L[ri]; p.itemLit = p.items.map((y) => (y ? cl(y) : p.lit)); p.satLit = p.sats.map((y) => (y ? cl(y) : p.lit)) })
  })
  const hy = d3.rollup((G.ClinicalTrial?.rows || []).map((r) => yearOf(r.dt)).filter(Boolean), (v) => v.length, (d) => d)
  const groups = RINGS.flatMap((R) => R.g.map((x) => x[0])).filter((x) => tot(U, x) > 0).map((x) => ({ k: x, label: G[x]?.label || x, n: tot(U, x) }))
  const gmax = Math.max(1, ...groups.map((g) => g.n)), short = (s) => String(s).replace(/（.*）$/, '')
  const stages = rings.map((R, i) => {
    const gs = RINGS[i].g.filter(([k]) => tot(U, k) > 0).map(([k, col]) => ({ k, col, label: G[k]?.label || k, n: tot(U, k), w: Math.max(5, Math.round(Math.log10(tot(U, k) + 1) / Math.log10(gmax + 1) * 100)) }))
    return { i, no: NUM[i], title: short(R.title), via: i === 4, col: R.col, lit: R.lit, own: own[i] ?? null, n: d3.sum(gs, (g) => g.n), groups: gs }
  })
  const facts = ['Target', 'Mechanism', 'Indication'].map((k) => { const ns = (G[k]?.rows || []).map((r) => r.n).filter(Boolean).slice(0, 2), t = tot(U, k); return ns.length ? { label: G[k].label || k, v: ns.join('、') + (t > ns.length ? ` 等 ${fmt(t)} 项` : '') } : null }).filter(Boolean)
  const vitals = ['ClinicalTrial', 'Indication', 'Approval', 'Hospital', 'Doctor'].filter((k) => tot(U, k) > 0).map((k) => ({ k, label: short(G[k]?.label || k), v: fmt(tot(U, k)) }))
  const end = ms.find((x) => x[1].indexOf('到期') > 0); if (end) vitals.push({ k: '', label: '专利 / 独占最晚到期', v: String(end[0]) })
  if (tot(U, 'SafetySignal') > 0) vitals.push({ k: 'SafetySignal', label: short(G.SafetySignal?.label || '安全信号'), v: fmt(tot(U, 'SafetySignal')) })
  return { id: U.id, name: U.name || U.en, en: U.en || '', phase: U.phase || '', yMin: y0, yMax: y1, ms, rings, groups, hist: Object.fromEntries(hy), stages, facts, vitals: vitals.slice(0, 6) }
}
function drawDrug(U) {
  cur = U; stageSel.value = -1; showSide(null, null)
  const M = layout(U)
  yMin = M.yMin; yMax = M.yMax; year = yMax
  const sl = sliderEl.value; sl.min = yMin; sl.max = yMax; sl.step = 1; sl.value = yMax
  model.value = M
  draw2d(true); applyYear(false)
}
// 二维星图：按舞台的实际像素画（字号就是屏幕上的字号），舞台大小变了重画。
// 轨道是按业务段上色的发光椭圆，行星是有明暗的球体（径向渐变 + 光晕），名称避让：放不下的先收起，悬停 / 选中时显示。
function draw2d(force) {
  const M = model.value, el = stageEl.value
  if (!M || !el || !uni || view.value !== '2d') return
  const w = el.clientWidth, h = el.clientHeight
  if (w < 80 || h < 80 || (!force && w === d2w && h === d2h)) return
  d2w = w; d2h = h
  uni.attr('viewBox', `0 0 ${w} ${h}`).selectAll('*').remove()
  const cx = w / 2, cy = h / 2 - 8, kx = (w / 2 - Math.min(132, w * 0.2)) / 405, ky = (h / 2 - 38) / 405, kp = Math.max(0.6, Math.min(1, Math.min(w, h) / 560))
  const at = (a, r) => [cx + Math.cos(a) * r * kx, cy + Math.sin(a) * r * ky]
  const defs = uni.append('defs')
  const blur = (id, sd) => defs.append('filter').attr('id', id).attr('x', '-100%').attr('y', '-100%').attr('width', '300%').attr('height', '300%').append('feGaussianBlur').attr('stdDeviation', sd)
  blur('oxgl', 12); blur('oxgl2', 5)
  const cols = [...new Set(M.rings.flatMap((R) => R.planets.map((p) => p.col)))]
  cols.forEach((c, i) => { const g = defs.append('radialGradient').attr('id', 'oxpg' + i).attr('cx', '34%').attr('cy', '30%').attr('r', '78%')
    g.append('stop').attr('offset', 0).attr('stop-color', d3.interpolateRgb(c, '#ffffff')(0.6)); g.append('stop').attr('offset', 0.5).attr('stop-color', c); g.append('stop').attr('offset', 1).attr('stop-color', d3.interpolateRgb(c, '#03100f')(0.66)) })
  const sg = defs.append('radialGradient').attr('id', 'oxsg'); [[0, '#ffffff'], [0.45, '#c9fbf1'], [1, '#5eead4']].forEach(([o, c]) => sg.append('stop').attr('offset', o).attr('stop-color', c))
  stars(uni, w, h, Math.round(w * h / 1500), 5)
  gR = uni.append('g'); gS = uni.append('g'); gD = uni.append('g'); gP = uni.append('g'); gC = uni.append('g')
  const obst = [], todo = [], noteT = [], bbox = (t, pad) => { const b = t.node().getBBox(); return [b.x - pad, b.y - 1, b.x + b.width + pad, b.y + b.height + 1] }
  M.rings.forEach((R, ri) => {
    const o = gR.append('g').attr('class', 'ox-orb').datum({ ri, lit: R.lit }).style('--c', R.col)
    o.append('ellipse').attr('class', 'ox-orb-g').attr('cx', cx).attr('cy', cy).attr('rx', R.r * kx).attr('ry', R.r * ky)
    o.append('ellipse').attr('class', 'ox-orb-l').attr('cx', cx).attr('cy', cy).attr('rx', R.r * kx).attr('ry', R.r * ky).attr('stroke-dasharray', ri === 4 ? '3 6' : null)
    const rt = o.append('text').attr('class', 'ox-ring').attr('x', cx).attr('y', cy - R.r * ky - 6).attr('text-anchor', 'middle').text(w < 460 ? NUM[ri] : NUM[ri] + ' ' + R.name)
    obst.push([...bbox(rt, 2), '*'])
    R.planets.forEach((P) => {
      const [px, py] = at(P.am, R.r), pr = P.pr * kp, col = P.col
      gS.append('path').datum(P).attr('class', 'ox-spoke').attr('d', `M${cx},${cy}Q${(cx + px) / 2 + (py - cy) * 0.12},${(cy + py) / 2 - (px - cx) * 0.12} ${px},${py}`).attr('stroke', col).attr('stroke-width', 0.8 + Math.log10(P.cnt + 1) * 1.1)
      P.sats.forEach((y, j) => { const ang = j * 2.399, rr = pr + 4 + Math.sqrt(j + 1) * 2.4 * kp
        gD.append('circle').datum({ y, pl: P.lit }).attr('cx', px + Math.cos(ang) * rr).attr('cy', py + Math.sin(ang) * rr * 0.85).attr('r', 1.4).attr('fill', col) })
      const g = gP.append('g').attr('class', 'ox-planet').datum(P).on('click', () => showSide(P.k, P.f))
      g.append('title').text(`${P.label} · ${fmt(P.cnt)}（点击看明细）`)
      g.append('circle').attr('class', 'ox-halo').attr('cx', px).attr('cy', py).attr('r', pr * 2).attr('fill', col).attr('filter', 'url(#oxgl2)')
      g.append('circle').attr('class', 'ox-ball').attr('cx', px).attr('cy', py).attr('r', pr).attr('fill', `url(#oxpg${cols.indexOf(col)})`).attr('stroke', col)
      g.append('circle').attr('class', 'ox-selr').attr('cx', px).attr('cy', py).attr('r', pr + 5)
      const t = g.append('text').attr('class', 'ox-t'); t.append('tspan').text(P.label + ' '); t.append('tspan').attr('class', 'ox-t2').text(fmt(P.cnt))
      obst.push([px - pr - 2, py - pr - 2, px + pr + 2, py + pr + 2, P.id])
      todo.push({ P, t, px, py, pr })
    })
    R.notes.forEach((n) => noteT.push({ n, r: R.r }))
  })
  const sr = 20 * kp
  gC.append('circle').attr('class', 'ox-pulse').attr('cx', cx).attr('cy', cy).attr('r', sr * 2.1).attr('fill', '#5eead4').attr('filter', 'url(#oxgl)')
  gC.append('circle').attr('cx', cx).attr('cy', cy).attr('r', sr).attr('fill', 'url(#oxsg)')
  const ct = gC.append('text').attr('class', 'ox-big').attr('x', cx).attr('y', cy + sr + 19).attr('text-anchor', 'middle').text(M.name)
  obst.push([cx - sr - 4, cy - sr - 4, cx + sr + 4, cy + sr + 4, '*'], [...bbox(ct, 3), '*'])
  // 名称避让：数量大的先放；依次试「朝外一侧 → 下 / 上 → 另一侧」，都放不下就收起（悬停、选中时显示）
  const hit = (b, id) => b[0] < 4 || b[2] > w - 4 || b[1] < 2 || b[3] > h - 2 || obst.some((o) => o[4] !== id && b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])
  todo.sort((a, b) => b.P.cnt - a.P.cnt).forEach(({ P, t, px, py, pr }) => {
    const out = Math.cos(P.am), dn = Math.sin(P.am) > 0, sd = (s) => [px + s * (pr + 7), py + 4, s > 0 ? 'start' : 'end'], lo = [px, py + pr + 15, 'middle'], hi = [px, py - pr - 7, 'middle']
    const cands = Math.abs(out) > 0.2 ? [sd(Math.sign(out)), dn ? lo : hi, dn ? hi : lo, sd(-Math.sign(out))] : [dn ? lo : hi, sd(1), sd(-1), dn ? hi : lo]
    let ok = null
    for (const c of cands) { t.attr('x', c[0]).attr('y', c[1]).attr('text-anchor', c[2]); const b = bbox(t, 3); if (!hit(b, P.id)) { ok = b; break } }
    if (ok) obst.push([...ok, P.id + '~'])
    else { const c = cands[0]; t.attr('x', c[0]).attr('y', c[1]).attr('text-anchor', c[2]).classed('ox-lab-hide', true) }
  })
  // 「示例 n / 总数」的说明：贴着这一类所在的弧段，找一个不压字的位置
  if (w >= 460) noteT.forEach(({ n, r }) => {   // 手机宽度下图太小，说明只留在右侧档案里
    const t = gP.append('text').attr('class', 'ox-t2 ox-note').attr('text-anchor', 'middle').text(n.text)
    const cands = [n.a, n.a0, n.a + 0.1, n.a0 - 0.1].flatMap((a) => { const [x, y] = at(a, r); return [[x, y + 4], [x, y + 19], [x, y - 11]] })
    const c = cands.find((c) => { t.attr('x', c[0]).attr('y', c[1]); return !hit(bbox(t, 2), '') }) || cands[0]
    t.attr('x', c[0]).attr('y', c[1]); obst.push([...bbox(t, 2), '*'])
  })
  paint2d(false)
}
// 二维：按当前年份、选中的行星与业务段上色（没点亮的行星、轨道、光带变暗；当年新出现的小点闪一下）
function paint2d(flash) {
  if (!gD || !d2w) return
  const sel = selKey.value, dots = gD.selectAll('circle')
  dots.attr('opacity', (d) => (d.y == null ? (d.pl <= year ? 0.7 : 0.05) : d.y <= year ? 0.95 : 0.05))
  if (flash) dots.filter((d) => d.y === year).attr('r', 4.5).attr('opacity', 1).transition().duration(700).attr('r', 1.4)
  gP.selectAll('.ox-planet').classed('off', (P) => P.lit > year).classed('sel', (P) => !!sel && P.k === sel.k && (sel.f == null || P.f === sel.f))
  gS.selectAll('path').classed('off', (P) => P.lit > year)
  gR.selectAll('.ox-orb').classed('off', (d) => d.lit == null || d.lit > year).classed('sel', (d) => d.ri === stageSel.value)
}
function milestones(U = cur) {
  const m = [], G = U.groups, yv = (k, f) => (G[k]?.rows || []).map((r) => yearOf(r[f])).filter(Boolean)
  const t0 = d3.min(yv('ClinicalTrial', 'dt')); if (t0) m.push([t0, '首个试验登记', '#60a5fa'])
  const a0 = d3.min([...yv('DrugProduct', 'dt'), ...yv('RegulatoryApplication', 'dt')]); if (a0) m.push([a0, '首个制剂 / 申请获批', '#fbbf24'])
  const d0 = d3.min(yv('Deal', 'dt')); if (d0) m.push([d0, '首笔 BD 交易', '#fcd34d'])
  const e1 = d3.max([...yv('PatentListing', 'end'), ...yv('Exclusivity', 'end')]); if (e1) m.push([e1, '专利 / 独占最晚到期', '#c4b5fd'])
  return m
}
// 时间带：每年登记试验数的柱子 + 里程碑旗标（都按年份排在同一条横轴上）
const bars = computed(() => { const M = model.value; if (!M) return []; const m = Math.max(1, ...Object.values(M.hist)), out = []; for (let y = M.yMin; y <= M.yMax; y++) out.push({ y, n: M.hist[y] || 0, h: (M.hist[y] || 0) / m * 100 }); return out })
const msMarks = computed(() => { const M = model.value; if (!M) return []; const n = M.yMax - M.yMin + 1
  return M.ms.filter((m) => m[0] >= M.yMin && m[0] <= M.yMax).sort((a, b) => a[0] - b[0]).map((m, i) => { const p = (m[0] - M.yMin + 0.5) / n * 100; return { y: m[0], t: m[1], c: m[2], left: p + '%', lo: i % 2 === 1, r: p > 60 } }) })
function applyYear(flash) {
  yearTxt.value = year; yearR.value = year
  paint2d(flash)
  const tri = (cur.groups.ClinicalTrial?.rows || []).filter((r) => yearOf(r.dt) <= year).length, ms = milestones().filter((x) => x[0] <= year).map((x) => x[1])
  tlInfo.value = `截至 ${year}：已登记试验 ${tri}` + (ms.length ? ' · 已过：' + ms.join('、') : '')
}
function onSlide(e) { year = +e.target.value; applyYear(false) }
function seek(y) { year = Math.max(yMin, Math.min(yMax, +y)); if (sliderEl.value) sliderEl.value.value = year; applyYear(false) }
// 这一年有没有新东西（三维播放时有新东西的年份停久一点，空年份快进）
function busy(y) { const M = model.value; return !!M && (M.ms.some((m) => m[0] === y) || M.rings.some((R) => R.lit === y || R.planets.some((p) => p.itemLit.includes(y)))) }
// 播放一生：三维时先进全屏（原生全屏，没回音就铺满窗口），再从第一年逐年推进；再按一次暂停，暂停后接着播，播完再按从头播
async function play() {
  if (timer || playing.value) { clearTimeout(timer); timer = null; playing.value = false; return }
  if (!cur) return
  const in3d = view.value === '3d' && u3d.value
  playing.value = true
  if (in3d) await u3d.value.enterFs()
  if (!alive || !playing.value) return
  if (year >= yMax) { year = yMin - 1; applyYear(false) }
  const tick = (ms) => { timer = setTimeout(() => {
    if (!alive) return
    year++; sliderEl.value.value = year; applyYear(true)
    if (year >= yMax) { timer = null; playing.value = false; return }
    tick(in3d ? (busy(year + 1) ? 1150 : 420) : 700)
  }, ms) }
  tick(in3d ? 1300 : 0)
}
// 右栏：不带类型 = 药物档案；带类型 = 这一类（或这颗行星的分面）的明细，最多 80 行
function showSide(k, f) {
  if (!cur) { sideB.value = null; return }
  if (!k) { sideB.value = { list: RINGS.flatMap((R) => R.g.map((x) => x[0])).filter((x) => tot(cur, x) > 0).map((x) => ({ k: x, label: cur.groups[x]?.label || x, n: tot(cur, x) })) }; paint2d(false); return }
  const ri = RINGS.findIndex((R) => R.g.some((x) => x[0] === k)), fac = RINGS[ri]?.g.find((x) => x[0] === k)?.[2]
  const rows = (cur.groups[k]?.rows || []).filter((r) => !f || !fac || fac(r) === f)
  sideB.value = { k, f, ri, label: cur.groups[k]?.label || k, n: rows.length, total: tot(cur, k),
    rows: rows.slice(0, 80).map((r) => { const vs = Object.entries(r).filter(([, v]) => v != null && v !== ''), main = r.n != null && r.n !== '' ? r.n : (vs[0] ? vs[0][1] : ''); return { main, rest: vs.filter(([kk, v]) => kk !== 'n' && v !== main).map(([, v]) => v) } }) }
  paint2d(false)
  nextTick(() => { if (sideEl.value) sideEl.value.scrollTop = 0 })
}
// 生命线：点一段 → 右栏档案定位到这一段，二维星图上这条轨道变亮；再点一次取消
function pickStage(i) {
  stageSel.value = stageSel.value === i ? -1 : i
  if (sideB.value && !sideB.value.list) showSide(null, null); else paint2d(false)
  nextTick(() => { const el = stageSel.value === i && sideEl.value && sideEl.value.querySelector('[data-st="' + i + '"]'); if (el) el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }) })
}
let searchT = null
function onKw() {
  clearTimeout(searchT)
  searchT = setTimeout(async () => { try { const r = await App.api('/api/explore/drugs?q=' + encodeURIComponent(kw.value)); if (alive) drugs.value = r.rows || [] } catch (e) { /* 搜不到就不动 */ } }, 300)
}

// ================= 问题航线 =================
const DOMC = { biomed: '#86efac', rd: '#5eead4', clinical: '#60a5fa', cmc: '#fdba74', market: '#fbbf24', network: '#f9a8d4', content: '#bef264', policy: '#a5b4fc', ip: '#c4b5fd', capital: '#fcd34d', party: '#93c5fd', tech: '#99f6e4', event: '#fca5a5', device: '#7dd3fc', chain: '#93a0b5', hub: '#93a0b5' }
const DOM_FIX = { RwdSource: 'clinical', ToxicityResult: 'biomed', DrugEvent: 'rd', IpIntel: 'ip', TcmMaterial: 'rd', TcmFormulation: 'rd', Grant: 'biomed' }
const RW = 1400, RH = 900, CX = RW / 2, CY = RH / 2
let T = {}, BY = {}, LINKS = [], G = {}, route, gNeb, gBase, gFly, gSat, bn, vb = [0, 0, RW, RH], flying = 0, routeReady = false, rs = { w: 0, h: 0 }
const HUBS = new Set(['HealthAgency', 'Policy', 'Company', 'ResearchInstitution', 'Literature', 'Taxonomy'])
// 星图上的字不跟着镜头放大缩小：--ox-u = 一个屏幕像素合多少图上单位，字和字的偏移都乘它（lg() 建的组）
function measureRoute() { const el = routeBox.value; if (el && el.clientWidth) { rs = { w: el.clientWidth, h: el.clientHeight }; setU() } }
function setU(v = vb) { if (rs.w && routeEl.value) routeEl.value.style.setProperty('--ox-u', Math.max(v[2] / rs.w, v[3] / rs.h).toFixed(4)) }
const lg = (p, x, y) => p.append('g').style('transform', `translate(${x}px,${y}px) scale(var(--ox-u,1.6))`)
async function initRoute() {
  if (routeReady) return
  const [d, qq] = await Promise.all([App.api('/api/ontology'), App.api('/api/explore/questions')])
  if (!alive) return
  qsList.value = qq.rows || []
  const DM = (App.ontoDomains && App.ontoDomains.DOM_OF) || {}, DN = (App.ontoDomains && App.ontoDomains.DOMAIN) || {}
  const nodes = d.spec.object_types.map((t) => ({ id: t.key, l: t.label, p: t.status === 'planned', n: (d.counts_all || d.counts || {})[t.key] || 0, dom: DOM_FIX[t.key] || DM[t.key] || 'party' }))
  nodes.forEach((n) => { if (!DOMC[n.dom]) n.dom = 'party' })
  T = Object.fromEntries(nodes.map((n) => [n.id, n])); BY = T
  LINKS = d.spec.link_types.filter((l) => BY[l.from] && BY[l.to] && l.from !== l.to).map((l) => ({ k: l.key, f: l.from, t: l.to, l: l.label, p: l.status === 'planned', n: (d.rels || {})[l.key] || 0 }))
  G = {}; LINKS.filter((l) => !l.p).forEach((l) => { (G[l.f] = G[l.f] || []).push([l.t, l]); (G[l.t] = G[l.t] || []).push([l.f, l]) })
  const ring = Object.keys(DOMC).filter((x) => !['rd', 'device', 'chain', 'hub'].includes(x)), A = { rd: [CX - 190, CY], device: [CX + 220, CY + 20], chain: [CX, CY + 380], hub: [CX, CY - 380] }
  ring.forEach((x, i) => { const a = -Math.PI / 2 + i / ring.length * Math.PI * 2; A[x] = [CX + Math.cos(a) * 540, CY + Math.sin(a) * 330] })
  const sim = d3.forceSimulation(nodes).force('link', d3.forceLink(LINKS.map((l) => ({ source: l.f, target: l.t, l }))).id((x) => x.id).distance((x) => (BY[x.l.f].dom === BY[x.l.t].dom ? 60 : 200)).strength((x) => (BY[x.l.f].dom === BY[x.l.t].dom ? 0.3 : 0.01)))
    .force('charge', d3.forceManyBody().strength(-220)).force('x', d3.forceX((n) => A[n.dom][0]).strength(0.3)).force('y', d3.forceY((n) => A[n.dom][1]).strength(0.3)).force('col', d3.forceCollide(22)).stop()
  for (let i = 0; i < 600; i++) sim.tick()
  nodes.forEach((n) => { n.x = Math.max(60, Math.min(RW - 60, n.x)); n.y = Math.max(60, Math.min(RH - 60, n.y)) })
  route = d3.select(routeEl.value); stars(route, RW, RH, 560, 9); glowDef(route, 'oxglr', 8); glowDef(route, 'oxgln', 44)
  gNeb = route.append('g'); gBase = route.append('g'); gFly = route.append('g'); gSat = route.append('g')
  measureRoute()
  // 业务域星云：每个域一团淡光 + 域名（域名来自 App.ontoDomains，和医药本体页同一份）
  d3.groups(nodes.filter((n) => !n.p), (n) => n.dom).forEach(([k, ns]) => {
    const x = d3.mean(ns, (n) => n.x), y = d3.mean(ns, (n) => n.y), r = Math.max(64, d3.max(ns, (n) => Math.hypot(n.x - x, n.y - y)) + 26), name = DN[k] && DN[k].name
    gNeb.append('ellipse').attr('cx', x).attr('cy', y).attr('rx', r).attr('ry', r * 0.8).attr('fill', DOMC[k]).attr('opacity', 0.1).attr('filter', 'url(#oxgln)')
    if (name && ns.length > 1) lg(gNeb, x, d3.min(ns, (n) => n.y) - 18).append('text').attr('class', 'ox-dom').attr('y', -6).attr('text-anchor', 'middle').attr('fill', DOMC[k]).text(name)
  })
  const R0 = (n) => (n.p ? 3 : 3 + 2.6 * Math.log10(n.n + 1))
  gBase.selectAll('path').data(LINKS.filter((l) => !l.p)).join('path').attr('d', (l) => { const s = BY[l.f], t = BY[l.t], mx = (s.x + t.x) / 2, my = (s.y + t.y) / 2; return `M${s.x},${s.y}Q${mx + (CX - mx) * 0.3},${my + (CY - my) * 0.3} ${t.x},${t.y}` })
    .attr('fill', 'none').attr('stroke', (l) => DOMC[BY[l.f].dom]).attr('stroke-opacity', 0.07).attr('stroke-width', (l) => 0.4 + 0.8 * Math.log10(l.n + 1))
  bn = gBase.selectAll('g').data(nodes).join('g').attr('opacity', 0.5)
  bn.append('circle').attr('cx', (n) => n.x).attr('cy', (n) => n.y).attr('r', R0).attr('fill', (n) => (n.p ? 'none' : DOMC[n.dom])).attr('stroke', (n) => (n.p ? 'rgba(130,205,195,.35)' : 'none'))
  bn.filter((n) => !n.p && n.n > 2e4).each(function (n) { lg(d3.select(this), n.x, n.y + R0(n)).append('text').attr('class', 'ox-rt').attr('y', 13).attr('text-anchor', 'middle').text(n.l) })
  routeReady = true
}
function cam(to, ms) { const from = vb.slice(); vb = to; return route.transition().duration(ms).ease(d3.easeCubicInOut).attrTween('viewBox', () => (t) => { const v = from.map((x, i) => x + (to[i] - x) * t); setU(v); return v.join(' ') }).end().catch(() => {}) }
const box = (x, y, w) => [x - w / 2, y - w * RH / RW / 2, w, w * RH / RW]
// 到站时数字从 0 跳到命中数（减少动态效果时直接显示）
function countUp(i, n, id) {
  if (n == null) return
  if (reduce) { hopN.value[i] = n; return }
  const t0 = performance.now(), f = (t) => { if (id !== flying || !alive) return; const k = Math.min(1, (t - t0) / 800); hopN.value[i] = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f) }
  hopN.value[i] = 0; requestAnimationFrame(f)
}
// 自定义问题只规划路径（每站是该类型的对象总数）：这句说明写在舞台左上角的题头和右边的航行日志里
async function fly(steps, live) {
  const id = ++flying; gFly.selectAll('*').remove(); gSat.selectAll('*').remove(); hop.value = -1; hopN.value = []
  measureRoute()
  await cam([0, 0, RW, RH], 500)
  const ps = steps.map((s) => BY[s.type]).filter(Boolean)
  for (let i = 0; i < ps.length; i++) {
    if (id !== flying || !alive) return
    const n = ps[i], s = steps[i], col = DOMC[n.dom]
    if (i) {
      const p = ps[i - 1], mx = (p.x + n.x) / 2, my = (p.y + n.y) / 2 - 60, dd = `M${p.x},${p.y}Q${mx},${my} ${n.x},${n.y}`
      const glow = gFly.append('path').attr('class', 'ox-trail-g').attr('d', dd).attr('stroke', col).attr('filter', 'url(#oxglr)')
      const arc = gFly.append('path').attr('class', 'ox-trail').attr('d', dd)
      const L = arc.node().getTotalLength(); arc.attr('stroke-dasharray', L).attr('stroke-dashoffset', L); glow.attr('stroke-dasharray', L).attr('stroke-dashoffset', L)
      const ship = gFly.append('circle').attr('r', 5).attr('fill', '#fff').attr('filter', 'url(#oxglr)')
      cam(box((p.x + n.x) / 2, (p.y + n.y) / 2, Math.max(560, Math.hypot(n.x - p.x, n.y - p.y) * 1.8)), 900)
      await arc.transition().duration(1100).ease(d3.easeCubicInOut).attr('stroke-dashoffset', 0).tween('ship', () => (t) => { const qq = arc.node().getPointAtLength(L * t); ship.attr('cx', qq.x).attr('cy', qq.y); glow.attr('stroke-dashoffset', L * (1 - t)) }).end().catch(() => {})
      glow.attr('stroke-dashoffset', 0); ship.remove()
      if (s.rel) lg(gFly, mx, (p.y + n.y) / 2 - 30).append('text').attr('class', 'ox-rrel').attr('y', -8).attr('text-anchor', 'middle').text(s.rel)
    }
    if (id !== flying || !alive) return
    await cam(box(n.x, n.y, 640), 700)
    if (id !== flying || !alive) return
    hop.value = i; countUp(i, s.n, id)
    const g = gFly.append('g'), up = i % 2 === 0
    g.append('circle').attr('cx', n.x).attr('cy', n.y).attr('r', 30).attr('fill', col).attr('opacity', 0.35).attr('filter', 'url(#oxglr)')
    g.append('circle').attr('cx', n.x).attr('cy', n.y).attr('r', 11).attr('fill', col).attr('stroke', '#fff').attr('stroke-width', 1.5)
    const lb = lg(g, n.x, n.y)
    lb.append('text').attr('class', 'ox-rname').attr('y', up ? -50 : 40).attr('text-anchor', 'middle').text(s.label || n.l)
    lb.append('text').attr('class', 'ox-rnum').attr('y', up ? -26 : 64).attr('text-anchor', 'middle').attr('fill', col).text(s.n != null ? s.n.toLocaleString() : '')
    const tops = (s.top || []).slice(0, 8)
    tops.forEach((t, j) => {
      const a = -Math.PI / 2 + (j + 0.5) / Math.max(tops.length, 1) * Math.PI * 2, r = 92, x = n.x + Math.cos(a) * r * 1.5, y = n.y + Math.sin(a) * r
      gSat.append('line').attr('x1', n.x).attr('y1', n.y).attr('x2', x).attr('y2', y).attr('stroke', col).attr('stroke-opacity', 0.25)
      gSat.append('circle').attr('cx', x).attr('cy', y).attr('r', 3).attr('fill', col)
      lg(gSat, x, y).append('text').attr('class', 'ox-rt').attr('x', Math.cos(a) >= 0 ? 7 : -7).attr('y', 4).attr('text-anchor', Math.cos(a) >= 0 ? 'start' : 'end').text(String(t).slice(0, 18))
    })
    await new Promise((r) => setTimeout(r, tops.length ? 1300 : 600))
    gSat.selectAll('*').transition().duration(300).attr('opacity', 0).remove()
  }
  if (id !== flying || !alive) return
  hop.value = steps.length
  if (!ps.length) return
  const xs = ps.map((n) => n.x), ys = ps.map((n) => n.y), w = Math.max(700, (d3.max(xs) - d3.min(xs)) * 1.5, (d3.max(ys) - d3.min(ys)) * 1.5 * RW / RH)
  await cam(box((d3.min(xs) + d3.max(xs)) / 2, (d3.min(ys) + d3.max(ys)) / 2, w), 900)
}
function pickQ(i) {
  qSel.value = i; qErr.value = ''
  const qq = qsList.value[i]; qSide.value = { title: qq.title, steps: qq.steps, live: true }; fly(qq.steps, true)
}
function sp(a, b) {
  const dist = { [a]: 0 }, prev = {}, done = new Set()
  for (;;) { let x = null; for (const k in dist) if (!done.has(k) && (x === null || dist[k] < dist[x])) x = k; if (x === null || x === b) break; done.add(x)
    ;(G[x] || []).forEach(([y, l]) => { const c = dist[x] + 1 + 2.5 / Math.log10(l.n + 10) + (HUBS.has(y) && y !== b ? 4 : 0); if (dist[y] === undefined || c < dist[y]) { dist[y] = c; prev[y] = [x, l] } }) }
  if (!(b in prev)) return null; const out = []; let x = b; while (prev[x]) { out.unshift([prev[x][0], prev[x][1], x]); x = prev[x][0] } return out
}
const SYN = { Disease: ['癌', '病', '症', '肿瘤', '糖尿病', '高血压'], Drug: ['药物', '药', '单抗', '抑制剂'], Hospital: ['医院', '中心'], Doctor: ['医生', '专家', '研究者'], ClinicalTrial: ['试验', '临床'],
  ReimbursementCatalog: ['医保目录', '医保'], PaymentGroup: ['DRG', 'DIP', '病组', '分值'], SafetySignal: ['不良反应', '安全', '信号'], Patent: ['专利'], Target: ['靶点'], Company: ['企业', '公司', '申办'],
  Approval: ['获批', '上市', '批准'], PatientPopulation: ['患者', '发病', '患病', '流行病'], VolumeProcurement: ['集采', '带量采购'], RwdSource: ['真实世界', '数据源', '登记库', '队列'] }
function typesIn(s) {
  const hit = []; Object.values(T).forEach((t) => { const i = s.indexOf(t.l); if (i >= 0 && t.l.length >= 2) hit.push([i, t.id, t.l.length]) })
  Object.entries(SYN).forEach(([k, ws]) => ws.forEach((w) => { const i = s.indexOf(w); if (i >= 0 && T[k]) hit.push([i, k, w.length]) }))
  hit.sort((a, b) => a[0] - b[0] || b[2] - a[2]); const out = []; hit.forEach(([, k]) => { if (!out.includes(k)) out.push(k) }); return out
}
function askQ() {
  qErr.value = ''
  const s = qText.value.trim()
  if (!s) { qErr.value = '先输入一个问题'; return }
  if (!routeReady) return
  const ts = typesIn(s)
  if (ts.length < 2) { qErr.value = '没认出两个以上的业务对象，换个说法试试（带上「疾病、药物、医院、医保」之类）'; return }
  let steps = [{ type: ts[0] }]
  for (let i = 1; i < ts.length; i++) { const p = sp(steps[steps.length - 1].type, ts[i]); if (!p) { qErr.value = `本体里 ${T[steps[steps.length - 1].type].l} 和 ${T[ts[i]].l} 之间没有已物化的关系`; return } p.forEach(([, l, b]) => steps.push({ type: b, rel: l.l })) }
  steps = steps.map((x) => ({ ...x, label: T[x.type].l, n: T[x.type].n, top: [] }))
  qSel.value = -1; qSide.value = { title: s, steps, live: false }; fly(steps, false)
}
async function showTab(t) {
  tab.value = t; App.replaceQ && App.replaceQ('/ontoexplore', t === 'route' ? { tab: 'route' } : uq())
  if (t === 'route') {
    try { await nextTick(); await initRoute(); if (alive && qSel.value < 0 && !qSide.value && qsList.value.length) pickQ(0) } catch (e) { if (alive && !e.silent) error.value = e.message }
  } else nextTick(() => draw2d(false))
}

onMounted(async () => {
  await nextTick(); initUni()
  // 舞台大小变了：二维星图按新像素重画；航线星图重新量一下字的比例
  if (window.ResizeObserver) {
    ro = new ResizeObserver(() => { clearTimeout(roT); roT = setTimeout(() => { if (!alive) return; draw2d(false); measureRoute() }, 80) })
    stageEl.value && ro.observe(stageEl.value); routeBox.value && ro.observe(routeBox.value)
  }
  try {
    const r = await App.api('/api/explore/drugs'); if (!alive) return
    drugs.value = r.rows || []
    await loadDrug(curId.value || (drugs.value[0] && drugs.value[0].id))
  } catch (e) { if (alive && !e.silent) error.value = e.message }
  if (tab.value === 'route') showTab('route')
})
</script>

<template>
  <!-- 驾驶舱（11-15 重新设计）：一整块深青夜空（色板同医药本体大屏，浅色、夜读下都是深色），占满顶栏以下。
       头一行：名称 + 两只「镜头」切换；下面左边是舞台（星图）和它的仪表，右边是玻璃档案栏。 -->
  <div class="ox">
    <header class="ox-head">
      <div class="ox-brand"><div class="ox-eb">ONTOLOGY EXPLORER · 医药本体</div><h1>本体探索</h1></div>
      <div class="ox-lens" role="tablist">
        <button type="button" role="tab" class="click" :class="{ on: tab === 'universe' }" :aria-selected="tab === 'universe'" @click="showTab('universe')">一个药的宇宙</button>
        <button v-if="!App.demo" type="button" role="tab" class="click" :class="{ on: tab === 'route' }" :aria-selected="tab === 'route'" @click="showTab('route')">问题航线</button>
      </div>
      <div class="ox-head-r">{{ tab === 'universe' ? '一个药从分子到医学网络的一生：五段业务是五条轨道，按年份逐段点亮' : '一个业务问题在本体上怎么走：逐站飞行，每一站是真实命中的对象' }}<small>{{ App.demo ? '离线演示 · 模拟数据' : '数据来自图库实时查询' }}</small></div>
    </header>
    <div v-if="error" class="ox-err">{{ error }}</div>

    <!-- ① 一个药的宇宙 -->
    <div v-show="tab === 'universe'" class="ox-body">
      <div class="ox-main">
        <div class="ox-pick">
          <input v-model="kw" class="ox-in" placeholder="搜药物（中文名或英文名）" @input="onKw" />
          <div class="ox-chips"><button v-for="d in drugs" :key="d.id" type="button" class="ox-chip click" :class="{ on: d.id === curId }" :title="d.en" @click="loadDrug(d.id)">{{ d.name || d.en }}</button><span v-if="loadingU" class="ox-load">加载中…</span></div>
          <div v-if="webgl" class="ox-seg"><button type="button" class="click" :class="{ on: view === '3d' }" @click="setView('3d')">三维</button><button type="button" class="click" :class="{ on: view === '2d' }" @click="setView('2d')">二维</button></div>
        </div>
        <div ref="stageEl" class="ox-stage">
          <Universe3D v-if="view === '3d' && model" ref="u3d" :model="model" :year="yearR" :playing="playing" :sel="selKey" :info="tlInfo" @pick="showSide" @play="play" @seek="seek" @fail="setView('2d')" />
          <svg v-show="view === '2d'" ref="uniEl"></svg>
          <div class="ox-stage-cap">PHARMA LIFE · 一个药的宇宙</div>
          <div v-if="view === '2d' && model" class="ox-stage-hint">点行星看明细 · 点生命线看一段业务<br />拖时间带或按「播放一生」逐年点亮</div>
          <div v-if="!model && !loadingU && !error" class="ox-empty">选一个药，看它的一生</div>
        </div>
        <!-- 生命线：五段业务，随年份逐段点亮；点一段，右边档案定位到这一段 -->
        <div class="ox-life">
          <template v-if="model">
            <button v-for="s in model.stages" :key="s.i" type="button" class="ox-st click" :class="{ on: s.lit != null && s.lit <= yearR, none: !s.n, sel: stageSel === s.i }" :style="{ '--c': s.col }" :disabled="!s.n" @click="pickStage(s.i)">
              <span class="ox-st-rail"><i></i><span></span></span>
              <span class="ox-st-t"><em>{{ s.no }}</em>{{ s.title }}</span>
              <span class="ox-st-s"><template v-if="s.n">{{ s.groups.length }} 类 · {{ fmt(s.n) }} 项<template v-if="s.own"> · {{ s.own }} 起</template><template v-else-if="s.via"> · 经试验</template></template><template v-else>暂无数据</template></span>
            </button>
          </template>
        </div>
        <!-- 时间带：播放、年份、每年试验数、里程碑 -->
        <div class="ox-tl">
          <div class="ox-tl-l"><span class="ox-yr">{{ yearTxt || '—' }}</span><button type="button" class="ox-play click" :class="{ on: playing }" @click="play">{{ playing ? '❚❚ 暂停' : '▶ 播放一生' }}</button></div>
          <div class="ox-track" :style="{ '--n': bars.length || 1 }">
            <div class="ox-ms"><span v-for="m in msMarks" :key="m.t" :class="{ on: m.y <= yearR, lo: m.lo, rt: m.r }" :style="{ left: m.left, '--c': m.c }">{{ m.y }} {{ m.t }}</span></div>
            <div class="ox-bars" title="每年登记试验数"><i v-for="b in bars" :key="b.y" :class="{ on: b.y <= yearR, cur: b.y === yearR }" :style="{ height: b.h + '%' }" :title="b.y + ' 年登记试验 ' + b.n"></i></div>
            <input ref="sliderEl" type="range" aria-label="年份" @input="onSlide" />
            <div class="ox-ends"><span>{{ model ? model.yMin : '' }}</span><span class="ox-info">{{ tlInfo }}</span><span>{{ model ? model.yMax : '' }}</span></div>
          </div>
        </div>
      </div>
      <!-- 档案栏 -->
      <aside ref="sideEl" class="ox-side">
        <template v-if="model && sideB && sideB.list">
          <div class="ox-cap">DOSSIER · 药物档案</div>
          <h2 class="ox-name">{{ model.name }}</h2>
          <div class="ox-sub"><span v-if="model.en">{{ model.en }}</span><b v-if="model.phase" class="ox-phase">{{ model.phase }}</b></div>
          <dl v-if="model.facts.length" class="ox-facts"><template v-for="f in model.facts" :key="f.label"><dt>{{ f.label }}</dt><dd>{{ f.v }}</dd></template></dl>
          <div v-if="model.vitals.length" class="ox-vit"><div v-for="v in model.vitals" :key="v.label" :class="{ click: !!v.k }" @click="v.k && showSide(v.k, null)"><b>{{ v.v }}</b><span>{{ v.label }}</span></div></div>
          <div class="ox-cap ox-cap2">LIFELINE · 五段业务</div>
          <section v-for="s in model.stages" v-show="s.n" :key="s.i" class="ox-sec" :class="{ sel: stageSel === s.i, 'ox-dim': stageSel >= 0 && stageSel !== s.i }" :style="{ '--c': s.col }" :data-st="s.i">
            <header class="click" @click="pickStage(s.i)"><i></i><span>{{ s.no }} {{ s.title }}</span><small><template v-if="s.own">{{ s.own }} 起</template><template v-else-if="s.via">经试验</template></small></header>
            <ul class="ox-rows"><li v-for="g in s.groups" :key="g.k" class="click" :title="'看「' + g.label + '」明细（条长按数量级）'" @click="showSide(g.k, null)"><a>{{ g.label }}</a><span class="ox-meter"><i :style="{ width: g.w + '%', background: g.col }"></i></span><span class="num">{{ fmt(g.n) }}</span></li></ul>
          </section>
          <p class="ox-hint">每一段是星图上的一条轨道；轨道上的行星按分期、国家、省份、报告量聚成群。点一类或点行星看明细。</p>
        </template>
        <template v-else-if="sideB">
          <div class="ox-cap">明细<template v-if="model && model.stages[sideB.ri]"> · {{ model.stages[sideB.ri].no }} {{ model.stages[sideB.ri].title }}</template></div>
          <h3 class="ox-dh">{{ sideB.label }}<template v-if="sideB.f"> · {{ sideB.f }}</template></h3>
          <div class="ox-dn"><b class="num">{{ sideB.n }}</b> 条<template v-if="sideB.n > sideB.rows.length">，列出前 {{ sideB.rows.length }} 条</template><template v-if="!sideB.f && sideB.total > sideB.n">（共 {{ fmt(sideB.total) }}，这里是示例）</template></div>
          <ul class="ox-rows ox-det"><li v-for="(r, i) in sideB.rows" :key="i"><b>{{ r.main }}</b><span v-if="r.rest.length">{{ r.rest.join(' · ') }}</span></li></ul>
          <a class="click ox-back" @click="showSide(null, null)">← 返回概览</a>
        </template>
        <p v-else class="ox-hint">{{ loadingU ? '加载中…' : '选一个药开始。' }}</p>
      </aside>
    </div>

    <!-- ② 问题航线 -->
    <div v-show="tab === 'route'" class="ox-body">
      <div class="ox-main">
        <div class="ox-cmd">
          <div class="ox-ask"><span class="ox-ask-i">ASK</span><input v-model="qText" class="ox-qin" placeholder="问一个业务问题，例如：乳腺癌的药物进了哪些医保目录" @input="qErr = ''" @keyup.enter="askQ" /><button type="button" class="ox-go click" @click="askQ">规划航线</button></div>
          <div class="ox-qs"><span class="ox-qs-l">示例问题</span><button v-for="(x, i) in qsList" :key="i" type="button" class="ox-chip click" :class="{ on: i === qSel }" @click="pickQ(i)">{{ x.title }}</button><span class="ox-qerr">{{ qErr }}</span></div>
        </div>
        <div ref="routeBox" class="ox-stage ox-stage-r">
          <svg ref="routeEl" viewBox="0 0 1400 900"></svg>
          <div v-if="qSide" class="ox-q">
            <div class="ox-q-cap">{{ qSide.live ? 'ROUTE · 示例问题 · 图库实时' : 'ROUTE · 自定义问题 · 只规划路径' }}</div>
            <div class="ox-q-t">{{ qSide.title }}</div>
            <div class="ox-q-p"><i v-for="(s, i) in qSide.steps" :key="i" :class="{ on: hop >= i }"></i><span>{{ hop >= qSide.steps.length ? '航线完成 · 共 ' + qSide.steps.length + ' 站' : hop < 0 ? '起飞中…' : '第 ' + (hop + 1) + ' / ' + qSide.steps.length + ' 站' }}</span></div>
          </div>
        </div>
      </div>
      <aside class="ox-side">
        <div class="ox-cap">FLIGHT LOG · 航行日志</div>
        <template v-if="qSide">
          <h3 class="ox-dh ox-qt">{{ qSide.title }}</h3>
          <div class="ox-dn">{{ qSide.live ? '每一站的数字是这个问题在图库里真实命中的对象数' : '自定义问题只规划本体路径，每一站显示的是该类型的对象总数' }}</div>
          <ol class="ox-legs">
            <li v-for="(s, i) in qSide.steps" :key="i" :class="{ on: hop >= i, cur: hop === i }">
              <div v-if="i" class="ox-rel">{{ s.rel }}</div>
              <div class="ox-leg">
                <div class="ox-leg-h"><i>{{ String(i + 1).padStart(2, '0') }}</i><b>{{ s.label }}</b><span v-if="s.n != null" class="ox-leg-n">{{ hop > i ? s.n.toLocaleString() : hop === i ? (hopN[i] ?? 0).toLocaleString() : '—' }}</span></div>
                <div v-if="s.top && s.top.length" class="ox-top"><span v-for="(t, j) in s.top.slice(0, 6)" :key="j">{{ t }}</span></div>
              </div>
            </li>
          </ol>
          <button type="button" class="ox-btn click" @click="fly(qSide.steps, qSide.live)">↻ 再飞一次</button>
        </template>
        <p v-else class="ox-hint">选一个示例问题，或在上面问一个业务问题。</p>
        <p class="ox-hint ox-foot">航线在本体星图上飞：每到一颗星，镜头靠近，展开这一跳命中的真实对象。示例问题的数字图库实时算（缓存 1 小时）。</p>
      </aside>
    </div>
  </div>
</template>
<style>
/* 本体探索 · 驾驶舱（11-15）。整页是一块深青夜空，色板同医药本体大屏（_onto/Galaxy.vue 的 .gx：深青夜空、青色光点、发丝线、玻璃面板），浅色、夜读下都一样。
   星图里 d3 画的颜色写在 SVG 属性上（五段业务、业务域的颜色照旧），这里只管文字、轨道、面板这些「仪器」的颜色。 */
.ox { --ox-ink: #e7f0ee; --ox-ink-2: #a3b6b3; --ox-ink-3: #6f8582; --ox-acc: #62d6c8; --ox-acc-bg: rgba(62, 190, 178, .15);
  --ox-line: rgba(130, 205, 195, .15); --ox-line-2: rgba(130, 205, 195, .32); --ox-panel: rgba(8, 21, 22, .7); --ox-night: #020809; --ox-mono: var(--mono, ui-monospace, monospace);
  position: relative; display: flex; flex-direction: column; gap: 12px; box-sizing: border-box; height: calc(100vh - 86px); min-height: 680px; margin: -10px -14px -50px; padding: 14px 16px 12px;
  color: var(--ox-ink); border-radius: 16px; overflow: hidden; font-size: 12.5px; line-height: 1.5;
  background: radial-gradient(90% 56% at 50% -8%, rgba(56, 150, 144, .3), transparent 62%), radial-gradient(50% 40% at 0% 100%, rgba(30, 110, 120, .13), transparent 70%), radial-gradient(50% 40% at 100% 100%, rgba(30, 110, 120, .1), transparent 70%), #04090b;
  box-shadow: 0 18px 50px -24px rgba(3, 20, 20, .55), inset 0 0 0 1px rgba(130, 205, 195, .1); }
.ox::before { content: ""; position: absolute; left: 24px; right: 24px; top: 0; height: 1px; pointer-events: none; background: linear-gradient(90deg, transparent, rgba(98, 214, 200, .5), transparent); }
.ox *, .ox *::before, .ox *::after { box-sizing: border-box; }
.ox button { font: inherit; color: inherit; }
.ox .num { font-family: var(--ox-mono); }

/* 头一行：名称、镜头切换（玻璃分段）、这只镜头在讲什么 */
.ox-head { flex: none; display: flex; align-items: center; gap: 18px; min-height: 42px; }
.ox-eb, .ox-cap, .ox-stage-cap, .ox-q-cap, .ox-ask-i { font: 500 10px var(--ox-mono); letter-spacing: .3em; color: var(--ox-acc); opacity: .9; }
.ox-brand h1 { margin: 2px 0 0; font-size: 19px; font-weight: 600; line-height: 1.2; letter-spacing: .05em; color: #fff; }
.ox-lens, .ox-seg { flex: none; display: inline-flex; gap: 3px; padding: 3px; border-radius: 11px; border: 1px solid var(--ox-line); background: rgba(255, 255, 255, .035); }
.ox-lens button, .ox-seg button { border: 0; background: transparent; border-radius: 8px; padding: 5px 17px; font-size: 13px; letter-spacing: .03em; color: var(--ox-ink-2); cursor: pointer; white-space: nowrap; transition: background .16s, color .16s, box-shadow .16s; }
.ox-seg button { padding: 3px 12px; font-size: 12.5px; }
.ox-lens button:hover, .ox-seg button:hover { color: #fff; }
.ox-lens button.on, .ox-seg button.on { background: var(--ox-acc-bg); color: #fff; box-shadow: inset 0 0 0 1px rgba(98, 214, 200, .45), 0 0 18px -6px rgba(98, 214, 200, .7); }
.ox-head-r { margin-left: auto; min-width: 0; text-align: right; font-size: 12.5px; color: var(--ox-ink-2); }
.ox-head-r small { display: block; font-size: 11px; color: var(--ox-ink-3); }
.ox-err { flex: none; padding: 7px 12px; border-radius: 9px; border: 1px solid rgba(248, 113, 113, .4); background: rgba(248, 113, 113, .1); color: #ffc9c9; }

/* 主体：左边舞台和仪表，右边档案栏 */
.ox-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 12px; }
.ox-main { min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.ox-pick { flex: none; display: flex; align-items: center; gap: 8px; }
.ox .ox-in { flex: 0 1 230px; min-width: 150px; height: 32px; padding: 0 12px; border-radius: 9px; border: 1px solid var(--ox-line-2); background: rgba(255, 255, 255, .04); color: var(--ox-ink); font-size: 13px; outline: 0; }
.ox .ox-in::placeholder, .ox .ox-qin::placeholder { color: var(--ox-ink-3); }
.ox .ox-in:focus { border-color: rgba(98, 214, 200, .6); box-shadow: 0 0 0 3px rgba(98, 214, 200, .12); }
.ox-chips { flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; overflow-x: auto; scrollbar-width: none; }
.ox-chips::-webkit-scrollbar { display: none; }
.ox-chip { flex: none; border: 1px solid var(--ox-line); background: rgba(255, 255, 255, .03); border-radius: 999px; padding: 4px 12px; font-size: 12.5px; color: var(--ox-ink-2); cursor: pointer; white-space: nowrap; transition: border-color .15s, background .15s, color .15s; }
.ox-chip:hover { border-color: var(--ox-line-2); color: #fff; }
.ox-chip.on { border-color: rgba(98, 214, 200, .55); background: var(--ox-acc-bg); color: #fff; }
.ox-load { color: var(--ox-ink-3); font-size: 12px; white-space: nowrap; }

/* 舞台：星图的窗口（三维画布 / 二维 SVG / 航线星图） */
.ox-stage { position: relative; flex: 1; min-height: 280px; border-radius: 14px; overflow: hidden; background: radial-gradient(ellipse at 50% 50%, rgba(24, 84, 80, .5) 0%, transparent 64%), var(--ox-night); box-shadow: inset 0 0 0 1px var(--ox-line); }
.ox-stage > svg { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
.ox-stage::after { content: ""; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; background: radial-gradient(ellipse at 50% 50%, transparent 58%, rgba(1, 6, 7, .6) 100%); }
.ox-stage-cap { position: absolute; left: 16px; top: 13px; z-index: 2; pointer-events: none; text-shadow: 0 0 6px var(--ox-night); }
.ox-stage-hint { position: absolute; right: 16px; top: 12px; z-index: 2; max-width: 40%; text-align: right; font-size: 11px; line-height: 1.6; color: var(--ox-ink-3); pointer-events: none; text-shadow: 0 0 6px var(--ox-night); }
.ox-empty { position: absolute; inset: 0; display: grid; place-items: center; color: var(--ox-ink-3); font-size: 14px; letter-spacing: .1em; }
/* 三维画布嵌在舞台里：撑满舞台；它自己的左上角抬头（名称、五层图例）在驾驶舱里由档案栏和生命线代替，全屏时照旧显示 */
.ox-stage .u3:not(.u3-fs) { height: 100%; }
.ox-stage .u3:not(.u3-fs) .u3-hud { display: none; }

/* 生命线：五段业务一条线，圆点 + 连线，随年份逐段点亮 */
.ox-life { flex: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); min-height: 66px; padding: 7px 6px 6px; border-radius: 12px; border: 1px solid var(--ox-line); background: rgba(255, 255, 255, .022); }
.ox-st { display: flex; flex-direction: column; gap: 1px; min-width: 0; text-align: left; border: 0; background: transparent; border-radius: 9px; padding: 5px 0 4px 10px; cursor: pointer; transition: background .15s, box-shadow .15s; }
.ox-st:hover { background: rgba(255, 255, 255, .04); }
.ox-st.sel { background: var(--ox-acc-bg); box-shadow: inset 0 0 0 1px rgba(98, 214, 200, .4); }
.ox-st.none { cursor: default; opacity: .5; }
.ox-st-rail { display: flex; align-items: center; gap: 6px; height: 12px; }
.ox-st-rail i { flex: none; width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid var(--c); opacity: .45; transition: background .6s, opacity .6s, box-shadow .6s; }
.ox-st-rail span { flex: 1; height: 1px; background: var(--ox-line-2); transition: background .6s; }
.ox-st:last-child .ox-st-rail span { background: linear-gradient(90deg, var(--ox-line-2), transparent); }
.ox-st.on .ox-st-rail i { background: var(--c); opacity: 1; box-shadow: 0 0 10px var(--c); }
.ox-st.on .ox-st-rail span { background: linear-gradient(90deg, var(--c), rgba(130, 205, 195, .22)); }
.ox-st-t { margin-top: 3px; font-size: 13px; font-weight: 500; color: var(--ox-ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color .6s; }
.ox-st.on .ox-st-t { color: #fff; }
.ox-st-t em { margin-right: 5px; font-style: normal; color: var(--c); }
.ox-st-s { font-size: 11px; color: var(--ox-ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 时间带：大年份 + 播放；每年试验数的柱子、里程碑旗标、滑块在同一条横轴上 */
.ox-tl { flex: none; display: flex; align-items: flex-end; gap: 16px; padding: 8px 14px 7px; border-radius: 12px; border: 1px solid var(--ox-line); background: rgba(255, 255, 255, .022); }
.ox-tl-l { flex: none; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding-bottom: 2px; }
.ox-yr { min-width: 84px; font: 600 32px/1 var(--ox-mono); letter-spacing: -.02em; color: #fff; text-shadow: 0 0 20px rgba(98, 214, 200, .55); }
.ox-play, .ox-btn { border: 1px solid rgba(98, 214, 200, .45); background: var(--ox-acc-bg); border-radius: 999px; padding: 4px 13px; font-size: 12.5px; color: #d5fbf5; cursor: pointer; white-space: nowrap; transition: border-color .15s, box-shadow .15s; }
.ox-play:hover, .ox-btn:hover, .ox-play.on { border-color: rgba(98, 214, 200, .8); box-shadow: 0 0 16px -4px rgba(98, 214, 200, .7); }
.ox-track { position: relative; flex: 1; min-width: 0; }
.ox-ms { position: relative; height: 28px; }
.ox-ms span { position: absolute; top: 0; height: 56px; padding-left: 5px; border-left: 1px dashed var(--c); font-size: 10.5px; line-height: 13px; color: var(--c); white-space: nowrap; opacity: .38; pointer-events: none; transition: opacity .4s; }
.ox-ms span.lo { padding-top: 14px; }
.ox-ms span.rt { padding: 0 5px 0 0; border-left: 0; border-right: 1px dashed var(--c); transform: translateX(-100%); }
.ox-ms span.rt.lo { padding-top: 14px; }
.ox-ms span.on { opacity: 1; }
.ox-bars { display: flex; align-items: flex-end; gap: 2px; height: 28px; }
.ox-bars i { flex: 1; min-height: 1px; border-radius: 1.5px 1.5px 0 0; background: rgba(130, 205, 195, .16); transition: background .4s; }
.ox-bars i.on { background: #60a5fa; }
.ox-bars i.cur { background: #cfe3ff; box-shadow: 0 0 8px rgba(96, 165, 250, .9); }
/* 滑块两头各缩半格，滑到哪一年，滑块就在那一年的柱子正下方 */
.ox-track input[type=range] { display: block; width: calc(100% * (var(--n) - 1) / var(--n) + 16px); height: 14px; margin: 3px 0 1px calc(50% / var(--n) - 8px); accent-color: var(--ox-acc); }
.ox-ends { display: flex; justify-content: space-between; gap: 12px; font: 11px var(--ox-mono); color: var(--ox-ink-3); }
.ox-info { min-width: 0; font-family: var(--sans, system-ui, sans-serif); color: var(--ox-ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* 档案栏（玻璃）：身份 → 读数 → 五段业务；点一类变成明细 */
.ox-side { min-width: 0; min-height: 0; overflow: auto; padding: 16px 16px 14px; border-radius: 14px; border: 1px solid var(--ox-line); background: var(--ox-panel); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); scrollbar-width: thin; scrollbar-color: rgba(130, 205, 195, .3) transparent; }
.ox-name { margin: 7px 0 3px; font-size: 23px; font-weight: 600; line-height: 1.25; letter-spacing: .02em; color: #fff; }
.ox-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12.5px; color: var(--ox-ink-2); }
.ox-phase { padding: 1px 9px; border-radius: 999px; border: 1px solid rgba(98, 214, 200, .45); background: var(--ox-acc-bg); font-size: 11.5px; font-weight: 500; color: #d5fbf5; }
.ox-facts { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 12px; margin: 12px 0 0; }
.ox-facts dt { color: var(--ox-ink-3); }
.ox-facts dd { margin: 0; color: var(--ox-ink); }
.ox-vit { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1px; margin: 14px 0 0; border-radius: 11px; overflow: hidden; background: var(--ox-line); box-shadow: 0 0 0 1px var(--ox-line); }
.ox-vit > div { padding: 9px 10px 8px; background: #081a1b; transition: background .15s; }
.ox-vit > div.click:hover { background: #0c2526; }
.ox-vit b { display: block; font: 600 19px/1.15 var(--ox-mono); color: #fff; text-shadow: 0 0 14px rgba(98, 214, 200, .5); }
.ox-vit span { display: block; margin-top: 2px; font-size: 11px; line-height: 1.35; color: var(--ox-ink-3); }
.ox-cap2 { margin-top: 18px; }
.ox-sec { margin-top: 9px; transition: opacity .25s; }
.ox-sec.ox-dim { opacity: .38; }
.ox-sec header { display: flex; align-items: center; gap: 8px; margin: 0 -6px; padding: 3px 6px; border-radius: 7px; font-size: 12.5px; font-weight: 500; color: #fff; }
.ox-sec header:hover, .ox-sec.sel header { background: rgba(255, 255, 255, .055); }
.ox-sec header i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--c); box-shadow: 0 0 8px var(--c); }
.ox-sec header small { margin-left: auto; font: 11px var(--ox-mono); color: var(--ox-ink-3); }
.ox-rows { list-style: none; margin: 2px -6px 0; padding: 0; }
.ox-sec .ox-rows > li { display: grid; grid-template-columns: minmax(0, 1fr) 62px 46px; align-items: center; gap: 10px; padding: 4px 6px 4px 22px; border-radius: 7px; color: var(--ox-ink-2); transition: background .15s; }
.ox-sec .ox-rows > li:hover { background: rgba(255, 255, 255, .055); }
.ox-rows > li a { color: var(--ox-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ox-rows > li .num { text-align: right; font-size: 12px; color: var(--ox-acc); }
.ox-meter { height: 3px; border-radius: 2px; background: rgba(255, 255, 255, .07); overflow: hidden; }
.ox-meter i { display: block; height: 100%; border-radius: 2px; opacity: .85; }
.ox-hint { margin: 14px 0 0; font-size: 12px; line-height: 1.7; color: var(--ox-ink-3); }
.ox-dh { margin: 7px 0 2px; font-size: 18px; font-weight: 600; line-height: 1.35; color: #fff; }
.ox-dn { font-size: 12px; color: var(--ox-ink-3); }
.ox-dn b { font-weight: 600; font-size: 14px; color: var(--ox-acc); }
.ox-det { margin-top: 10px; }
.ox-det > li { padding: 7px 6px; }
.ox-det > li + li { box-shadow: 0 -1px 0 var(--ox-line); }
.ox-det b { display: block; font-weight: 500; color: var(--ox-ink); }
.ox-det span { display: block; font-size: 11.5px; color: var(--ox-ink-3); }
.ox-back { display: inline-block; margin-top: 12px; color: var(--ox-acc); }

/* 问题航线：提问栏是主角；示例问题一排胶囊 */
.ox-cmd { flex: none; display: flex; flex-direction: column; gap: 8px; }
.ox-ask { display: flex; align-items: center; gap: 10px; padding: 5px 5px 5px 16px; border-radius: 13px; border: 1px solid var(--ox-line-2); background: rgba(255, 255, 255, .04); box-shadow: 0 0 34px -16px rgba(98, 214, 200, .8); transition: border-color .15s; }
.ox-ask:focus-within { border-color: rgba(98, 214, 200, .65); }
.ox .ox-qin { flex: 1; min-width: 0; height: 36px; padding: 0; border: 0; background: transparent; outline: 0; box-shadow: none; color: #fff; font-size: 15px; }
.ox-go { flex: none; height: 36px; padding: 0 18px; border: 0; border-radius: 9px; background: var(--ox-acc); color: #04201d !important; font-weight: 600; cursor: pointer; white-space: nowrap; transition: box-shadow .15s; }
.ox-go:hover { box-shadow: 0 0 18px -2px rgba(98, 214, 200, .8); }
.ox-qs { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ox-qs-l { margin-right: 2px; font-size: 11.5px; color: var(--ox-ink-3); }
.ox-qerr { color: #ffb9b9; font-size: 12px; }
.ox-q { position: absolute; left: 18px; top: 14px; z-index: 2; max-width: min(560px, 72%); pointer-events: none; }
.ox-q-t { margin-top: 5px; font-size: 21px; font-weight: 600; line-height: 1.35; color: #fff; text-shadow: 0 0 4px var(--ox-night), 0 0 16px var(--ox-night); }
.ox-q-p { display: flex; align-items: center; gap: 5px; margin-top: 9px; font-size: 11.5px; color: var(--ox-ink-2); text-shadow: 0 0 6px var(--ox-night); }
.ox-q-p i { width: 18px; height: 3px; border-radius: 2px; background: var(--ox-line-2); transition: background .4s, box-shadow .4s; }
.ox-q-p i.on { background: var(--ox-acc); box-shadow: 0 0 8px var(--ox-acc); }
.ox-q-p span { margin-left: 6px; }
/* 航行日志：每一站一张卡，飞到才亮；两站之间写关系 */
.ox-qt { font-size: 15.5px; }
.ox-legs { list-style: none; margin: 14px 0; padding: 0; }
.ox-legs > li { opacity: .4; transition: opacity .4s; }
.ox-legs > li.on { opacity: 1; }
.ox-rel { margin-left: 16px; padding: 6px 0 6px 14px; border-left: 1px dashed var(--ox-line-2); font-size: 11px; letter-spacing: .06em; color: var(--ox-ink-3); }
.ox-rel::before { content: "↓ "; color: var(--ox-acc); }
.ox-leg { padding: 9px 12px; border-radius: 11px; border: 1px solid var(--ox-line); background: rgba(255, 255, 255, .025); transition: border-color .4s, background .4s, box-shadow .4s; }
.ox-legs > li.cur .ox-leg { border-color: rgba(98, 214, 200, .55); background: var(--ox-acc-bg); box-shadow: 0 0 24px -8px rgba(98, 214, 200, .8); }
.ox-leg-h { display: flex; align-items: baseline; gap: 9px; }
.ox-leg-h i { font: 500 10.5px var(--ox-mono); font-style: normal; color: var(--ox-acc); }
.ox-leg-h b { min-width: 0; font-size: 13px; font-weight: 500; color: #fff; }
.ox-leg-n { margin-left: auto; font: 600 18px/1.2 var(--ox-mono); color: #fff; text-shadow: 0 0 14px rgba(98, 214, 200, .5); }
.ox-top { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.ox-top span { padding: 0 6px; border-radius: 6px; border: 1px solid var(--ox-line); font-size: 11px; color: var(--ox-ink-2); }
.ox-foot { padding-top: 12px; border-top: 1px solid var(--ox-line); }

/* 二维星图（d3 画，坐标就是屏幕像素）：字描一圈夜空色，压在星星上也清楚 */
.ox-t { font-size: 12px; fill: var(--ox-ink); paint-order: stroke; stroke: var(--ox-night); stroke-width: 3.5px; stroke-linejoin: round; transition: opacity .15s; }
.ox-t2 { font: 10.5px var(--ox-mono); fill: var(--ox-ink-2); paint-order: stroke; stroke: var(--ox-night); stroke-width: 3px; stroke-linejoin: round; }
.ox-note { fill: var(--ox-ink-3); }
.ox-big { font-size: 14px; font-weight: 600; fill: #fff; paint-order: stroke; stroke: var(--ox-night); stroke-width: 4px; stroke-linejoin: round; }
.ox-ring { font-size: 10.5px; letter-spacing: .12em; fill: var(--c); opacity: .9; paint-order: stroke; stroke: var(--ox-night); stroke-width: 3px; stroke-linejoin: round; transition: opacity .6s; }
.ox-orb-l { fill: none; stroke: var(--c); stroke-opacity: .42; stroke-width: 1; transition: stroke-opacity .6s; }
.ox-orb-g { fill: none; stroke: var(--c); stroke-opacity: .07; stroke-width: 7; transition: stroke-opacity .6s; }
.ox-orb.off .ox-orb-l { stroke-opacity: .12; }
.ox-orb.off .ox-orb-g { stroke-opacity: 0; }
.ox-orb.off .ox-ring { opacity: .35; }
.ox-orb.sel .ox-orb-l { stroke-opacity: 1; stroke-width: 1.6; }
.ox-orb.sel .ox-orb-g { stroke-opacity: .22; }
.ox-spoke { fill: none; stroke-opacity: .18; transition: stroke-opacity .6s; }
.ox-spoke.off { stroke-opacity: .04; }
.ox-planet { cursor: pointer; transition: opacity .6s; }
.ox-planet.off { opacity: .2; }
.ox-halo { opacity: .24; transition: opacity .2s; }
.ox-planet:hover .ox-halo, .ox-planet.sel .ox-halo { opacity: .55; }
.ox-ball { stroke-width: 1; stroke-opacity: .9; }
.ox-selr { fill: none; stroke: #fff; stroke-width: 1.2; opacity: 0; transition: opacity .2s; }
.ox-planet.sel .ox-selr { opacity: .9; }
.ox-lab-hide { opacity: 0; }
.ox-planet:hover .ox-lab-hide, .ox-planet.sel .ox-lab-hide { opacity: 1; }
@keyframes ox-pulse { 0%, 100% { transform: scale(1); opacity: .35; } 50% { transform: scale(1.25); opacity: .6; } }
.ox-pulse { transform-box: fill-box; transform-origin: center; animation: ox-pulse 3.2s ease-in-out infinite; }
/* 航线星图：字在 lg() 建的组里，按 --ox-u 缩放，镜头远近都是这个字号 */
.ox-rt { font-size: 11px; fill: var(--ox-ink-2); paint-order: stroke; stroke: var(--ox-night); stroke-width: 3px; stroke-linejoin: round; }
.ox-dom { font-size: 11.5px; letter-spacing: .26em; opacity: .85; paint-order: stroke; stroke: var(--ox-night); stroke-width: 3px; stroke-linejoin: round; }
.ox-rname { font-size: 14px; font-weight: 600; fill: #fff; paint-order: stroke; stroke: var(--ox-night); stroke-width: 4px; stroke-linejoin: round; }
.ox-rnum { font: 600 20px var(--ox-mono); paint-order: stroke; stroke: var(--ox-night); stroke-width: 4px; stroke-linejoin: round; }
.ox-rrel { font-size: 11px; letter-spacing: .08em; fill: #cfe9e4; paint-order: stroke; stroke: var(--ox-night); stroke-width: 3px; stroke-linejoin: round; }
.ox-trail { fill: none; stroke: #fff; stroke-width: 2.4; stroke-linecap: round; }
.ox-trail-g { fill: none; stroke-width: 9; stroke-linecap: round; opacity: .6; }

@media (prefers-reduced-motion: reduce) { .ox-pulse { animation: none; } .ox *, .ox *::before { transition: none !important; } }
/* 窄屏：不再占满一屏，舞台、仪表、档案竖着排；不出横向滚动 */
@media (max-width: 1180px) {
  .ox { height: auto; min-height: 0; margin: 0; }
  .ox-head { flex-wrap: wrap; gap: 10px 14px; }
  .ox-head-r { flex-basis: 100%; margin-left: 0; text-align: left; }
  .ox-body { grid-template-columns: minmax(0, 1fr); }
  .ox-stage { flex: none; height: clamp(360px, 76vw, 620px); }
  .ox-side { max-height: 560px; }
}
@media (max-width: 700px) {
  .ox { padding: 12px 10px 10px; }
  .ox-pick { flex-wrap: wrap; }
  .ox .ox-in { flex: 1 1 100%; }
  .ox-life { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 6px; }
  .ox-tl { flex-direction: column; align-items: stretch; gap: 8px; }
  .ox-tl-l { flex-direction: row; align-items: center; justify-content: space-between; }
  .ox-ms { height: 10px; }
  .ox-ms span { height: 38px; padding: 0; font-size: 0; }   /* 手机上里程碑只留刻线，文字看下面一行说明 */
  .ox-stage-hint, .ox-stage-cap { display: none; }
  .ox-q-t { font-size: 17px; }
  .ox-ask { padding-left: 12px; }
  .ox-ask-i { display: none; }
}
</style>
