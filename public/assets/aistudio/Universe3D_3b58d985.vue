<!-- 一个药的宇宙 · 三维（11-12 用户「这个页面要设计的更漂亮、要是 3d 的，按照播放的时候要全屏，以及要有一个按照时间的逐层的点亮，背景是星空」）
     深空星空（会闪的三层远星 + 一条淡淡的银河带与星云）；药物是中心的发光恒星；本体五层是五条倾角不同的发光轨道，慢慢公转；
     行星 = 一组对象（大小按数量、颜色按层，被中心恒星照亮的一面亮），周围的小点云是示例对象；中心到行星是弯曲的光带，有光点流动。
     时间：year 之前的东西是暗的「虚影」；播放时（父页面逐年推进 year）每层在它第一件事发生的那年点亮（光沿轨道扫一圈），行星与小点到年份时闪一下；
     全屏（原生全屏，700 毫秒没回音就铺满窗口；Esc / 退出 按钮离开），全屏里叠加时间轴、年份、里程碑字幕，镜头随点亮的层慢慢拉远并环绕，播完显示一生小结。
     传入 model（Page.vue 的 layout()：rings / planets / 点亮年份 / 里程碑 / 每年试验数）、year、playing、sel（右栏当前行星）、info（时间轴说明）；
     点行星 emit('pick', k, f)，全屏时间轴上的按钮与滑块 emit('play') / emit('seek', 年)；建不起 WebGL 时 emit('fail') 让父页面退回二维。 -->
<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

const props = defineProps({ model: { type: Object, required: true }, year: { type: Number, default: 0 }, playing: { type: Boolean, default: false }, sel: { type: Object, default: null }, info: { type: String, default: '' } })
const emit = defineEmits(['pick', 'play', 'seek', 'fail'])

const root = ref(null), box = ref(null), labEl = ref(null)
const fsNative = ref(false), fsFb = ref(false)
const isFs = computed(() => fsNative.value || fsFb.value)
const caps = ref([])
const summary = ref(null)
const hoverName = ref('')
const fmt = (n) => (n >= 1e4 ? (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' 万' : (n || 0).toLocaleString())
const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 时间轴（全屏里用）：范围、里程碑位置、每年试验数柱
const span = computed(() => Math.max(1, props.model.yMax - props.model.yMin))
const pos = (y) => ((y - props.model.yMin) / span.value) * 100 + '%'
const msMarks = computed(() => props.model.ms.filter((m) => m[0] >= props.model.yMin && m[0] <= props.model.yMax))
const bars = computed(() => { const h = props.model.hist || {}, m = Math.max(1, ...Object.values(h)), out = []; for (let y = props.model.yMin; y <= props.model.yMax; y++) out.push({ y, h: ((h[y] || 0) / m) * 100 }); return out })
const layers = computed(() => props.model.rings.map((R, i) => ({ i, t: R.title, c: R.col, n: R.planets.length, on: R.lit != null && R.lit <= props.year })))

// ---------- 纹理 ----------
let starTex, dotTex, glowTex, cloudTex = []
function tex(draw, w = 128) { const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d'), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
function textures() {
  starTex = tex((g, w) => {
    const h = w / 2, r = g.createRadialGradient(h, h, 0, h, h, h)
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.06, 'rgba(255,255,255,.95)'); r.addColorStop(0.16, 'rgba(255,255,255,.35)'); r.addColorStop(0.4, 'rgba(255,255,255,.06)'); r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, w, w)
    g.globalCompositeOperation = 'lighter'
    ;[[w, 1.2], [1.2, w]].forEach(([x, y]) => { const l = g.createRadialGradient(h, h, 0, h, h, h); l.addColorStop(0, 'rgba(255,255,255,.5)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(h - x / 2, h - y / 2, x, y) })
  })
  dotTex = tex((g, w) => { const h = w / 2, r = g.createRadialGradient(h, h, 0, h, h, h); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.9)'); r.addColorStop(0.55, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w) }, 64)
  glowTex = tex((g, w) => { const h = w / 2, r = g.createRadialGradient(h, h, 0, h, h, h); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(0.35, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w) })
  for (let k = 0; k < 4; k++) cloudTex.push(tex((g, w) => {
    const h = w / 2
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.pow(Math.random(), 0.7) * h * 0.62, x = h + Math.cos(a) * d, y = h + Math.sin(a) * d * (0.55 + k * 0.12), r = 18 + Math.random() * 60
      const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${0.018 + Math.random() * 0.03})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    g.globalCompositeOperation = 'destination-in'
    const m = g.createRadialGradient(h, h, h * 0.2, h, h, h); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, w, w)
  }, 256))
}
const sprite = (map, color, opacity) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }))

// ---------- 着色器（所有材质共用同一组时间 / 年份 uniform） ----------
const UNI = { uTime: { value: 0 }, uYear: { value: 0 }, uFlashT: { value: -99 }, uFlashOn: { value: 0 }, uPR: { value: 1 }, uFlow: { value: 1 } }
const STAR_VS = `attribute float aSize; attribute float aPh; attribute vec3 aColor; uniform float uTime, uPR, uTw; varying vec3 vC; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPR;
  float tw = 0.5 + 0.5 * sin(uTime * (0.5 + fract(aPh * 7.13) * 1.9) + aPh * 6.2831); vA = 1.0 - uTw * tw * 0.8; vC = aColor; }`
const STAR_FS = `uniform sampler2D uTex; uniform float uOp; varying vec3 vC; varying float vA; void main(){ float a = texture2D(uTex, gl_PointCoord).a * vA * uOp; gl_FragColor = vec4(vC, a); }`
const SAT_VS = `attribute vec3 aCenter; attribute vec3 aColor; attribute float aLit; attribute float aSeed;
uniform float uTime, uYear, uFlashT, uFlashOn, uPR, uSpin; varying vec3 vC; varying float vA; varying float vF;
void main(){
  float lit = step(aLit, uYear + 0.5);
  float isNew = 1.0 - step(0.5, abs(aLit - uYear));
  float fl = isNew * uFlashOn * exp(-max(uTime - uFlashT, 0.0) * 1.8);
  float a = uTime * uSpin * (0.4 + aSeed * 1.2), c = cos(a), s = sin(a);
  vec3 o = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
  vec4 mv = modelViewMatrix * vec4(aCenter + o, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = (3.4 + 9.0 * fl) * uPR * (560.0 / -mv.z);
  vA = mix(0.07, 0.9, lit); vF = fl; vC = mix(aColor, vec3(1.0), clamp(fl, 0.0, 1.0) * 0.55); }`
const SAT_FS = `uniform sampler2D uTex; varying vec3 vC; varying float vA; varying float vF;
void main(){ float t = texture2D(uTex, gl_PointCoord).a; gl_FragColor = vec4(vC * (1.0 + vF * 2.5), t * clamp(vA + vF, 0.0, 1.0)); }`
const FLOW_VS = `attribute vec3 aCtrl; attribute vec3 aColor; attribute float aPh; attribute float aLit;
uniform float uTime, uYear, uPR, uFlow; varying vec3 vC; varying float vA;
void main(){
  float t = fract(uTime * 0.07 * (0.7 + aPh * 0.6) + aPh);
  vec3 p = 2.0 * (1.0 - t) * t * aCtrl + t * t * position;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = 3.2 * uPR * (560.0 / -mv.z);
  vA = step(aLit, uYear + 0.5) * sin(3.14159 * t) * 0.85 * uFlow; vC = aColor; }`
const FLOW_FS = `uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(vC * 1.3, texture2D(uTex, gl_PointCoord).a * vA); }`
// 轨道：细亮线 + 很淡的光晕；点亮时光从一处沿轨道扫一圈（uReveal 0→1，前头有一点白光）；没点亮时是暗虚影
const RING_VS = `varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const RING_FS = `uniform vec3 uColor; uniform float uR, uW, uReveal, uLevel, uDash, uHi, uTime; varying vec2 vP;
void main(){
  float d = (length(vP) - uR) / uW, a = atan(vP.y, vP.x) / 6.28318 + 0.5;
  float core = exp(-d * d * 70.0), halo = exp(-d * d * 5.0) * 0.16;
  float dash = uDash > 0.5 ? step(0.45, fract(a * 220.0)) : 1.0;
  float shown = uReveal >= 1.0 ? 1.0 : 1.0 - smoothstep(uReveal - 0.006, uReveal, a);
  float hx = (a - uReveal) * 70.0, head = uReveal > 0.0 && uReveal < 1.0 ? exp(-hx * hx) : 0.0;
  float sw = 0.5 + 0.5 * sin(a * 6.28318 * 2.0 - uTime * 0.35); sw = sw * sw * sw * sw * sw * sw;
  float lv = shown * uLevel;
  float br = 0.07 * core * dash + lv * ((core * (0.42 + 0.3 * uHi) + halo) * dash + 0.22 * sw * core);
  vec3 col = uColor * br + mix(uColor, vec3(1.0), 0.6) * head * (core * 1.4 + halo * 0.5);
  gl_FragColor = vec4(col, 1.0); }`
// 行星：被中心恒星照亮的一面亮、背面暗，边缘有一圈同色辉光（菲涅尔）
const PL_VS = `varying vec3 vN; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`
const PL_FS = `uniform vec3 uColor; uniform float uLevel, uHi; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN), L = normalize(-vW), V = normalize(cameraPosition - vW);
  float day = max(dot(n, L), 0.0), rim = pow(1.0 - max(dot(n, V), 0.0), 2.6);
  vec3 base = uColor * (0.10 + 0.78 * day) + uColor * rim * (0.55 + 0.6 * uHi);
  vec3 ghost = uColor * (0.05 + rim * 0.18);
  gl_FragColor = vec4(mix(ghost, base, uLevel), 1.0); }`
const shader = (vs, fs, extra = {}, opt = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...UNI, ...extra }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...opt })

// ---------- 场景 ----------
let renderer = null, scene, camera, controls, composer, bloom, world = null, sky = null, raf = 0, alive = true, ro = null, lastT = 0
let rings = [], planets = [], center = null, labs = [], ringLabs = [], centerLab = null
let hover = null, selIds = new Set(), userHold = 0, introAt = 0, lastYear = null, recenter = false
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), sph = new THREE.Spherical()
let mouseIn = false, mouseDirty = false, downAt = null
const TILT = [[0.0, 0.0], [0.13, 0.5], [-0.11, 1.2], [0.19, 2.1], [-0.16, 2.9]]   // 各层倾角（绕 x）与倾斜方向（绕 y）
const RS = 1.12                                                                    // 轨道半径倍数（与二维同比例）
const OUTER = 405 * RS
// 镜头距离：让最外层轨道正好装进画面（宽屏按高、竖屏按宽）
const fitDist = () => { const hv = Math.tan((42 * Math.PI) / 360), hh = hv * (camera ? camera.aspect : 1.4); return 1.2 * Math.max((OUTER + 40) / hh, (OUTER * 0.7) / hv) }

function deepSpace() {
  sky = new THREE.Group()
  const v = new THREE.Vector3(), c = new THREE.Color()
  const cloud = (N, place, hue, size, tw, op) => {
    const p = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N)
    for (let i = 0; i < N; i++) { p.set(place(), i * 3); c.setHSL(...hue()); col.set([c.r, c.g, c.b], i * 3); sz[i] = size(); ph[i] = Math.random() }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1))
    const m = shader(STAR_VS, STAR_FS, { uTex: { value: starTex }, uTw: { value: reduce ? 0 : tw }, uOp: { value: op } })
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; sky.add(pts)
  }
  const shell = (r0, rs) => () => { const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = r0 + Math.random() * rs, s = Math.sqrt(1 - u * u); return [Math.cos(th) * s * r, u * r, Math.sin(th) * s * r] }
  const hue = () => { const x = Math.random(); return x < 0.14 ? [0.08, 0.65, 0.78] : x < 0.3 ? [0.6, 0.6, 0.82] : [0.6, 0.12, 0.86 + Math.random() * 0.14] }
  cloud(7000, shell(3000, 2200), hue, () => 1.1 + Math.random() * 1.3, 0.35, 0.75)      // 远星
  cloud(1100, shell(2800, 1800), hue, () => 2.4 + Math.random() * 1.6, 0.6, 0.9)        // 中景，闪得明显些
  cloud(110, shell(2600, 1500), hue, () => 5 + Math.random() * 4, 0.8, 1)               // 几颗亮星（带衍射芒）
  // 银河带：绕一根斜轴的薄盘，越靠中线越密；加几团蓝紫星云
  const tilt = new THREE.Euler(0.62, 0, 0.38)
  cloud(11000, () => { const th = Math.random() * Math.PI * 2, r = 3300 + Math.random() * 1500, y = (Math.random() + Math.random() + Math.random() - 1.5) * 260; v.set(Math.cos(th) * r, y, Math.sin(th) * r).applyEuler(tilt); return [v.x, v.y, v.z] },
    () => { const x = Math.random(); return x < 0.6 ? [0.62, 0.32, 0.72] : x < 0.85 ? [0.76, 0.35, 0.68] : [0.08, 0.5, 0.72] }, () => 1 + Math.random() * 1.1, 0.25, 0.6)
  const bandCol = ['#3b4aa8', '#6a3d9a', '#2a6a9a', '#9a4a7a', '#4a3a8a']
  for (let i = 0; i < 24; i++) {
    const th = (i / 24) * Math.PI * 2 + Math.random() * 0.2, r = 3600 + Math.random() * 700
    v.set(Math.cos(th) * r, (Math.random() - 0.5) * 260, Math.sin(th) * r).applyEuler(tilt)
    const s = sprite(cloudTex[i % 4], bandCol[i % 5], 0.05 + Math.random() * 0.03); s.position.copy(v); const k = 1500 + Math.random() * 1100; s.scale.set(k, k * 0.55, 1); s.material.rotation = Math.random() * 6.28; sky.add(s)
  }
  scene.add(sky)
}

function curvePts(P, n = 48) {
  const len = Math.hypot(P.x, P.z) || 1, ctrl = new THREE.Vector3(P.x / 2 - (P.z / len) * len * 0.14, P.y / 2 + len * 0.1, P.z / 2 + (P.x / len) * len * 0.14)
  const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), ctrl, P.clone())
  return [cv.getPoints(n), ctrl]
}
function buildWorld() {
  const M = props.model
  world = new THREE.Group(); scene.add(world)
  rings = []; planets = []
  const white = new THREE.Color('#ffffff')
  // 中心恒星：亮核（泛光）+ 两层光晕 + 衍射芒
  const cg = new THREE.Group()
  const cm = new THREE.Mesh(new THREE.SphereGeometry(13, 40, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color('#e9fffb').multiplyScalar(1.6) }))
  const cs = sprite(starTex, '#ffffff', 1), cgl = sprite(glowTex, '#5eead4', 0.55), cfar = sprite(glowTex, '#2dd4bf', 0.16)
  cs.scale.set(150, 150, 1); cgl.scale.set(150, 150, 1); cfar.scale.set(560, 560, 1)
  cg.add(cfar); cg.add(cgl); cg.add(cm); cg.add(cs); world.add(cg)
  center = { cg, cs, cgl, cfar }
  M.rings.forEach((R, ri) => {
    const tg = new THREE.Group(), spin = new THREE.Group(), r = R.r * RS, col = new THREE.Color(R.col)
    tg.rotation.set(TILT[ri][0], TILT[ri][1], 0, 'YXZ'); tg.add(spin); world.add(tg)
    const rg = new THREE.RingGeometry(r - 7, r + 7, 360, 1); rg.rotateX(-Math.PI / 2)
    const rm = shader(RING_VS, RING_FS, { uColor: { value: col }, uR: { value: r }, uW: { value: 7 }, uReveal: { value: 1 }, uLevel: { value: 1 }, uDash: { value: ri === 4 ? 1 : 0 }, uHi: { value: 0 } }, { side: THREE.DoubleSide })
    const band = new THREE.Mesh(rg, rm); band.renderOrder = -1; spin.add(band)
    const ring = { R, ri, tg, spin, rm, r, reveal: 1, revealT0: 0, level: 1, w: reduce ? 0 : 0.016 / (1 + ri * 0.55) }
    // 行星、小点云、光带、流动光点
    const sat = { p: [], c: [], lit: [], seed: [], ctr: [] }, flow = { p: [], c: [], ctrl: [], ph: [], lit: [] }
    R.planets.forEach((P) => {
      const c = new THREE.Color(P.col), pos = new THREE.Vector3(Math.cos(P.am) * r, 0, Math.sin(P.am) * r), rad = P.pr * 0.62
      const grp = new THREE.Group(); grp.position.copy(pos); spin.add(grp)
      const pm = shader(PL_VS, PL_FS, { uColor: { value: c.clone().lerp(white, 0.12) }, uLevel: { value: 1 }, uHi: { value: 0 } }, { transparent: false, depthWrite: true, blending: THREE.NormalBlending })
      const ball = new THREE.Mesh(new THREE.SphereGeometry(rad, 36, 24), pm)
      const halo = sprite(glowTex, c, 0.3); halo.scale.setScalar(rad * 6)
      const hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(rad * 1.8, 9), 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }))
      grp.add(halo); grp.add(ball); grp.add(hit)
      const [cp, ctrl] = curvePts(pos), lc = new Float32Array(cp.length * 3)
      cp.forEach((_, i) => { const k = 0.18 + 0.82 * (i / (cp.length - 1)); lc.set([c.r * k, c.g * k, c.b * k], i * 3) })
      const lg = new THREE.BufferGeometry().setFromPoints(cp); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3))
      const lm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
      const line = new THREE.Line(lg, lm); spin.add(line)
      P.satLit.forEach((y, j) => {
        const u = 1 - 2 * ((j + 0.5) / Math.max(P.satLit.length, 1)), th = j * 2.39996, rr = rad * 1.25 + 3 + Math.sqrt(j + 1) * 1.7, s = Math.sqrt(Math.max(0, 1 - u * u))
        sat.p.push(Math.cos(th) * s * rr, u * rr * 0.45, Math.sin(th) * s * rr); sat.ctr.push(pos.x, pos.y, pos.z)
        const cc = c.clone().lerp(white, Math.random() * 0.3); sat.c.push(cc.r, cc.g, cc.b); sat.lit.push(y); sat.seed.push(Math.random())
      })
      const nf = 1 + Math.round(Math.log10(P.cnt + 1) * 1.4)
      for (let i = 0; i < nf; i++) { flow.p.push(pos.x, pos.y, pos.z); flow.ctrl.push(ctrl.x, ctrl.y, ctrl.z); flow.c.push(c.r, c.g, c.b); flow.ph.push(Math.random()); flow.lit.push(P.lit) }
      const el = document.createElement('div'); el.className = 'u3-lab'; el.innerHTML = '<b></b><span></span>'; el.firstChild.textContent = P.label; labEl.value.appendChild(el)
      const pl = { P, ring, grp, ball, pm, halo, hit, lm, el, cntEl: el.lastChild, shown: -1, rad, level: 1, pop: -99 }
      hit.userData.pl = pl; planets.push(pl)
    })
    if (sat.p.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sat.p, 3)); g.setAttribute('aCenter', new THREE.Float32BufferAttribute(sat.ctr, 3)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(sat.c, 3)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(sat.lit, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sat.seed, 1))
      const pts = new THREE.Points(g, shader(SAT_VS, SAT_FS, { uTex: { value: dotTex }, uSpin: { value: reduce ? 0 : 0.35 } })); pts.frustumCulled = false; spin.add(pts)
    }
    if (flow.p.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(flow.p, 3)); g.setAttribute('aCtrl', new THREE.Float32BufferAttribute(flow.ctrl, 3)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(flow.c, 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(flow.ph, 1)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(flow.lit, 1))
      const pts = new THREE.Points(g, shader(FLOW_VS, FLOW_FS, { uTex: { value: dotTex } })); pts.frustumCulled = false; spin.add(pts)
    }
    const rl = document.createElement('div'); rl.className = 'u3-ringlab'; rl.textContent = R.title; rl.style.color = R.col; labEl.value.appendChild(rl)
    ring.lab = rl; rings.push(ring)
  })
  centerLab = document.createElement('div'); centerLab.className = 'u3-clab'
  centerLab.innerHTML = '<b></b><span></span>'; centerLab.firstChild.textContent = M.name; centerLab.lastChild.textContent = [M.en, M.phase].filter(Boolean).join(' · ')
  labEl.value.appendChild(centerLab)
  lastYear = null; applyYear(props.year, false)
}
function disposeWorld() {
  if (!world) return
  world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose() })
  scene.remove(world); world = null
  if (labEl.value) labEl.value.innerHTML = ''
  rings = []; planets = []; hover = null
}

// ---------- 年份 ----------
function applyYear(y, step) {
  UNI.uYear.value = y
  const now = UNI.uTime.value
  if (step) { UNI.uFlashT.value = now; UNI.uFlashOn.value = 1 } else UNI.uFlashOn.value = 0
  rings.forEach((g) => {
    const on = g.R.lit != null && g.R.lit <= y
    if (step && g.R.lit === y) {
      cap(`第 ${g.ri + 1} 层点亮 · ${g.R.title}`, g.R.planets.map((p) => p.label).slice(0, 5).join(' · '), g.R.col)
      if (!reduce) { g.reveal = 0; g.revealT0 = now }
    } else if (!step || !on) g.reveal = on ? 1 : 0
  })
  planets.forEach((p) => { if (step && p.P.lit === y && !reduce) p.pop = now })
  if (step) props.model.ms.filter((m) => m[0] === y).forEach((m) => cap(`${m[0]} · ${m[1]}`, '', m[2], true))
  if (!step) summary.value = null
}
let capId = 0
function cap(t, sub, col, big) {
  const id = ++capId; caps.value = [...caps.value.slice(-1), { id, t, sub, col, big }]          // 同时最多两条，旧的先淡出
  setTimeout(() => { caps.value = caps.value.filter((x) => x.id !== id) }, big ? 3200 : 2600)
}
watch(() => props.year, (y, o) => applyYear(y, props.playing && o != null && y === o + 1))
watch(() => props.playing, (p, o) => {
  if (p) { summary.value = null; if (props.year >= props.model.yMax || props.year < props.model.yMin) cap(`${props.model.name} 的一生`, `${props.model.yMin} — ${props.model.yMax}`, '#5eead4', true) }
  else if (o && props.year >= props.model.yMax) {
    const M = props.model
    summary.value = { t: `${M.name} 的一生 · ${M.yMin}–${M.yMax}`, items: M.groups.slice().sort((a, b) => b.n - a.n).slice(0, 8), ms: M.ms }
  }
})
watch(() => props.model, () => { if (!renderer) return; disposeWorld(); buildWorld(); summary.value = null })
watch(() => props.sel, (s) => { selIds = new Set(s ? planets.filter((p) => p.P.k === s.k && (!s.f || p.P.f === s.f)).map((p) => p.P.id) : []) })

// ---------- 全屏：原生全屏（含 Safari 前缀），700 毫秒没回音就铺满窗口 ----------
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement
function enterFs() {
  return new Promise((res) => {
    if (isFs.value) return res()
    const el = root.value, req = el && (el.requestFullscreen || el.webkitRequestFullscreen)
    let done = false
    const fin = (fb) => { if (done) return; done = true; if (fb && fsEl() !== el) fsFb.value = true; res() }
    if (!req) return fin(true)
    try { const pr = req.call(el); if (pr && pr.then) pr.then(() => fin(false), () => fin(true)) } catch (e) { fin(true) }
    setTimeout(() => fin(true), 700)
  })
}
function exitFs() { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); fsFb.value = false }
function toggleFs() { if (isFs.value) exitFs(); else enterFs() }
function onFs() { fsNative.value = !!root.value && fsEl() === root.value; if (fsNative.value) fsFb.value = false }
function onKey(e) { if (e.key === 'Escape' && fsFb.value) fsFb.value = false }
defineExpose({ enterFs, exitFs })

// ---------- 交互 ----------
function setMouse(e) { const r = renderer.domElement.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) }
function pickAt() { ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(planets.map((p) => p.hit), false); return h.length ? h[0].object.userData.pl : null }
function onMove(e) { setMouse(e); mouseIn = true; mouseDirty = true }
function onLeave() { mouseIn = false; mouseDirty = true }
function onDown(e) { downAt = [e.clientX, e.clientY] }
function onUp(e) {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) { downAt = null; return }
  downAt = null; setMouse(e); const p = pickAt()
  if (p) emit('pick', p.P.k, p.P.f)
}

// ---------- 每帧 ----------
const ease = (k) => 1 - Math.pow(1 - k, 3)
function frame() {
  if (!alive) return
  raf = requestAnimationFrame(frame)
  const el = box.value; if (!el || !el.clientWidth || !el.clientHeight) return
  const nowT = performance.now(), dt = Math.min(0.05, (nowT - (lastT || nowT)) / 1000); lastT = nowT
  const t = (UNI.uTime.value += dt), y = UNI.uYear.value, W = el.clientWidth, H = el.clientHeight
  // 开场：镜头从远处推进（视角由广变窄）
  if (introAt) { const k = Math.min(1, (t - introAt) / 3.2), e = ease(k); camera.fov = 92 - 50 * e; camera.updateProjectionMatrix(); if (k >= 1) introAt = 0 }
  // 播放时镜头：随点亮的层拉远，俯仰缓慢起伏；用户一拖就让给用户 5 秒
  const litOuter = rings.reduce((m, g) => (g.R.lit != null && g.R.lit <= y ? Math.max(m, g.r) : m), 0)
  if (props.playing && !reduce && t > userHold) {
    sph.setFromVector3(tmp.copy(camera.position).sub(controls.target))
    const rD = fitDist() * (0.42 + 0.58 * Math.max(litOuter, 110) / OUTER), phD = 0.9 + 0.16 * Math.sin(t * 0.13)
    sph.radius += (rD - sph.radius) * 0.012; sph.phi += (phD - sph.phi) * 0.01; sph.theta += dt * 0.07
    camera.position.copy(controls.target).add(tmp.setFromSpherical(sph))
  }
  // 选中的行星：镜头注视点慢慢靠过去（不在播放时）
  const selP = selIds.size && !props.playing ? planets.find((p) => selIds.has(p.P.id)) : null
  if (selP) { selP.grp.getWorldPosition(tmp2); controls.target.lerp(tmp2.multiplyScalar(0.7), 0.04); recenter = true }
  else if (recenter || props.playing) { controls.target.lerp(tmp2.set(0, 0, 0), 0.04); if (controls.target.lengthSq() < 1) recenter = false }
  controls.autoRotate = !reduce && !props.playing && !selP; controls.update()
  rings.forEach((g) => { g.spin.rotation.y += dt * g.w })
  // 中心恒星脉动
  if (!reduce) { const s = 1 + 0.06 * Math.sin(t * 1.6); center.cgl.scale.set(150 * s, 150 * s, 1); center.cfar.material.opacity = 0.14 + 0.03 * Math.sin(t * 0.9) }
  // 悬停
  if (mouseDirty) { mouseDirty = false; const p = mouseIn ? pickAt() : null; if (p !== hover) { hover = p; renderer.domElement.style.cursor = p ? 'pointer' : ''; hoverName.value = p ? p.P.label : '' } }
  // 轨道
  rings.forEach((g) => {
    const on = g.R.lit != null && g.R.lit <= y
    if (g.reveal < 1 && on && g.revealT0) { g.reveal = Math.min(1, (t - g.revealT0) / 1.8); g.rm.uniforms.uReveal.value = ease(g.reveal) } else g.rm.uniforms.uReveal.value = on ? 1 : 0
    const hi = (hover && hover.ring === g) || planets.some((p) => p.ring === g && selIds.has(p.P.id)) ? 1 : 0
    g.rm.uniforms.uHi.value += (hi - g.rm.uniforms.uHi.value) * 0.1
  })
  // 行星：亮度、点亮时弹一下、悬停 / 选中放大光晕
  planets.forEach((p) => {
    const on = p.P.lit <= y, tgt = on ? 1 : 0, hi = p === hover || selIds.has(p.P.id)
    p.level += (tgt - p.level) * (props.playing ? 0.08 : 0.25)
    const pop = Math.exp(-Math.max(0, t - p.pop) * 2.6), sc = 1 + 0.9 * pop
    p.pm.uniforms.uLevel.value = p.level; p.pm.uniforms.uHi.value = hi ? 1 : 0
    p.ball.scale.setScalar(sc)
    p.halo.material.opacity = (0.04 + 0.3 * p.level) * (hi ? 2 : 1) + pop * 0.9
    p.halo.scale.setScalar(p.rad * (hi ? 8 : 6) * (1 + pop * 1.4))
    p.lm.opacity = 0.05 + 0.3 * p.level + (hi ? 0.35 : 0)
  })
  // 名称浮层（按三维坐标投影；远处、背面、没点亮的变淡）
  const cam = camera.position
  planets.forEach((p) => {
    p.grp.getWorldPosition(tmp); const dist = cam.distanceTo(tmp); tmp.project(camera)
    if (tmp.z > 1) { p.el.style.opacity = 0; return }
    const sx = (tmp.x + 1) / 2 * W, sy = (1 - tmp.y) / 2 * H, pr = (p.rad / dist) * (H / 2) / Math.tan((camera.fov * Math.PI) / 360)
    const hi = p === hover || selIds.has(p.P.id)
    p.el.style.transform = `translate(${(sx + pr + 6).toFixed(1)}px,${sy.toFixed(1)}px) translateY(-50%)`
    p.el.style.opacity = String(hi ? 1 : Math.max(0.08, Math.min(1, 1.55 - dist / 1500)) * (0.18 + 0.82 * p.level))
    p.el.classList.toggle('hi', hi)
    const n = y >= props.model.yMax || !p.P.exact ? (p.P.lit <= y ? p.P.cnt : 0) : p.P.itemLit.filter((v) => v <= y).length
    if (n !== p.shown) { p.shown = n; p.cntEl.textContent = fmt(n) }
  })
  rings.forEach((g) => {
    tmp.set(0, 0, -g.r).applyMatrix4(g.tg.matrixWorld); const dist = cam.distanceTo(tmp); tmp.project(camera)
    if (tmp.z > 1) { g.lab.style.opacity = 0; return }
    g.lab.style.transform = `translate(${((tmp.x + 1) / 2 * W).toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px) translate(-50%,-140%)`
    g.lab.style.opacity = String((g.R.lit != null && g.R.lit <= y ? 0.75 : 0.22) * Math.max(0.4, Math.min(1, 1.5 - dist / 1800)))
  })
  tmp.set(0, 0, 0).project(camera)
  centerLab.style.transform = `translate(${((tmp.x + 1) / 2 * W).toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px) translate(-50%,${Math.round(3600 / Math.max(300, cam.distanceTo(controls.target)) + 14)}px)`
  composer.render(dt)
}
function resize() {
  const el = box.value; if (!renderer || !el) return
  const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return
  renderer.setSize(w, h, false); composer.setSize(w, h); bloom.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
}

onMounted(() => {
  const el = box.value
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  } catch (e) { renderer = null; emit('fail'); return }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); UNI.uPR.value = renderer.getPixelRatio(); UNI.uFlow.value = reduce ? 0 : 1
  renderer.setSize(el.clientWidth || 800, el.clientHeight || 600, false)
  renderer.domElement.className = 'u3-cv'; el.appendChild(renderer.domElement)
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); emit('fail') })
  scene = new THREE.Scene(); scene.background = new THREE.Color('#010208')
  camera = new THREE.PerspectiveCamera(42, (el.clientWidth || 800) / (el.clientHeight || 600), 1, 14000)
  camera.position.setFromSpherical(sph.set(fitDist(), 0.9, 0.6))
  controls = new OrbitControls(camera, renderer.domElement)
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.06, rotateSpeed: 0.55, zoomSpeed: 0.8, minDistance: 160, maxDistance: 2600, autoRotateSpeed: 0.28, enablePan: true })
  controls.addEventListener('start', () => { userHold = UNI.uTime.value + 5 })
  textures(); deepSpace()
  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  bloom = new UnrealBloomPass(new THREE.Vector2(el.clientWidth || 800, el.clientHeight || 600), 0.95, 0.5, 0.62)
  composer.addPass(bloom); composer.addPass(new OutputPass())
  buildWorld()
  if (!reduce) { introAt = 0.0001; camera.fov = 92; camera.updateProjectionMatrix() }
  const cv = renderer.domElement
  cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerleave', onLeave); cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointerup', onUp)
  ro = new ResizeObserver(resize); ro.observe(el)
  document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs); document.addEventListener('keydown', onKey)
  raf = requestAnimationFrame(frame)
})
onUnmounted(() => {
  alive = false; cancelAnimationFrame(raf); ro && ro.disconnect()
  document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); document.removeEventListener('keydown', onKey)
  if (fsEl() === root.value) exitFs()
  if (!renderer) return
  disposeWorld()
  if (sky) sky.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose() })
  ;[starTex, dotTex, glowTex, ...cloudTex].forEach((x) => x && x.dispose())
  controls.dispose(); bloom.dispose(); composer.dispose && composer.dispose()
  renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); renderer = null
})
</script>

<template>
  <div ref="root" class="u3" :class="{ 'u3-fs': isFs, 'u3-fb': fsFb }">
    <div ref="box" class="u3-box"></div>
    <div ref="labEl" class="u3-labs"></div>
    <div class="u3-vig"></div>
    <div class="u3-hud">
      <div class="u3-hud-t">PHARMA LIFE · 一个药的宇宙</div>
      <div class="u3-hud-n">{{ model.name }} <small>{{ model.en }}<template v-if="model.phase"> · {{ model.phase }}</template></small></div>
      <div class="u3-layers"><span v-for="x in layers" :key="x.i" :class="{ on: x.on, none: !x.n }" :style="{ '--c': x.c }"><i></i>{{ x.t }}</span></div>
    </div>
    <div class="u3-tools">
      <span v-if="hoverName" class="u3-hov">{{ hoverName }} · 点击看明细</span>
      <button class="u3-btn click" :title="isFs ? '退出全屏（Esc）' : '全屏'" @click="toggleFs">{{ isFs ? '✕ 退出' : '⛶ 全屏' }}</button>
    </div>
    <div v-if="!isFs" class="u3-hint">拖动旋转 · 滚轮缩放 · 右键平移 · 点行星看明细 · 「播放一生」全屏逐层点亮</div>
    <transition-group name="u3-cap" tag="div" class="u3-caps">
      <div v-for="c in caps" :key="c.id" class="u3-cap" :class="{ big: c.big }" :style="{ '--c': c.col }"><b>{{ c.t }}</b><span v-if="c.sub">{{ c.sub }}</span></div>
    </transition-group>
    <transition name="q-fade">
      <div v-if="summary" class="u3-sum">
        <div class="u3-sum-t">{{ summary.t }}</div>
        <div class="u3-sum-g"><div v-for="x in summary.items" :key="x.k"><b>{{ fmt(x.n) }}</b><span>{{ x.label }}</span></div></div>
        <div class="u3-sum-m"><span v-for="m in summary.ms" :key="m[1]" :style="{ color: m[2] }">{{ m[0] }} {{ m[1] }}</span></div>
        <div class="u3-sum-h">拖动时间轴回看任何一年 · 再按「播放」从头看一遍</div>
      </div>
    </transition>
    <div v-if="isFs" class="u3-tl">
      <button class="u3-play click" @click="emit('play')">{{ playing ? '❚❚' : '▶' }}</button>
      <div class="u3-yr">{{ year }}</div>
      <div class="u3-track">
        <div class="u3-bars"><i v-for="b in bars" :key="b.y" :class="{ on: b.y <= year }" :style="{ height: b.h + '%' }"></i></div>
        <div class="u3-ms"><span v-for="m in msMarks" :key="m[1]" :class="{ on: m[0] <= year }" :style="{ left: pos(m[0]), '--c': m[2] }" :title="m[0] + ' ' + m[1]"></span></div>
        <input type="range" :min="model.yMin" :max="model.yMax" step="1" :value="Math.max(model.yMin, year)" @input="emit('seek', +$event.target.value)" />
        <div class="u3-ends"><span>{{ model.yMin }}</span><span class="u3-info">{{ info }}</span><span>{{ model.yMax }}</span></div>
      </div>
    </div>
  </div>
</template>

<style>
.u3{position:relative;height:720px;background:#010208;overflow:hidden;color:#dfe6f2;user-select:none}
.u3-box{position:absolute;inset:0}
.u3-cv{display:block;width:100%!important;height:100%!important;outline:none}
.u3-labs{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.u3-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(0,0,6,.55) 100%)}
.u3-lab{position:absolute;left:0;top:0;white-space:nowrap;font-size:11.5px;color:#d8e1f0;letter-spacing:.03em;text-shadow:0 0 3px #010208,0 0 8px #010208;will-change:transform,opacity;transition:color .2s}
.u3-lab b{font-weight:500}
.u3-lab span{margin-left:5px;color:#8fa0bd;font-family:var(--mono,ui-monospace,monospace);font-size:10.5px}
.u3-lab.hi{color:#fff;font-size:13px}
.u3-lab.hi span{color:#cfe0ff}
.u3-ringlab{position:absolute;left:0;top:0;white-space:nowrap;font-size:10.5px;letter-spacing:.42em;text-shadow:0 0 10px currentColor;will-change:transform,opacity}
.u3-clab{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;text-shadow:0 0 6px #010208,0 0 14px #010208}
.u3-clab b{display:block;font-size:17px;font-weight:600;color:#fff;letter-spacing:.08em}
.u3-clab span{font-size:11px;color:#8fd9cb;letter-spacing:.06em}
.u3-hud{position:absolute;left:18px;top:14px;pointer-events:none;text-shadow:0 0 6px #010208}
.u3-hud-t{font-size:10.5px;letter-spacing:.34em;color:#62d6c8}
.u3-hud-n{font-size:20px;font-weight:600;color:#fff;margin-top:3px}
.u3-hud-n small{font-size:12px;font-weight:400;color:#a3b6b3;margin-left:6px}
.u3-layers{display:flex;flex-direction:column;gap:5px;margin-top:12px;font-size:11.5px}
.u3-layers span{display:flex;align-items:center;gap:7px;color:#56706c;transition:color .6s}
.u3-layers span i{width:8px;height:8px;border-radius:50%;border:1px solid var(--c);opacity:.5;transition:all .6s}
.u3-layers span.on{color:#dfe6f2}
.u3-layers span.on i{background:var(--c);opacity:1;box-shadow:0 0 8px var(--c)}
.u3-layers span.none{display:none}
.u3-tools{position:absolute;right:14px;top:12px;display:flex;gap:8px;align-items:center}
.u3-hov{font-size:12px;color:#d5fbf5;background:rgba(5,18,19,.72);border:1px solid rgba(130,205,195,.22);border-radius:8px;padding:3px 8px}
.u3-btn{border:1px solid rgba(130,205,195,.32);background:rgba(5,18,19,.72);color:#dfe6f2;border-radius:8px;padding:4px 11px;font-size:12.5px;cursor:pointer;backdrop-filter:blur(4px)}
.u3-btn:hover{border-color:rgba(98,214,200,.6)}
.u3-hint{position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:11.5px;color:#6f8582;pointer-events:none}
.u3-caps{position:absolute;left:50%;top:13%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;width:90%}
.u3-cap{text-align:center;text-shadow:0 0 12px #010208,0 0 3px #010208;padding:6px 40px;background:radial-gradient(ellipse at center,rgba(1,2,8,.62) 0%,rgba(1,2,8,.35) 45%,transparent 72%)}
.u3-cap b{display:block;font-size:17px;font-weight:500;letter-spacing:.14em;color:var(--c)}
.u3-cap span{display:block;font-size:12px;color:#93a0b5;margin-top:2px;letter-spacing:.06em}
.u3-cap.big b{font-size:24px;color:#fff;text-shadow:0 0 18px var(--c)}
.u3-cap-enter-active,.u3-cap-leave-active{transition:all .6s ease}
.u3-cap-leave-active{position:absolute}
.u3-cap-move{transition:transform .5s ease}
.u3-cap-enter-from{opacity:0;transform:translateY(10px);filter:blur(4px)}
.u3-cap-leave-to{opacity:0;transform:translateY(-8px)}
.u3-sum{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(4,16,17,.74);border:1px solid rgba(130,205,195,.22);border-radius:16px;padding:22px 28px;backdrop-filter:blur(8px);text-align:center;max-width:min(720px,90%);box-shadow:0 0 60px rgba(94,234,212,.08)}
.u3-sum-t{font-size:20px;font-weight:600;color:#fff;letter-spacing:.06em}
.u3-sum-g{display:grid;grid-template-columns:repeat(4,minmax(96px,auto));justify-content:center;gap:12px 26px;margin:16px 0 12px}
.u3-sum-g div{display:grid}
.u3-sum-g b{font-size:22px;font-weight:600;color:#5eead4;font-family:var(--mono,ui-monospace,monospace)}
.u3-sum-g span{font-size:11.5px;color:#a3b6b3}
.u3-sum-m{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;font-size:12px}
.u3-sum-h{margin-top:12px;font-size:11.5px;color:#6f8582}
.u3-tl{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;gap:16px;padding:18px 28px 16px;background:linear-gradient(to top,rgba(1,2,8,.92),rgba(1,2,8,0))}
.u3-play{width:44px;height:44px;border-radius:50%;border:1px solid rgba(98,214,200,.5);background:rgba(16,48,46,.8);color:#fff;font-size:15px;cursor:pointer;flex:none;box-shadow:0 0 18px rgba(96,165,250,.25)}
.u3-yr{font-size:40px;font-weight:600;color:#fff;font-family:var(--mono,ui-monospace,monospace);line-height:1;min-width:110px;text-shadow:0 0 18px rgba(94,234,212,.45)}
.u3-track{flex:1;min-width:0;position:relative}
.u3-bars{display:flex;align-items:flex-end;gap:1px;height:30px}
.u3-bars i{flex:1;background:rgba(130,205,195,.14);border-radius:1px 1px 0 0;min-height:1px;transition:background .4s}
.u3-bars i.on{background:#60a5fa;box-shadow:0 0 6px rgba(96,165,250,.6)}
.u3-ms{position:relative;height:10px}
.u3-ms span{position:absolute;top:2px;width:8px;height:8px;margin-left:-4px;border-radius:50%;border:1px solid var(--c);transition:all .4s}
.u3-ms span.on{background:var(--c);box-shadow:0 0 8px var(--c)}
.u3-track input[type=range]{width:100%;margin:2px 0 0;accent-color:#5eead4}
.u3-ends{display:flex;justify-content:space-between;gap:10px;font-size:11px;color:#6f8582}
.u3-info{color:#93a0b5;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 全屏：原生全屏与退回方式（铺满窗口）共用 */
.u3:fullscreen,.u3.u3-fs{height:100%;width:100%;border-radius:0}
.u3:-webkit-full-screen{height:100%;width:100%}
.u3.u3-fb{position:fixed;inset:0;z-index:9999;height:auto}
.u3.u3-fs .u3-caps{top:16%}
.u3.u3-fs .u3-cap b{font-size:20px}
.u3.u3-fs .u3-cap.big b{font-size:30px}
.u3.u3-fs .u3-lab{font-size:12.5px}
@media (prefers-reduced-motion:reduce){.u3-cap-enter-active,.u3-cap-leave-active{transition:none}}
</style>
