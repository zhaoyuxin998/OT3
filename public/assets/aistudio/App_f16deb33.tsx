import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AimedCanvas } from './components/AimedCanvas';
import { AimedHeader, type AimedPageView } from './components/AimedHeader';
import { AimedModals, type AimedModalState } from './components/AimedModals';
import { ChapterHud } from './components/ChapterHud';
import { ChapterTrack } from './components/ChapterTrack';
import { LuoshuPage } from './components/LuoshuPage';
import { SolutionsRdPage } from './components/SolutionsRdPage';
import { DNA_CHAPTERS } from './data/dnaChapters';

function smootherstep(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Shapes segment fraction u in [0, 1] into:
 *  - Responsive cushioned settle around chapter anchors [0..0.10] & [0.90..1.0]
 *  - Fluid continuous C2 glide across [0.10..0.90]
 * Strictly monotonic so forward and reverse scrolling are exact inverses.
 */
function shapeTransition(u: number): number {
  const holdSlope = 0.28;
  const mid = smootherstep((u - 0.1) / 0.8);
  return holdSlope * u + (1 - holdSlope) * mid;
}

export type PageTransitionPhase = 'idle' | 'exiting' | 'breath' | 'entering';

export default function App() {
  const [activePage, setActivePage] = useState<AimedPageView>('home');
  const [displayTabPage, setDisplayTabPage] = useState<AimedPageView>('home');
  const [pageTransition, setPageTransition] =
    useState<PageTransitionPhase>('idle');

  const [luoshuPortalImmersed, setLuoshuPortalImmersed] = useState(false);
  const [luoshuResetSignal, setLuoshuResetSignal] = useState(0);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [footerVisibility, setFooterVisibility] = useState(0);
  const [activeModal, setActiveModal] = useState<AimedModalState>(null);

  const chapterRefs = useRef<Array<HTMLElement | null>>([]);
  const footerRef = useRef<HTMLElement | null>(null);
  const anchorsRef = useRef<number[]>([]);
  const pendingSectionRef = useRef<string | null>(null);
  const exitTimerRef = useRef<number>(0);
  const breathTimerRef = useRef<number>(0);
  const enterTimerRef = useRef<number>(0);
  const enterRafRef = useRef<number>(0);

  const clearTransitionTimers = useCallback(() => {
    window.clearTimeout(exitTimerRef.current);
    window.clearTimeout(breathTimerRef.current);
    window.clearTimeout(enterTimerRef.current);
    cancelAnimationFrame(enterRafRef.current);
  }, []);

  useEffect(() => {
    return () => clearTransitionTimers();
  }, [clearTransitionTimers]);

  const registerChapterRef = useCallback(
    (index: number, el: HTMLElement | null) => {
      chapterRefs.current[index] = el;
    },
    [],
  );

  const registerFooterRef = useCallback((el: HTMLElement | null) => {
    footerRef.current = el;
  }, []);

  useEffect(() => {
    if (activePage !== 'home') return;

    let raf = 0;

    const computeAnchors = () => {
      const chapters = chapterRefs.current;
      const vh = window.innerHeight;
      anchorsRef.current = DNA_CHAPTERS.map((_, idx) => {
        const el = chapters[idx];
        if (!el) return 0;
        if (idx === 0) return 0;
        if (idx === DNA_CHAPTERS.length - 1) return Math.max(0, el.offsetTop - 96);
        return Math.max(0, el.offsetTop + el.offsetHeight * 0.5 - vh * 0.5);
      });
    };

    const updateScroll = () => {
      raf = 0;
      computeAnchors();
      const anchors = anchorsRef.current;
      if (anchors.length < 2) return;

      const sy = window.scrollY;
      let p = 0;

      if (sy <= anchors[0]) {
        p = 0;
      } else if (sy >= anchors[anchors.length - 1]) {
        p = anchors.length - 1;
      } else {
        for (let i = 0; i < anchors.length - 1; i++) {
          if (sy >= anchors[i] && sy <= anchors[i + 1]) {
            const span = Math.max(1, anchors[i + 1] - anchors[i]);
            const u = (sy - anchors[i]) / span;
            p = i + shapeTransition(u);
            break;
          }
        }
      }

      // Compute how far the normal-flow footer has entered the viewport
      let fVis = 0;
      if (footerRef.current) {
        const rect = footerRef.current.getBoundingClientRect();
        const vh = window.innerHeight;
        fVis = Math.max(0, Math.min(1, (vh - rect.top) / 220));
      }

      setScrollProgress(p);
      setActiveChapterIndex(Math.round(p));
      setFooterVisibility(fVis);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    // If user jumped to a homepage section from Luoshu page, land directly at target before fade-in
    if (pendingSectionRef.current) {
      const targetId = pendingSectionRef.current;
      pendingSectionRef.current = null;
      requestAnimationFrame(() => {
        if (targetId === 'chapter-01') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else {
          const el = document.getElementById(targetId);
          if (el) {
            const headerOffset = 92;
            const top = Math.max(
              0,
              el.getBoundingClientRect().top + window.scrollY - headerOffset,
            );
            window.scrollTo({ top, behavior: 'auto' });
          }
        }
        updateScroll();
      });
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [activePage]);

  const handleJumpToChapter = useCallback((index: number) => {
    const anchors = anchorsRef.current;
    const clamped = Math.max(0, Math.min(DNA_CHAPTERS.length - 1, index));
    const targetTop = anchors[clamped] ?? 0;
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, []);

  const handleJumpToSection = useCallback(
    (sectionId: string) => {
      const targetPage: AimedPageView =
        sectionId === 'luoshu-page'
          ? 'luoshu'
          : sectionId === 'solutions-rd'
            ? 'solutions-rd'
            : sectionId === 'about-page'
              ? 'about'
              : 'home';

      // Same-page navigation (or cancelling an in-flight transition back to the still-mounted activePage)
      if (targetPage === activePage) {
        if (pageTransition !== 'idle') {
          clearTransitionTimers();
          setDisplayTabPage(targetPage);
          if (pageTransition === 'breath') {
            enterRafRef.current = requestAnimationFrame(() => {
              setPageTransition('entering');
              enterTimerRef.current = window.setTimeout(() => {
                setPageTransition('idle');
              }, 400);
            });
          } else if (pageTransition === 'exiting') {
            setPageTransition('idle');
          }
        }

        if (targetPage === 'luoshu') {
          setLuoshuResetSignal((s) => s + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (targetPage === 'solutions-rd' || targetPage === 'about') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (sectionId === 'chapter-01') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const el = document.getElementById(sectionId);
        if (!el) return;
        const headerOffset = 92;
        const top = Math.max(
          0,
          el.getBoundingClientRect().top + window.scrollY - headerOffset,
        );
        window.scrollTo({ top, behavior: 'smooth' });
        return;
      }

      // If user clicks the already-exiting destination tab again, update target section without restarting the 250ms timer
      if (pageTransition === 'exiting' && displayTabPage === targetPage) {
        pendingSectionRef.current = targetPage === 'home' ? sectionId : null;
        return;
      }

      // Cross-page spatial evolution transition (250ms exit -> 150ms breath -> 400ms enter = 800ms total)
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      clearTransitionTimers();
      setDisplayTabPage(targetPage);

      if (prefersReduced) {
        setLuoshuPortalImmersed(false);
        if (targetPage === 'luoshu') {
          setLuoshuResetSignal((s) => s + 1);
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else if (targetPage === 'solutions-rd' || targetPage === 'about') {
          pendingSectionRef.current = null;
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else {
          pendingSectionRef.current = sectionId;
        }
        setActivePage(targetPage);
        setPageTransition('idle');
        return;
      }

      // 0ms: Outgoing foreground fades up (-16px -> opacity: 0) over 250ms; 3D body contracts inward
      setPageTransition('exiting');

      exitTimerRef.current = window.setTimeout(() => {
        setLuoshuPortalImmersed(false);
        if (targetPage === 'luoshu') {
          setLuoshuResetSignal((s) => s + 1);
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else if (targetPage === 'solutions-rd' || targetPage === 'about') {
          pendingSectionRef.current = null;
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else {
          pendingSectionRef.current = sectionId;
        }

        // 250ms -> 400ms: 150ms breathing buffer while target WebGL compiles & holds luminous core seed
        setActivePage(targetPage);
        setPageTransition('breath');

        breathTimerRef.current = window.setTimeout(() => {
          enterRafRef.current = requestAnimationFrame(() => {
            // 400ms -> 800ms: Target foreground rises cleanly (16px -> 0) as 3D body expands (0.2 -> 1.0)
            setPageTransition('entering');
            enterTimerRef.current = window.setTimeout(() => {
              setPageTransition('idle');
            }, 400);
          });
        }, 150);
      }, 250);
    },
    [activePage, displayTabPage, pageTransition, clearTransitionTimers],
  );

  const handleSearchSubmit = useCallback((query: string) => {
    setActiveModal({ kind: 'search', query });
  }, []);

  const homeForegroundStyle: CSSProperties =
    pageTransition === 'exiting'
      ? {
          opacity: 0,
          transform: 'translate3d(0, -16px, 0)',
          pointerEvents: 'none',
          transition:
            'transform 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : pageTransition === 'breath'
        ? {
            opacity: 0,
            transform: 'translate3d(0, 16px, 0)',
            pointerEvents: 'none',
            transition: 'none',
          }
        : pageTransition === 'entering'
          ? {
              opacity: 1,
              transform: 'translate3d(0, 0, 0)',
              transition:
                'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }
          : {};

  const isFocalBreathVisible =
    pageTransition === 'exiting' || pageTransition === 'breath';

  return (
    <div className="relative min-h-screen bg-[radial-gradient(ellipse_95%_85%_at_18%_12%,#122349_0%,#0B2039_54%,#0D182D_100%)] text-slate-100">
      <AimedHeader
        activePage={displayTabPage}
        layoutPage={activePage}
        portalHidden={activePage === 'luoshu' && luoshuPortalImmersed}
        onNavigateSection={handleJumpToSection}
        onOpenModal={setActiveModal}
        onSearchSubmit={handleSearchSubmit}
      />

      {/* Right-center cyan-violet luminous convergence breath during 150ms cross-page transition */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-10 pointer-events-none transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] bg-[radial-gradient(circle_at_72%_48%,rgba(81,209,209,0.14)_0%,rgba(140,138,238,0.10)_22%,rgba(51,210,207,0.04)_40%,rgba(11,32,57,0)_64%)] ${
          isFocalBreathVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {activePage === 'home' ? (
        <>
          <AimedCanvas
            scrollProgress={scrollProgress}
            transitionPhase={pageTransition}
          />

          <div style={homeForegroundStyle}>
            <ChapterHud
              scrollProgress={scrollProgress}
              activeChapterIndex={activeChapterIndex}
              footerVisibility={footerVisibility}
              onJumpToChapter={handleJumpToChapter}
            />

            <ChapterTrack
              registerChapterRef={registerChapterRef}
              registerFooterRef={registerFooterRef}
              onJumpToSection={handleJumpToSection}
              onOpenModal={setActiveModal}
            />
          </div>
        </>
      ) : activePage === 'luoshu' ? (
        <LuoshuPage
          onOpenModal={setActiveModal}
          onPortalImmersionChange={setLuoshuPortalImmersed}
          onNavigateSection={handleJumpToSection}
          resetSignal={luoshuResetSignal}
          transitionPhase={pageTransition}
        />
      ) : activePage === 'about' ? (
        <AboutPage
          onOpenModal={setActiveModal}
          onNavigateSection={handleJumpToSection}
          transitionPhase={pageTransition}
        />
      ) : (
        <SolutionsRdPage
          onOpenModal={setActiveModal}
          onNavigateSection={handleJumpToSection}
          transitionPhase={pageTransition}
        />
      )}

      <AimedModals
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        onOpenModal={setActiveModal}
        onJumpToSection={handleJumpToSection}
      />
    </div>
  );
}
