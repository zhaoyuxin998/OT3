<!-- 医药本体大屏（11-15 用户令「医药本体进来默认是一个大屏，然后可以选择去看不同的模块」；星图本身是同日「二维、三维图做一个更漂亮的设计和实现」那一版）。
     一屏铺满：页首（名称、版本、校验状态、动作、全屏）→ 左栏（规模读数、业务域排行）｜中间星图｜右栏（最强关系 / 业务域里的类型 / 选中类型的全部关系）→ 模块坞（进各模块）→ 底稿一行。
     星图两种投影：二维 = 星盘（Stage2D：类型按业务域排在圆环上，关系成束穿过圆心）；三维 = 星系（Stage3D：每个业务域一个行星系，关系是跨星系的弧线）。
     两边共用：业务域配色与归域（galaxy.js）、业务域筛选、最强 80 条 / 全部关系、光点流动、全屏。大屏自己是深色舞台（深浅两套主题下都一样），点缀色用洛书青绿。
     传入 spec、counts（类型 → 对象数）、rels（关系 → 条数）、mode（'2d' | '3d'）；切换时发 update:mode。
     version / pills（页首状态）/ kpis（左栏小读数）/ mods（模块坞）/ foot（底稿一行）由页面给；页首右侧的动作放在 actions 插槽。 -->
<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted, defineAsyncComponent } from 'vue'
import { useApp } from '../../app.js'
import { buildModel, fmt, lg } from './galaxy.js'
import Stage2D from './Stage2D.vue'
const Stage3D = defineAsyncComponent(() => import('./Stage3D.vue'))   // 含 three.js，切到三维才加载

const props = defineProps({ spec: { type: Object, required: true }, counts: { type: Object, default: () => ({}) }, rels: { type: Object, default: () => ({}) }, mode: { type: String, default: '3d' }, webgl: { type: Boolean, default: true },
  version: { type: String, default: '' }, pills: { type: Array, default: () => [] }, kpis: { type: Array, default: () => [] }, mods: { type: Array, default: () => [] }, foot: { type: String, default: '' } })
const emit = defineEmits(['update:mode'])
const App = useApp()
const root = ref(null)
const stageEl = ref(null)
const stage = ref(null)
const M = computed(() => buildModel(props.spec, props.counts, props.rels, App.ontoDomains))
const is3d = computed(() => props.mode === '3d' && props.webgl)

const sel = ref(null)            // 选中的类型
const focusDom = ref(null)       // 只看一个业务域
const hi = ref(null)             // 右栏悬停的那条关系 { a, b }
const tip = ref(null)            // 悬停提示 { id, x, y }
const scope = reactive({ '2d': 'all', '3d': 'top' })       // 二维线束不怕多，默认全部；三维默认最强 80 条
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const pref = (k, d) => { try { const v = localStorage.getItem('hs-gx-' + k); return v == null ? d : v === '1' } catch (e) { return d } }
const keep = (k, v) => { try { localStorage.setItem('hs-gx-' + k, v ? '1' : '0') } catch (e) { /* 存不了就只管这一次 */ } }
const flow = ref(!reduce && pref('flow', true))
const rot = ref(!reduce && pref('rot', true))
const isFs = ref(false)
const legend = ref(pref('legend', true))

// ---------- 左栏：两个大读数（进场时数上去）、业务域按对象数排行 ----------
const hero = reactive({ objs: 0, rels: 0 })
let heroRaf = 0
function countUp() {
  const to = { objs: M.value.stat.objs, rels: M.value.stat.rels }
  cancelAnimationFrame(heroRaf)
  if (reduce || typeof requestAnimationFrame !== 'function') { Object.assign(hero, to); return }
  const t0 = performance.now(), from = { objs: hero.objs, rels: hero.rels }
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 1500), e = 1 - Math.pow(1 - k, 4)
    hero.objs = Math.round(from.objs + (to.objs - from.objs) * e); hero.rels = Math.round(from.rels + (to.rels - from.rels) * e)
    if (k < 1) heroRaf = requestAnimationFrame(step)
  }
  heroRaf = requestAnimationFrame(step)
  setTimeout(() => { if (hero.objs !== to.objs || hero.rels !== to.rels) { cancelAnimationFrame(heroRaf); Object.assign(hero, to) } }, 2200)   // 页面在后台时不出帧，到点直接落到实数
}
const big = (n) => { const m = /^(.*?)(?: (亿|万))?$/.exec(fmt(n)); return { v: m[1], u: m[2] || '' } }
const domRank = computed(() => {
  const ds = [...M.value.doms].sort((a, b) => b.n - a.n), mx = lg(Math.max(1, ...ds.map((x) => x.n)))
  return ds.map((x) => ({ x, w: x.n ? Math.max(4, lg(x.n) / mx * 100) : 0 }))
})
// 模块坞的图标（24 格线条图标，颜色跟文字）
const IC = {
  types: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  links: '<circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="6" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M8.3 10.8l7.4-3.7M8.3 13.2l7.4 3.7"/>',
  logic: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z"/>',
  mapping: '<rect x="3.5" y="4" width="7" height="6" rx="1.5"/><rect x="13.5" y="14" width="7" height="6" rx="1.5"/><path d="M10.5 7h3.5a3 3 0 013 3v4"/><path d="M14.8 11.8L17 14l2.2-2.2"/>',
  counts: '<path d="M4 4.5V20h16"/><path d="M7.5 15.5l4-5 3 3 5-7"/>',
  quality: '<path d="M12 3l7 3v5.2c0 4.3-2.9 8.1-7 9.8-4.1-1.7-7-5.5-7-9.8V6l7-3z"/><path d="M8.8 12l2.3 2.3L15.4 10"/>',
  history: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.4 2"/>',
  explore: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
}

function pick(id) { tip.value = null; hi.value = null; sel.value = id && M.value.byId[id] ? id : null }
function setDom(d) { sel.value = null; hi.value = null; focusDom.value = focusDom.value === d ? null : d }
function reset() { sel.value = null; focusDom.value = null; hi.value = null; stage.value && stage.value.reset && stage.value.reset() }
function open(id) { const n = M.value.byId[id]; if (n && !n.p) location.hash = '#/explore?type=' + id }
function toggle(k) {
  if (k === 'scope') scope[props.mode] = scope[props.mode] === 'top' ? 'all' : 'top'
  if (k === 'flow') { flow.value = !flow.value; keep('flow', flow.value) }
  if (k === 'rot') { rot.value = !rot.value; keep('rot', rot.value) }
  if (k === 'legend') { legend.value = !legend.value; keep('legend', legend.value) }
}
watch(() => props.mode, () => { tip.value = null; hi.value = null })
watch(M, () => { sel.value = null; focusDom.value = null })
watch(M, countUp, { immediate: true })

// ---------- 右栏 ----------
const side = computed(() => {
  const m = M.value
  if (sel.value) {
    const n = m.byId[sel.value], rs = m.links.filter((l) => l.f === n.id || l.t === n.id).sort((a, b) => a.p - b.p || b.n - a.n), mx = lg(Math.max(1, ...rs.map((l) => l.n)))
    return { kind: 'node', n, dom: m.domOf[n.dom], rows: rs.map((l) => { const o = l.f === n.id ? l.t : l.f; return { o, ol: m.byId[o].l, out: l.f === n.id, l: l.l, p: l.p, n: l.n, w: l.p || !l.n ? 0 : Math.max(3, lg(l.n) / mx * 100), c: m.domOf[m.byId[o].dom].c } }) }
  }
  if (focusDom.value && m.domOf[focusDom.value]) {
    const d = m.domOf[focusDom.value], mx = lg(Math.max(1, ...d.ns.map((n) => n.n))), to = {}
    m.links.forEach((l) => { const a = m.byId[l.f].dom, b = m.byId[l.t].dom; if (a === b || (a !== d.d && b !== d.d)) return; const o = a === d.d ? b : a; (to[o] = to[o] || { k: 0, n: 0 }).k++; to[o].n += l.n })
    return { kind: 'dom', d, rows: d.ns.map((n) => ({ n, w: n.p || !n.n ? 0 : Math.max(3, lg(n.n) / mx * 100) })), to: Object.entries(to).map(([o, v]) => ({ d: m.domOf[o], ...v })).sort((a, b) => b.k - a.k).slice(0, 6) }
  }
  return { kind: 'top', rows: m.links.filter((l) => !l.p).sort((a, b) => b.n - a.n).slice(0, 10).map((l) => ({ f: l.f, t: l.t, fl: m.byId[l.f].l, tl: m.byId[l.t].l, fc: m.domOf[m.byId[l.f].dom].c, tc: m.domOf[m.byId[l.t].dom].c, l: l.l, n: l.n })) }
})
const tipN = computed(() => {
  const t = tip.value, m = M.value
  if (!t || !m.byId[t.id] || !stageEl.value) return null
  const n = m.byId[t.id], w = stageEl.value.clientWidth, h = stageEl.value.clientHeight
  return { n, dom: m.domOf[n.dom], k: m.deg[n.id] || 0, style: { left: Math.max(8, Math.min(t.x + 16, w - 236)) + 'px', top: (t.y > h - 130 ? t.y - 112 : t.y + 18) + 'px' } }
})

// ---------- 全屏：浏览器原生全屏（含 Safari 前缀），Esc 退出；不支持或请求没回音时退回铺满窗口 ----------
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement
function toggleFs() {
  const el = root.value
  if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return }
  if (isFs.value) { isFs.value = false; return }
  const req = el.requestFullscreen || el.webkitRequestFullscreen
  if (!req) { isFs.value = true; return }
  try { const pr = req.call(el); pr && pr.catch && pr.catch(() => { isFs.value = true }) } catch (e) { isFs.value = true }
  setTimeout(() => { if (!fsEl()) isFs.value = true }, 700)
}
function onFs() { isFs.value = fsEl() === root.value }
function onKey(e) { if (e.key !== 'Escape') return; if (isFs.value && !fsEl()) isFs.value = false; else if (sel.value) pick(null) }
onMounted(() => { document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs); document.addEventListener('keydown', onKey) })
onUnmounted(() => { cancelAnimationFrame(heroRaf); document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); document.removeEventListener('keydown', onKey) })
</script>

<template>
  <div class="gx-box" :class="{ fs: isFs }">
  <div ref="root" class="gx" :class="{ 'gx-fs': isFs, 'gx-3d': is3d }">
    <header class="gx-head">
      <div class="gx-title">
        <div class="gx-eyebrow">LOSHU · PHARMA ONTOLOGY</div>
        <h1 class="gx-name">医药本体<span v-if="version" class="gx-ver">{{ version }}</span></h1>
      </div>
      <div class="gx-beam" aria-hidden="true"><i></i></div>
      <div class="gx-head-r">
        <a v-for="p in pills" :key="p.l" class="gx-pill click" :class="p.tone" :href="p.href" :title="p.title || null"><i></i>{{ p.l }}</a>
        <slot name="actions" />
        <button type="button" class="gx-btn gx-btn-fs click" :title="isFs ? '退出全屏（Esc）' : '全屏，适合投到大屏上看'" @click="toggleFs">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="!isFs" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /><path v-else d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /></svg>{{ isFs ? '退出全屏' : '全屏' }}
        </button>
      </div>
    </header>

    <div class="gx-main">
      <aside class="gx-left">
        <section class="gx-card gx-kpi">
          <h5 class="gx-h">规模</h5>
          <div class="gx-hero">
            <div><span>对象</span><b>{{ big(hero.objs).v }}<small>{{ big(hero.objs).u }}</small></b></div>
            <div><span>关系</span><b>{{ big(hero.rels).v }}<small>{{ big(hero.rels).u }}</small></b></div>
          </div>
          <dl v-if="kpis.length" class="gx-mini">
            <div v-for="k in kpis" :key="k.l" :title="k.t || null"><dd>{{ k.v }}</dd><dt>{{ k.l }}<small v-if="k.s">{{ k.s }}</small></dt></div>
          </dl>
        </section>
        <section class="gx-card gx-doms">
          <h5 class="gx-h">业务域<small>{{ M.stat.doms }} 个 · 按对象数，点一个只看这一片</small></h5>
          <ul>
            <li v-for="r in domRank" :key="r.x.d">
              <button type="button" class="gx-dom click" :class="{ on: focusDom === r.x.d, off: focusDom && focusDom !== r.x.d }" :aria-pressed="focusDom === r.x.d"
                :title="r.x.name + '：' + r.x.k + ' 个类型' + (r.x.kp ? '，另 ' + r.x.kp + ' 个规划中' : '') + '，对象 ' + r.x.n.toLocaleString() + '（条长为对数刻度）'" @click="setDom(r.x.d)">
                <i :style="{ background: r.x.c }"></i><span class="gx-dom-n">{{ r.x.name }}</span><span class="gx-meter"><i :style="{ width: r.w + '%', background: r.x.c }"></i></span><span class="gx-num">{{ fmt(r.x.n) }}</span>
              </button>
            </li>
          </ul>
        </section>
      </aside>

      <div ref="stageEl" class="gx-stage">
        <div class="gx-cv">
          <component :is="is3d ? Stage3D : Stage2D" ref="stage" :key="mode" :model="M" :sel="sel" :focus-dom="focusDom" :scope="scope[mode]" :flow="flow" :rot="rot" :hi="hi"
            @pick="pick" @dom="setDom" @open="open" @tip="tip = $event" />
        </div>
        <div class="gx-tools">
          <div class="gx-seg" role="group" aria-label="星图样式">
            <button type="button" class="click" :class="{ on: is3d }" :disabled="!webgl" :title="webgl ? '三维星系' : '这个浏览器不支持 WebGL，只能看二维'" @click="emit('update:mode', '3d')">三维星系</button>
            <button type="button" class="click" :class="{ on: !is3d }" title="二维星盘" @click="emit('update:mode', '2d')">二维星盘</button>
          </div>
          <button v-if="is3d" type="button" class="gx-btn click" :class="{ on: rot }" :aria-pressed="rot" @click="toggle('rot')">自动旋转</button>
          <button type="button" class="gx-btn click" :class="{ on: flow }" :aria-pressed="flow" @click="toggle('flow')">光点流动</button>
          <button type="button" class="gx-btn click" :class="{ on: scope[mode] === 'top' }" :title="scope[mode] === 'top' ? '现在只突出最强的 80 种关系，点一下显示全部' : '现在显示全部关系，点一下只突出最强的 80 种'" @click="toggle('scope')">{{ scope[mode] === 'top' ? '最强 80 条' : '全部关系' }}</button>
          <button type="button" class="gx-btn click" @click="reset">回到全景</button>
        </div>
        <div class="gx-legend" :class="{ shut: !legend }">
          <button type="button" class="gx-legend-t click" :aria-expanded="legend" @click="toggle('legend')">图例<span>{{ legend ? '收起' : '展开' }}</span></button>
          <template v-if="legend">
            <template v-if="is3d"><span><i class="g-ball"></i>行星 = 有数据的类型，大小按对象数</span><span><i class="g-ringed"></i>带环 = 50 万以上</span><span><i class="g-plan"></i>虚线环 = 规划中</span><span><i class="g-arc"></i>弧线 = 关系，越亮条数越多</span></template>
            <template v-else><span><i class="g-dot"></i>有数据的类型</span><span><i class="g-plan"></i>规划中</span><span><i class="g-bar"></i>柱长 = 对象数（对数刻度，细环为百 / 万 / 百万）</span><span><i class="g-arc"></i>线束 = 关系，越亮越粗条数越多</span></template>
          </template>
        </div>
        <div class="gx-hint">{{ is3d ? '拖动旋转 · 滚轮缩放 · 右键平移 · 点一颗星看它的全部关系 · 双击进对象探索器' : '点类型看它的全部关系 · 双击进对象探索器 · 点外圈色弧只看一个业务域' }}</div>
        <transition name="q-fade">
          <div v-if="tipN" class="gx-tip" :style="tipN.style">
            <b>{{ tipN.n.l }}</b><span class="gx-k">{{ tipN.n.id }}</span>
            <div class="gx-tip-r"><i :style="{ background: tipN.dom.c }"></i>{{ tipN.dom.name }}</div>
            <div class="gx-tip-r">{{ tipN.n.p ? '规划中，还没有数据' : '对象 ' + tipN.n.n.toLocaleString() }} · {{ tipN.k }} 种关系</div>
          </div>
        </transition>
      </div>

      <aside class="gx-side">
        <transition name="q-fade" mode="out-in">
          <div v-if="side.kind === 'node'" :key="'n' + side.n.id">
            <div class="gx-side-dom"><i :style="{ background: side.dom.c }"></i>{{ side.dom.name }}</div>
            <h4>{{ side.n.l }}</h4>
            <div class="gx-k">{{ side.n.id }}</div>
            <div class="gx-big">{{ side.n.p ? '规划中' : fmt(side.n.n) }}<small>{{ side.n.p ? '还没有数据' : '个对象' }} · {{ side.rows.length }} 种关系</small></div>
            <div class="gx-ctas"><a class="gx-cta click" :href="'#/ontology?tab=types&type=' + side.n.id">属性与口径 →</a><a v-if="!side.n.p" class="gx-cta ghost click" :href="'#/explore?type=' + side.n.id">对象探索器 →</a></div>
            <ul class="gx-rows">
              <li v-for="r in side.rows" :key="r.o + r.l + r.out" class="click" tabindex="0" @mouseenter="hi = { a: side.n.id, b: r.o }" @mouseleave="hi = null" @click="pick(r.o)" @keydown.enter="pick(r.o)">
                <div class="gx-row-t"><span class="gx-dir">{{ r.out ? '→' : '←' }}</span><i :style="{ background: r.c }"></i><span class="gx-row-n">{{ r.ol }}</span><span class="gx-num">{{ r.p ? '规划' : fmt(r.n) }}</span></div>
                <div class="gx-row-s">{{ r.l }}</div>
                <div class="gx-meter"><i :style="{ width: r.w + '%', background: r.c }"></i></div>
              </li>
            </ul>
            <a class="gx-back click" @click="reset">← 回到全景</a>
          </div>
          <div v-else-if="side.kind === 'dom'" :key="'d' + side.d.d">
            <div class="gx-side-dom"><i :style="{ background: side.d.c }"></i>业务域</div>
            <h4>{{ side.d.name }}</h4>
            <div class="gx-big">{{ fmt(side.d.n) }}<small>个对象 · {{ side.d.k }} 个类型<template v-if="side.d.kp"> · {{ side.d.kp }} 个规划中</template></small></div>
            <ul class="gx-rows">
              <li v-for="r in side.rows" :key="r.n.id" class="click" tabindex="0" @click="pick(r.n.id)" @keydown.enter="pick(r.n.id)">
                <div class="gx-row-t"><span class="gx-row-n" :class="{ plan: r.n.p }">{{ r.n.l }}</span><span class="gx-num">{{ r.n.p ? '规划' : fmt(r.n.n) }}</span></div>
                <div class="gx-meter"><i :style="{ width: r.w + '%', background: side.d.c }"></i></div>
              </li>
            </ul>
            <template v-if="side.to.length">
              <h5>连得最多的业务域</h5>
              <ul class="gx-rows gx-rows-s">
                <li v-for="t in side.to" :key="t.d.d" class="click" tabindex="0" @click="setDom(t.d.d)" @keydown.enter="setDom(t.d.d)"><div class="gx-row-t"><i :style="{ background: t.d.c }"></i><span class="gx-row-n">{{ t.d.name }}</span><span class="gx-num">{{ t.k }} 种 · {{ fmt(t.n) }}</span></div></li>
              </ul>
            </template>
            <a class="gx-back click" @click="reset">← 回到全景</a>
          </div>
          <div v-else key="top">
            <div class="gx-side-dom">全景</div>
            <h4>最强的 10 种关系</h4>
            <p class="gx-note">点一个类型，列出它的全部关系；点业务域只看这一片。</p>
            <ol class="gx-rows gx-top">
              <li v-for="(x, i) in side.rows" :key="i" @mouseenter="hi = { a: x.f, b: x.t }" @mouseleave="hi = null">
                <div class="gx-row-t"><span class="gx-rank">{{ i + 1 }}</span><a class="click" @click="pick(x.f)"><i :style="{ background: x.fc }"></i>{{ x.fl }}</a><span class="gx-dir">→</span><a class="click" @click="pick(x.t)"><i :style="{ background: x.tc }"></i>{{ x.tl }}</a></div>
                <div class="gx-row-s">{{ x.l }}<span class="gx-num">{{ fmt(x.n) }}</span></div>
              </li>
            </ol>
          </div>
        </transition>
      </aside>
    </div>

    <nav v-if="mods.length" class="gx-dock" aria-label="医药本体的各个模块">
      <a v-for="(m, i) in mods" :key="m.k" class="gx-mod click" :class="[m.tone, { go: m.go }]" :href="m.href" :title="m.t || null" :style="{ '--i': i }">
        <span class="gx-mod-t"><svg viewBox="0 0 24 24" aria-hidden="true" v-html="IC[m.k] || IC.types"></svg><span>{{ m.l }}</span><em aria-hidden="true">→</em></span>
        <b :class="{ long: String(m.v).length > 8 }">{{ m.v }}<small v-if="m.u">{{ m.u }}</small></b>
        <span class="gx-mod-s"><i v-if="m.tone"></i>{{ m.s }}</span>
      </a>
    </nav>
    <footer v-if="foot" class="gx-foot" :title="foot">{{ foot }}</footer>
  </div>
  </div>
</template>

<style>
/* 外框：让里面的版式按自己的宽度换档（侧栏占掉多少不用管）；全屏时不作容器（容器会让「铺满窗口」的退回方式定位错），用最宽一档 */
.gx-box{container:gx / inline-size;min-width:0}
.gx-box.fs{container-type:normal}
.gx{--gx-line:rgba(130,205,195,.15);--gx-line-2:rgba(130,205,195,.32);--gx-ink:#e7f0ee;--gx-ink-2:#a3b6b3;--gx-ink-3:#6f8582;--gx-acc:#62d6c8;--gx-acc-bg:rgba(62,190,178,.15);--gx-panel:rgba(8,21,22,.7);--gx-mono:var(--mono,ui-monospace,monospace);--gx-sans:var(--sans,system-ui,sans-serif);
  position:relative;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;height:calc(100vh - 86px);min-height:640px;margin:-10px -14px -50px;padding:14px 16px 10px;
  color:var(--gx-ink);border-radius:16px;overflow:hidden;font-size:12.5px;line-height:1.5;
  background:radial-gradient(90% 56% at 50% -8%,rgba(56,150,144,.3),transparent 62%),radial-gradient(50% 40% at 0% 100%,rgba(30,110,120,.13),transparent 70%),radial-gradient(50% 40% at 100% 100%,rgba(30,110,120,.1),transparent 70%),#04090b;
  box-shadow:0 18px 50px -24px rgba(3,20,20,.55),inset 0 0 0 1px rgba(130,205,195,.1)}
.gx *{box-sizing:border-box}
.gx button{font:inherit;color:inherit}
.gx button:focus-visible,.gx-rows li:focus-visible,.gx a:focus-visible{outline:2px solid var(--gx-acc);outline-offset:1px}

/* 页首 */
.gx-head{flex:none;display:flex;align-items:center;gap:8px 18px;min-width:0}
.gx-title{flex:none;min-width:0}
.gx-eyebrow{font-size:10px;line-height:1.4;letter-spacing:.34em;color:var(--gx-acc);opacity:.9}
.gx-name{display:flex;align-items:center;gap:10px;margin:2px 0 0;font-size:21px;font-weight:650;letter-spacing:.16em;line-height:1.25;color:#fff}
.gx-ver{font-family:var(--gx-mono);font-size:11.5px;font-weight:500;letter-spacing:0;line-height:1.5;color:var(--gx-acc);border:1px solid rgba(98,214,200,.36);border-radius:6px;padding:0 7px;background:var(--gx-acc-bg)}
.gx-beam{flex:1;min-width:20px;height:1px;position:relative;overflow:hidden;align-self:center;background:linear-gradient(90deg,rgba(98,214,200,.5),rgba(98,214,200,.1) 72%,transparent)}
.gx-beam i{position:absolute;top:0;left:-90px;width:90px;height:1px;background:linear-gradient(90deg,transparent,#d4fff8,transparent);animation:gx-beam 7s linear infinite}
@keyframes gx-beam{from{left:-90px}to{left:100%}}
.gx-head-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;min-width:0}
.gx-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;border:1px solid var(--gx-line);background:rgba(255,255,255,.03);color:var(--gx-ink-2);text-decoration:none;white-space:nowrap;font-size:12px;line-height:1.35}
.gx-pill i{width:6px;height:6px;border-radius:50%;background:var(--gx-ink-3)}
.gx-pill.ok i{background:#3fd79b;box-shadow:0 0 8px rgba(63,215,155,.8)}
.gx-pill.warn i{background:#f2b950;box-shadow:0 0 8px rgba(242,185,80,.7)}
.gx-pill.bad{color:#ffb9b9;border-color:rgba(255,111,111,.42)}
.gx-pill.bad i{background:#ff6f6f;box-shadow:0 0 8px rgba(255,111,111,.7)}
.gx-pill:hover{border-color:var(--gx-line-2);color:var(--gx-ink);text-decoration:none}
.gx-btn,.gx-seg{border:1px solid var(--gx-line);background:rgba(255,255,255,.035);border-radius:8px}
.gx-btn{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;color:var(--gx-ink-2);cursor:pointer;line-height:1.3;text-decoration:none;white-space:nowrap}
.gx-btn svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.gx-btn:hover{border-color:var(--gx-line-2);color:var(--gx-ink);text-decoration:none}
.gx-btn.on{border-color:rgba(98,214,200,.5);color:#d5fbf5;background:var(--gx-acc-bg)}
.gx-btn-fs{border-color:var(--gx-line-2);color:var(--gx-ink)}
.gx-seg{display:inline-flex;padding:2px;gap:2px}
.gx-seg button{border:0;background:none;padding:3px 10px;border-radius:6px;color:var(--gx-ink-2);cursor:pointer;line-height:1.3;white-space:nowrap}
.gx-seg button.on{background:rgba(98,214,200,.24);color:#fff}
.gx-seg button:disabled{opacity:.4;cursor:not-allowed}

/* 三栏：左读数 ｜ 星图 ｜ 右栏 */
.gx-main{flex:1;min-height:0;display:grid;grid-template-columns:248px minmax(0,1fr) 292px;gap:12px}
.gx-card,.gx-side{border:1px solid var(--gx-line);border-radius:12px;background:var(--gx-panel);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.gx-left{display:flex;flex-direction:column;gap:10px;min-height:0;min-width:0;animation:gx-in-l .6s cubic-bezier(.2,.7,.2,1) backwards}
.gx-card{padding:12px 14px}
.gx-h{display:flex;align-items:baseline;gap:8px;margin:0 0 9px;font-size:12px;font-weight:600;line-height:1.4;letter-spacing:.16em;color:var(--gx-ink);min-width:0;white-space:nowrap}
.gx-h::before{content:"";flex:none;align-self:center;width:3px;height:11px;border-radius:2px;background:var(--gx-acc);box-shadow:0 0 8px rgba(98,214,200,.7)}
.gx-h small{min-width:0;font-size:11px;font-weight:400;letter-spacing:0;color:var(--gx-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-hero{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gx-hero div{display:grid;gap:1px;min-width:0}
.gx-hero span{font-size:11.5px;color:var(--gx-ink-2)}
.gx-hero b{font-family:var(--gx-mono);font-size:27px;font-weight:600;line-height:1.15;letter-spacing:-.01em;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap;text-shadow:0 0 22px rgba(98,214,200,.5)}
.gx-hero small{font-family:var(--gx-sans);font-size:12px;font-weight:400;letter-spacing:0;color:var(--gx-ink-2);margin-left:4px;text-shadow:none}
.gx-mini{display:grid;grid-template-columns:1fr 1fr;gap:1px;margin:11px 0 0;border-radius:9px;overflow:hidden;background:var(--gx-line)}
.gx-mini div{display:grid;padding:6px 10px 7px;background:#07191a;min-width:0}
.gx-mini dd{margin:0;font-family:var(--gx-mono);font-size:16px;font-weight:600;line-height:1.3;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}
.gx-mini dt{font-size:11px;color:var(--gx-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-mini dt small{font-size:11px;margin-left:5px}
.gx-doms{flex:1;min-height:0;display:flex;flex-direction:column}
.gx-doms ul{flex:1;min-height:0;list-style:none;margin:0 -8px -4px;padding:0 2px;overflow:auto;scrollbar-width:thin;scrollbar-color:rgba(130,205,195,.3) transparent}
.gx-dom{display:grid;grid-template-columns:8px 7.2em minmax(14px,1fr) auto;align-items:center;gap:7px;width:100%;border:0;background:none;padding:2px 6px;border-radius:7px;cursor:pointer;text-align:left;line-height:1.35;transition:background .15s,opacity .2s}
.gx-dom>i{width:8px;height:8px;border-radius:50%}
.gx-dom-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--gx-ink)}
.gx-dom .gx-meter{margin:0}
.gx-dom:hover{background:rgba(255,255,255,.055)}
.gx-dom.on{background:var(--gx-acc-bg);box-shadow:inset 0 0 0 1px rgba(98,214,200,.45)}
.gx-dom.off{opacity:.5}

/* 星图：不加框，三维画面四边淡出到大屏底色里 */
.gx-stage{position:relative;min-width:0;min-height:0;border-radius:12px}
.gx-cv{position:absolute;inset:0;border-radius:12px;overflow:hidden}
.gx-3d .gx-cv{-webkit-mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent),linear-gradient(180deg,transparent,#000 6%,#000 94%,transparent);-webkit-mask-composite:source-in;
  mask-image:linear-gradient(90deg,transparent,#000 7%,#000 93%,transparent),linear-gradient(180deg,transparent,#000 6%,#000 94%,transparent);mask-composite:intersect}
.gx-tools{position:absolute;z-index:3;left:8px;right:8px;top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center;pointer-events:none}
.gx-tools>*{pointer-events:auto}
.gx-tools .gx-btn,.gx-tools .gx-seg{background:rgba(5,15,16,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.gx-tools .gx-btn.on{background:rgba(22,62,60,.82)}
.gx-legend{position:absolute;z-index:3;left:8px;bottom:8px;max-width:calc(100% - 16px);display:flex;flex-direction:column;gap:4px;padding:6px 11px 8px;border-radius:10px;border:1px solid var(--gx-line);background:rgba(5,15,16,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-size:11px;color:var(--gx-ink-2)}
.gx-legend.shut{padding:4px 10px}
.gx-legend-t{display:flex;align-items:center;justify-content:space-between;gap:14px;border:0;background:none;padding:0;cursor:pointer;font-size:11px;letter-spacing:.14em;color:var(--gx-ink-2)}
.gx-legend-t span{letter-spacing:0;color:var(--gx-ink-3)}
.gx-legend-t:hover span{color:var(--gx-acc)}
.gx-legend>span{display:flex;align-items:center;gap:7px}
.gx-legend>span i{flex:none;width:11px;height:11px;display:inline-block;border-radius:50%}
.gx-legend .g-dot{width:8px;height:8px;margin:0 1.5px;background:#9fb0cc}
.gx-legend .g-ball{background:radial-gradient(circle at 35% 30%,#dfe8fa,#7f93b8 55%,#2a3550)}
.gx-legend .g-ringed{background:radial-gradient(circle,#b9c7e2 0 34%,transparent 36% 52%,#8ea0c2 54% 66%,transparent 68%)}
.gx-legend .g-plan{border:1px dashed #8a97b0;width:9px;height:9px;margin:0 1px}
.gx-legend .g-bar{width:4px;height:11px;margin:0 3.5px;border-radius:2px;background:#9fb0cc}
.gx-legend>span i.g-arc{height:6px;border-top:1.5px solid #9fb0cc;border-radius:50% 50% 0 0/100% 100% 0 0}
.gx-hint{position:absolute;z-index:3;right:8px;bottom:8px;max-width:44%;padding:5px 10px;border-radius:9px;background:rgba(5,15,16,.62);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-size:11px;color:var(--gx-ink-3);pointer-events:none;text-align:right}
.gx-tip{position:absolute;z-index:5;min-width:150px;max-width:220px;pointer-events:none;background:rgba(6,17,18,.95);border:1px solid var(--gx-line-2);border-radius:9px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.gx-tip b{display:block;font-size:13px;color:#fff}
.gx-tip-r{display:flex;align-items:center;gap:6px;margin-top:4px;color:var(--gx-ink-2);font-size:12px}
.gx-tip-r i{width:8px;height:8px;border-radius:50%}
.gx-k{display:block;color:var(--gx-ink-3);font-family:var(--gx-mono);font-size:11px;margin-top:1px}

/* 右栏 */
.gx-side{min-height:0;min-width:0;padding:13px 14px 12px;overflow:auto;scrollbar-width:thin;scrollbar-color:rgba(130,205,195,.3) transparent;animation:gx-in-r .6s cubic-bezier(.2,.7,.2,1) backwards}
.gx-side-dom{display:flex;align-items:center;gap:6px;font-size:11px;letter-spacing:.14em;color:var(--gx-ink-2)}
.gx-side-dom i{width:8px;height:8px;border-radius:50%}
.gx-side h4{margin:6px 0 0;font-size:17px;font-weight:600;color:#fff;letter-spacing:.02em}
.gx-side h5{margin:16px 0 4px;font-size:11px;font-weight:400;letter-spacing:.12em;color:var(--gx-ink-3)}
.gx-note{margin:6px 0 2px;color:var(--gx-ink-3);font-size:12px;line-height:1.6}
.gx-big{margin:10px 0 2px;font-size:24px;font-weight:600;color:#fff;font-family:var(--gx-mono);font-variant-numeric:tabular-nums;line-height:1.2}
.gx-big small{display:block;font-family:var(--gx-sans);font-size:12px;font-weight:400;color:var(--gx-ink-2);margin-top:3px}
.gx-ctas{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 2px}
.gx-cta{display:inline-block;padding:5px 11px;border-radius:8px;border:1px solid rgba(98,214,200,.5);background:var(--gx-acc-bg);color:#d5fbf5;text-decoration:none;white-space:nowrap}
.gx-cta:hover{background:rgba(62,190,178,.3);text-decoration:none;color:#fff}
.gx-cta.ghost{border-color:var(--gx-line-2);background:rgba(255,255,255,.03);color:var(--gx-ink)}
.gx-cta.ghost:hover{background:rgba(255,255,255,.08)}
.gx-rows{list-style:none;margin:10px -6px 0;padding:0}
.gx-rows li{padding:6px 6px 7px;border-radius:7px;transition:background .15s}
.gx-rows li.click{cursor:pointer}
.gx-rows li:hover{background:rgba(255,255,255,.055)}
.gx-rows-s{margin-top:2px}
.gx-row-t{display:flex;align-items:center;gap:6px;min-width:0}
.gx-row-t i{width:7px;height:7px;border-radius:50%;flex:none}
.gx-row-n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--gx-ink)}
.gx-row-n.plan{color:var(--gx-ink-3)}
.gx-row-s{display:flex;justify-content:space-between;gap:8px;color:var(--gx-ink-3);font-size:11.5px;margin-top:2px;padding-left:19px}
.gx-rows:not(.gx-top) .gx-row-s{padding-left:0}
.gx-num{flex:none;color:var(--gx-ink-2);font-family:var(--gx-mono);font-size:11.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.gx-dir{flex:none;color:var(--gx-ink-3);width:13px;text-align:center}
.gx-rank{flex:none;width:13px;color:var(--gx-ink-3);font-family:var(--gx-mono);font-size:11px;text-align:right}
.gx-top a{display:inline-flex;align-items:center;gap:5px;color:var(--gx-ink);cursor:pointer;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-top a:hover{color:#fff;text-decoration:underline;text-underline-offset:3px}
.gx-meter{display:block;height:3px;border-radius:2px;background:rgba(130,205,195,.13);margin-top:5px;overflow:hidden}
.gx-meter i{display:block;height:3px;border-radius:2px;transition:width .5s cubic-bezier(.2,.7,.2,1)}
.gx-back{display:inline-block;margin-top:12px;color:var(--gx-acc);cursor:pointer}

/* 模块坞：进各个模块 */
.gx-dock{flex:none;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px}
.gx-mod{position:relative;display:grid;gap:1px;align-content:start;min-width:0;padding:9px 12px 9px;border-radius:12px;border:1px solid var(--gx-line);background:linear-gradient(180deg,rgba(15,35,36,.8),rgba(7,19,20,.74));color:var(--gx-ink);text-decoration:none;overflow:hidden;
  transition:border-color .2s,transform .2s,box-shadow .2s;animation:gx-rise .5s cubic-bezier(.2,.7,.2,1) backwards;animation-delay:calc(var(--i,0) * 45ms + 120ms)}
.gx-mod::before{content:"";position:absolute;left:12px;right:12px;top:0;height:1px;background:linear-gradient(90deg,transparent,rgba(98,214,200,.8),transparent);opacity:0;transition:opacity .2s}
.gx-mod:hover{border-color:rgba(98,214,200,.55);transform:translateY(-2px);box-shadow:0 12px 26px -16px rgba(98,214,200,.7);text-decoration:none;color:var(--gx-ink)}
.gx-mod:hover::before{opacity:1}
.gx-mod-t{display:flex;align-items:center;gap:6px;min-width:0;font-size:12.5px;color:var(--gx-ink-2);transition:color .2s}
.gx-mod-t svg{flex:none;width:15px;height:15px;fill:none;stroke:var(--gx-acc);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gx-mod-t span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gx-mod-t em{margin-left:auto;font-style:normal;color:var(--gx-acc);opacity:0;transform:translateX(-4px);transition:opacity .2s,transform .2s}
.gx-mod:hover .gx-mod-t{color:#fff}
.gx-mod:hover .gx-mod-t em{opacity:1;transform:none}
.gx-mod b{font-family:var(--gx-mono);font-size:21px;font-weight:600;line-height:1.3;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-mod b.long{font-size:15px;line-height:1.82}
.gx-mod b small{font-family:var(--gx-sans);font-size:11.5px;font-weight:400;color:var(--gx-ink-2);margin-left:4px}
.gx-mod-s{display:block;min-width:0;font-size:11px;color:var(--gx-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-mod-s i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:5px;vertical-align:1px;background:var(--gx-ink-3)}
.gx-mod.ok .gx-mod-s i{background:#3fd79b}
.gx-mod.warn .gx-mod-s i{background:#f2b950}
.gx-mod.bad .gx-mod-s i{background:#ff6f6f}
.gx-mod.go{border-color:rgba(98,214,200,.42);background:linear-gradient(180deg,rgba(38,112,106,.46),rgba(11,38,38,.66))}
.gx-mod.go b{color:#d5fbf5}
.gx-foot{flex:none;font-size:11px;line-height:1.4;color:var(--gx-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}
@keyframes gx-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes gx-in-l{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
@keyframes gx-in-r{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.gx-mod,.gx-left,.gx-side{animation:none}.gx-mod,.gx-mod:hover{transform:none;transition:none}.gx-beam i{display:none}}

/* 窄一档：两侧栏收窄；再窄：上下叠放，不再卡一屏高 */
@container gx (max-width:1239px){
  .gx-main{grid-template-columns:216px minmax(0,1fr) 256px}
  .gx-hint{display:none}
  .gx-mini dt small{display:none}
  .gx-hero b{font-size:23px}
  .gx-mod{padding:8px 10px}
  .gx-mod b{font-size:19px}
  .gx-mod b.long{font-size:14px;line-height:1.76}
}
@container gx (max-width:999px){
  .gx{height:auto;min-height:0;margin:0}
  .gx-head{flex-wrap:wrap}
  .gx-beam{display:none}
  .gx-head-r{justify-content:flex-start}
  .gx-main{grid-template-columns:minmax(0,1fr)}
  .gx-doms ul{max-height:204px}
  .gx-stage{height:clamp(420px,88cqw,720px)}
  .gx-side{max-height:360px}
  .gx-dock{grid-template-columns:repeat(4,minmax(0,1fr))}
  .gx-foot{white-space:normal}
}
@container gx (max-width:559px){.gx{padding:12px 10px 10px}.gx-dock{grid-template-columns:repeat(2,minmax(0,1fr))}}
/* 全屏：原生全屏与退回方式（铺满窗口）共用 */
.gx:fullscreen,.gx.gx-fs{border-radius:0;margin:0;height:100%;min-height:0;padding:18px 22px 12px}
.gx:-webkit-full-screen{border-radius:0;margin:0;height:100%;min-height:0;padding:18px 22px 12px}
.gx.gx-fs:not(:fullscreen){position:fixed;inset:0;z-index:9999;height:auto}
.gx:fullscreen .gx-main,.gx.gx-fs .gx-main{grid-template-columns:272px minmax(0,1fr) 320px}
.gx:-webkit-full-screen .gx-main{grid-template-columns:272px minmax(0,1fr) 320px}
@media (max-width:999px){
  .gx-box.fs .gx{overflow:auto}
  .gx-box.fs .gx-main{flex:none;grid-template-columns:minmax(0,1fr)}
  .gx-box.fs .gx-stage{height:clamp(420px,88vw,720px)}
  .gx-box.fs .gx-dock{grid-template-columns:repeat(4,minmax(0,1fr))}
}
</style>
