<!-- 医药本体星系（三维，纯 three.js；位置是算出来的，不跑力导向，每次打开都是同一幅图）：
     整个本体是一个旋涡星系。药物研发在中心，其余业务域按与它的关系多少由近到远排在盘面上（葵花排布，间距均匀）；
     每个业务域是一个行星系：对象最多的类型居中发光，其余类型在一到两圈轨道上慢慢公转；行星大小按对象数，50 万以上带环，规划中的类型是虚线空环。
     关系 = 拱起的弧线（由起点业务域色渐变到终点业务域色，越亮条数越多），最强的有光点流动；背景是旋臂尘埃与远星，整幅有一点泛光。
     名称是叠在画面上的 HTML，按重要性排队、互相不压；拖动旋转、滚轮缩放、右键平移；点一颗星镜头飞过去，双击进对象探索器。 -->
<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { lg } from './galaxy.js'

const props = defineProps({ model: { type: Object, required: true }, sel: String, focusDom: String, scope: String, flow: Boolean, rot: Boolean, hi: Object })
const emit = defineEmits(['pick', 'dom', 'open', 'tip'])
const box = ref(null)
const ready = ref(false)
const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

const SEG = 24, FOV = 40, UP = new THREE.Vector3(0, 1, 0)
let M = null, renderer = null, scene = null, cam = null, controls = null, composer = null, bloom = null
let W = 1, H = 1, dpr = 1, raf = 0, live = false, seen = true, last = 0, T = 0, ext = 400
let sys = [], N = [], byId = {}, LK = [], hoverId = null, dirty = true, tween = null, ptr = null, down = null
let thin = null, thick = null, sparks = null, selRing = null, dust = null, twk = []
let labLayer = null, ro = null, io = null
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3()

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const rnd = mulberry(20261115)
const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2
const PR = (n) => (n.p ? 4 : 3 + 2 * lg(n.n))

// ---------- 贴图 ----------
function tex(draw, w = 128) { const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d'), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
const radial = (stops) => (g, w) => { const h = w / 2, r = g.createRadialGradient(h, h, 0, h, h, h); stops.forEach(([o, a]) => r.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = r; g.fillRect(0, 0, w, w) }
let TX = null
function textures() {
  TX = {
    glow: tex(radial([[0, 0.9], [0.12, 0.5], [0.34, 0.14], [0.65, 0.03], [1, 0]])),
    soft: tex(radial([[0, 0.5], [0.4, 0.16], [1, 0]])),
    star: tex(radial([[0, 1], [0.1, 0.9], [0.28, 0.25], [0.6, 0.04], [1, 0]]), 64),
    dash: tex((g) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 6; g.setLineDash([11, 9]); g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke() }),
    ring: tex((g) => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 122, 0, Math.PI * 2); g.stroke() }, 256),
  }
}
const sprite = (map, color, opacity, additive = true) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false }))

// ---------- 行星：一颗有明暗交界、边缘大气光、淡淡纬向条纹的球（光从镜头左上方来，转到哪儿都好看） ----------
const VS = `varying vec3 vN; varying vec3 vV; varying vec3 vO;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vO = position; gl_Position = projectionMatrix * mv; }`
const FS = `uniform vec3 uCol; uniform float uDim; uniform float uSun; uniform float uSeed; uniform float uHi;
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
  vec3 c = mix(lit, sun, uSun) * mix(0.1, 1.0, uDim) * (1.0 + uHi * 0.22);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`

// ---------- 布局 ----------
function layout() {
  M = props.model
  const aff = {}
  M.draw.forEach((l) => { const a = M.byId[l.f].dom, b = M.byId[l.t].dom; if (a === b) return; if (a === 'rd') aff[b] = (aff[b] || 0) + 1; if (b === 'rd') aff[a] = (aff[a] || 0) + 1 })
  const centre = M.doms.find((d) => d.d === 'rd') || M.doms[0]
  const order = [centre, ...M.doms.filter((d) => d !== centre).sort((a, b) => (aff[b.d] || 0) - (aff[a.d] || 0) || b.ns.length - a.ns.length)]
  sys = []; N = []; byId = {}
  order.forEach((d, i) => {
    const r = i ? 94 * Math.sqrt(i + 0.75) : 0, th = i * 2.399963 + 0.5
    const pos = new THREE.Vector3(Math.cos(th) * r, i ? gauss() * 40 : 0, Math.sin(th) * r)
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(gauss() * 0.5, rnd() * 6.28, gauss() * 0.5))
    const sun = d.ns[0] && !d.ns[0].p ? d.ns[0] : null, rest = d.ns.filter((n) => n !== sun)
    const rings = rest.length <= 7 ? [rest] : [rest.slice(0, Math.round(rest.length * 0.36)), rest.slice(Math.round(rest.length * 0.36))]
    const sunR = sun ? PR(sun) : 0, r1 = Math.max(34, sunR + 20), rr = [r1, r1 + 27]
    const s = { d: d.d, name: d.name, c: new THREE.Color(d.c), hex: d.c, pos, q, rad: rest.length ? rr[rings.length - 1] + 8 : sunR + 8, rr: rr.slice(0, rings.length), n: d.ns.length }
    sys.push(s)
    const add = (n, ring, ph, om) => { const o = { id: n.id, l: n.l, p: n.p, n: n.n, dom: d.d, s, r: PR(n), ring, ph, om, sun: n === sun, pos: new THREE.Vector3(), dim: 1, seed: rnd(), sx: 0, sy: 0, rpx: 0, vis: false, dist: 0 }; N.push(o); byId[n.id] = o }
    if (sun) add(sun, 0, 0, 0)
    rings.forEach((ns, k) => { const p0 = rnd() * 6.28, dir = k % 2 ? -1 : 1; ns.forEach((n, j) => add(n, rr[k], p0 + (j / ns.length) * Math.PI * 2, dir * 0.03 / (k + 1))) })
  })
  // 行星系互相让开（中心不动）：轨道不交叠，留一条走线的缝
  for (let it = 0; it < 80; it++) for (let i = 0; i < sys.length; i++) for (let j = i + 1; j < sys.length; j++) {
    const a = sys[i], b = sys[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1, need = a.rad + b.rad + 26
    if (d >= need) continue
    const m = (need - d) / d, ka = i ? 0.5 : 0, kb = i ? 0.5 : 1
    a.pos.x -= dx * m * ka; a.pos.z -= dz * m * ka; b.pos.x += dx * m * kb; b.pos.z += dz * m * kb
  }
  ext = Math.max(...sys.map((s) => Math.hypot(s.pos.x, s.pos.z) + s.rad)) + 14
  LK = M.draw.map((l) => { const a = byId[l.f], b = byId[l.t]; return { l, a, b, ca: a.s.c, cb: b.s.c, t: l.p ? 0 : lg(l.n) / lg(M.maxL), strong: M.strong.has(l), ph: rnd() } })   // 自环（sl）不画，见 galaxy.js
}
function place(n) { if (n.ring) { const a = n.ph + n.om * T; n.pos.set(Math.cos(a) * n.ring, 0, Math.sin(a) * n.ring).applyQuaternion(n.s.q).add(n.s.pos) } else n.pos.copy(n.s.pos) }

// ---------- 场景 ----------
function points(count, fill, size, opacity, atten) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), c = new THREE.Color(), v = [0, 0, 0]
  for (let i = 0; i < count; i++) { fill(i, v, c); pos.set(v, i * 3); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: TX.star, size, sizeAttenuation: atten, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }))
  p.frustumCulled = false
  return p
}
function backdrop() {
  // 远星两层（近的一层会闪）
  const sky = (r0, dr) => (i, v, c) => { const u = rnd() * 2 - 1, th = rnd() * 6.283, r = r0 + rnd() * dr, s = Math.sqrt(1 - u * u); v[0] = Math.cos(th) * s * r; v[1] = u * r; v[2] = Math.sin(th) * s * r; const x = rnd(); c.setHSL(x < 0.14 ? 0.08 : 0.61, x < 0.14 ? 0.55 : 0.2 + rnd() * 0.35, 0.55 + rnd() * 0.35) }
  scene.add(points(4200, sky(2600, 1800), 2.6, 0.55, false))
  const near = points(260, sky(2300, 1500), 5, 0.8, false); scene.add(near); twk.push(near)
  // 旋臂尘埃：两条对数旋臂，核心偏暖、外缘偏冷；慢慢自转
  const warm = new THREE.Color('#ffd7a6'), cool = new THREE.Color('#6f93ff'), R1 = ext * 1.5
  dust = points(15000, (i, v, c) => {
    const t = Math.pow(rnd(), 0.62), r = 26 + t * R1, a = (i % 2) * Math.PI + 2.3 * Math.log(1 + r / 70) + gauss() * (0.85 - 0.45 * t)
    v[0] = Math.cos(a) * r; v[1] = gauss() * (22 - 15 * t) - 6; v[2] = Math.sin(a) * r
    c.copy(warm).lerp(cool, Math.min(1, t * 1.25 + rnd() * 0.2)).multiplyScalar(0.25 + rnd() * 0.6)
  }, 3.4, 0.6, true)
  scene.add(dust)
  // 核心一点暖光（混合在线性空间里做，透明度要给得很小，否则整幅发灰）
  const core = sprite(TX.soft, new THREE.Color('#ffcf9a'), 0.03); core.scale.set(ext * 1.1, ext * 1.1, 1); core.renderOrder = -2; scene.add(core)
}
function build() {
  const geo = new THREE.SphereGeometry(1, 44, 30)
  sys.forEach((s) => {
    // 业务域的色晕 + 轨道
    const aura = sprite(TX.soft, s.c, 0.05); aura.position.copy(s.pos); aura.scale.set(s.rad * 3.4, s.rad * 3.4, 1); aura.renderOrder = -1; scene.add(aura); s.aura = aura
    s.orbits = s.rr.map((r) => {
      const pts = []; for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)) }
      const o = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: s.c, transparent: true, opacity: 0.3, depthWrite: false }))
      o.position.copy(s.pos); o.quaternion.copy(s.q); scene.add(o); return o
    })
  })
  N.forEach((n) => {
    const g = new THREE.Group(); n.g = g
    if (n.p) {
      n.ghost = sprite(TX.dash, n.s.c.clone().lerp(new THREE.Color('#9aa6bd'), 0.45), 0.6, false); n.ghost.scale.set(n.r * 2.2, n.r * 2.2, 1); g.add(n.ghost)
    } else {
      n.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uCol: { value: n.s.c }, uDim: { value: 1 }, uSun: { value: n.sun ? 1 : 0 }, uSeed: { value: n.seed }, uHi: { value: 0 } } })
      const ball = new THREE.Mesh(geo, n.mat); ball.scale.setScalar(n.r); ball.rotation.set(gauss() * 0.5, rnd() * 6.28, gauss() * 0.5); g.add(ball); n.ball = ball
      n.glow = sprite(TX.glow, n.s.c, n.sun ? 0.17 : 0.07); n.glowK = n.sun ? 5.6 : 3.8; n.glowO = n.glow.material.opacity; n.glow.scale.set(n.r * n.glowK, n.r * n.glowK, 1); g.add(n.glow)
      if (n.n >= 5e5) {
        const rm = new THREE.MeshBasicMaterial({ color: n.s.c.clone().lerp(new THREE.Color('#ffffff'), 0.3), transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
        const ring = new THREE.Group()
        ring.add(new THREE.Mesh(new THREE.RingGeometry(n.r * 1.5, n.r * 1.58, 80), rm), new THREE.Mesh(new THREE.RingGeometry(n.r * 1.66, n.r * 1.92, 80), rm))
        ring.rotation.set(Math.PI / 2 + gauss() * 0.45, gauss() * 0.4, 0); g.add(ring); n.pring = rm
      }
    }
    place(n); g.position.copy(n.pos); scene.add(g)
  })
  // 关系弧线：细的一层放平常的，粗的一层放正在看的
  const mk = (width) => {
    const g = new LineSegmentsGeometry(), max = LK.length * SEG
    g.setPositions(new Float32Array(max * 6)); g.setColors(new Float32Array(max * 6)); g.instanceCount = 0
    const m = new LineMaterial({ linewidth: width, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    m.resolution.set(W, H)
    const o = new LineSegments2(g, m); o.frustumCulled = false; scene.add(o)
    return { o, g, m, pos: g.attributes.instanceStart.data, col: g.attributes.instanceColorStart.data, list: [] }
  }
  thin = mk(1.15); thick = mk(2.3)
  // 光点
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(900 * 3), 3)); sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(900 * 3), 3))
  sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: TX.glow, size: 15, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  sparks.frustumCulled = false; sg.setDrawRange(0, 0); scene.add(sparks)
  selRing = sprite(TX.ring, new THREE.Color('#ffffff'), 0.8, false); selRing.visible = false; selRing.material.depthTest = false; scene.add(selRing)
}

// ---------- 状态 → 哪些星亮、哪些弧线画出来 ----------
function restyle() {
  dirty = false
  const act = props.sel || hoverId, fd = props.focusDom, hi = props.hi
  N.forEach((n) => { n.on = act ? M.nbr[act].has(n.id) : fd ? n.dom === fd : true })
  sys.forEach((s) => { s.on = act ? [...M.nbr[act]].some((i) => byId[i].dom === s.d) : fd ? s.d === fd : true })
  thin.list = []; thick.list = []
  const isHi = (k) => hi && ((k.l.f === hi.a && k.l.t === hi.b) || (k.l.f === hi.b && k.l.t === hi.a))
  LK.forEach((k) => {
    const touch = act && (k.l.f === act || k.l.t === act), base = k.l.p ? 0.07 : 0.1 + 0.5 * k.t
    if (isHi(k)) { thick.list.push([k, 1.5, 0.55]); return }
    if (props.sel) { if (k.l.f === props.sel || k.l.t === props.sel) thick.list.push([k, (k.l.p ? 0.22 : 0.36 + 0.6 * k.t) * (hi ? 0.4 : 1), 0]); return }
    const show = fd ? k.a.dom === fd || k.b.dom === fd : props.scope !== 'top' || k.strong
    if (touch) thick.list.push([k, k.l.p ? 0.22 : 0.36 + 0.6 * k.t, 0])
    else if (show) thin.list.push([k, base * (act ? 0.22 : hi ? 0.4 : 1), 0])
  })
  selRing.visible = !!props.sel
}
const ca = new THREE.Vector3(), cb = new THREE.Vector3(), cc = new THREE.Vector3()
function bez(k, t, out) { const u = 1 - t; out.set(u * u * ca.x + 2 * u * t * cc.x + t * t * cb.x, u * u * ca.y + 2 * u * t * cc.y + t * t * cb.y, u * u * ca.z + 2 * u * t * cc.z + t * t * cb.z) }
function ctrl(k) { ca.copy(k.a.pos); cb.copy(k.b.pos); const d = ca.distanceTo(cb); cc.copy(ca).add(cb).multiplyScalar(0.5); cc.y += Math.max(9, d * (k.a.s === k.b.s ? 0.4 : 0.25)) }
function fillLines(L) {
  const P = L.pos.array, C = L.col.array
  let o = 0
  L.list.forEach(([k, I, wh]) => {
    ctrl(k)
    let px = ca.x, py = ca.y, pz = ca.z, pr = k.ca.r, pg = k.ca.g, pb = k.ca.b
    for (let i = 1; i <= SEG; i++) {
      const t = i / SEG; bez(k, t, tmp)
      // 弧线两端收一点亮度，免得在星上糊成一团
      const e = Math.min(1, Math.sin(Math.PI * t) * 2.4 + 0.25), r = (k.ca.r + (k.cb.r - k.ca.r) * t), g = (k.ca.g + (k.cb.g - k.ca.g) * t), b = (k.ca.b + (k.cb.b - k.ca.b) * t)
      const nr = (r + (1 - r) * wh) * I * e, ng = (g + (1 - g) * wh) * I * e, nb = (b + (1 - b) * wh) * I * e
      P[o] = px; P[o + 1] = py; P[o + 2] = pz; P[o + 3] = tmp.x; P[o + 4] = tmp.y; P[o + 5] = tmp.z
      C[o] = pr; C[o + 1] = pg; C[o + 2] = pb; C[o + 3] = nr; C[o + 4] = ng; C[o + 5] = nb
      if (i === 1) { C[o] = nr * 0.3; C[o + 1] = ng * 0.3; C[o + 2] = nb * 0.3 }
      px = tmp.x; py = tmp.y; pz = tmp.z; pr = nr; pg = ng; pb = nb; o += 6
    }
  })
  L.g.instanceCount = o / 6; L.pos.needsUpdate = true; L.col.needsUpdate = true
}
function fillSparks(ts) {
  const g = sparks.geometry, P = g.attributes.position.array, C = g.attributes.color.array
  let o = 0
  if (props.flow && !tween?.intro) {
    const src = thick.list.length ? thick.list : thin.list
    for (const [k] of src) {
      if (k.l.p || !k.l.n || (!thick.list.length && !k.strong)) continue
      const cnt = Math.max(1, Math.min(4, Math.round(lg(k.l.n) - 2.2)))
      ctrl(k)
      for (let j = 0; j < cnt && o < 900 * 3; j++) {
        const t = (ts * 0.00011 * (0.7 + k.ph * 0.6) + k.ph + j / cnt) % 1, f = Math.min(1, Math.sin(Math.PI * t) * 3)
        bez(k, t, tmp); P[o] = tmp.x; P[o + 1] = tmp.y; P[o + 2] = tmp.z
        C[o] = (k.cb.r * 0.7 + 0.3) * f; C[o + 1] = (k.cb.g * 0.7 + 0.3) * f; C[o + 2] = (k.cb.b * 0.7 + 0.3) * f; o += 3
      }
    }
  }
  g.setDrawRange(0, o / 3); g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true
}

// ---------- 镜头 ----------
// 俯角跟着舞台宽高比走：舞台越方，俯得越多，星系盘面才把画面占满
const elev = () => Math.max(0.6, Math.min(0.96, 0.62 + (1.75 - W / H) * 0.42))
function homeDist() { const v = Math.tan((FOV * Math.PI) / 360), hz = v * (W / H); return Math.max(ext / hz, (ext * Math.sin(elev()) + 70) / v) * 0.98 }
function homePos(az, k = 1) { const EL = elev(), d = homeDist() * k; return new THREE.Vector3(Math.sin(az) * Math.cos(EL) * d, Math.sin(EL) * d, Math.cos(az) * Math.cos(EL) * d) }
const azimuth = () => Math.atan2(cam.position.x - controls.target.x, cam.position.z - controls.target.z)
function fly(pos, target, ms, extra) {
  if (reduce || !ms) { cam.position.copy(pos); controls.target.copy(target); if (extra) { cam.fov = FOV; cam.updateProjectionMatrix() } tween = null; return }
  tween = { p0: cam.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, at: performance.now(), ms, ...extra }
}
function viewDir() { tmp.copy(cam.position).sub(controls.target).normalize(); if (tmp.y < 0.3) { tmp.y = 0.3; tmp.normalize() } return tmp.clone() }
// 飞到一颗星：镜头对着它和它的邻居，退到正好把这些都框进来（邻居遍布全图时接近全景，只有近邻时就贴近看）
function flyNode(n) {
  const ps = [...M.nbr[n.id]].filter((i) => i !== n.id).map((i) => byId[i].pos), t = n.pos.clone()
  if (ps.length) { const c = new THREE.Vector3(); ps.forEach((p) => c.add(p)); t.lerp(c.multiplyScalar(1 / ps.length), 0.42) }
  const R = Math.max(n.s.rad * 0.7, ...ps.map((p) => p.distanceTo(t)), n.pos.distanceTo(t)) + 26
  const half = Math.min((FOV * Math.PI) / 360, Math.atan(Math.tan((FOV * Math.PI) / 360) * (W / H)))
  fly(t.clone().addScaledVector(viewDir(), Math.max(190, Math.min(homeDist(), R / Math.sin(half)))), t, 1150)
}
function flyDom(s) { const d = viewDir(); fly(s.pos.clone().addScaledVector(d, s.rad * 3.3 + 170), s.pos.clone(), 1150) }
function reset() { fly(homePos(azimuth()), new THREE.Vector3(0, 0, 0), 1150) }

// ---------- 名称：投影到屏幕，按重要性排队，互相不压 ----------
let labs = [], domLabs = []
function makeLabels() {
  labLayer = document.createElement('div'); labLayer.className = 's3-labs'; box.value.appendChild(labLayer)
  domLabs = sys.map((s) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 's3-dom click'
    const i = document.createElement('i'); i.style.background = s.hex; el.appendChild(i); el.appendChild(document.createTextNode(s.name))
    el.title = '只看「' + s.name + '」'; el.addEventListener('click', (e) => { e.stopPropagation(); emit('dom', s.d) })
    labLayer.appendChild(el); return { s, el, w: 0, h: 0, on: false }
  })
  labs = N.map((n) => { const el = document.createElement('div'); el.className = 's3-lab' + (n.p ? ' plan' : ''); el.textContent = n.l; labLayer.appendChild(el); return { n, el, w: 0, h: 0, on: false, pr: 0, slot: 0, hot: false } })
  ;[...domLabs, ...labs].forEach((x) => { x.w = x.el.offsetWidth; x.h = x.el.offsetHeight })
}
function project(p, out) { tmp2.copy(p).project(cam); out.sx = (tmp2.x * 0.5 + 0.5) * W; out.sy = (-tmp2.y * 0.5 + 0.5) * H; out.vis = tmp2.z < 1 && tmp2.z > -1; out.dist = cam.position.distanceTo(p) }
function layoutLabels() {
  const k = H / 2 / Math.tan((cam.fov * Math.PI) / 360), act = props.sel || hoverId, fd = props.focusDom, boxes = [], discs = []
  N.forEach((n) => { project(n.pos, n); n.rpx = (n.r * k) / Math.max(1, n.dist); if (n.vis && n.rpx > 3) discs.push(n) })
  const free = (x, y, w, h, self) => {
    for (const b of boxes) if (x < b[2] && x + w > b[0] && y < b[3] && y + h > b[1]) return false
    for (const n of discs) { if (n === self) continue; const cx = Math.max(x, Math.min(n.sx, x + w)), cy = Math.max(y, Math.min(n.sy, y + h)), r = n.rpx * 0.92; if ((cx - n.sx) ** 2 + (cy - n.sy) ** 2 < r * r) return false }
    return true
  }
  const put = (x, show, px, py) => {
    if (show) { x.el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`; boxes.push([px - 3, py - 1, px + x.w + 3, py + x.h + 1]) }
    if (show !== x.on) { x.on = show; x.el.classList.toggle('on', show) }
  }
  const order = labs.map((x) => {
    const n = x.n
    x.pr = (n.id === props.sel ? 1e4 : 0) + (n.id === hoverId ? 5e3 : 0) + (act && n.on ? 300 : 0) + (fd && n.dom === fd ? 120 : 0) + (n.p ? -2.5 : lg(n.n)) + (n.sun ? 1.2 : 0) + (x.on ? 0.9 : 0) + Math.min(6, n.rpx * 0.35)
    return x
  }).sort((a, b) => b.pr - a.pr)
  // 选中 / 悬停的先占位，其次业务域名，再按重要性排类型名
  order.forEach((x) => { const hot = x.pr >= 5e3; if (hot !== x.hot) { x.hot = hot; x.el.classList.toggle('hot', hot); x.w = x.el.offsetWidth; x.h = x.el.offsetHeight } })
  order.filter((x) => x.hot).forEach((x) => { const n = x.n; put(x, n.vis, n.sx - x.w / 2, n.sy + n.rpx + 5) })
  domLabs.forEach((x) => {
    const s = x.s; project(s.pos, s)
    const rp = (s.rad * k) / Math.max(1, s.dist) * 0.82, px = s.sx - x.w / 2
    let py = s.sy - rp - x.h - 4, show = s.vis && px > -x.w && px < W && py > -x.h && py < H
    if (show && !free(px, py, x.w, x.h)) { py = s.sy + rp + 4; show = py < H && free(px, py, x.w, x.h) }
    put(x, show, px, py); x.el.classList.toggle('dimmed', !s.on)
  })
  order.forEach((x) => {
    if (x.hot) return
    const n = x.n
    let show = n.vis && n.on && n.sx > 0 && n.sx < W && n.sy > 0 && n.sy < H && (n.rpx > 2.6 || !!act), px = 0, py = 0
    if (show) {
      // 四个位置：下、右、左、上；上一帧用的那个先试，免得来回跳
      const g = n.rpx + 4, slots = [[n.sx - x.w / 2, n.sy + g], [n.sx + g + 1, n.sy - x.h / 2], [n.sx - g - 1 - x.w, n.sy - x.h / 2], [n.sx - x.w / 2, n.sy - g - x.h]]
      const tryOrder = x.slot ? [x.slot, 0, 1, 2, 3] : [0, 1, 2, 3]
      show = false
      for (const i of tryOrder) { const [ax, ay] = slots[i]; if (free(ax - 2, ay, x.w + 4, x.h, n)) { px = ax; py = ay; x.slot = i; show = true; break } }
    }
    put(x, show, px, py)
  })
}

// ---------- 指针 ----------
function hit() {
  if (!ptr) return null
  let best = null, bd = 1e9
  N.forEach((n) => { if (!n.vis) return; const d = Math.hypot(ptr.x - n.sx, ptr.y - n.sy), r = Math.max(9, n.rpx * 1.25 + 3); if (d < r && n.dist < bd) { bd = n.dist; best = n } })
  return best
}
function setHover(n) {
  const id = n ? n.id : null
  if (id !== hoverId) { hoverId = id; dirty = true; box.value.style.cursor = id ? 'pointer' : '' }
  emit('tip', n ? { id, x: n.sx, y: n.sy + n.rpx } : null)
}
function onMove(e) { const r = box.value.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down.moved = true }
function onLeave() { ptr = null; if (hoverId) { hoverId = null; dirty = true; emit('tip', null) } }
function onDown(e) { down = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false } }
function onUp(e) {
  const d = down; down = null
  if (!d || d.moved || e.button !== 0 || performance.now() - d.at > 600 || e.target.closest('.s3-dom')) return
  onMove(e); const n = hit(); emit('pick', n ? n.id : null)
}
function onDbl() { const n = hit(); if (n) emit('open', n.id) }

// ---------- 每帧 ----------
function frame(ts) {
  raf = 0
  if (!live) return
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts
  const idle = !props.sel && !hoverId && !reduce
  if (idle) T += dt
  N.forEach((n) => {
    if (n.ring && idle) { place(n); n.g.position.copy(n.pos) }
    const to = n.on ? 1 : 0; n.dim += (to - n.dim) * 0.16
    const hot = n.id === props.sel || n.id === hoverId ? 1 : 0
    if (n.mat) { n.mat.uniforms.uDim.value = n.dim; n.mat.uniforms.uHi.value += (hot - n.mat.uniforms.uHi.value) * 0.2; n.glow.material.opacity = n.glowO * (0.06 + 0.94 * n.dim) * (1 + hot * 0.5); const gs = n.r * n.glowK * (1 + hot * 0.25); n.glow.scale.set(gs, gs, 1); if (n.pring) n.pring.opacity = 0.22 * (0.1 + 0.9 * n.dim) }
    if (n.ghost) n.ghost.material.opacity = 0.6 * (0.12 + 0.88 * n.dim)
  })
  sys.forEach((s) => { const to = s.on ? 1 : 0.25; s.aura.material.opacity += (0.05 * to - s.aura.material.opacity) * 0.12; s.orbits.forEach((o) => { o.material.opacity += (0.3 * to - o.material.opacity) * 0.12 }) })
  if (tween) {
    const u = Math.min(1, (ts - tween.at) / tween.ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
    cam.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.t0, tween.t1, e)
    if (tween.intro) { cam.fov = 74 - (74 - FOV) * e; cam.updateProjectionMatrix() }
    if (u >= 1) tween = null
  }
  controls.autoRotate = props.rot && idle && !tween && !props.focusDom
  controls.update()
  if (dirty) restyle()
  fillLines(thin); fillLines(thick); fillSparks(ts)
  if (selRing.visible && byId[props.sel]) { const n = byId[props.sel], s = n.r * (3.2 + 0.18 * Math.sin(ts * 0.004)); selRing.position.copy(n.pos); selRing.scale.set(s, s, 1) }
  if (!reduce) { twk[0].material.opacity = 0.7 + 0.2 * Math.sin(ts * 0.0013); dust.rotation.y -= dt * 0.006 }
  composer.render()
  layoutLabels()
  if (ptr && !down) setHover(hit())
  if (seen && !document.hidden) raf = requestAnimationFrame(frame)
}
const kick = () => { if (live && !raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }

function resize() {
  const el = box.value
  if (!el || !renderer) return
  W = Math.max(1, el.clientWidth); H = Math.max(1, el.clientHeight)
  renderer.setSize(W, H); composer.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix()
  thin.m.resolution.set(W, H); thick.m.resolution.set(W, H)
}

watch(() => [props.sel, props.focusDom, props.scope, props.hi], () => { dirty = true })
watch(() => props.sel, (id) => { if (id && byId[id]) { place(byId[id]); flyNode(byId[id]) } })
watch(() => props.focusDom, (d) => { const s = sys.find((x) => x.d === d); if (s) flyDom(s); else if (!props.sel) reset() })

onMounted(() => {
  const el = box.value
  W = Math.max(1, el.clientWidth); H = Math.max(1, el.clientHeight); dpr = Math.min(2, window.devicePixelRatio || 1)
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }) } catch (e) { return }
  renderer.setPixelRatio(dpr); renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping
  renderer.domElement.className = 's3-cv'; el.appendChild(renderer.domElement)
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x03050b)   // 底色放在场景上：setClearColor 在这里会被按输出色彩空间多转一次，整幅发灰
  cam = new THREE.PerspectiveCamera(FOV, W / H, 2, 12000)
  controls = new OrbitControls(cam, renderer.domElement)
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.rotateSpeed = 0.55; controls.zoomSpeed = 0.9; controls.minDistance = 50; controls.maxDistance = 3200; controls.autoRotateSpeed = 0.32; controls.maxPolarAngle = Math.PI * 0.86
  controls.addEventListener('start', () => { tween = null })
  textures(); layout(); backdrop(); build()
  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, cam))
  bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.45, 0.82); composer.addPass(bloom)
  composer.addPass(new OutputPass())
  resize()
  if (reduce) { cam.position.copy(homePos(0.5)); controls.target.set(0, 0, 0) }
  else { cam.position.copy(homePos(-0.9, 3.4)); cam.position.y *= 1.7; cam.fov = 74; cam.updateProjectionMatrix(); controls.target.set(0, 0, 0); fly(homePos(0.5), new THREE.Vector3(0, 0, 0), 2700, { intro: true }) }
  makeLabels()
  el.addEventListener('pointermove', onMove); el.addEventListener('pointerleave', onLeave); el.addEventListener('pointerdown', onDown); el.addEventListener('pointerup', onUp); el.addEventListener('dblclick', onDbl)
  ro = new ResizeObserver(() => { resize(); kick() }); ro.observe(el)
  if ('IntersectionObserver' in window) { io = new IntersectionObserver((es) => { seen = es[0].isIntersecting; kick() }); io.observe(el) }
  document.addEventListener('visibilitychange', kick)
  live = true; dirty = true; kick()
  requestAnimationFrame(() => { ready.value = true })
  if (props.sel && byId[props.sel]) flyNode(byId[props.sel])
})
onUnmounted(() => {
  live = false; cancelAnimationFrame(raf); ro && ro.disconnect(); io && io.disconnect()
  document.removeEventListener('visibilitychange', kick)
  emit('tip', null)
  if (!renderer) return
  controls.dispose()
  scene.traverse((o) => { o.geometry && o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose()) })
  Object.values(TX || {}).forEach((t) => t.dispose())
  composer.dispose && composer.dispose(); bloom.dispose && bloom.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss()
  renderer.domElement.remove(); labLayer && labLayer.remove()
})
defineExpose({ reset })
</script>

<template>
  <div ref="box" class="s3" :class="{ in: ready }"></div>
</template>

<style>
.s3{position:absolute;inset:0;opacity:0;transition:opacity .9s ease;touch-action:none}
.s3.in{opacity:1}
.s3-cv{display:block;width:100%;height:100%;outline:none}
.s3-labs{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.s3-lab,.s3-dom{position:absolute;left:0;top:0;white-space:nowrap;opacity:0;transition:opacity .28s;will-change:transform,opacity}
.s3-lab{font-size:11px;line-height:14px;color:#d9e0ef;text-shadow:0 0 2px #03050b,0 0 4px #03050b,0 0 8px #03050b,0 1px 2px #03050b}
.s3-lab.plan{color:#8491ab}
.s3-lab.on{opacity:.92}
.s3-lab.hot{color:#fff;font-weight:600;font-size:12px;opacity:1}
.s3-dom{display:inline-flex;align-items:center;gap:6px;border:0;background:none;padding:2px 4px;margin:0;font:inherit;font-size:12px;line-height:16px;letter-spacing:.2em;color:#eef2fb;cursor:pointer;text-shadow:0 0 4px #03050b,0 0 10px #03050b}
.s3-dom i{width:7px;height:7px;border-radius:50%;flex:none;box-shadow:0 0 8px currentColor}
.s3-dom.on{opacity:1;pointer-events:auto}
.s3-dom.on.dimmed{opacity:.3}
.s3-dom:hover{color:#fff;text-decoration:underline;text-underline-offset:4px}
</style>
