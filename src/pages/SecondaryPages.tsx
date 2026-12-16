import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, Orbit, RotateCcw, Search, Sparkles } from 'lucide-react';
import PharmaGalaxy3D, { type GalaxyTooltip } from '../components/PharmaGalaxy3D';
import GalaxyTooltipCard from '../components/GalaxyTooltipCard';
import AgentOrbitModule from '../components/AgentOrbitModule';
import type { AppRoute } from '../components/Navbar';
import { fmt, lg, ONTOLOGY_MODEL } from '../data/ontologyData';
import { CASE_LOGOS, COVERAGE_CARDS } from '../data/websiteData';

/* 1. /ontology — Full-Screen 3D Pharma Ontology Galaxy Explorer */
export function OntologyPage({
  initialDom,
  initialNode,
  onNavigate,
}: {
  initialDom?: string | null;
  initialNode?: string | null;
  onNavigate: (route: AppRoute) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(initialNode || null);
  const [focusDom, setFocusDom] = useState<string | null>(initialDom || null);
  const [scope, setScope] = useState<'top' | 'all'>('top');
  const [flow, setFlow] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [highlightEdge, setHighlightEdge] = useState<{ a: string; b: string } | null>(null);
  const [tip, setTip] = useState<GalaxyTooltip | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 800, h: 600 });

  useEffect(() => {
    setFocusDom(initialDom || null);
  }, [initialDom]);

  useEffect(() => {
    setSelectedId(initialNode || null);
  }, [initialNode]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setStageSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    setStageSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const domRank = useMemo(() => {
    const ds = [...ONTOLOGY_MODEL.doms].sort((a, b) => b.n - a.n);
    const mx = lg(Math.max(1, ...ds.map((x) => x.n)));
    return ds.map((x) => ({ x, w: x.n ? Math.max(4, (lg(x.n) / mx) * 100) : 0 }));
  }, []);

  const sidePanel = useMemo(() => {
    if (selectedId && ONTOLOGY_MODEL.byId[selectedId]) {
      const n = ONTOLOGY_MODEL.byId[selectedId];
      const rs = ONTOLOGY_MODEL.links
        .filter((l) => l.f === n.id || l.t === n.id)
        .sort((a, b) => Number(a.p) - Number(b.p) || b.n - a.n);
      const mx = lg(Math.max(1, ...rs.map((l) => l.n)));
      return {
        kind: 'node' as const,
        n,
        dom: ONTOLOGY_MODEL.domOf[n.dom],
        rows: rs.map((l) => {
          const o = l.f === n.id ? l.t : l.f;
          const other = ONTOLOGY_MODEL.byId[o];
          return {
            o,
            ol: other.l,
            out: l.f === n.id,
            l: l.l,
            p: l.p,
            n: l.n,
            w: l.p || !l.n ? 0 : Math.max(3, (lg(l.n) / mx) * 100),
            c: ONTOLOGY_MODEL.domOf[other.dom].c,
          };
        }),
      };
    }

    if (focusDom && ONTOLOGY_MODEL.domOf[focusDom]) {
      const d = ONTOLOGY_MODEL.domOf[focusDom];
      const mx = lg(Math.max(1, ...d.ns.map((n) => n.n)));
      return {
        kind: 'dom' as const,
        d,
        rows: d.ns.map((n) => ({
          n,
          w: n.p || !n.n ? 0 : Math.max(3, (lg(n.n) / mx) * 100),
        })),
      };
    }

    return {
      kind: 'top' as const,
      rows: ONTOLOGY_MODEL.links
        .filter((l) => !l.p)
        .sort((a, b) => b.n - a.n)
        .slice(0, 10)
        .map((l) => ({
          f: l.f,
          t: l.t,
          fl: ONTOLOGY_MODEL.byId[l.f].l,
          tl: ONTOLOGY_MODEL.byId[l.t].l,
          fc: ONTOLOGY_MODEL.domOf[ONTOLOGY_MODEL.byId[l.f].dom].c,
          tc: ONTOLOGY_MODEL.domOf[ONTOLOGY_MODEL.byId[l.t].dom].c,
          l: l.l,
          n: l.n,
        })),
    };
  }, [selectedId, focusDom]);

  const handleReset = () => {
    setSelectedId(null);
    setFocusDom(null);
    setHighlightEdge(null);
    setResetSignal((n) => n + 1);
  };

  return (
    <div className="min-h-[calc(100vh-68px)] bg-[#0B192C] px-4 py-4 sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>返回首页</span>
            </button>
            <span className="text-slate-600">|</span>
            <h1 className="text-base font-bold text-white sm:text-lg">
              医药本体三维星图实验室
            </h1>
            <span className="font-mono-num text-xs text-[#33D2CF]">
              {ONTOLOGY_MODEL.nodes.length} 类对象 · {fmt(ONTOLOGY_MODEL.stat.objs)} 实体 ·{' '}
              {fmt(ONTOLOGY_MODEL.stat.rels)} 关系
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                autoRotate
                  ? 'bg-[#0B9E9B]/25 text-[#33D2CF] ring-1 ring-[#33D2CF]/40'
                  : 'bg-white/5 text-slate-300'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span>自动旋转</span>
            </button>
            <button
              type="button"
              onClick={() => setFlow((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                flow
                  ? 'bg-[#5B57D9]/25 text-[#A8A9FA] ring-1 ring-[#A8A9FA]/40'
                  : 'bg-white/5 text-slate-300'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>光点流动</span>
            </button>
            <button
              type="button"
              onClick={() => setScope((s) => (s === 'top' ? 'all' : 'top'))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{scope === 'top' ? '最强 80 条' : '全部关系'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>回到全景</span>
            </button>
          </div>
        </div>

        {/* 3-Column Observatory Grid */}
        <div className="grid gap-3 lg:grid-cols-[248px_minmax(0,1fr)_300px]">
          {/* Left: Domain Rank */}
          <aside className="rounded-xl border border-white/10 bg-[#081322] p-3.5 lg:h-[calc(100vh-146px)] lg:overflow-y-auto">
            <div className="flex items-baseline justify-between border-b border-white/10 pb-2.5">
              <span className="text-xs font-semibold text-white">14 个业务域星团</span>
              <span className="text-[11px] text-slate-400">按对象数</span>
            </div>
            <ul className="mt-2.5 space-y-1">
              {domRank.map(({ x, w }) => {
                const active = focusDom === x.d;
                return (
                  <li key={x.d}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(null);
                        setFocusDom((prev) => (prev === x.d ? null : x.d));
                      }}
                      className={`grid w-full cursor-pointer grid-cols-[8px_1fr_42px_auto] items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'bg-[#0B9E9B]/20 text-white ring-1 ring-[#33D2CF]/40'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: x.c }}
                      />
                      <span className="truncate">{x.name}</span>
                      <span className="block h-1 overflow-hidden rounded-full bg-white/10">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${w}%`, backgroundColor: x.c }}
                        />
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-400">
                        {fmt(x.n)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Center: Full Interactive 3D Canvas */}
          <div
            ref={stageRef}
            className="relative h-[560px] overflow-hidden rounded-xl border border-[#33D2CF]/20 bg-[#0B192C] lg:h-[calc(100vh-146px)]"
          >
            <PharmaGalaxy3D
              model={ONTOLOGY_MODEL}
              selectedId={selectedId}
              focusDom={focusDom}
              scope={scope}
              flow={flow}
              autoRotate={autoRotate}
              zoomEnabled={true}
              highlightEdge={highlightEdge}
              resetSignal={resetSignal}
              onPick={(id) => {
                setHighlightEdge(null);
                setSelectedId(id);
              }}
              onFocusDom={(d) => {
                setSelectedId(null);
                setFocusDom((prev) => (prev === d ? null : d));
              }}
              onHoverTip={setTip}
            />
            <GalaxyTooltipCard
              tip={tip}
              model={ONTOLOGY_MODEL}
              containerWidth={stageSize.w}
              containerHeight={stageSize.h}
            />
            <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-white/10 bg-[#0B192C]/85 px-3 py-1.5 text-[11px] text-slate-400">
              左键拖拽旋转 · 滚轮缩放 · 右键平移 · 点击星体聚焦邻居关联
            </div>
          </div>

          {/* Right: Entity / Domain / Top Relations Inspector */}
          <aside className="rounded-xl border border-white/10 bg-[#081322] p-4 lg:h-[calc(100vh-146px)] lg:overflow-y-auto">
            {sidePanel.kind === 'node' ? (
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: sidePanel.dom.c }}
                  />
                  <span>{sidePanel.dom.name}</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-white">{sidePanel.n.l}</h2>
                <div className="font-mono-num text-xs text-slate-400">{sidePanel.n.id}</div>
                <div className="mt-3 font-mono-num text-2xl font-bold text-[#33D2CF]">
                  {sidePanel.n.p ? '规划中' : fmt(sidePanel.n.n)}
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    {sidePanel.rows.length} 种语义关系
                  </span>
                </div>

                <ul className="mt-4 space-y-1.5">
                  {sidePanel.rows.map((r, idx) => (
                    <li key={r.o + r.l + idx}>
                      <button
                        type="button"
                        onMouseEnter={() =>
                          setHighlightEdge({ a: sidePanel.n.id, b: r.o })
                        }
                        onMouseLeave={() => setHighlightEdge(null)}
                        onClick={() => setSelectedId(r.o)}
                        className="w-full cursor-pointer rounded-lg border border-white/5 bg-white/[0.02] p-2 text-left transition-colors hover:border-[#33D2CF]/40 hover:bg-white/[0.06]"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-1.5 truncate font-medium text-white">
                            <span className="text-slate-400">{r.out ? '→' : '←'}</span>
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: r.c }}
                            />
                            <span className="truncate">{r.ol}</span>
                          </span>
                          <span className="font-mono-num shrink-0 text-[11px] text-slate-300">
                            {r.p ? '规划' : fmt(r.n)}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{r.l}</div>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${r.w}%`, backgroundColor: r.c }}
                          />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 cursor-pointer text-xs font-medium text-[#33D2CF] hover:underline"
                >
                  ← 回到全景视角
                </button>
              </div>
            ) : sidePanel.kind === 'dom' ? (
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: sidePanel.d.c }}
                  />
                  <span>业务域星团</span>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-white">{sidePanel.d.name}</h2>
                <div className="mt-2 font-mono-num text-2xl font-bold text-white">
                  {fmt(sidePanel.d.n)}
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    {sidePanel.d.k} 个物化类型
                  </span>
                </div>
                <ul className="mt-4 space-y-1.5">
                  {sidePanel.rows.map((r) => (
                    <li key={r.n.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(r.n.id)}
                        className="w-full cursor-pointer rounded-lg border border-white/5 bg-white/[0.02] p-2 text-left hover:border-[#33D2CF]/40"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className={r.n.p ? 'text-slate-400' : 'font-medium text-white'}>
                            {r.n.l}
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-300">
                            {r.n.p ? '规划' : fmt(r.n.n)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${r.w}%`, backgroundColor: sidePanel.d.c }}
                          />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 cursor-pointer text-xs font-medium text-[#33D2CF] hover:underline"
                >
                  ← 回到全景视角
                </button>
              </div>
            ) : (
              <div>
                <div className="text-xs font-medium text-[#33D2CF]">全景关系洞察</div>
                <h2 className="mt-1 text-base font-bold text-white">最强的 10 种关系</h2>
                <p className="mt-1 text-xs text-slate-400">
                  点击星体或下方节点，即可飞跃至对应星团并展开全量语义连线。
                </p>
                <ol className="mt-4 space-y-2">
                  {sidePanel.rows.map((x, idx) => (
                    <li
                      key={x.f + x.t + idx}
                      onMouseEnter={() => setHighlightEdge({ a: x.f, b: x.t })}
                      onMouseLeave={() => setHighlightEdge(null)}
                      className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5 transition-colors hover:border-[#33D2CF]/35"
                    >
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="font-mono-num w-4 text-slate-500">{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedId(x.f)}
                          className="inline-flex cursor-pointer items-center gap-1 truncate font-medium text-white hover:text-[#33D2CF]"
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: x.fc }}
                          />
                          <span className="truncate">{x.fl}</span>
                        </button>
                        <span className="text-slate-500">→</span>
                        <button
                          type="button"
                          onClick={() => setSelectedId(x.t)}
                          className="inline-flex cursor-pointer items-center gap-1 truncate font-medium text-white hover:text-[#33D2CF]"
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: x.tc }}
                          />
                          <span className="truncate">{x.tl}</span>
                        </button>
                      </div>
                      <div className="mt-1 flex items-center justify-between pl-5 text-[11px] text-slate-400">
                        <span>{x.l}</span>
                        <span className="font-mono-num text-[#33D2CF]">{fmt(x.n)}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

/* 2. /agents — AIMed Multi-Agent Engine Page */
export function AgentsPage({
  onNavigate,
  onOpenDemo,
}: {
  onNavigate: (route: AppRoute, params?: { dom?: string }) => void;
  onOpenDemo: () => void;
}) {
  return (
    <div className="min-h-[calc(100vh-68px)] bg-[#0B192C] px-6 py-12">
      <div className="mx-auto max-w-7xl space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="text-xs font-semibold text-[#33D2CF]">AIMed 多智能体引擎</div>
            <h1 className="mt-1.5 text-3xl font-bold text-white">
              以医药本体为护栏的垂直领域智能体协同矩阵
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              将大语言模型的自然语言理解与 101 类医药本体图谱、1,634 万+ 语义关系深度耦合，支持多跳循证检索与结构化研报生成。
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDemo}
            className="cursor-pointer whitespace-nowrap rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9] px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110"
          >
            申请私有化智能体沙箱
          </button>
        </div>

        <AgentOrbitModule
          onFocusGalaxyDom={(dom) => onNavigate('/ontology', { dom })}
          onNavigate={(r) => onNavigate(r)}
        />
      </div>
    </div>
  );
}

/* 3. /coverage — Searchable 101 Object Types & Coverage Directory */
export function CoveragePage({
  onNavigate,
}: {
  onNavigate: (route: AppRoute, params?: { dom?: string; node?: string }) => void;
}) {
  const [query, setQuery] = useState('');
  const [domFilter, setDomFilter] = useState<string>('all');

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ONTOLOGY_MODEL.nodes
      .filter((n) => (domFilter === 'all' ? true : n.dom === domFilter))
      .filter((n) => (!q ? true : n.l.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)))
      .sort((a, b) => b.n - a.n);
  }, [query, domFilter]);

  return (
    <div className="min-h-[calc(100vh-68px)] bg-[#0B192C] px-6 py-12">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="text-xs font-semibold text-[#33D2CF]">全量数据覆盖目录</div>
            <h1 className="mt-1.5 text-3xl font-bold text-white">
              {ONTOLOGY_MODEL.nodes.length} 类医药本体实体与实时对象规模
            </h1>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索实体名称或英文 Key…"
              className="w-full rounded-lg border border-white/15 bg-[#081322] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#33D2CF] focus:outline-none"
            />
          </div>
        </div>

        {/* Coverage Cards Summary */}
        <div className="grid gap-4 md:grid-cols-3">
          {COVERAGE_CARDS.map((card) => (
            <button
              key={card.dom}
              type="button"
              onClick={() => setDomFilter((prev) => (prev === card.dom ? 'all' : card.dom))}
              className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                domFilter === card.dom
                  ? 'border-[#33D2CF] bg-[#0B9E9B]/15'
                  : 'border-white/10 bg-[#081322] hover:border-white/25'
              }`}
            >
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-white">{card.title}</span>
                <span className="font-mono-num text-sm font-semibold text-[#33D2CF]">
                  {card.totalText}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{card.subtitle}</p>
            </button>
          ))}
        </div>

        {/* Domain Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setDomFilter('all')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
              domFilter === 'all'
                ? 'bg-[#33D2CF]/20 text-[#33D2CF] ring-1 ring-[#33D2CF]/50'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            全部业务域 ({ONTOLOGY_MODEL.nodes.length})
          </button>
          {ONTOLOGY_MODEL.doms.map((d) => (
            <button
              key={d.d}
              type="button"
              onClick={() => setDomFilter(d.d)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
                domFilter === d.d
                  ? 'bg-[#5B57D9]/25 text-white ring-1 ring-[#A8A9FA]/60'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {d.name} ({d.ns.length})
            </button>
          ))}
        </div>

        {/* Entity Table */}
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#081322]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.03] text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">实体名称</th>
                <th className="px-4 py-3 font-medium">英文标识</th>
                <th className="px-4 py-3 font-medium">所属业务域</th>
                <th className="px-4 py-3 font-medium text-right">对象实数</th>
                <th className="px-4 py-3 font-medium text-right">关联关系数</th>
                <th className="px-4 py-3 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredNodes.map((n) => {
                const dom = ONTOLOGY_MODEL.domOf[n.dom];
                return (
                  <tr key={n.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">{n.l}</td>
                    <td className="font-mono-num px-4 py-3 text-slate-400">{n.id}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-300">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: dom.c }}
                        />
                        {dom.name}
                      </span>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right text-slate-200">
                      {n.p ? '规划中' : n.n.toLocaleString()}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right text-[#33D2CF]">
                      {ONTOLOGY_MODEL.deg[n.id] || 0}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate('/ontology', { node: n.id })}
                        className="inline-flex cursor-pointer items-center gap-1 text-[#A8A9FA] hover:underline"
                      >
                        <span>星图定位</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* 4. /cases — Anonymized Enterprise Case Studies */
export function CasesPage({ onOpenDemo }: { onOpenDemo: () => void }) {
  return (
    <div className="min-h-[calc(100vh-68px)] bg-[#0B192C] px-6 py-12">
      <div className="mx-auto max-w-7xl space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="text-xs font-semibold text-[#A8A9FA]">脱敏客户案例集</div>
            <h1 className="mt-1.5 text-3xl font-bold text-white">
              跨药企研发、临床中心与医药监管情报的规模化落地
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenDemo}
            className="cursor-pointer whitespace-nowrap rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9] px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110"
          >
            获取行业解决方案白皮书
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {CASE_LOGOS.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#081322] p-6"
            >
              <div>
                <div className="text-xs font-medium text-[#33D2CF]">{c.sector}</div>
                <h2 className="mt-1.5 text-lg font-bold text-white">{c.name}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{c.outcome}</p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                <span className="font-mono-num text-sm font-bold text-[#A8A9FA]">
                  {c.metric}
                </span>
                <button
                  type="button"
                  onClick={onOpenDemo}
                  className="cursor-pointer text-xs font-medium text-[#33D2CF] hover:underline"
                >
                  申请同类方案 →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
