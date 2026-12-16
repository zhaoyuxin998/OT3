import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  FileCheck2,
  Globe,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import aboutCompanyHqImg from '../assets/images/about_company_hq_1796971543005.jpg';
import type { PageTransitionPhase } from '../App';
import {
  ABOUT_HERO,
  ABOUT_MILESTONES,
  ABOUT_PRODUCT_SYSTEM,
  ABOUT_PROFILE,
  ABOUT_SECURITY,
} from '../data/aboutPageData';
import { FOOTER_COLUMNS } from '../data/aimedContent';
import type { AimedModalState } from './AimedModals';

import {
  ScreenProgressHud,
  type ScreenNavItem,
  useScreenReveal,
  useScreenScrollSpy,
} from './ScreenProgressHud';

interface AboutPageProps {
  onOpenModal: (modal: AimedModalState) => void;
  onNavigateSection: (sectionId: string) => void;
  transitionPhase?: PageTransitionPhase;
}

const ABOUT_SCREENS: readonly ScreenNavItem[] = [
  { id: 'about-screen-hero', code: '01', label: '品牌与价值观' },
  { id: 'about-screen-about', code: '02', label: '关于我们' },
  { id: 'about-screen-products', code: '03', label: '产品体系' },
  { id: 'about-screen-milestones', code: '04', label: '发展历程' },
  { id: 'about-screen-security', code: '05', label: '合规与信任' },
];

const SECURITY_CLAUSE_ICONS = [
  ShieldCheck,
  FileCheck2,
  KeyRound,
  Lock,
  Shield,
  ClipboardCheck,
] as const;

function MilestoneTimelineCard({
  year,
  indexLabel,
  summary,
  isHighlighted,
  isPassed,
  delayMs,
  revealed,
  onActivate,
}: {
  year: string;
  indexLabel: string;
  summary: string;
  isHighlighted: boolean;
  isPassed: boolean;
  delayMs: number;
  revealed: boolean;
  onActivate: () => void;
}) {
  return (
    <div
      id={`milestone-${year}`}
      data-revealed={revealed}
      style={{ transitionDelay: `${delayMs}ms` }}
      className="solutions-reveal relative flex-1 flex items-stretch scroll-mt-[96px]"
    >
      {/* Precision Optical Spine Node & Hairline Connector Tick */}
      <span
        aria-hidden="true"
        className={`hidden sm:flex items-center justify-center absolute -left-[26px] top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 rounded-[2px] border transition-all duration-200 z-10 ${
          isHighlighted
            ? 'bg-[#0B192C] border-[#33D2CF] scale-110 shadow-[0_0_0_4px_rgba(51,210,207,0.22)]'
            : isPassed
              ? 'bg-[#33D2CF] border-[#0E7490]/60 shadow-[0_0_0_2px_rgba(51,210,207,0.14)]'
              : 'bg-white border-slate-300'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-[1px] transition-colors duration-200 ${
            isHighlighted
              ? 'bg-[#33D2CF]'
              : isPassed
                ? 'bg-white'
                : 'bg-slate-300'
          }`}
        />
      </span>
      <span
        aria-hidden="true"
        className={`hidden sm:block absolute -left-[19px] top-1/2 -translate-y-1/2 w-[19px] h-px transition-colors duration-200 ${
          isHighlighted
            ? 'bg-[#33D2CF]'
            : isPassed
              ? 'bg-[#33D2CF]/50'
              : 'bg-[#E2E8F0]'
        }`}
      />

      <button
        type="button"
        onMouseEnter={onActivate}
        onClick={onActivate}
        className={`group relative w-full text-left overflow-hidden rounded-xl border transition-[border-color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.99] cursor-pointer ${
          isHighlighted
            ? 'border-[#33D2CF]/85 bg-gradient-to-r from-[#F0FDFD] via-[#F7FAFC] to-white shadow-[0_10px_28px_-16px_rgba(11,25,44,0.16),0_0_0_1px_rgba(51,210,207,0.24)]'
            : 'border-[#E2E8F0] bg-[#FAFBFD] hover:bg-white hover:border-[#33D2CF]/60 hover:shadow-[0_8px_24px_-16px_rgba(11,25,44,0.12)]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_92%_20%,rgba(51,210,207,0.09)_0%,rgba(140,138,238,0.05)_48%,transparent_72%)] transition-opacity duration-200 ${
            isHighlighted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        />
        <div className="relative z-10 h-full px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4">
          <div className="flex items-center justify-between sm:justify-start gap-2.5 sm:w-28 shrink-0">
            <span
              className={`font-mono text-[11px] font-semibold tabular-nums transition-colors duration-200 ${
                isHighlighted
                  ? 'text-[#0E7490]'
                  : isPassed
                    ? 'text-[#0E7490]/75'
                    : 'text-slate-400'
              }`}
            >
              {indexLabel}
            </span>
            <span
              className={`font-mono text-base font-semibold tabular-nums transition-colors duration-200 ${
                isHighlighted
                  ? 'text-[#0B192C]'
                  : isPassed
                    ? 'text-[#0E7490]'
                    : 'text-[#334155] group-hover:text-[#0B192C]'
              }`}
            >
              {year}
            </span>
          </div>

          <span
            aria-hidden="true"
            className={`hidden sm:block w-px h-5 shrink-0 transition-colors duration-200 ${
              isHighlighted ? 'bg-[#33D2CF]/60' : 'bg-[#E2E8F0]'
            }`}
          />

          <p
            className={`text-xs sm:text-[13px] leading-relaxed flex-1 transition-colors duration-200 ${
              isHighlighted ? 'text-[#0B192C] font-medium' : 'text-slate-600'
            }`}
          >
            {summary}
          </p>
        </div>
      </button>
    </div>
  );
}

export function AboutPage({
  onOpenModal,
  onNavigateSection,
  transitionPhase = 'idle',
}: AboutPageProps) {
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [activeValueIndex, setActiveValueIndex] = useState<string>('02');
  const [activeYear, setActiveYear] = useState<string>(
    ABOUT_MILESTONES.timeline[0].year,
  );
  const [activeSecurityIdx, setActiveSecurityIdx] = useState<number>(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const yearScrollLockUntilRef = useRef(0);

  const footerRef = useRef<HTMLElement | null>(null);

  const aboutReveal = useScreenReveal<HTMLElement>();
  const productReveal = useScreenReveal<HTMLElement>();
  const milestoneReveal = useScreenReveal<HTMLElement>();
  const securityReveal = useScreenReveal<HTMLElement>();

  const { activeIndex, footerVisibility, jumpToScreen } = useScreenScrollSpy(
    ABOUT_SCREENS,
    footerRef,
  );

  const valueTablistRef = useRef<HTMLDivElement | null>(null);
  const valueTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [valueIndicator, setValueIndicator] = useState({
    x: 0,
    y: 0,
    width: 0,
    ready: false,
  });

  const yearTablistRef = useRef<HTMLDivElement | null>(null);
  const yearTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [yearIndicator, setYearIndicator] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const updateValueIndicator = useCallback(() => {
    const activeEl = valueTabRefs.current[activeValueIndex];
    const listEl = valueTablistRef.current;
    if (!activeEl || !listEl) return;
    setValueIndicator({
      x: activeEl.offsetLeft,
      y: activeEl.offsetTop + activeEl.offsetHeight - 2,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeValueIndex]);

  const updateYearIndicator = useCallback(() => {
    const activeEl = yearTabRefs.current[activeYear];
    const listEl = yearTablistRef.current;
    if (!activeEl || !listEl) return;
    setYearIndicator({
      x: activeEl.offsetLeft,
      y: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
      ready: true,
    });
  }, [activeYear]);

  useLayoutEffect(() => {
    updateValueIndicator();
  }, [updateValueIndicator]);

  useLayoutEffect(() => {
    updateYearIndicator();
  }, [updateYearIndicator]);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      updateValueIndicator();
      updateYearIndicator();
    });
    if (valueTablistRef.current) ro.observe(valueTablistRef.current);
    if (yearTablistRef.current) ro.observe(yearTablistRef.current);
    return () => ro.disconnect();
  }, [updateValueIndicator, updateYearIndicator]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setHeroRevealed(true);
      return;
    }
    if (transitionPhase === 'breath' || transitionPhase === 'exiting') {
      setHeroRevealed(false);
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      setHeroRevealed(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [transitionPhase]);

  useEffect(() => {
    const syncYearWithScroll = () => {
      if (window.innerWidth >= 1024) return;
      if (Date.now() < yearScrollLockUntilRef.current) return;
      const focusLine = window.innerHeight * 0.42;
      let matched = ABOUT_MILESTONES.timeline[0].year;
      for (const item of ABOUT_MILESTONES.timeline) {
        const el = document.getElementById(`milestone-${item.year}`);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= focusLine) {
          matched = item.year;
        }
      }
      setActiveYear(matched);
    };

    window.addEventListener('scroll', syncYearWithScroll, { passive: true });
    return () => window.removeEventListener('scroll', syncYearWithScroll);
  }, []);

  const handleSelectYear = (year: string) => {
    setActiveYear(year);
    yearScrollLockUntilRef.current = Date.now() + 750;
    const el = document.getElementById(`milestone-${year}`);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const outOfView = rect.top < 86 || rect.bottom > window.innerHeight - 20;
    if (outOfView) {
      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  };

  const activeYearIdx = Math.max(
    0,
    ABOUT_MILESTONES.timeline.findIndex((t) => t.year === activeYear),
  );
  const activeMilestone = ABOUT_MILESTONES.timeline[activeYearIdx];
  const milestoneRatio =
    ABOUT_MILESTONES.timeline.length > 1
      ? activeYearIdx / (ABOUT_MILESTONES.timeline.length - 1)
      : 1;
  const milestoneStepRatio =
    (activeYearIdx + 1) / Math.max(1, ABOUT_MILESTONES.timeline.length);

  const handleStepYear = (delta: -1 | 1) => {
    const nextIdx = Math.min(
      ABOUT_MILESTONES.timeline.length - 1,
      Math.max(0, activeYearIdx + delta),
    );
    handleSelectYear(ABOUT_MILESTONES.timeline[nextIdx].year);
  };

  const scrollToScreen = (elementId: string) => {
    jumpToScreen(elementId);
  };

  const handleCopyEmail = async () => {
    const email = ABOUT_SECURITY.ctaBand.email;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(email);
      }
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    }
  };

  const pageTransitionStyle: CSSProperties =
    transitionPhase === 'exiting'
      ? {
          opacity: 0,
          transform: 'translate3d(0, -16px, 0)',
          pointerEvents: 'none',
          transition:
            'transform 250ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : transitionPhase === 'breath'
        ? {
            opacity: 0,
            transform: 'translate3d(0, 16px, 0)',
            pointerEvents: 'none',
            transition: 'none',
          }
        : transitionPhase === 'entering'
          ? {
              opacity: 1,
              transform: 'translate3d(0, 0, 0)',
              transition:
                'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }
          : {};

  return (
    <div
      style={pageTransitionStyle}
      className="relative min-h-screen bg-[#0B192C] text-slate-100 overflow-x-clip"
    >
      <ScreenProgressHud
        screens={ABOUT_SCREENS}
        activeIndex={activeIndex}
        footerVisibility={footerVisibility}
        onJumpToScreen={jumpToScreen}
      />

      {/* =====================================================================
          第 1 屏 · 品牌与标题区域 + 核心价值观（保留深海蓝黑首屏定调）
         ===================================================================== */}
      <section
        id="about-screen-hero"
        aria-label="第 1 屏：品牌与核心价值观"
        className="relative w-full min-h-[620px] sm:min-h-[680px] lg:min-h-[100svh] flex flex-col justify-between bg-[#0B192C] text-white overflow-hidden border-b border-white/10 shadow-[0_24px_64px_-24px_rgba(11,25,44,0.35)]"
      >
        {/* Full-Bleed Enterprise Headquarters Photographic Backdrop Wrapping Behind Top Nav */}
        {!bannerImgFailed && (
          <img
            src={aboutCompanyHqImg}
            alt="杭州慧医道科技有限公司现代企业总部建筑"
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}

        {/* Left-to-Right Deep Navy Scrim (92% -> 35%) + Top/Bottom Vignette (Unified with R&D Banner) */}
        <div
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(90deg, rgba(11, 25, 44, 0.92) 0%, rgba(11, 25, 44, 0.84) 46%, rgba(11, 25, 44, 0.35) 100%)',
          }}
          className="pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B192C]/55 via-transparent to-[#0B192C]/75"
        />

        {/* Banner Main Copy + Dual CTAs (Matched 1:1 with R&D Banner) */}
        <div className="relative z-10 flex-1 flex items-center px-5 md:px-10 pt-[116px] sm:pt-[132px] pb-8 sm:pb-12">
          <div
            data-revealed={heroRevealed}
            className="solutions-reveal w-full max-w-7xl mx-auto"
          >
            <div className="max-w-3xl space-y-5">
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-medium text-[#33D2CF]">
                <span
                  className="inline-block w-6 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <span>{ABOUT_HERO.companyName}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-300">{ABOUT_HERO.eyebrow}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-semibold tracking-tight text-white leading-[1.14] [text-wrap:balance] max-w-2xl">
                {ABOUT_HERO.headline}
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed lg:whitespace-nowrap">
                {ABOUT_HERO.englishSlogan}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => scrollToScreen('about-screen-about')}
                  className="group aimed-press inline-flex items-center gap-2 min-h-[44px] px-6 py-3 bg-gradient-to-r from-[#33D2CF] to-[#2BB8BA] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#0B192C] text-sm font-semibold rounded-lg active:scale-[0.97] transition-[background-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>了解关于我们</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({ kind: 'demo', topic: 'AIMed 企业与产品演示' })
                  }
                  className="aimed-press inline-flex items-center gap-2 min-h-[44px] px-5 py-3 bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/30 hover:border-[#8C8AEE]/65 text-sm font-medium text-white hover:text-[#C9C7FF] rounded-lg active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>联系 AIMed</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Bleed Bottom Frosted Strip: 4 Quick Anchors + Interactive Core Values */}
        <div
          data-revealed={heroRevealed}
          style={{ transitionDelay: '140ms' }}
          className="solutions-reveal relative z-10 w-full border-t border-white/12 bg-[#0B192C]/72 backdrop-blur-xl px-5 md:px-10 py-4 sm:py-5"
        >
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 lg:divide-x lg:divide-white/12">
              {ABOUT_HERO.heroFacts.map((fact, idx) => (
                <button
                  key={fact.id}
                  type="button"
                  onClick={() => scrollToScreen(fact.targetScreenId)}
                  className={`aimed-press text-left ${
                    idx === 0
                      ? 'lg:pr-8'
                      : idx === 3
                        ? 'lg:pl-8'
                        : 'lg:px-8'
                  } py-1 hover:opacity-95 active:scale-[0.97] transition-[opacity,transform] duration-150 cursor-pointer group flex items-baseline justify-between gap-3`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-mono text-xl sm:text-[24px] lg:text-[26px] font-semibold tracking-tight text-white group-hover:text-[#33D2CF] transition-colors tabular-nums leading-none">
                      {fact.value}
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-[#33D2CF] group-hover:text-[#C9C7FF] transition-colors">
                      {fact.label}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#8C8AEE] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0 transition-all" />
                </button>
              ))}
            </div>

            <div
              aria-label="核心价值观"
              className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3"
            >
              <span className="text-xs font-semibold text-[#33D2CF] shrink-0">
                {ABOUT_HERO.coreValuesTitle}
              </span>
              <div
                ref={valueTablistRef}
                role="tablist"
                aria-label="核心价值观切换"
                className="relative flex flex-wrap items-center gap-6 sm:gap-10"
              >
                <span
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${valueIndicator.x}px, ${valueIndicator.y}px, 0)`,
                    width: valueIndicator.width,
                    opacity: valueIndicator.ready ? 1 : 0,
                  }}
                  className="solutions-sliding-indicator z-10 h-[2px] rounded-full bg-gradient-to-r from-[#33D2CF] via-[#4EA6E8] to-[#8C8AEE]"
                />
                {ABOUT_HERO.coreValues.map((val) => {
                  const isActive = val.index === activeValueIndex;
                  return (
                    <button
                      key={val.index}
                      ref={(el) => {
                        valueTabRefs.current[val.index] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveValueIndex(val.index)}
                      onMouseEnter={() => setActiveValueIndex(val.index)}
                      className="aimed-press group relative pb-1.5 inline-flex items-baseline gap-2 active:scale-[0.97] cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums transition-colors duration-200 ${
                          isActive
                            ? 'text-[#33D2CF]'
                            : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        {val.index}
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-semibold tracking-tight transition-colors duration-200 ${
                          isActive
                            ? 'text-white'
                            : 'text-slate-300 group-hover:text-white'
                        }`}
                      >
                        {val.title}
                      </span>
                      {!valueIndicator.ready && isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 right-0 bottom-0 h-[2px] bg-gradient-to-r from-[#33D2CF] via-[#4EA6E8] to-[#8C8AEE]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          下方阅读区 · 统一采用与「解决方案」一致的浅色冷雾灰画布 (#F4F7FA) 与卡片式布局
         ===================================================================== */}
      <div className="relative z-10 w-full bg-[#F4F7FA] text-[#0B192C]">
        {/* =====================================================================
            第 2 屏 · 关于我们（公司定位 / 愿景与使命 / 场景与未来 / 资质与知产）
           ===================================================================== */}
        <section
          id="about-screen-about"
          ref={aboutReveal.ref}
          aria-label="第 2 屏：关于我们"
          className="scroll-mt-[84px] relative w-full py-16 sm:py-20 lg:py-24 px-5 md:px-10"
        >
          <div className="max-w-7xl w-full mx-auto space-y-8">
            <div
              data-revealed={aboutReveal.revealed}
              style={{ transitionDelay: '0ms' }}
              className="solutions-reveal flex items-center gap-2.5"
            >
              <span
                className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                aria-hidden="true"
              />
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] leading-snug [text-wrap:balance]">
                {ABOUT_PROFILE.sectionTitle}
              </h2>
            </div>

            {/* Top 3 Structured White Architectural Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {ABOUT_PROFILE.blocks.map((block, idx) => (
                <div
                  key={block.id}
                  data-revealed={aboutReveal.revealed}
                  style={{ transitionDelay: `${90 + idx * 85}ms` }}
                  className="solutions-reveal flex"
                >
                  <article className="group w-full relative overflow-hidden solutions-card-interactive bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_12px_36px_-18px_rgba(11,25,44,0.08)] flex flex-col justify-start">
                    <div
                      aria-hidden="true"
                      className="solutions-card-sheen pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_14%,rgba(51,210,207,0.08)_0%,rgba(140,138,238,0.06)_44%,transparent_72%)]"
                    />

                    <div className="relative z-10 p-5 sm:p-6 flex flex-col gap-3.5 flex-1">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                        <h3 className="text-lg sm:text-xl font-semibold text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 leading-snug">
                          {block.title}
                        </h3>
                        <span className="font-mono text-xs font-semibold text-[#0E7490] group-hover:text-[#4F46E5] transition-colors duration-200 tabular-nums">
                          0{idx + 1}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {block.content}
                      </p>
                    </div>
                  </article>
                </div>
              ))}
            </div>

            {/* Bottom Full-Width Qualifications & IP Card */}
            <div
              data-revealed={aboutReveal.revealed}
              style={{ transitionDelay: '220ms' }}
              className="solutions-reveal"
            >
              <div className="group relative overflow-hidden solutions-card-interactive bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_12px_36px_-18px_rgba(11,25,44,0.08)]">
                <div
                  aria-hidden="true"
                  className="solutions-card-sheen pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_14%,rgba(51,210,207,0.08)_0%,rgba(140,138,238,0.06)_44%,transparent_72%)]"
                />
                <div className="relative z-10 px-6 sm:px-8 py-4 sm:py-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-baseline justify-between gap-2">
                  <h3 className="text-lg sm:text-xl font-semibold text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 leading-snug shrink-0">
                    {ABOUT_PROFILE.qualificationsTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {ABOUT_PROFILE.qualificationsSummary}
                  </p>
                </div>

                <div className="relative z-10 p-5 sm:p-6 bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {ABOUT_PROFILE.qualifications.map((item, qIdx) => (
                    <div
                      key={item}
                      data-revealed={aboutReveal.revealed}
                      style={{ transitionDelay: `${260 + qIdx * 40}ms` }}
                      className="solutions-reveal"
                    >
                      <div className="h-full rounded-xl bg-white border border-[#E2E8F0] hover:border-[#33D2CF]/70 hover:text-[#4F46E5] hover:shadow-[0_8px_20px_-10px_rgba(11,25,44,0.12),0_0_0_1px_rgba(51,210,207,0.2)] px-4 py-3 text-xs sm:text-sm font-medium text-[#0B192C] leading-snug flex items-center gap-2.5 shadow-[0_4px_12px_-8px_rgba(11,25,44,0.06)] transition-[color,border-color,box-shadow] duration-200">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE] shrink-0"
                        />
                        <span>{item}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            第 3 屏 · 产品体系：Agent RaaS 覆盖转化医学全链路
           ===================================================================== */}
        <section
          id="about-screen-products"
          ref={productReveal.ref}
          aria-label="第 3 屏：产品体系"
          className="scroll-mt-[84px] relative w-full py-16 sm:py-20 lg:py-24 px-5 md:px-10"
        >
          <div className="relative z-10 max-w-7xl w-full mx-auto space-y-8">
            <div
              data-revealed={productReveal.revealed}
              style={{ transitionDelay: '0ms' }}
              className="solutions-reveal space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] leading-snug [text-wrap:balance]">
                  {ABOUT_PRODUCT_SYSTEM.title}
                </h2>
              </div>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed xl:whitespace-nowrap">
                {ABOUT_PRODUCT_SYSTEM.subtitle}
              </p>
            </div>

            {/* 7-Stage Linear Workflow Track (Non-interactive Process Indicator) */}
            <div
              data-revealed={productReveal.revealed}
              style={{ transitionDelay: '90ms' }}
              className="solutions-reveal border-y border-[#E2E8F0] py-4"
            >
              <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-y-4 gap-x-4">
                {ABOUT_PRODUCT_SYSTEM.pipelineStages.map((stage, idx) => (
                  <li
                    key={stage}
                    data-revealed={productReveal.revealed}
                    style={{ transitionDelay: `${110 + idx * 45}ms` }}
                    className="solutions-reveal flex flex-col gap-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE] shrink-0"
                      />
                      <span className="font-mono text-xs font-semibold text-[#0E7490] tabular-nums shrink-0">
                        0{idx + 1}
                      </span>
                      {idx <
                        ABOUT_PRODUCT_SYSTEM.pipelineStages.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="hidden lg:block flex-1 h-px bg-gradient-to-r from-[#33D2CF]/45 to-[#8C8AEE]/40"
                        />
                      )}
                    </div>
                    <span className="text-sm sm:text-base font-semibold text-[#0B192C]">
                      {stage}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* PharmaMark AI */}
              <div
                data-revealed={productReveal.revealed}
                style={{ transitionDelay: '180ms' }}
                className="solutions-reveal flex"
              >
                <article className="group w-full relative overflow-hidden solutions-card-interactive bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_12px_36px_-18px_rgba(11,25,44,0.08)] flex flex-col justify-between">
                  <div
                    aria-hidden="true"
                    className="h-[2px] w-full bg-gradient-to-r from-[#33D2CF] via-[#625FE1] to-[#B4B2FF] opacity-85 group-hover:opacity-100 transition-opacity duration-200"
                  />
                  <div
                    aria-hidden="true"
                    className="solutions-card-sheen pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_14%,rgba(51,210,207,0.08)_0%,rgba(140,138,238,0.06)_44%,transparent_72%)]"
                  />

                  <div className="relative z-10 p-5 sm:p-6 space-y-4 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-[#0E7490] group-hover:text-[#4F46E5] transition-colors duration-200">
                          {ABOUT_PRODUCT_SYSTEM.pharmaMark.tagline}
                        </div>
                        <h3 className="mt-1 text-xl sm:text-2xl font-semibold text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 leading-snug">
                          {ABOUT_PRODUCT_SYSTEM.pharmaMark.name}
                        </h3>
                      </div>
                      <div className="flex flex-wrap gap-2 font-mono text-xs font-semibold text-[#0E7490]">
                        {ABOUT_PRODUCT_SYSTEM.pharmaMark.highlights.map((m) => (
                          <span
                            key={m}
                            className="px-2.5 py-1 rounded-md bg-[#F4F7FA] border border-[#E2E8F0]"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {ABOUT_PRODUCT_SYSTEM.pharmaMark.agents.map((agent) => (
                        <div
                          key={agent.name}
                          className="group/item rounded-xl bg-[#F4F7FA] hover:bg-white border border-[#E2E8F0] hover:border-[#33D2CF]/70 hover:shadow-[0_8px_20px_-12px_rgba(11,25,44,0.1),0_0_0_1px_rgba(51,210,207,0.18)] p-3.5 space-y-1 transition-[background-color,border-color,box-shadow] duration-200"
                        >
                          <div className="font-mono text-sm font-semibold text-[#0B192C] group-hover/item:text-[#4F46E5] transition-colors duration-150">
                            {agent.name}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {agent.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateSection('solutions-rd')}
                    className="aimed-press solutions-card-footer relative z-10 w-full px-6 sm:px-8 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs sm:text-sm font-semibold active:scale-[0.97] cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="solutions-card-footer-fill pointer-events-none absolute inset-0"
                    />
                    <span className="relative z-10">查看研发立项专题</span>
                    <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </article>
              </div>

              {/* ClinicMed / CommercialX */}
              <div
                data-revealed={productReveal.revealed}
                style={{ transitionDelay: '270ms' }}
                className="solutions-reveal flex"
              >
                <article className="group w-full relative overflow-hidden solutions-card-interactive bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_12px_36px_-18px_rgba(11,25,44,0.08)] flex flex-col justify-between">
                  <div
                    aria-hidden="true"
                    className="h-[2px] w-full bg-gradient-to-r from-[#33D2CF] via-[#625FE1] to-[#B4B2FF] opacity-85 group-hover:opacity-100 transition-opacity duration-200"
                  />
                  <div
                    aria-hidden="true"
                    className="solutions-card-sheen pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_14%,rgba(51,210,207,0.08)_0%,rgba(140,138,238,0.06)_44%,transparent_72%)]"
                  />

                  <div className="relative z-10 p-5 sm:p-6 space-y-4 flex-1">
                    <div>
                      <div className="text-xs font-semibold text-[#0E7490] group-hover:text-[#4F46E5] transition-colors duration-200">
                        {ABOUT_PRODUCT_SYSTEM.commercialX.tagline}
                      </div>
                      <h3 className="mt-1 text-xl sm:text-2xl font-semibold text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 leading-snug">
                        {ABOUT_PRODUCT_SYSTEM.commercialX.name}
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      {ABOUT_PRODUCT_SYSTEM.commercialX.modules.map((mod) => (
                        <div
                          key={mod.name}
                          className="group/item rounded-xl bg-[#F4F7FA] hover:bg-white border border-[#E2E8F0] hover:border-[#33D2CF]/70 hover:shadow-[0_8px_20px_-12px_rgba(11,25,44,0.1),0_0_0_1px_rgba(51,210,207,0.18)] p-3.5 space-y-1 transition-[background-color,border-color,box-shadow] duration-200"
                        >
                          <div className="text-sm font-semibold text-[#0B192C] group-hover/item:text-[#4F46E5] transition-colors duration-150">
                            {mod.name}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {mod.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateSection('luoshu-page')}
                    className="aimed-press solutions-card-footer relative z-10 w-full px-6 sm:px-8 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs sm:text-sm font-semibold active:scale-[0.97] cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="solutions-card-footer-fill pointer-events-none absolute inset-0"
                    />
                    <span className="relative z-10">进入 AIMed 智能体体验</span>
                    <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            第 4 屏 · 发展历程（统一顶部时间标尺 + 左右等高对齐精密时间轴工作台）
           ===================================================================== */}
        <section
          id="about-screen-milestones"
          ref={milestoneReveal.ref}
          aria-label="第 4 屏：发展历程"
          className="scroll-mt-[84px] relative w-full py-16 sm:py-20 lg:py-24 px-5 md:px-10"
        >
          <div className="max-w-7xl w-full mx-auto space-y-6 lg:space-y-8">
            {/* Band 1: Unified Full-Width Section Title & Horizontal Chronology Stepper */}
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 pb-6 border-b border-[#E2E8F0]">
              <div
                data-revealed={milestoneReveal.revealed}
                style={{ transitionDelay: '0ms' }}
                className="solutions-reveal flex items-center gap-2.5"
              >
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] leading-snug [text-wrap:balance]">
                  {ABOUT_MILESTONES.title}
                </h2>
                <span
                  aria-hidden="true"
                  className="text-slate-300 font-mono text-sm ml-1"
                >
                  ·
                </span>
                <span className="font-mono text-xs sm:text-sm font-medium text-slate-500 tabular-nums">
                  {ABOUT_MILESTONES.timeline[0].year} —{' '}
                  {ABOUT_MILESTONES.timeline[ABOUT_MILESTONES.timeline.length - 1].year}
                </span>
              </div>

              <div
                data-revealed={milestoneReveal.revealed}
                style={{ transitionDelay: '80ms' }}
                className="solutions-reveal lg:w-[58%] xl:w-[56%] space-y-2.5"
              >
                <div
                  ref={yearTablistRef}
                  role="tablist"
                  aria-label="按年份切换发展历程"
                  className="relative grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-xl bg-[#EAF0F6] border border-[#DCE5EE]"
                >
                  <span
                    aria-hidden="true"
                    style={{
                      transform: `translate3d(${yearIndicator.x}px, ${yearIndicator.y}px, 0)`,
                      width: yearIndicator.width,
                      height: yearIndicator.height,
                      opacity: yearIndicator.ready ? 1 : 0,
                    }}
                    className="solutions-sliding-indicator z-0 rounded-lg bg-[#0B192C] shadow-[0_8px_18px_-6px_rgba(11,25,44,0.45)]"
                  />
                  {ABOUT_MILESTONES.timeline.map((item, idx) => {
                    const active = activeYear === item.year;
                    const passed = idx <= activeYearIdx;
                    return (
                      <button
                        key={item.year}
                        ref={(el) => {
                          yearTabRefs.current[item.year] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectYear(item.year)}
                        className={`aimed-press relative z-10 min-h-[38px] px-2.5 py-1.5 rounded-lg font-mono text-xs tabular-nums flex items-center justify-center gap-1.5 active:scale-[0.97] transition-colors duration-200 cursor-pointer ${
                          active
                            ? yearIndicator.ready
                              ? 'text-[#33D2CF] font-semibold'
                              : 'bg-[#0B192C] text-[#33D2CF] font-semibold'
                            : passed
                              ? 'text-[#0E7490] font-medium hover:text-[#0B192C]'
                              : 'text-slate-600 font-medium hover:text-[#0B192C]'
                        }`}
                      >
                        <span
                          className={`text-[10px] ${
                            active ? 'text-slate-400' : 'text-slate-400/80'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <span>{item.year}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Calibrated Horizontal Progress Bar */}
                <div className="flex items-center gap-3">
                  <div
                    role="progressbar"
                    aria-label="发展历程时间轴进度"
                    aria-valuemin={1}
                    aria-valuemax={ABOUT_MILESTONES.timeline.length}
                    aria-valuenow={activeYearIdx + 1}
                    className="relative flex-1 h-1.5 rounded-sm bg-[#E2E8F0] overflow-hidden"
                  >
                    <div
                      className="h-full w-full bg-gradient-to-r from-[#33D2CF] via-[#4EA6E8] to-[#8C8AEE] origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{ transform: `scaleX(${milestoneStepRatio})` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#0B192C] tabular-nums shrink-0">
                    {String(activeYearIdx + 1).padStart(2, '0')} /{' '}
                    {String(ABOUT_MILESTONES.timeline.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>

            {/* Band 2: Strictly Top- & Bottom-Aligned Asymmetric Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:items-stretch">
              {/* Left Column: Active Node Dark Telemetry Console + Honors Specification Matrix */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <div
                  data-revealed={milestoneReveal.revealed}
                  style={{ transitionDelay: '100ms' }}
                  className="solutions-reveal relative rounded-2xl bg-[#0B192C] border border-[#1E3A5F]/80 p-6 sm:p-7 text-white overflow-hidden shadow-[0_22px_52px_-24px_rgba(11,25,44,0.55)]"
                >
                  {/* Precision Coordinate Grid + Radial Illumination */}
                  <div
                    aria-hidden="true"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
                      backgroundSize: '28px 28px',
                    }}
                    className="pointer-events-none absolute inset-0"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(300px_200px_at_94%_6%,rgba(51,210,207,0.16),transparent_72%)]"
                  />
                  {/* Corner Optical Calibration Reticles */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3.5 left-3.5 w-2.5 h-2.5 border-t border-l border-[#33D2CF]/55"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-3.5 right-3.5 w-2.5 h-2.5 border-b border-r border-[#8C8AEE]/55"
                  />

                  <div className="relative z-10 space-y-5">
                    <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-3xl sm:text-[34px] font-semibold tabular-nums tracking-tight bg-gradient-to-r from-white via-white to-[#33D2CF] bg-clip-text text-transparent">
                          {activeMilestone.year}
                        </span>
                        <span className="font-mono text-xs font-medium text-[#33D2CF] tabular-nums">
                          {String(activeYearIdx + 1).padStart(2, '0')} /{' '}
                          {String(ABOUT_MILESTONES.timeline.length).padStart(
                            2,
                            '0',
                          )}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepYear(-1)}
                          disabled={activeYearIdx === 0}
                          aria-label="上一个发展节点"
                          className="aimed-press w-8 h-8 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 hover:border-[#33D2CF]/60 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-slate-200 transition-colors duration-150 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepYear(1)}
                          disabled={
                            activeYearIdx ===
                            ABOUT_MILESTONES.timeline.length - 1
                          }
                          aria-label="下一个发展节点"
                          className="aimed-press w-8 h-8 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 hover:border-[#33D2CF]/60 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-slate-200 transition-colors duration-150 cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div
                      key={activeYear}
                      className="solutions-panel-swap min-h-[84px] sm:min-h-[96px] flex items-center"
                    >
                      <p className="text-sm sm:text-[15px] text-slate-100 leading-[1.75]">
                        {activeMilestone.summary}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-white/10 space-y-2.5">
                      <div className="grid grid-cols-6 gap-1.5">
                        {ABOUT_MILESTONES.timeline.map((item, idx) => {
                          const active = idx === activeYearIdx;
                          const passed = idx <= activeYearIdx;
                          return (
                            <button
                              key={item.year}
                              type="button"
                              onClick={() => handleSelectYear(item.year)}
                              aria-label={`跳转至 ${item.year}`}
                              className="group py-1.5 cursor-pointer"
                            >
                              <span
                                className={`block h-1 w-full rounded-[1px] transition-all duration-200 ${
                                  active
                                    ? 'bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE] shadow-[0_0_8px_rgba(51,210,207,0.55)]'
                                    : passed
                                      ? 'bg-[#33D2CF]/60 group-hover:bg-[#33D2CF]'
                                      : 'bg-white/15 group-hover:bg-white/35'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                        <span>{ABOUT_MILESTONES.timeline[0].year}</span>
                        <span className="text-[#33D2CF] font-medium">
                          {activeYear}
                        </span>
                        <span>
                          {
                            ABOUT_MILESTONES.timeline[
                              ABOUT_MILESTONES.timeline.length - 1
                            ].year
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Honors Specification Card (flex-1 anchors bottom flush with right timeline frame) */}
                <div
                  data-revealed={milestoneReveal.revealed}
                  style={{ transitionDelay: '160ms' }}
                  className="solutions-reveal flex-1 flex"
                >
                  <div className="group relative w-full solutions-card-interactive bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_12px_36px_-18px_rgba(11,25,44,0.08)] p-6 flex flex-col justify-between gap-5 overflow-hidden">
                    <div className="relative z-10 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-block w-3.5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                        />
                        <h3 className="text-sm font-semibold text-[#0B192C] group-hover:text-[#0E7490] transition-colors duration-200">
                          {ABOUT_MILESTONES.honorsTitle}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {ABOUT_MILESTONES.honorsSummary}
                      </p>
                    </div>

                    <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-px bg-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
                      {ABOUT_MILESTONES.honors.map((honor, idx) => (
                        <div
                          key={honor}
                          className="bg-[#F8FAFC] hover:bg-white px-3.5 py-2.5 flex items-start gap-2.5 transition-colors duration-150"
                        >
                          <span className="font-mono text-[11px] font-semibold text-[#0E7490] tabular-nums pt-0.5 shrink-0">
                            0{idx + 1}
                          </span>
                          <span className="text-xs font-medium text-[#0B192C] leading-snug">
                            {honor}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Calibrated Vertical Optical Spine & 6-Node Ledger Frame */}
              <div className="lg:col-span-7 flex flex-col">
                <div className="relative flex-1 bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[0_14px_40px_-20px_rgba(11,25,44,0.08)] flex flex-col justify-between overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(460px_240px_at_100%_0%,rgba(51,210,207,0.06),transparent_72%)]"
                  />

                  <div className="relative z-10 flex-1 flex flex-col justify-between gap-2.5 sm:pl-10">
                    {/* Dual-Layer Optical Spine */}
                    <div
                      aria-hidden="true"
                      className="hidden sm:block absolute left-3.5 top-8 bottom-8 w-[2px] -translate-x-1/2 rounded-full bg-[#E2E8F0] overflow-hidden"
                    >
                      <div
                        className="w-full h-full bg-gradient-to-b from-[#33D2CF] via-[#4EA6E8] to-[#8C8AEE] origin-top transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ transform: `scaleY(${milestoneRatio})` }}
                      />
                    </div>

                    {ABOUT_MILESTONES.timeline.map((item, idx) => (
                      <MilestoneTimelineCard
                        key={item.year}
                        year={item.year}
                        indexLabel={`0${idx + 1}`}
                        summary={item.summary}
                        isHighlighted={activeYear === item.year}
                        isPassed={idx <= activeYearIdx}
                        delayMs={80 + idx * 50}
                        revealed={milestoneReveal.revealed}
                        onActivate={() => setActiveYear(item.year)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            第 5 屏 · 合规、安全与信任（精密医疗安全卡片视觉升级）+ 底部暗夜锚点联络卡片
           ===================================================================== */}
        <section
          id="about-screen-security"
          ref={securityReveal.ref}
          aria-label="第 5 屏：合规、安全与信任"
          className="scroll-mt-[84px] relative w-full py-16 sm:py-20 lg:py-24 px-5 md:px-10"
        >
          <div className="max-w-7xl w-full mx-auto space-y-8">
            <div
              data-revealed={securityReveal.revealed}
              style={{ transitionDelay: '0ms' }}
              className="solutions-reveal flex items-center gap-2.5"
            >
              <span
                className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                aria-hidden="true"
              />
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] leading-snug [text-wrap:balance]">
                {ABOUT_SECURITY.title}
              </h2>
            </div>

            {/* 3x2 Upgraded Clinical Precision Security Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
              {ABOUT_SECURITY.clauses.map((clause, cIdx) => {
                const IconComponent =
                  SECURITY_CLAUSE_ICONS[cIdx % SECURITY_CLAUSE_ICONS.length];
                const isSelected = activeSecurityIdx === cIdx;
                return (
                  <div
                    key={clause.index}
                    data-revealed={securityReveal.revealed}
                    style={{ transitionDelay: `${80 + cIdx * 60}ms` }}
                    className="solutions-reveal flex"
                  >
                    <article
                      onMouseEnter={() => setActiveSecurityIdx(cIdx)}
                      onClick={() => setActiveSecurityIdx(cIdx)}
                      className={`group w-full relative overflow-hidden solutions-card-interactive bg-white rounded-2xl border flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'border-[#33D2CF]/80 shadow-[0_16px_38px_-16px_rgba(11,25,44,0.12),0_0_0_1px_rgba(51,210,207,0.24)]'
                          : 'border-[#E2E8F0] shadow-[0_8px_24px_-16px_rgba(11,25,44,0.08)]'
                      }`}
                    >
                      {/* Ambient Radial Sheen */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_14%,rgba(51,210,207,0.10)_0%,rgba(140,138,238,0.07)_44%,transparent_72%)] transition-opacity duration-200 ${
                          isSelected
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />

                      <div className="relative z-10 p-5 flex-1 flex flex-col justify-between gap-3.5">
                        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                          <div className="inline-flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${
                                isSelected
                                  ? 'bg-gradient-to-br from-[#33D2CF]/15 to-[#8C8AEE]/15 border-[#33D2CF]/55 text-[#0E7490]'
                                  : 'bg-[#F4F7FA] border-[#E2E8F0] text-[#0B192C] group-hover:border-[#33D2CF]/55 group-hover:text-[#0E7490]'
                              }`}
                            >
                              <IconComponent className="w-[17px] h-[17px]" />
                            </span>
                            <span
                              className={`font-mono text-sm font-semibold tabular-nums transition-colors duration-200 ${
                                isSelected
                                  ? 'text-[#4F46E5]'
                                  : 'text-[#0E7490] group-hover:text-[#4F46E5]'
                              }`}
                            >
                              {clause.index}
                            </span>
                          </div>
                        </div>

                        <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                          {clause.segments.map((seg, segIdx) =>
                            seg.highlight ? (
                              <strong
                                key={segIdx}
                                className={`font-semibold underline underline-offset-4 transition-colors duration-200 ${
                                  isSelected
                                    ? 'text-[#0B192C] decoration-[#33D2CF]'
                                    : 'text-[#0B192C] decoration-[#33D2CF]/45 group-hover:text-[#4F46E5] group-hover:decoration-[#8C8AEE]'
                                }`}
                              >
                                {seg.text}
                              </strong>
                            ) : (
                              <span key={segIdx}>{seg.text}</span>
                            ),
                          )}
                        </p>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>

            {/* Bottom Conversion & HQ Contact Card (Matches SolutionSubpageTemplate Rounded-3XL Navy Anchor) */}
            <div
              data-revealed={securityReveal.revealed}
              style={{ transitionDelay: '240ms' }}
              className="solutions-reveal relative rounded-3xl overflow-hidden bg-[#0B192C] text-white border border-[#0B192C]/15 shadow-[0_24px_64px_-20px_rgba(11,25,44,0.28)] p-6 sm:p-7 lg:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_80%_at_90%_15%,rgba(51,210,207,0.14)_0%,rgba(140,138,238,0.08)_45%,transparent_78%)]"
              />

              <div className="relative z-10 space-y-4">
                <h3 className="text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight text-white leading-tight [text-wrap:balance]">
                  {ABOUT_SECURITY.ctaBand.headline}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-xs sm:text-sm text-slate-200">
                  <a
                    href={`mailto:${ABOUT_SECURITY.ctaBand.email}`}
                    className="inline-flex items-center gap-2 font-mono text-[#33D2CF] hover:text-[#5CE0DD] hover:underline transition-colors"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>Email: {ABOUT_SECURITY.ctaBand.email}</span>
                  </a>

                  <div className="inline-flex items-center gap-2 font-mono">
                    <Globe className="w-4 h-4 text-[#33D2CF] shrink-0" />
                    <span>{ABOUT_SECURITY.ctaBand.website}</span>
                  </div>

                  <a
                    href={`tel:${ABOUT_SECURITY.ctaBand.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 font-mono hover:text-[#33D2CF] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#33D2CF] shrink-0" />
                    <span>联系电话：{ABOUT_SECURITY.ctaBand.phone}</span>
                  </a>

                  <div className="inline-flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#33D2CF] shrink-0 mt-0.5" />
                    <span>杭州总部：{ABOUT_SECURITY.ctaBand.address}</span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="aimed-press inline-flex items-center gap-2 min-h-[44px] px-5 py-3 rounded-lg border border-white/25 hover:border-[#8C8AEE]/65 bg-white/10 hover:bg-white/18 backdrop-blur-md text-sm font-medium text-white hover:text-[#C9C7FF] active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-4 h-4 text-[#33D2CF]" />
                      <span>已复制邮箱</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-300" />
                      <span>复制联系邮箱</span>
                    </>
                  )}
                </button>

                <a
                  href={`tel:${ABOUT_SECURITY.ctaBand.phone.replace(/\s+/g, '')}`}
                  className="aimed-press inline-flex items-center gap-2 min-h-[44px] px-5 py-3 rounded-lg border border-white/25 hover:border-[#8C8AEE]/65 bg-white/10 hover:bg-white/18 backdrop-blur-md text-sm font-medium text-white hover:text-[#C9C7FF] active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-[#33D2CF]" />
                  <span>拨打电话</span>
                </a>

                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({ kind: 'demo', topic: 'AIMed 转化医学平台演示' })
                  }
                  className="group aimed-press inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-lg bg-gradient-to-r from-[#33D2CF] to-[#2BB8BA] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#0B192C] text-sm font-semibold active:scale-[0.97] transition-[background-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap cursor-pointer"
                >
                  <span>预约团队演示</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* =====================================================================
          全站统一 5 列页脚（对齐解决方案页与首页深海蓝黑页脚）
         ===================================================================== */}
      <footer
        ref={footerRef}
        className="relative z-10 w-full bg-[#0B192C] border-t border-white/10 text-slate-100 px-5 md:px-10 pt-14 pb-10"
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-10">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="text-sm font-semibold text-white">
                  {col.title}
                </h3>
                <ul className="mt-4 space-y-2.5 text-xs text-slate-200">
                  {col.links.map((lnk) => (
                    <li key={lnk.label}>
                      <button
                        type="button"
                        onClick={() => {
                          if (lnk.sectionId) {
                            onNavigateSection(lnk.sectionId);
                          } else if (lnk.modalKind) {
                            onOpenModal({
                              kind: lnk.modalKind,
                              itemId: lnk.itemId,
                            } as AimedModalState);
                          }
                        }}
                        className="aimed-press hover:text-[#33D2CF] active:scale-[0.97] transition-colors text-left cursor-pointer"
                      >
                        {lnk.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div>
              <h3 className="text-sm font-semibold text-white">客户中心</h3>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-200">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenModal({ kind: 'support', tab: 'support' })
                    }
                    className="aimed-press hover:text-[#33D2CF] active:scale-[0.97] transition-colors cursor-pointer"
                  >
                    客户支持
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenModal({ kind: 'support', tab: 'training' })
                    }
                    className="aimed-press hover:text-[#33D2CF] active:scale-[0.97] transition-colors cursor-pointer"
                  >
                    产品培训
                  </button>
                </li>
                <li>
                  <a
                    href="mailto:trans.med@aimed.cn"
                    className="inline-flex items-center gap-1.5 hover:text-[#33D2CF] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#33D2CF]" />
                    <span>trans.med@aimed.cn</span>
                  </a>
                </li>
                <li>
                  <a
                    href="tel:+86051785125006"
                    className="hover:text-[#33D2CF] transition-colors font-mono"
                  >
                    +86 0517-8512 5006
                  </a>
                </li>
              </ul>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'demo' })}
                  className="aimed-press px-4 py-2 bg-gradient-to-r from-[#33D2CF] to-[#2BB8BA] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#0B192C] text-xs font-semibold rounded-lg active:scale-[0.97] transition-[background-color,transform] duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  联系 AIMed
                </button>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onOpenModal({ kind: 'legal', doc: 'legal' })}
                className="aimed-press hover:text-[#33D2CF] active:scale-[0.97] transition-colors cursor-pointer"
              >
                法律声明
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ kind: 'legal', doc: 'privacy' })}
                className="aimed-press hover:text-[#33D2CF] active:scale-[0.97] transition-colors cursor-pointer"
              >
                隐私政策
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ kind: 'legal', doc: 'accessibility' })
                }
                className="aimed-press hover:text-[#33D2CF] active:scale-[0.97] transition-colors cursor-pointer"
              >
                无障碍访问说明
              </button>
            </div>
            <p className="text-slate-400">
              杭州总部：浙江省杭州市滨江区物联网街 369 号大华江虹 A 幢 9 楼 · 杭州慧医道科技有限公司
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
