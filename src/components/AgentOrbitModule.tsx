import { useState, type FormEvent } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import { AGENT_PRESETS, ORBIT_LAYERS, type AgentPreset } from '../data/websiteData';
import type { AppRoute } from './Navbar';

interface AgentOrbitModuleProps {
  onFocusGalaxyDom?: (dom: string) => void;
  onNavigate?: (route: AppRoute) => void;
}

export default function AgentOrbitModule({
  onFocusGalaxyDom,
  onNavigate,
}: AgentOrbitModuleProps) {
  const [activePreset, setActivePreset] = useState<AgentPreset>(AGENT_PRESETS[0]);
  const [customInput, setCustomInput] = useState('');
  const [customResult, setCustomResult] = useState<{
    query: string;
    summary: string;
    trace: { entity: string; type: string; relation: string }[];
  } | null>(null);
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);

  const selectPreset = (preset: AgentPreset) => {
    setActivePreset(preset);
    setCustomResult(null);
    onFocusGalaxyDom?.(preset.focusDom);
  };

  const handleAsk = (e: FormEvent) => {
    e.preventDefault();
    const q = customInput.trim();
    if (!q) return;
    setCustomResult({
      query: q,
      trace: [
        { entity: '语义实体解析', type: 'OntologyParser', relation: '匹配 101 类本体节点' },
        { entity: '多跳图谱检索', type: 'GraphTraversal', relation: '穿透 1,634 万+ 语义边' },
        { entity: '循证证据校验', type: 'EvidenceAligner', relation: '对齐说明书 / 临床试验实数' },
      ],
      summary: `已基于 AIMed 医药本体图谱对「${q}」完成语义对齐，关联靶点、临床试验终点、专利家族与上市准入路径，并在三维星图中同步定位对应核心星团。`,
    });
    onFocusGalaxyDom?.('rd');
  };

  const activeLayer = ORBIT_LAYERS[activeLayerIdx];

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-12">
      {/* Left: AIMed 智能体对话交互模组 */}
      <div className="flex flex-col justify-between rounded-xl border border-[#33D2CF]/20 bg-[#0D1E35]/92 p-6 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <div className="text-xs font-medium text-[#33D2CF]">AIMed 本体约束智能体</div>
              <h3 className="mt-1 text-xl font-bold text-white">循证推理对话工作台</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {AGENT_PRESETS.map((preset) => {
                const isActive = !customResult && activePreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0B9E9B]/25 text-[#33D2CF] ring-1 ring-[#33D2CF]/50'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {preset.tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Question Bubble */}
          <div className="mt-5 rounded-lg border border-[#A8A9FA]/25 bg-[#091526] px-4 py-3">
            <div className="text-[11px] font-medium text-[#A8A9FA]">当前检索问题</div>
            <div className="mt-1 text-sm font-medium text-white">
              {customResult ? customResult.query : activePreset.prompt}
            </div>
          </div>

          {/* Ontology Reasoning Trace */}
          <div className="mt-4">
            <div className="text-xs font-medium text-slate-400">本体多跳推理路径</div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {(customResult ? customResult.trace : activePreset.traceSteps).map((step, i) => (
                <div
                  key={step.entity + i}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#081322] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">{step.entity}</div>
                    <div className="mt-0.5 font-mono-num text-[11px] text-slate-400">
                      {step.type}
                    </div>
                  </div>
                  <div className="shrink-0 font-mono-num text-[11px] text-[#33D2CF]">
                    {step.relation}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Structured Evidence Output */}
          <div className="mt-4 rounded-lg border border-white/10 bg-[#081322]/90 p-4">
            <div className="text-xs font-semibold text-[#33D2CF]">循证结论摘要</div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
              {customResult ? customResult.summary : activePreset.summary}
            </p>
            {!customResult && (
              <div className="mt-3 grid grid-cols-3 gap-3 border-t border-white/10 pt-3">
                {activePreset.metrics.map((m) => (
                  <div key={m.label}>
                    <div className="font-mono-num text-base font-semibold text-white">
                      {m.value}
                    </div>
                    <div className="text-[11px] text-slate-400">{m.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Prompt Input */}
        <form onSubmit={handleAsk} className="mt-5 flex items-center gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="输入药物、靶点、临床适应症或专利检索问题…"
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#081322] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#33D2CF] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9] px-4 py-2.5 text-xs font-semibold text-white transition-transform hover:brightness-110 active:scale-[0.98]"
          >
            <span>发起推演</span>
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {/* Right: 同心轨道占位模组 (Concentric Orbit Architecture Module) */}
      <div className="flex flex-col justify-between rounded-xl border border-[#A8A9FA]/25 bg-[#0D1E35]/92 p-6 lg:col-span-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#A8A9FA]">系统架构层级</div>
            <h3 className="mt-1 text-xl font-bold text-white">AIMed 同心轨道协同模组</h3>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('/agents')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-medium text-[#33D2CF] hover:underline"
            >
              <span>架构详情</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Custom Concentric Orbital Ring Visual */}
        <div className="relative my-4 flex items-center justify-center">
          <svg
            viewBox="0 0 320 320"
            className="h-[250px] w-[250px] select-none sm:h-[270px] sm:w-[270px]"
            role="img"
            aria-label="AIMed 四层同心轨道架构图"
          >
            <defs>
              <radialGradient id="orbit-core-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#33D2CF" stopOpacity="0.35" />
                <stop offset="60%" stopColor="#5B57D9" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#0B192C" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="160" cy="160" r="150" fill="url(#orbit-core-glow)" />

            {[138, 108, 78, 48].map((radius, idx) => {
              const layerIdx = 3 - idx;
              const layer = ORBIT_LAYERS[layerIdx];
              const isSelected = activeLayerIdx === layerIdx;
              const strokeColor = layer.tone === 'mint' ? '#33D2CF' : '#A8A9FA';
              const angle = (-65 + idx * 78) * (Math.PI / 180);
              const px = 160 + Math.cos(angle) * radius;
              const py = 160 + Math.sin(angle) * radius;

              return (
                <g
                  key={layer.id}
                  className="cursor-pointer"
                  onClick={() => setActiveLayerIdx(layerIdx)}
                >
                  <circle
                    cx="160"
                    cy="160"
                    r={radius}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isSelected ? 2.2 : 1.1}
                    strokeOpacity={isSelected ? 0.95 : 0.35}
                    strokeDasharray={idx % 2 === 1 ? '6 5' : undefined}
                  />
                  <circle
                    cx={px}
                    cy={py}
                    r={isSelected ? 6.5 : 4.5}
                    fill={strokeColor}
                    stroke="#0B192C"
                    strokeWidth="2"
                  />
                  <text
                    x={160}
                    y={160 - radius + 14}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : '#94A3B8'}
                    fontSize="10"
                    fontWeight={isSelected ? 600 : 400}
                  >
                    {`R${layerIdx + 1}`}
                  </text>
                </g>
              );
            })}

            {/* Center Core */}
            <circle cx="160" cy="160" r="24" fill="#0B192C" stroke="#33D2CF" strokeWidth="1.6" />
            <text
              x="160"
              y="158"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="700"
            >
              AIMed
            </text>
            <text x="160" y="171" textAnchor="middle" fill="#33D2CF" fontSize="8.5">
              Ontology
            </text>
          </svg>
        </div>

        {/* Layer Selector + Active Details */}
        <div>
          <div className="grid grid-cols-4 gap-1.5">
            {ORBIT_LAYERS.map((layer, idx) => {
              const active = idx === activeLayerIdx;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setActiveLayerIdx(idx)}
                  className={`cursor-pointer rounded-md px-2 py-1.5 text-center text-xs font-medium transition-colors ${
                    active
                      ? layer.tone === 'mint'
                        ? 'bg-[#0B9E9B]/25 text-[#33D2CF] ring-1 ring-[#33D2CF]/50'
                        : 'bg-[#5B57D9]/25 text-[#A8A9FA] ring-1 ring-[#A8A9FA]/50'
                      : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  R{idx + 1} 层级
                </button>
              );
            })}
          </div>

          <div className="mt-3 rounded-lg border border-white/10 bg-[#081322] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-semibold ${
                  activeLayer.tone === 'mint' ? 'text-[#33D2CF]' : 'text-[#A8A9FA]'
                }`}
              >
                {activeLayer.ring} · {activeLayer.name}
              </span>
              <span className="font-mono-num text-[11px] text-slate-300">
                {activeLayer.nodesCount}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{activeLayer.desc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
