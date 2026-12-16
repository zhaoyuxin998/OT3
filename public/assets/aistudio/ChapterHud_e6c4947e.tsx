import { ArrowDown } from 'lucide-react';
import { DNA_CHAPTERS } from '../data/dnaChapters';

interface ChapterHudProps {
  scrollProgress: number;
  activeChapterIndex: number;
  footerVisibility: number;
  onJumpToChapter: (index: number) => void;
}

export function ChapterHud({
  scrollProgress,
  activeChapterIndex,
  footerVisibility,
  onJumpToChapter,
}: ChapterHudProps) {
  const activeChapter =
    DNA_CHAPTERS[activeChapterIndex] ?? DNA_CHAPTERS[0];
  const nextIndex = Math.min(DNA_CHAPTERS.length - 1, activeChapterIndex + 1);
  const isFinalChapter = activeChapterIndex >= DNA_CHAPTERS.length - 1;

  // Fade bottom HUD elements cleanly out as the normal-flow footer enters the viewport
  const bottomHudOpacity = Math.max(0, 1 - footerVisibility * 1.45);
  const overallPercent = Math.max(
    0,
    Math.min(100, (scrollProgress / (DNA_CHAPTERS.length - 1)) * 100),
  );

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* Desktop Right-Edge Frosted Progress Indicator */}
      <nav
        aria-label="章节进度导航"
        className="hidden md:flex flex-col items-end gap-2 absolute right-5 top-1/2 -translate-y-1/2 pointer-events-auto"
      >
        {DNA_CHAPTERS.map((ch) => {
          const active = ch.index === activeChapterIndex;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onJumpToChapter(ch.index)}
              aria-label={`跳转到 ${ch.code} / ${ch.label}`}
              className="group flex items-center gap-2.5 py-1 cursor-pointer"
            >
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums transition-all duration-200 whitespace-nowrap ${
                  active
                    ? 'opacity-100 text-[#C9C7FF] bg-[#0A1D36]/75 backdrop-blur-md border border-[#8C8AEE]/35'
                    : 'opacity-0 group-hover:opacity-100 text-slate-200 bg-[#0A1D36]/70 backdrop-blur-md border border-white/10'
                }`}
              >
                {ch.code} · {ch.label}
              </span>
              <span
                className={`block h-[2px] rounded-full transition-all duration-200 ${
                  active
                    ? 'w-6 bg-gradient-to-r from-[#3AC7C8] to-[#9B99F6]'
                    : 'w-2.5 bg-slate-400/50 group-hover:w-4 group-hover:bg-[#A8A6FF]/85'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Bottom-Left Frosted Chapter Badge + Continuous Progress Hairline */}
      <div
        className="hidden sm:block absolute bottom-5 left-5 md:bottom-7 md:left-8 transition-opacity duration-200"
        style={{
          opacity: bottomHudOpacity,
          pointerEvents: bottomHudOpacity > 0.1 ? 'auto' : 'none',
        }}
      >
        <div className="glass-panel-subtle rounded-xl px-3.5 py-2.5">
          <div className="flex items-baseline gap-2 text-xs font-mono tabular-nums text-slate-200">
            <span className="text-[#51D1D1] font-semibold">
              {activeChapter.code}
            </span>
            <span className="text-slate-500" aria-hidden="true">
              /
            </span>
            <span className="font-sans tracking-wide text-slate-100/95">
              {activeChapter.label}
            </span>
          </div>
          <div className="mt-2 w-28 h-[2px] bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full w-full bg-gradient-to-r from-[#3AC7C8] to-[#9B99F6] origin-left transition-transform duration-150 ease-out"
              style={{ transform: `scaleX(${overallPercent / 100})` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom-Right Frosted Scroll Prompt */}
      {!isFinalChapter && (
        <div
          className="hidden sm:block absolute bottom-5 right-5 md:bottom-7 md:right-8 transition-opacity duration-200"
          style={{
            opacity: bottomHudOpacity,
            pointerEvents: bottomHudOpacity > 0.1 ? 'auto' : 'none',
          }}
        >
          <button
            type="button"
            onClick={() => onJumpToChapter(nextIndex)}
            className="glass-panel-subtle hover:border-[#8C8AEE]/45 rounded-xl inline-flex items-center gap-2 py-2 px-3.5 text-xs font-medium text-slate-100 hover:text-[#C9C7FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{activeChapterIndex === 0 ? '向下探索' : '下一章节'}</span>
            <ArrowDown className="w-3.5 h-3.5 text-[#51D1D1]" />
          </button>
        </div>
      )}
    </div>
  );
}
