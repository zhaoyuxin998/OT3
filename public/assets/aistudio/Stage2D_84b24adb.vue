<!-- 医药本体星盘（二维）：类型按业务域排在一圈上，关系成束穿过圆内（层级边捆绑：类型 → 业务域 → 业务域 → 类型）。
     由外到内：业务域色弧与名称（可点，只看这个域）→ 类型名（沿半径排）→ 对象数柱（对数刻度，细环为百 / 万 / 百万）→ 类型圆点（规划中为空心虚线）→ 关系线束。
     线束画在画布上（叠加发光，颜色由起点业务域渐变到终点业务域，越亮越粗条数越多），光点沿最强的关系流动；圆点、文字、命中区是 SVG。
     悬停 = 亮出这个类型的关系；点击 = 选中（右栏列全部关系）；双击 = 进对象探索器；点空白 = 取消选中。尺寸跟着容器走，不整体缩放，字不会被压小。 -->
<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { rgb, lg, fmt, nodeOn } from './galaxy.js'

const props = defineProps({ model: { type: Object, required: true }, sel: String, focusDom: String, scope: String, flow: Boolean, rot: Boolean, hi: Object })
const emit = defineEmits(['pick', 'dom', 'open', 'tip'])
const box = ref(null), cvE = ref(null), cvP = ref(null)
const W = ref(0), H = ref(0)
const hover = ref(null)
const shown = ref(false)
const uid = 's2' + Math.random().toString(36).slice(2, 7)
const TAU = Math.PI * 2
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- 版式：由容器尺寸算各圈半径、各业务域的扇区、各类型的角度 ----------
const L = computed(() => {
  const w = W.value, h = H.value, m = props.model
  if (w < 240 || h < 240) return null
  const cx = w / 2, cy = h / 2, Ro = Math.min(w, h) / 2 - 14
  const fs = Ro > 400 ? 12 : Ro > 330 ? 11 : Ro > 280 ? 10 : 9
  const LAB = Math.round(fs * 7.3), BAR = Math.round(Math.max(15, Math.min(34, Ro * 0.085)))
  const Ra = Ro - 17, Rl = Ra - 8 - LAB, Rb = Rl - 5 - BAR, R = Rb - 7
  const P = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  const f = (v) => v.toFixed(1)
  const arc = (r, a0, a1) => { const [x0, y0] = P(r, a0), [x1, y1] = P(r, a1), big = Math.abs(a1 - a0) > Math.PI ? 1 : 0; return `M${f(x0)} ${f(y0)}A${f(r)} ${f(r)} 0 ${big} ${a1 > a0 ? 1 : 0} ${f(x1)} ${f(y1)}` }
  const ann = (r0, r1, a0, a1) => { const [x1, y1] = P(r0, a1), [x0, y0] = P(r0, a0), big = a1 - a0 > Math.PI ? 1 : 0; return `${arc(r1, a0, a1)}L${f(x1)} ${f(y1)}A${f(r0)} ${f(r0)} 0 ${big} 0 ${f(x0)} ${f(y0)}Z` }
  // 扇区宽度：按类型数分（规划中的算 0.7 个），但不能窄到放不下业务域名
  const GAP = 0.03, ds = m.doms.map((x) => ({ ...x, w: x.k + x.kp * 0.7, min: (x.name.length * (fs + 2.2) + 10) / Ra }))
  const total = TAU - GAP * ds.length, fixed = new Set()
  let unit = 0
  for (;;) {
    const free = ds.filter((x) => !fixed.has(x))
    unit = (total - [...fixed].reduce((a, x) => a + x.min, 0)) / Math.max(1e-6, free.reduce((a, x) => a + x.w, 0))
    const bad = free.filter((x) => x.w * unit < x.min)
    if (!bad.length || !free.length) break
    bad.forEach((x) => fixed.add(x))
  }
  const ns = [], pos = {}
  let a = -Math.PI / 2 - (fixed.has(ds[0]) ? ds[0].min : ds[0].w * unit) / 2
  ds.forEach((d, di) => {
    d.span = fixed.has(d) ? d.min : d.w * unit; d.a0 = a; d.a1 = a + d.span; d.mid = a + d.span / 2; d.i = di
    const up = Math.sin(d.mid) < 0.02
    d.arc = arc(Ra, d.a0, d.a1)
    d.tp = up ? arc(Ra + 6, d.a0 - 0.2, d.a1 + 0.2) : arc(Ra + 6 + fs * 0.78, d.a1 + 0.2, d.a0 - 0.2)
    d.wedge = ann(R - 4, Ra - 2, d.a0 - GAP * 0.3, d.a1 + GAP * 0.3)
    d.hit = ann(Ra - 4, Ro + 4, d.a0 - GAP * 0.4, d.a1 + GAP * 0.4)
    let c = 0
    d.ns.forEach((n) => {
      const sw = d.span * (n.p ? 0.7 : 1) / d.w, an = d.a0 + c + sw / 2; c += sw
      const [x, y] = P(R, an), flip = Math.cos(an) < 0, deg = an * 180 / Math.PI
      const len = n.n > 0 ? Math.max(2.5, BAR * lg(n.n) / lg(m.maxN)) : 0, bw = Math.max(2, Math.min(6, Rb * sw * 0.6))
      const [bx0, by0] = P(Rb + bw / 2, an), [bx1, by1] = P(Rb + Math.max(bw / 2 + 0.01, len - bw / 2), an), [lx, ly] = P(Rl, an)
      const o = { id: n.id, l: n.l, p: n.p, n: n.n, dom: d.d, c: d.c, a: an, x, y, len, bw, bx0, by0, bx1, by1,
        lt: `translate(${f(lx)},${f(ly)}) rotate(${f(flip ? deg + 180 : deg)})`, anchor: flip ? 'end' : 'start', fs: n.p ? fs - 1.5 : fs,
        hit: ann(R - 12, Ra - 3, an - sw / 2, an + sw / 2) }
      ns.push(o); pos[n.id] = o
    })
    a = d.a1 + GAP
  })
  const rings = [2, 4, 6].filter((e) => e <= lg(m.maxN)).map((e) => Rb + BAR * e / lg(m.maxN))
  return { w, h, cx, cy, Ro, Ra, Rl, Rb, R, BAR, fs, ds, ns, pos, rings, P }
})

// ---------- 线束：每对类型一条，控制点 类型 → 引出点 → 本域枢纽 → 对方枢纽 → 引入点 → 类型，拉直一点后取三次 B 样条 ----------
let edges = []
function bspline(cp, per = 6) {
  const q = [cp[0], cp[0], ...cp, cp[cp.length - 1], cp[cp.length - 1]], out = []
  for (let i = 0; i + 3 < q.length; i++) {
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t, b0 = (1 - 3 * t + 3 * t2 - t3) / 6, b1 = (3 * t3 - 6 * t2 + 4) / 6, b2 = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, b3 = t3 / 6
      out.push(b0 * q[i][0] + b1 * q[i + 1][0] + b2 * q[i + 2][0] + b3 * q[i + 3][0], b0 * q[i][1] + b1 * q[i + 1][1] + b2 * q[i + 2][1] + b3 * q[i + 3][1])
    }
  }
  out.push(cp[cp.length - 1][0], cp[cp.length - 1][1])
  return out
}
function buildEdges() {
  const l = L.value, m = props.model
  edges = []
  if (!l) return
  const { R, P } = l, BETA = 0.86, mid = Object.fromEntries(l.ds.map((d) => [d.d, d.mid]))
  m.pairs.forEach((p) => {
    const A = l.pos[p.a], B = l.pos[p.b]
    if (!A || !B) return
    let cp
    if (A.dom === B.dom) {
      const da = Math.abs(A.a - B.a)
      cp = [P(R - 5, A.a), P(R * (1 - Math.min(0.2, 0.05 + da * 0.5)), A.a), P(R * (1 - Math.min(0.62, 0.13 + da * 1.15)), (A.a + B.a) / 2), P(R * (1 - Math.min(0.2, 0.05 + da * 0.5)), B.a), P(R - 5, B.a)]
    } else {
      cp = [P(R - 5, A.a), P(R * 0.8, A.a), P(R * 0.46, mid[A.dom]), P(R * 0.46, mid[B.dom]), P(R * 0.8, B.a), P(R - 5, B.a)]
      const s = cp[0], e = cp[cp.length - 1], k = cp.length - 1
      cp = cp.map((c, i) => [BETA * c[0] + (1 - BETA) * (s[0] + (e[0] - s[0]) * i / k), BETA * c[1] + (1 - BETA) * (s[1] + (e[1] - s[1]) * i / k)])
    }
    const t = p.p ? 0 : lg(p.n) / lg(m.maxP)
    edges.push({ a: p.a, b: p.b, da: A.dom, db: B.dom, ca: rgb(A.c), cb: rgb(B.c), p: p.p, n: p.n, strong: p.strong, t, pts: bspline(cp), ph: Math.random() })
  })
}

let dpr = 1, raf = 0, drawQ = 0, sweep = 1, sweepT0 = 0, live = false, seen = true, io = null, ro = null
function size(cv) { const l = L.value; cv.width = Math.round(l.w * dpr); cv.height = Math.round(l.h * dpr); cv.style.width = l.w + 'px'; cv.style.height = l.h + 'px' }
function stroke(g, e, alpha, width) {
  const p = e.pts, n = p.length, gr = g.createLinearGradient(p[0], p[1], p[n - 2], p[n - 1])
  gr.addColorStop(0, `rgba(${e.ca[0]},${e.ca[1]},${e.ca[2]},${alpha})`); gr.addColorStop(1, `rgba(${e.cb[0]},${e.cb[1]},${e.cb[2]},${alpha})`)
  g.strokeStyle = gr; g.lineWidth = width; g.setLineDash(e.p ? [3, 4] : [])
  g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < n; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke()
}
const isHi = (e) => props.hi && ((e.a === props.hi.a && e.b === props.hi.b) || (e.a === props.hi.b && e.b === props.hi.a))
function draw() {
  drawQ = 0
  const l = L.value, cv = cvE.value
  if (!l || !cv) return
  const g = cv.getContext('2d'), act = props.sel || hover.value, fd = props.focusDom
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, l.w, l.h)
  g.save()
  if (sweep < 1) { g.beginPath(); g.moveTo(l.cx, l.cy); g.arc(l.cx, l.cy, l.R + 2, -Math.PI / 2, -Math.PI / 2 + TAU * sweep); g.closePath(); g.clip() }
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'
  const top = []
  edges.forEach((e) => {
    const base = e.p ? 0.1 : 0.09 + 0.4 * e.t, wd = e.p ? 0.7 : 0.6 + 2 * e.t * e.t
    let k = 1, em = false
    if (act) { em = e.a === act || e.b === act; k = em ? 1 : 0.06 }
    else if (fd) { em = e.da === fd || e.db === fd; k = em ? 1 : 0.05 }
    else if (props.scope === 'top') k = e.strong ? 1.2 : 0.13
    if (props.hi) { if (isHi(e)) em = true; else { k *= em ? 0.35 : 0.5; em = false } }
    if (em) top.push(e); else stroke(g, e, Math.min(0.9, base * k), wd)
  })
  top.forEach((e) => { const h = isHi(e); stroke(g, e, Math.min(0.95, (e.p ? 0.32 : 0.34 + 0.5 * e.t) * (h ? 1.5 : 1)), (e.p ? 0.9 : 1 + 2.2 * e.t * e.t) + (h ? 1 : 0)) })
  g.restore()
}
const redraw = () => { if (!drawQ) drawQ = requestAnimationFrame(draw) }

// ---------- 光点：沿最强的关系流动（选中 / 聚焦时只在相关的关系上） ----------
const sprites = {}
function sprite(c) {
  const k = c.join(',')
  if (sprites[k]) return sprites[k]
  const s = document.createElement('canvas'); s.width = s.height = 32
  const g = s.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16), w = c.map((v) => Math.round(v + (255 - v) * 0.6))
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, `rgba(${w[0]},${w[1]},${w[2]},.85)`); r.addColorStop(0.5, `rgba(${c[0]},${c[1]},${c[2]},.22)`); r.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`)
  g.fillStyle = r; g.fillRect(0, 0, 32, 32)
  return (sprites[k] = s)
}
let flowing = []
function pickFlow() {
  const act = props.sel || hover.value, fd = props.focusDom
  const ok = edges.filter((e) => !e.p && e.n > 0 && (act ? e.a === act || e.b === act : fd ? (e.da === fd || e.db === fd) : true))
  flowing = ok.sort((x, y) => y.n - x.n).slice(0, act ? 40 : 64)
}
function particles(ts) {
  const l = L.value, cv = cvP.value
  if (!l || !cv) return
  const g = cv.getContext('2d')
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, l.w, l.h)
  if (!props.flow || sweep < 1) return
  g.globalCompositeOperation = 'lighter'
  flowing.forEach((e) => {
    const k = 1 + (e.t > 0.62) + (e.t > 0.85), m = e.pts.length / 2 - 1, sp = sprite(e.cb), sz = 7 + 5 * e.t
    for (let j = 0; j < k; j++) {
      const fr = (ts * 0.00009 * (0.75 + e.ph * 0.5) + e.ph + j / k) % 1, x = fr * m, i = Math.floor(x), u = x - i
      const px = e.pts[i * 2] + (e.pts[i * 2 + 2] - e.pts[i * 2]) * u, py = e.pts[i * 2 + 1] + (e.pts[i * 2 + 3] - e.pts[i * 2 + 1]) * u
      g.globalAlpha = Math.min(1, Math.sin(Math.PI * fr) * 2.2)
      g.drawImage(sp, px - sz / 2, py - sz / 2, sz, sz)
    }
  })
  g.globalAlpha = 1
}
function loop(ts) {
  raf = 0
  if (!live) return
  if (sweep < 1) { sweep = Math.max(0, Math.min(1, (ts - sweepT0) / 1150)); sweep = sweep >= 1 ? 1 : 1 - Math.pow(1 - sweep, 2.2); draw() }
  particles(ts)
  if ((props.flow && seen && !document.hidden) || sweep < 1) raf = requestAnimationFrame(loop)
}
const kick = () => { if (live && !raf) raf = requestAnimationFrame(loop) }

function relayout() {
  const l = L.value
  if (!l || !cvE.value) return
  dpr = Math.min(2, window.devicePixelRatio || 1)
  size(cvE.value); size(cvP.value); buildEdges(); pickFlow(); draw(); kick()
}
watch(L, () => nextTick(relayout))
watch(() => props.model, () => nextTick(relayout))
watch(() => [props.sel, props.focusDom, props.scope, props.hi, hover.value], () => { pickFlow(); redraw() })
watch(() => props.flow, () => { particles(0); kick() })

// ---------- 交互 ----------
const st = computed(() => ({ sel: props.sel, hover: hover.value, focusDom: props.focusDom }))
const cls = (n) => { const act = props.sel || hover.value; return { off: !nodeOn(props.model, n.id, st.value), act: n.id === act, sel: n.id === props.sel, plan: n.p } }
const domOff = (d) => { const act = props.sel || hover.value; return act ? props.model.byId[act].dom !== d.d && ![...props.model.nbr[act]].some((i) => props.model.byId[i].dom === d.d) : props.focusDom ? props.focusDom !== d.d : false }
function enter(n, e) { hover.value = n.id; move(n, e) }
function move(n, e) { const r = box.value.getBoundingClientRect(); emit('tip', { id: n.id, x: e.clientX - r.left, y: e.clientY - r.top }) }
function leave(n) { if (hover.value === n.id) { hover.value = null; emit('tip', null) } }
function focusTip(n) { hover.value = n.id; emit('tip', { id: n.id, x: n.x, y: n.y }) }
const visChange = () => kick()

onMounted(() => {
  const el = box.value
  ro = new ResizeObserver(() => { W.value = el.clientWidth; H.value = el.clientHeight })
  ro.observe(el)
  W.value = el.clientWidth; H.value = el.clientHeight
  live = true
  if (!reduce) { sweep = 0; sweepT0 = performance.now() + 120 }
  if ('IntersectionObserver' in window) { io = new IntersectionObserver((es) => { seen = es[0].isIntersecting; kick() }); io.observe(el) }
  document.addEventListener('visibilitychange', visChange)
  nextTick(() => { relayout(); requestAnimationFrame(() => { shown.value = true }) })
})
onUnmounted(() => {
  live = false; cancelAnimationFrame(raf); cancelAnimationFrame(drawQ); ro && ro.disconnect(); io && io.disconnect()
  document.removeEventListener('visibilitychange', visChange)
  emit('tip', null)
})
defineExpose({ reset() { hover.value = null } })
</script>

<template>
  <div ref="box" class="s2">
    <canvas ref="cvE" class="s2-cv"></canvas>
    <canvas ref="cvP" class="s2-cv"></canvas>
    <svg v-if="L" class="s2-svg" :class="{ in: shown, still: reduce }" :width="L.w" :height="L.h" role="img" aria-label="医药本体星盘：类型按业务域排在圆环上，线束是类型之间的关系" @click.self="emit('pick', null)">
      <defs><path v-for="d in L.ds" :id="uid + d.d" :key="d.d" :d="d.tp" /></defs>
      <g class="s2-guides">
        <circle :cx="L.cx" :cy="L.cy" :r="L.R" />
        <circle v-for="r in L.rings" :key="r" :cx="L.cx" :cy="L.cy" :r="r" class="s2-ref" />
      </g>
      <g v-for="d in L.ds" :key="d.d" class="s2-dom" :class="{ off: domOff(d), on: focusDom === d.d }" :style="{ '--i': d.i }">
        <path class="s2-wedge" :d="d.wedge" :fill="d.c" />
        <path class="s2-arc" :d="d.arc" :stroke="d.c" />
        <text class="s2-dn" :font-size="L.fs + 0.5"><textPath :href="'#' + uid + d.d" startOffset="50%">{{ d.name }}</textPath></text>
        <path class="s2-dhit click" :d="d.hit" @click.stop="emit('dom', d.d)"><title>{{ d.name }}：{{ d.k }} 个类型{{ d.kp ? '，另 ' + d.kp + ' 个规划中' : '' }}，对象 {{ fmt(d.n) }}。点一下只看这个业务域</title></path>
      </g>
      <g v-for="n in L.ns" :key="n.id" class="s2-n" :class="cls(n)">
        <line v-if="n.len" class="s2-bar" :x1="n.bx0" :y1="n.by0" :x2="n.bx1" :y2="n.by1" :stroke="n.c" :stroke-width="n.bw" />
        <circle v-if="n.id === sel" class="s2-selring" :cx="n.x" :cy="n.y" r="8" />
        <circle v-if="n.p" class="s2-dot s2-dot-p" :cx="n.x" :cy="n.y" r="2.8" :style="{ stroke: n.c }" />
        <circle v-else class="s2-dot" :cx="n.x" :cy="n.y" r="3.4" :fill="n.c" />
        <text class="s2-lab" :transform="n.lt" :text-anchor="n.anchor" :font-size="n.fs" dy=".35em">{{ n.l }}</text>
        <path class="s2-hit" :d="n.hit" tabindex="0" role="button" :aria-label="n.l + (n.p ? '，规划中' : '，对象 ' + n.n)"
          @mouseenter="enter(n, $event)" @mousemove="move(n, $event)" @mouseleave="leave(n)" @focus="focusTip(n)" @blur="leave(n)"
          @click.stop="emit('pick', n.id)" @dblclick.stop="emit('open', n.id)" @keydown.enter="emit('pick', n.id)" />
      </g>
    </svg>
  </div>
</template>

<style>
.s2{position:absolute;inset:0}
.s2-cv{position:absolute;left:0;top:0;pointer-events:none}
.s2-svg{position:absolute;left:0;top:0;display:block;user-select:none;-webkit-user-select:none}
.s2-guides circle{fill:none;stroke:rgba(150,172,220,.2);stroke-width:1}
.s2-guides .s2-ref{stroke:rgba(150,172,220,.1);stroke-dasharray:1 3}
.s2-dom{opacity:0;transition:opacity .5s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i) * 45ms)}
.s2-svg.in .s2-dom{opacity:1}
.s2-svg.in .s2-dom.off{opacity:.3;transition-delay:0s}
.s2-wedge{fill-opacity:.05;pointer-events:none;transition:fill-opacity .25s}
.s2-dom.on .s2-wedge,.s2-dom:hover .s2-wedge{fill-opacity:.11}
.s2-arc{fill:none;stroke-width:2.5;stroke-linecap:round;pointer-events:none}
.s2-dom.on .s2-arc{stroke-width:4}
.s2-dn{fill:#b4bfd4;text-anchor:middle;letter-spacing:.14em;pointer-events:none;transition:fill .2s}
.s2-dom.on .s2-dn,.s2-dom:hover .s2-dn{fill:#fff}
.s2-dhit{fill:transparent;cursor:pointer}
.s2-n{opacity:0;transition:opacity .3s}
.s2-svg.in .s2-n{opacity:1}
.s2-svg.in .s2-n.off{opacity:.2}
.s2-bar{stroke-linecap:round;opacity:.78;pointer-events:none}
.s2-dot{stroke:#04060d;stroke-width:1.5;pointer-events:none}
.s2-dot-p{fill:#04060d;stroke-width:1.1;stroke-dasharray:2 1.6;opacity:.8}
.s2-selring{fill:none;stroke:#fff;stroke-width:1.2;opacity:.9;pointer-events:none}
.s2-lab{fill:#c5cee0;pointer-events:none;transition:fill .15s}
.s2-n.plan .s2-lab{fill:#75829c}
.s2-n.act .s2-lab{fill:#fff;font-weight:600}
.s2-n.act .s2-bar{opacity:1}
.s2-hit{fill:transparent;cursor:pointer;outline:none}
.s2-hit:hover,.s2-hit:focus-visible{fill:rgba(190,210,255,.07)}
.s2-svg.still .s2-dom,.s2-svg.still .s2-n{transition:none}
</style>
