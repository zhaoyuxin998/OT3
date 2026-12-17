import { ArrowDown } from 'lucide-react';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export interface ScreenNavItem {
  id: string;
  code: string;
  label: string;
}

export function useScreenReveal<T extends HTMLElement = HTMLElement>(
  rootMargin = '0px 0px -8% 0px',
) {
  const ref = useRef<T | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = ref.current;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (
      !node ||
      typeof IntersectionObserver === 'undefined' ||
      prefersReduced
    ) {
      setRevealed(true);
      return;
    }

    const syncVisibility = () => {
      const vh = window.innerHeight || 800;
      const rect = node.getBoundingClientRect();
      const inView = rect.top <= vh * 0.84 && rect.bottom >= vh * 0.16;
      const farOutside = rect.bottom < -40 || rect.top > vh + 40;
      if (inView) {
        setRevealed(true);
      } else if (farOutside) {
        setRevealed(false);
      }
    };

    syncVisibility();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
          } else {
            const vh = window.innerHeight || 800;
            const rect = entry.boundingClientRect;
            if (rect.bottom < -40 || rect.top > vh + 40) {
              setRevealed(false);
            }
          }
        }
      },
      { threshold: [0, 0.12], rootMargin },
    );
    observer.observe(node);
    window.addEventListener('scroll', syncVisibility, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', syncVisibility);
    };
  }, [rootMargin]);

  return { ref, revealed };
}

function getScreenTargetTop(
  screens: readonly ScreenNavItem[],
  footerRef: RefObject<HTMLElement | null>,
  stopIndex: number,
): number {
  if (stopIndex <= 0) return 0;

  if (stopIndex >= screens.length) {
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    if (!footerRef.current) return maxScroll;
    const rect = footerRef.current.getBoundingClientRect();
    const footerBottomAligned = Math.max(
      0,
      rect.bottom + window.scrollY - window.innerHeight,
    );
    return Math.min(maxScroll, footerBottomAligned);
  }

  const el = document.getElementById(screens[stopIndex]?.id ?? '');
  if (!el) return window.scrollY;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - 94);
}

function easeOutQuart(t: number): number {
  const inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - inv * inv * inv * inv;
}

export function useScreenScrollSpy(
  screens: readonly ScreenNavItem[],
  footerRef: RefObject<HTMLElement | null>,
) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [footerVisibility, setFooterVisibility] = useState(0);
  const scrollAnimRafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (scrollAnimRafRef.current) {
        window.cancelAnimationFrame(scrollAnimRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight || 800;
      const focusLine = vh * 0.42;

      let nextIdx = 0;
      if (window.scrollY > 32) {
        for (let i = 0; i < screens.length; i++) {
          const el = document.getElementById(screens[i].id);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          if (rect.top <= focusLine) {
            nextIdx = i;
          }
        }
      }

      let fVis = 0;
      if (footerRef.current) {
        const rect = footerRef.current.getBoundingClientRect();
        fVis = Math.max(0, Math.min(1, (vh - rect.top) / 180));
      }

      setActiveIndex(nextIdx);
      setFooterVisibility(fVis);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [screens, footerRef]);

  const animateScrollTo = useCallback((targetTop: number, immediate: boolean) => {
    if (scrollAnimRafRef.current) {
      window.cancelAnimationFrame(scrollAnimRafRef.current);
      scrollAnimRafRef.current = 0;
    }

    const startY = window.scrollY;
    const distance = targetTop - startY;

    if (immediate || Math.abs(distance) < 2) {
      window.scrollTo({ top: targetTop, behavior: 'auto' });
      return;
    }

    const duration = 560;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const nextY = startY + distance * easeOutQuart(progress);
      window.scrollTo({ top: nextY, behavior: 'auto' });
      if (progress < 1) {
        scrollAnimRafRef.current = window.requestAnimationFrame(step);
      } else {
        scrollAnimRafRef.current = 0;
      }
    };

    scrollAnimRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const jumpToScreen = useCallback(
    (indexOrId: number | string) => {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (typeof indexOrId === 'number') {
        const clamped = Math.max(0, Math.min(screens.length, indexOrId));
        const top = getScreenTargetTop(screens, footerRef, clamped);
        animateScrollTo(top, prefersReduced);
        return;
      }

      if (indexOrId === screens[0]?.id) {
        animateScrollTo(0, prefersReduced);
        return;
      }

      const el = document.getElementById(indexOrId);
      if (!el) return;
      const top = Math.max(
        0,
        el.getBoundingClientRect().top + window.scrollY - 94,
      );
      animateScrollTo(top, prefersReduced);
    },
    [screens, footerRef, animateScrollTo],
  );

  return { activeIndex, footerVisibility, jumpToScreen };
}

interface ScreenProgressHudProps {
  screens: readonly ScreenNavItem[];
  activeIndex: number;
  footerVisibility: number;
  onJumpToScreen: (index: number) => void;
}

export function ScreenProgressHud({
  screens,
  activeIndex,
  footerVisibility,
  onJumpToScreen,
}: ScreenProgressHudProps) {
  const isFinalScreen = activeIndex >= screens.length - 1;
  const nextIndex = Math.min(screens.length - 1, activeIndex + 1);
  const bottomPromptOpacity = Math.max(0, 1 - footerVisibility * 1.45);
  const activeScreen = screens[activeIndex] ?? screens[0];

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      <nav
        aria-label="分屏浏览导航"
        className="hidden md:flex flex-col items-end gap-2 absolute right-5 top-1/2 -translate-y-1/2 pointer-events-auto"
      >
        {screens.map((screen, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={screen.id}
              type="button"
              onClick={() => onJumpToScreen(idx)}
              aria-label={`跳转到 ${screen.code} ${screen.label}`}
              aria-current={active ? 'step' : undefined}
              className="aimed-press group flex items-center gap-2.5 py-1 active:scale-[0.97] cursor-pointer"
            >
              <span
                className={`px-2.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums backdrop-blur-md border transition-[opacity,color,background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shadow-[0_6px_16px_-6px_rgba(11,25,44,0.35)] ${
                  active
                    ? 'opacity-100 text-[#33D2CF] bg-[#0B192C]/88 border-[#33D2CF]/40'
                    : 'opacity-0 group-hover:opacity-100 text-slate-100 bg-[#0B192C]/80 border-white/15'
                }`}
              >
                {screen.code} · {screen.label}
              </span>
              <span
                className={`block h-[3px] rounded-full transition-[width,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_1px_4px_rgba(11,25,44,0.28)] ${
                  active
                    ? 'w-6 bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA]'
                    : 'w-2.5 bg-slate-400/70 group-hover:w-4 group-hover:bg-[#33D2CF]'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {!isFinalScreen && activeScreen && (
        <div
          className="hidden sm:block absolute bottom-5 right-[168px] md:bottom-7 md:right-[180px] transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: bottomPromptOpacity,
            pointerEvents: bottomPromptOpacity > 0.1 ? 'auto' : 'none',
          }}
        >
          <button
            type="button"
            onClick={() => onJumpToScreen(nextIndex)}
            className="aimed-press inline-flex items-center gap-2 py-2 px-3.5 rounded-xl bg-[#0B192C]/82 hover:bg-[#0B192C]/92 backdrop-blur-md border border-white/20 hover:border-[#33D2CF]/60 text-xs font-medium text-slate-100 hover:text-[#33D2CF] shadow-[0_10px_28px_-10px_rgba(11,25,44,0.45)] active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-mono text-[#33D2CF] tabular-nums">
              {activeScreen.code}/{String(screens.length).padStart(2, '0')}
            </span>
            <span>{activeIndex === 0 ? '向下探索' : '下一屏'}</span>
            <ArrowDown className="w-3.5 h-3.5 text-[#33D2CF]" />
          </button>
        </div>
      )}
    </div>
  );
}
