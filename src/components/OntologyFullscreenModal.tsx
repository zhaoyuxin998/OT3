import { ArrowRight, Eye, Orbit, RotateCcw, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmt, ONTOLOGY_MODEL } from '../data/ontologyData';
import GalaxyTooltipCard from './GalaxyTooltipCard';
import PharmaGalaxy3D, { type GalaxyTooltip } from './PharmaGalaxy3D';

interface OntologyFullscreenModalProps {
  initialNode?: string | null;
  initialDom?: string | null;
  onClose: () => void;
}

export function OntologyFullscreenModal({
  initialNode = null,
  initialDom = null,
  onClose,
}: OntologyFullscreenModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialNode);
  const [focusDom, setFocusDom] = useState<string | null>(initialDom);
  const [scope, setScope] = useState<'top' | 'all'>('top');
  const [flow, setFlow] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [tip, setTip] = useState<GalaxyTooltip | null>(null);
  const [targetAnchor, setTargetAnchor] = useState<{ x: number; y: number; r: number } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 1200, h: 720 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => {
      setStageSize({
        w: Math.max(1, el.clientWidth),
        h: Math.max(1, el.clientHeight),
      });
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const selectedInfo = useMemo(() => {
    if (!selectedId || !ONTOLOGY_MODEL.byId[selectedId]) return null;
    const node = ONTOLOGY_MODEL.byId[selectedId];
    const dom = ONTOLOGY_MODEL.domOf[node.dom];
    const rels = ONTOLOGY_MODEL.links
      .filter((l) => l.f === node.id || l.t === node.id)
      .sort((a, b) => Number(a.p) - Number(b.p) || b.n - a.n)
      .slice(0, 6);
    return { node, dom, rels };
  }, [selectedId]);

  const focusedDomainInfo = useMemo(() => {
    if (!focusDom || !ONTOLOGY_MODEL.domOf[focusDom] || selectedId) return null;
    return ONTOLOGY_MODEL.domOf[focusDom];
  }, [focusDom, selectedId]);

  const handleReset = () => {
    setSelectedId(null);
    setFocusDom(null);
    setTargetAnchor(null);
    setResetSignal((n) => n + 1);
  };

  return (
    <div
      className="ontology-modal-backdrop fixed inset-0 z-50 flex flex-col bg-[#0B192C]/92 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="三维本体星图全景弹窗"
    >
      <div className="ontology-center-expand flex h-full w-full flex-col bg-[#0B192C]">
        {/* Top Compact Floating Toolbar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#081322]/90 px-4 py-2.5 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-white sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-[#33D2CF]" aria-hidden="true" />
              <span>医药本体三维星图</span>
            </span>
            <span className="font-mono-num text-[11px] text-[#33D2CF]">
              {ONTOLOGY_MODEL.nodes.length} 类对象 · {fmt(ONTOLOGY_MODEL.stat.objs)} 实体 ·{' '}
              {fmt(ONTOLOGY_MODEL.stat.rels)} 关系
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                autoRotate
                  ? 'bg-[#0B9E9B]/25 text-[#33D2CF] ring-1 ring-[#33D2CF]/40'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span>自动旋转</span>
            </button>

            <button
              type="button"
              onClick={() => setFlow((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                flow
                  ? 'bg-[#5B57D9]/25 text-[#A8A9FA] ring-1 ring-[#A8A9FA]/40'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>光点流动</span>
            </button>

            <button
              type="button"
              onClick={() => setScope((s) => (s === 'top' ? 'all' : 'top'))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{scope === 'top' ? '最强 80 条' : '全部关系'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>回到全景</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭三维本体星图弹窗"
              className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:border-[#33D2CF]/50 hover:bg-white/15"
            >
              <X className="h-3.5 w-3.5" />
              <span>关闭</span>
            </button>
          </div>
        </div>

        {/* Full-Screen Unobstructed 3D Stage */}
        <div ref={stageRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
          <PharmaGalaxy3D
            model={ONTOLOGY_MODEL}
            selectedId={selectedId}
            focusDom={focusDom}
            scope={scope}
            flow={flow}
            autoRotate={autoRotate}
            zoomEnabled={true}
            skipIntro={true}
            scaleFactor={1.58}
            viewOffsetX={0}
            viewOffsetY={0}
            labelVariant="modal"
            resetSignal={resetSignal}
            onPick={(id) => {
              setSelectedId(id);
              if (!id) {
                setFocusDom(null);
                setTargetAnchor(null);
              }
            }}
            onEmptyClick={onClose}
            onFocusDom={(d) => {
              setSelectedId(null);
              setFocusDom((prev) => {
                const next = prev === d ? null : d;
                if (!next) setTargetAnchor(null);
                return next;
              });
            }}
            onHoverTip={setTip}
            onTargetScreenPos={setTargetAnchor}
          />

        <GalaxyTooltipCard
          tip={tip && tip.id === selectedId ? null : tip}
          model={ONTOLOGY_MODEL}
          containerWidth={stageSize.w}
          containerHeight={stageSize.h}
        />

        {/* Selected Node Floating Card anchored to bottom-right of selected node */}
        {selectedInfo && (() => {
          const cardW = 256;
          const cardEstH = 112 + selectedInfo.rels.length * 26;
          const ax = targetAnchor ? targetAnchor.x : stageSize.w * 0.5;
          const ay = targetAnchor ? targetAnchor.y : stageSize.h * 0.48;
          const ar = targetAnchor ? targetAnchor.r : 16;
          const rightPref = ax + Math.max(16, ar + 14);
          const left =
            rightPref + cardW <= stageSize.w - 16
              ? rightPref
              : Math.max(16, Math.min(ax - cardW - Math.max(16, ar + 14), stageSize.w - cardW - 16));
          const topPref = ay + Math.max(12, ar * 0.45 + 10);
          const top = Math.max(16, Math.min(topPref, Math.max(16, stageSize.h - cardEstH - 52)));
          return (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              style={{ left: `${left}px`, top: `${top}px` }}
              className="pointer-events-auto absolute z-20 w-64 rounded-xl border border-[#33D2CF]/35 bg-[#081322]/92 p-3.5 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: selectedInfo.dom.c }}
                  />
                  <span>{selectedInfo.dom.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setTargetAnchor(null);
                  }}
                  className="cursor-pointer text-[11px] text-slate-400 hover:text-white"
                >
                  清除
                </button>
              </div>
              <div className="mt-1 text-sm font-bold text-white">
                {selectedInfo.node.l}
              </div>
              <div className="font-mono-num text-[10.5px] text-slate-400">
                {selectedInfo.node.id} ·{' '}
                {selectedInfo.node.p
                  ? '规划中'
                  : `${fmt(selectedInfo.node.n)} 个对象`}
              </div>
              <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
                {selectedInfo.rels.map((r) => {
                  const otherId = r.f === selectedInfo.node.id ? r.t : r.f;
                  const other = ONTOLOGY_MODEL.byId[otherId];
                  return (
                    <button
                      key={r.k}
                      type="button"
                      onClick={() => setSelectedId(otherId)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-0.5 text-left text-[11.5px] text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <span className="inline-flex items-center gap-1 truncate">
                        <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">
                          {other?.l}（{r.l}）
                        </span>
                      </span>
                      <span className="font-mono-num shrink-0 text-[10.5px] text-[#33D2CF]">
                        {r.p ? '规划' : fmt(r.n)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Selected Domain Floating Pill anchored to bottom-right of selected cluster */}
        {focusedDomainInfo && (() => {
          const pillW = 240;
          const pillH = 56;
          const ax = targetAnchor ? targetAnchor.x : stageSize.w * 0.5;
          const ay = targetAnchor ? targetAnchor.y : stageSize.h * 0.48;
          const ar = targetAnchor ? targetAnchor.r : 24;
          const rightPref = ax + Math.max(16, ar * 0.45 + 12);
          const left =
            rightPref + pillW <= stageSize.w - 16
              ? rightPref
              : Math.max(16, Math.min(ax - pillW - Math.max(16, ar * 0.45 + 12), stageSize.w - pillW - 16));
          const topPref = ay + Math.max(12, ar * 0.35 + 10);
          const top = Math.max(16, Math.min(topPref, Math.max(16, stageSize.h - pillH - 52)));
          return (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              style={{ left: `${left}px`, top: `${top}px` }}
              className="pointer-events-auto absolute z-20 flex items-center gap-2.5 rounded-xl border border-[#33D2CF]/35 bg-[#081322]/92 px-3.5 py-2 shadow-xl backdrop-blur-xl"
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: focusedDomainInfo.c }}
              />
              <div className="text-[11.5px]">
                <div className="font-semibold text-white">{focusedDomainInfo.name}</div>
                <div className="font-mono-num text-[10.5px] text-slate-300">
                  {focusedDomainInfo.k} 类物化本体 · {fmt(focusedDomainInfo.n)} 对象
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFocusDom(null);
                  setTargetAnchor(null);
                }}
                className="ml-2 cursor-pointer text-[11px] text-slate-400 hover:text-white"
              >
                清除
              </button>
            </div>
          );
        })()}

        <div className="pointer-events-none absolute bottom-4 right-5 rounded-lg border border-white/10 bg-[#081322]/80 px-3 py-1.5 text-[10.5px] text-slate-300 backdrop-blur-md">
          左键拖拽 360° 旋转 · 滚轮缩放 · 右键平移 · 点击星体查看邻居关联 · 点击背景或按 ESC 关闭
        </div>
      </div>
      </div>
    </div>
  );
}
