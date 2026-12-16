import type { GalaxyTooltip } from './PharmaGalaxy3D';
import type { OntologyModel } from '../data/ontologyData';

interface GalaxyTooltipCardProps {
  tip: GalaxyTooltip | null;
  model: OntologyModel;
  containerWidth: number;
  containerHeight: number;
}

export default function GalaxyTooltipCard({
  tip,
  model,
  containerWidth,
  containerHeight,
}: GalaxyTooltipCardProps) {
  if (!tip || !model.byId[tip.id]) return null;
  const node = model.byId[tip.id];
  const dom = model.domOf[node.dom];
  const degreeCount = model.deg[node.id] || 0;

  const left = Math.max(12, Math.min(tip.x + 16, Math.max(12, containerWidth - 248)));
  const top =
    tip.y > containerHeight - 140
      ? Math.max(12, tip.y - 118)
      : Math.max(12, tip.y + 18);

  return (
    <div
      className="pointer-events-none absolute z-30 min-w-[186px] max-w-[236px] rounded-lg border border-[#33D2CF]/35 bg-[#0B192C]/95 px-3 py-2.5 shadow-[0_14px_34px_rgba(3,10,20,0.72)]"
      style={{ left: `${left}px`, top: `${top}px` }}
    >
      {/* Row 1: Entity Chinese Name */}
      <div className="text-[13px] font-semibold leading-tight text-white">{node.l}</div>
      {/* Row 2: Entity Key */}
      <div className="mt-0.5 font-mono-num text-[11px] leading-tight text-slate-400">
        {node.id}
      </div>
      {/* Row 3: Business Domain */}
      <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-200">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: dom.c }}
        />
        <span>{dom.name}</span>
      </div>
      {/* Row 4: Object & Relationship Stats */}
      <div className="mt-1 font-mono-num text-[11.5px] text-slate-300">
        {node.p ? '规划中 · 暂未物化' : `对象 ${node.n.toLocaleString()}`} · {degreeCount} 种关系
      </div>
    </div>
  );
}
