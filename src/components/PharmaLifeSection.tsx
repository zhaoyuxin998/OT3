import { ArrowDown, Pause } from 'lucide-react';
import { type CSSProperties, forwardRef, type Ref, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FLAGSHIP_DRUGS,
  type FlagshipDrugId,
  getPharmaUniverseModel,
  type PharmaPlanetNode,
} from '../data/pharmaLifeDemo';
import { PharmaUniverseCanvas } from './PharmaUniverseCanvas';

export interface PharmaLifeSectionProps {
  onScrollToNext: () => void;
  revealed?: boolean;
  revealTargetRef?: Ref<HTMLDivElement>;
}

export const PharmaLifeSection = forwardRef<HTMLElement, PharmaLifeSectionProps>(
  function PharmaLifeSection({ onScrollToNext, revealed = true, revealTargetRef }, forwardedRef) {
    const localSectionRef = useRef<HTMLElement | null>(null);
    const setSectionRef = useCallback(
      (node: HTMLElement | null) => {
        localSectionRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef],
    );

    const [drugId, setDrugId] = useState<FlagshipDrugId>('pembrolizumab');
    const model = useMemo(() => getPharmaUniverseModel(drugId), [drugId]);

    const [year, setYear] = useState<number>(() => model.yMax);
    const [playing, setPlaying] = useState(false);
    const [inViewport, setInViewport] = useState(false);
    const [selectedPlanet, setSelectedPlanet] = useState<PharmaPlanetNode | null>(null);
    const [activeRingIdx, setActiveRingIdx] = useState<number | null>(null);

    // Pause both RAF rendering and year playback whenever the section leaves the viewport
    useEffect(() => {
      const el = localSectionRef.current;
      if (!el || typeof IntersectionObserver === 'undefined') {
        setInViewport(true);
        return;
      }
      const io = new IntersectionObserver(
        ([entry]) => {
          const visible = entry.isIntersecting;
          setInViewport(visible);
          if (!visible) {
            setPlaying(false);
          }
        },
        { threshold: 0.08 },
      );
      io.observe(el);
      return () => io.disconnect();
    }, []);

    // Sync year to full extent whenever switching drugs
    const handleSelectDrug = useCallback((nextId: FlagshipDrugId) => {
      if (nextId === drugId) return;
      const nextModel = getPharmaUniverseModel(nextId);
      setPlaying(false);
      setSelectedPlanet(null);
      setActiveRingIdx(null);
      setDrugId(nextId);
      setYear(nextModel.yMax);
    }, [drugId]);

    const isBusyYear = useCallback(
      (y: number) =>
        model.ms.some((m) => m[0] === y) ||
        model.rings.some(
          (R) => R.lit === y || R.planets.some((p) => p.itemLit.includes(y)),
        ),
      [model],
    );

    // Year-by-year lifecycle playback timer
    useEffect(() => {
      if (!playing || !inViewport) return;
      if (year >= model.yMax) {
        setPlaying(false);
        return;
      }
      const nextY = year + 1;
      const delay = isBusyYear(nextY) ? 950 : 380;
      const timer = window.setTimeout(() => {
        setYear(nextY);
      }, delay);
      return () => window.clearTimeout(timer);
    }, [playing, inViewport, year, model.yMax, isBusyYear]);

    const handleTogglePlay = useCallback(() => {
      if (playing) {
        setPlaying(false);
        return;
      }
      setSelectedPlanet(null);
      setActiveRingIdx(null);
      if (year >= model.yMax) {
        setYear(model.yMin);
      }
      setPlaying(true);
    }, [playing, year, model.yMax, model.yMin]);

    const handleSeek = useCallback((nextYear: number) => {
      setPlaying(false);
      setYear(Math.max(model.yMin, Math.min(model.yMax, nextYear)));
    }, [model.yMin, model.yMax]);

    const handleToggleRing = useCallback(
      (ri: number) => {
        const ring = model.rings[ri];
        if (!ring || !ring.planets.length) return;
        if (activeRingIdx === ri) {
          setActiveRingIdx(null);
          setSelectedPlanet(null);
        } else {
          setActiveRingIdx(ri);
          const leadPlanet =
            ring.planets.slice().sort((a, b) => b.cnt - a.cnt)[0] ?? null;
          setSelectedPlanet(leadPlanet);
        }
      },
      [model.rings, activeRingIdx],
    );

    const bars = useMemo(() => {
      const vals = Object.values(model.hist);
      const maxVal = Math.max(1, ...vals);
      const out: Array<{ y: number; h: number }> = [];
      for (let y = model.yMin; y <= model.yMax; y++) {
        out.push({ y, h: Math.max(6, ((model.hist[y] || 0) / maxVal) * 100) });
      }
      return out;
    }, [model]);

    const activeMilestoneSummary = useMemo(() => {
      const passed = model.ms.filter((m) => m[0] <= year);
      if (!passed.length) return `${model.en} 早期靶点与分子探索`;
      return passed[passed.length - 1][1];
    }, [model.ms, model.en, year]);

    return (
      <section
        id="chapter-pharma-life"
        ref={setSectionRef}
        data-revealed={revealed ? 'true' : 'false'}
        aria-label="第 5 屏：医药本体动态切片 · 一个药的宇宙"
        className="scroll-reveal-group relative mx-auto flex min-h-screen max-w-7xl items-center px-5 md:px-10 py-16 md:py-20"
      >
        <div ref={revealTargetRef} className="w-full space-y-5">
          {/* Top Intro Header + 3 Flagship Drug Switchers (single-line full-width subtitle on desktop) */}
          <div className="pointer-events-auto space-y-2.5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div
                  style={{ '--reveal-delay': '0ms' } as CSSProperties}
                  className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-semibold text-[#33D2CF]"
                >
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA]"
                    aria-hidden="true"
                  />
                  <span>医药本体动态切片 · 一个药的宇宙</span>
                </div>
                <h2
                  style={{ '--reveal-delay': '120ms' } as CSSProperties}
                  className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white"
                >
                  以单药为锚点，穿透全生命周期证据网
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="切换代表性药物宇宙"
                style={{ '--reveal-delay': '200ms' } as CSSProperties}
                className="scroll-reveal-tier glass-panel-subtle p-1.5 rounded-xl inline-flex flex-wrap items-center gap-1 self-start lg:self-auto shrink-0"
              >
                {FLAGSHIP_DRUGS.map((drug) => {
                  const selected = drug.id === drugId;
                  return (
                    <button
                      key={drug.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      title={`${drug.cnName} · ${drug.mechanismTag}`}
                      onClick={() => handleSelectDrug(drug.id)}
                      className={`aimed-press px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA] text-[#06182C] font-semibold'
                          : 'text-slate-100 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {drug.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p
              style={{ '--reveal-delay': '220ms' } as CSSProperties}
              className="scroll-reveal-tier text-xs sm:text-sm text-slate-200 leading-relaxed lg:whitespace-nowrap"
            >
              承接上述亿级数据底座，以真实药物为例，将专利、临床、注册与医学网络映射为五条关联轨道，动态回溯一款药的完整演进。
            </p>
          </div>

          {/* Open Seamless 3D Single-Drug Universe Stage */}
          <div
            style={{ '--reveal-delay': '320ms' } as CSSProperties}
            className="scroll-reveal-tier pointer-events-auto relative"
          >
            <PharmaUniverseCanvas
              model={model}
              year={year}
              playing={playing}
              active={inViewport}
              activeRingIdx={activeRingIdx}
              selectedPlanet={selectedPlanet}
              onSelectPlanet={(pl) => {
                setSelectedPlanet(pl);
                setActiveRingIdx(pl ? pl.ringIdx : null);
              }}
            />
          </div>

          {/* Bottom Floating Control Strip: 5-Orbit Legend + Year Timeline + Downward Guide */}
          <div
            style={{ '--reveal-delay': '460ms' } as CSSProperties}
            className="scroll-reveal-tier pointer-events-auto glass-panel-subtle rounded-2xl px-4 py-3.5 sm:px-6 sm:py-4 space-y-3.5"
          >
            {/* Row 1: Five-Track Orbit Legend + Downward Guide Link */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div
                className="flex flex-wrap items-center gap-x-5 gap-y-2"
                aria-label="五段轨道图例"
              >
                {model.rings.map((ring) => {
                  const isLit = ring.lit !== null && ring.lit <= year;
                  const isSelected = activeRingIdx === ring.ri;
                  return (
                    <button
                      key={ring.ri}
                      type="button"
                      onClick={() => handleToggleRing(ring.ri)}
                      className={`inline-flex items-center gap-2 text-xs transition-opacity cursor-pointer ${
                        isSelected
                          ? 'text-white font-semibold'
                          : isLit
                            ? 'text-slate-200 hover:text-white'
                            : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0 transition-transform"
                        style={{
                          backgroundColor: ring.col,
                          opacity: isLit ? 1 : 0.35,
                          boxShadow: isLit ? `0 0 8px ${ring.col}` : 'none',
                          transform: isSelected ? 'scale(1.25)' : 'scale(1)',
                        }}
                        aria-hidden="true"
                      />
                      <span>{ring.title}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onScrollToNext}
                className="inline-flex items-center gap-1.5 self-start lg:self-auto text-xs font-medium text-[#33D2CF] hover:text-[#7CE7E5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>查看基于此图谱的业务复核路径</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Row 2: Play Lifecycle Button + Year Readout + Scrubber Timeline */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <div className="flex items-center gap-3.5 shrink-0">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className={`aimed-press inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    playing
                      ? 'bg-[#33D2CF]/20 border border-[#33D2CF]/60 text-white hover:bg-[#33D2CF]/30'
                      : 'bg-gradient-to-r from-[#33D2CF] to-[#2BB8BA] hover:from-[#5CE0DD] hover:to-[#3AC7C8] text-[#06182C]'
                  }`}
                >
                  {playing ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>暂停演进</span>
                    </>
                  ) : (
                    <span>▶ 播放一生</span>
                  )}
                </button>

                <div className="font-mono-num text-2xl sm:text-[26px] font-bold tracking-tight text-white tabular-nums leading-none min-w-[66px]">
                  {year}
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-end gap-[2px] h-4 mb-1" aria-hidden="true">
                  {bars.map((b) => (
                    <span
                      key={b.y}
                      style={{ height: `${b.h}%` }}
                      className={`flex-1 rounded-t-[1px] transition-colors ${
                        b.y === year
                          ? 'bg-[#5eead4]'
                          : b.y < year
                            ? 'bg-[#60a5fa]/65'
                            : 'bg-white/12'
                      }`}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  aria-label="演进年份时间轴"
                  min={model.yMin}
                  max={model.yMax}
                  step={1}
                  value={year}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="w-full h-1.5 accent-[#33D2CF] cursor-pointer"
                />
                <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-slate-400">
                  <span className="font-mono-num tabular-nums">{model.yMin}</span>
                  <span className="truncate text-slate-300">
                    {model.name} · {activeMilestoneSummary}
                  </span>
                  <span className="font-mono-num tabular-nums">{model.yMax}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  },
);
