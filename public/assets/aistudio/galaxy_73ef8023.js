// 医药本体星图（二维星盘、三维星系共用）：业务域顺序与配色、由规格算出的类型 / 关系 / 业务域。
// 配色：14 个业务域同一组等亮度色（OKLCH L 0.60 / 0.665 交替、C 0.15），按「环上相邻扇区色相差最大」排；
// 相邻对在色觉缺陷模拟下 ΔE ≥ 8、与深色舞台对比 ≥ 3:1（dataviz 校验脚本跑过，含首尾相接）。浅色页面里的同一组色在 web/style.css 的 --sg-d-*。
export const ORDER = ['rd', 'biomed', 'clinical', 'ip', 'market', 'cmc', 'policy', 'content', 'network', 'party', 'capital', 'event', 'tech', 'device', 'chain', 'hub']
export const COL = {
  rd: '#049392', biomed: '#be71c9', clinical: '#9b7c03', ip: '#13a4c5', market: '#be558f', cmc: '#8e9e0e', policy: '#0986d3', content: '#e06877',
  network: '#41963d', party: '#738cef', capital: '#c85b33', event: '#01ad84', tech: '#8b69ce', device: '#cf7e0c', chain: '#7f8aa3', hub: '#8b93a1',
}
// 规格里几个按名称会归错域的类型（与 11-11 三维星图一致）
const FIX = { RwdSource: 'clinical', ToxicityResult: 'biomed', DrugEvent: 'rd', IpIntel: 'ip', TcmMaterial: 'rd', TcmFormulation: 'rd', Grant: 'biomed' }

export const fmt = (n) => (n >= 1e8 ? (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + ' 亿' : n >= 1e4 ? (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' 万' : (n || 0).toLocaleString())
export const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
// 向白提亮（发光、高亮用；身份仍由原色承担）
export const tint = (hex, k) => { const [r, g, b] = rgb(hex); return `rgb(${Math.round(r + (255 - r) * k)},${Math.round(g + (255 - g) * k)},${Math.round(b + (255 - b) * k)})` }
export const lg = (n) => Math.log10((n || 0) + 1)

// D = App.ontoDomains（web/js/schema.js：DOMAIN 名称、DOM_OF 归域）
export function buildModel(spec, counts, rels, D) {
  const DM = (D && D.DOM_OF) || {}, DN = (D && D.DOMAIN) || {}
  const nodes = spec.object_types.map((t) => ({ id: t.key, l: t.label, p: t.status === 'planned', n: counts[t.key] || 0, dom: FIX[t.key] || DM[t.key] || 'party' }))
  nodes.forEach((n) => { if (!COL[n.dom]) n.dom = 'party' })
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
  const links = spec.link_types.filter((l) => byId[l.from] && byId[l.to])
    .map((l) => ({ f: l.from, t: l.to, l: l.label, p: l.status === 'planned', n: rels[l.key] || 0, sl: l.from === l.to }))   // sl＝自环（起点＝终点），画不出跨类型的线，Stage 里跳过、总数照算
  const draw = links.filter((l) => !l.sl)                                 // 星图只画两端不同的关系；自环不进 strong / pairs / 邻接
  const strong = new Set(draw.filter((l) => !l.p).sort((a, b) => b.n - a.n).slice(0, 80))
  // 同一对类型之间的多种关系合成一条边（二维用）；自环不在内
  const pm = new Map()
  draw.forEach((l) => {
    const k = l.f < l.t ? l.f + '|' + l.t : l.t + '|' + l.f
    let p = pm.get(k)
    if (!p) pm.set(k, (p = { a: l.f, b: l.t, n: 0, k: 0, p: true, strong: false }))
    p.n += l.n; p.k++; p.p = p.p && l.p; p.strong = p.strong || strong.has(l)
  })
  const pairs = [...pm.values()].sort((a, b) => a.n - b.n)
  const nbr = {}
  nodes.forEach((n) => (nbr[n.id] = new Set([n.id])))
  links.forEach((l) => { nbr[l.f].add(l.t); nbr[l.t].add(l.f) })
  const deg = {}
  links.forEach((l) => { if (l.sl) { deg[l.f] = (deg[l.f] || 0) + 1; return } deg[l.f] = (deg[l.f] || 0) + 1; deg[l.t] = (deg[l.t] || 0) + 1 })
  const doms = ORDER.filter((d) => nodes.some((n) => n.dom === d)).map((d) => {
    const ns = nodes.filter((n) => n.dom === d).sort((a, b) => a.p - b.p || b.n - a.n)
    return { d, name: (DN[d] || {}).name || d, c: COL[d], ns, k: ns.filter((n) => !n.p).length, kp: ns.filter((n) => n.p).length, n: ns.reduce((a, n) => a + n.n, 0) }
  })
  const domOf = Object.fromEntries(doms.map((x) => [x.d, x]))
  const stat = { doms: doms.length, types: nodes.filter((n) => !n.p).length, planned: nodes.filter((n) => n.p).length, objs: nodes.reduce((a, n) => a + n.n, 0), links: links.filter((l) => !l.p).length, rels: links.reduce((a, l) => a + l.n, 0) }
  return { nodes, byId, links, draw, strong, pairs, nbr, deg, doms, domOf, stat, maxN: Math.max(1, ...nodes.map((n) => n.n)), maxL: Math.max(1, ...draw.map((l) => l.n)), maxP: Math.max(1, ...pairs.map((p) => p.n)) }
}

// 当前该亮哪些类型：选中 / 悬停 → 它和邻居；聚焦业务域 → 这个域；否则全部
export const nodeOn = (M, id, s) => { const act = s.sel || s.hover; return act ? M.nbr[act].has(id) : s.focusDom ? M.byId[id].dom === s.focusDom : true }
