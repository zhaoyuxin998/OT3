import { type CSSProperties, type PointerEvent, useCallback, useRef } from 'react';
import type { DataMetricItem } from '../data/aimedContent';

export interface AimedDataMatrixProps {
  metrics: DataMetricItem[];
  subtitles?: Record<string, string>;
  columns?: 2 | 4;
  onSelectMetric: (metric: DataMetricItem) => void;
}

export function AimedDataMatrix({
  metrics,
  subtitles = {},
  columns = 4,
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

  const isTwoCol = columns === 2;
  const totalCount = metrics.length;
  const lastRowStart2 = Math.floor((totalCount - 1) / 2) * 2;
  const lastRowStart4 = Math.floor((totalCount - 1) / 4) * 4;

  return (
    <div
      style={{ '--reveal-delay': '310ms' } as CSSProperties}
      className="scroll-reveal-tier pointer-events-auto glass-panel rounded-2xl overflow-hidden"
    >
      <div
        className={`grid grid-cols-2 bg-white/[0.02] ${
          isTwoCol ? '' : 'lg:grid-cols-4'
        }`}
      >
        {metrics.map((metric, idx) => {
          const borderClasses = isTwoCol
            ? `${idx < lastRowStart2 ? 'border-b' : ''} ${
                idx % 2 === 0 ? 'border-r' : ''
              }`
            : `${idx < lastRowStart2 ? 'border-b' : ''} ${
                idx < lastRowStart4 ? 'lg:border-b' : 'lg:border-b-0'
              } ${idx % 2 === 0 ? 'border-r' : ''} ${
                idx % 4 !== 3 ? 'lg:border-r' : 'lg:border-r-0'
              }`;

          return (
            <button
              key={metric.id}
              type="button"
              onClick={() => onSelectMetric(metric)}
              onPointerEnter={(e) => syncSpotlightPosition(idx, e)}
              onPointerMove={(e) => syncSpotlightPosition(idx, e)}
              className={`aimed-matrix-cell relative overflow-hidden text-left cursor-pointer flex flex-col justify-between border-white/12 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#33D2CF]/60 ${
                isTwoCol ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
              } ${borderClasses}`}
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
                <div
                  className={`aimed-matrix-metric inline-grid font-mono-num font-extrabold tracking-tight tabular-nums leading-tight whitespace-nowrap ${
                    isTwoCol
                      ? 'text-[24px] sm:text-[30px] xl:text-[34px]'
                      : 'text-[26px] sm:text-4xl xl:text-[42px]'
                  }`}
                >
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

                {subtitles[metric.id] && (
                  <p className="text-xs text-slate-300/85 leading-relaxed">
                    {subtitles[metric.id]}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
