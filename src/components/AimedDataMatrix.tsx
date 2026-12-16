import { type CSSProperties, type PointerEvent, useCallback, useRef } from 'react';
import type { DataMetricItem } from '../data/aimedContent';

export interface AimedDataMatrixProps {
  metrics: DataMetricItem[];
  subtitles: Record<string, string>;
  onSelectMetric: (metric: DataMetricItem) => void;
}

export function AimedDataMatrix({
  metrics,
  subtitles,
  onSelectMetric,
}: AimedDataMatrixProps) {
  const spotlightRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const pointerFineRef = useRef<boolean | null>(null);

  const isFinePointer = useCallback((e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return false;
    if (pointerFineRef.current === null && typeof window !== 'undefined') {
      pointerFineRef.current = window.matchMedia(
        '(hover: hover) and (pointer: fine)',
      ).matches;
    }
    return pointerFineRef.current ?? true;
  }, []);

  const syncSpotlightPosition = useCallback(
    (idx: number, e: PointerEvent<HTMLButtonElement>) => {
      if (!isFinePointer(e)) return;
      const spotlightEl = spotlightRefs.current[idx];
      if (!spotlightEl) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      spotlightEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    },
    [isFinePointer],
  );

  return (
    <div
      style={{ '--reveal-delay': '310ms' } as CSSProperties}
      className="scroll-reveal-tier pointer-events-auto glass-panel rounded-2xl overflow-hidden"
    >
      {/* 4x2 Hairline-Separated Matrix Ledger Matching AIMed Data Base */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white/[0.02]">
        {metrics.map((metric, idx) => (
          <button
            key={metric.id}
            type="button"
            onClick={() => onSelectMetric(metric)}
            onPointerEnter={(e) => syncSpotlightPosition(idx, e)}
            onPointerMove={(e) => syncSpotlightPosition(idx, e)}
            className={`aimed-matrix-cell relative overflow-hidden text-left p-6 sm:p-8 cursor-pointer flex flex-col justify-between border-white/12 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#33D2CF]/60 ${
              idx < 4 ? 'border-b' : ''
            } ${idx < 6 ? 'lg:border-b-0' : ''} ${
              idx < 4 ? 'lg:border-b' : ''
            } ${idx % 2 === 0 ? 'border-r' : ''} ${
              idx % 4 !== 3 ? 'lg:border-r' : 'lg:border-r-0'
            }`}
          >
            {/* Restrained mouse-following radial spotlight (GPU transform + opacity only) */}
            <span
              ref={(el) => {
                spotlightRefs.current[idx] = el;
              }}
              aria-hidden="true"
              className="aimed-matrix-spotlight pointer-events-none absolute -left-[140px] -top-[140px] h-[280px] w-[280px] rounded-full"
            />

            {/* Top & perimeter 1px low-saturation cyan highlight border reveal */}
            <span
              aria-hidden="true"
              className="aimed-matrix-edge pointer-events-none absolute inset-0"
            />

            <div
              style={{ '--reveal-delay': `${380 + idx * 75}ms` } as CSSProperties}
              className="scroll-reveal-tier relative z-10 flex flex-col justify-between gap-2 h-full"
            >
              <div className="aimed-matrix-metric inline-grid font-mono-num text-[26px] sm:text-4xl xl:text-[42px] font-extrabold tracking-tight tabular-nums leading-tight whitespace-nowrap">
                <span className="aimed-matrix-value-base col-start-1 row-start-1 text-[#33D2CF]">
                  {metric.value}
                </span>
                <span
                  aria-hidden="true"
                  className="aimed-matrix-value-grad col-start-1 row-start-1 bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA] bg-clip-text text-transparent"
                >
                  {metric.value}
                </span>
              </div>

              <div className="aimed-matrix-title text-sm sm:text-base font-semibold text-white">
                {metric.label}
              </div>

              <p className="text-xs text-slate-300/85 leading-relaxed">
                {subtitles[metric.id]}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
