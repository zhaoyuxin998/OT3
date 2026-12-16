import { useEffect, useRef, useState } from 'react';
import {
  mountAimedWorld,
  type AimedEngineController,
  type AimedTransitionPhase,
} from '../scene/AimedWorldEngine';

interface AimedCanvasProps {
  scrollProgress: number;
  transitionPhase?: AimedTransitionPhase;
  onReady?: () => void;
}

export function AimedCanvas({
  scrollProgress,
  transitionPhase = 'idle',
  onReady,
}: AimedCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AimedEngineController | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const initialTransitionPhaseRef = useRef(transitionPhase);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [isContentBlurred, setIsContentBlurred] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const transitionPhaseRef = useRef<AimedTransitionPhase>(transitionPhase);
  transitionPhaseRef.current = transitionPhase;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const controller = mountAimedWorld(
      el,
      () => {
        setWebglUnavailable(true);
      },
      () => {
        onReadyRef.current?.();
      },
      initialTransitionPhaseRef.current,
    );
    controller.updateState({ reducedMotion: prefersReduced });
    engineRef.current = controller;

    return () => {
      controller.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateState({
      targetProgress: scrollProgress,
      transitionPhase,
    });
  }, [scrollProgress, transitionPhase]);

  useEffect(() => {
    let settleTimer = 0;
    let lastScrollY = window.scrollY;

    const isInContentSections = () => {
      const ch2 = document.getElementById('chapter-02');
      if (ch2) {
        return ch2.getBoundingClientRect().top <= window.innerHeight * 0.58;
      }
      return window.scrollY > window.innerHeight * 0.45;
    };

    const onScroll = () => {
      const currentY = window.scrollY;
      if (Math.abs(currentY - lastScrollY) < 0.5) return;
      lastScrollY = currentY;

      window.clearTimeout(settleTimer);

      // During programmatic deep-section landing ('breath'), apply blur state directly without flashing clear
      if (transitionPhaseRef.current === 'breath') {
        setIsContentBlurred(isInContentSections());
        return;
      }

      setIsContentBlurred(false);

      if (!isInContentSections()) {
        return;
      }

      settleTimer = window.setTimeout(() => {
        if (isInContentSections()) {
          setIsContentBlurred(true);
        }
      }, 250);
    };

    const onResize = () => {
      lastScrollY = window.scrollY;
      setIsContentBlurred(isInContentSections());
    };

    // Initial check (e.g., returning to homepage at a deep section)
    if (isInContentSections()) {
      if (transitionPhaseRef.current === 'breath') {
        setIsContentBlurred(true);
      } else {
        settleTimer = window.setTimeout(() => {
          if (isInContentSections()) {
            setIsContentBlurred(true);
          }
        }, 250);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const canvasBlur =
    transitionPhase === 'exiting'
      ? 'blur(14px)'
      : transitionPhase === 'breath'
        ? 'blur(12px)'
        : isContentBlurred
          ? 'blur(14px)'
          : 'blur(0px)';

  const canvasOpacity =
    transitionPhase === 'exiting' || transitionPhase === 'breath'
      ? 0
      : isContentBlurred
        ? 0.32
        : 1;

  const canvasTransition = reducedMotion
    ? 'none'
    : transitionPhase === 'breath'
      ? 'none'
      : transitionPhase === 'exiting'
        ? 'filter 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease-out'
        : transitionPhase === 'entering'
          ? 'filter 400ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'filter 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease';

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden bg-[#0B2039]"
      style={{
        background:
          'radial-gradient(ellipse 95% 85% at 18% 12%, #122349 0%, #0B2039 54%, #0D182D 100%)',
      }}
    >
      <div
        ref={mountRef}
        className="w-full h-full will-change-[filter,opacity]"
        style={{
          filter: canvasBlur,
          opacity: canvasOpacity,
          transition: canvasTransition,
        }}
        aria-hidden="true"
      />
      {webglUnavailable && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(150deg, #122349 0%, #0F2141 35%, #0B2039 68%, #0D182D 100%)',
          }}
        />
      )}
    </div>
  );
}
