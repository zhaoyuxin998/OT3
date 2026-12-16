import { ArrowRight, ArrowUpRight, FileSearch, Mail, Plus } from 'lucide-react';
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { PageTransitionPhase } from '../App';
import { FOOTER_COLUMNS } from '../data/aimedContent';
import type {
  RoleFilterId,
  ScenarioHorizontalCard,
  SolutionSubpageConfig,
} from '../data/solutionsSubpages';
import type { AimedModalState } from './AimedModals';
import {
  ScreenProgressHud,
  type ScreenNavItem,
  useScreenReveal,
  useScreenScrollSpy,
} from './ScreenProgressHud';

interface SolutionSubpageTemplateProps {
  config: SolutionSubpageConfig;
  onOpenModal: (modal: AimedModalState) => void;
  onNavigateSection: (sectionId: string) => void;
  transitionPhase?: PageTransitionPhase;
}

const CIRCLED_NUMBERS = ['①', '②', '③', '④', '⑤'] as const;

function ScenarioMicroVisual({
  card,
  photoFailed,
  onPhotoError,
}: {
  card: ScenarioHorizontalCard;
  photoFailed: boolean;
  onPhotoError: () => void;
}) {
  if (card.visualKind === 'lab-photo') {
    if (photoFailed || !card.imageSrc) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-[#0B192C] to-[#142D4C] flex flex-col items-center justify-center p-4 text-center">
          <FileSearch className="w-7 h-7 text-[#33D2CF] mb-2" />
          <span className="text-xs font-medium text-white">
            靶点与疾病关联验证
          </span>
        </div>
      );
    }
    return (
      <div className="relative w-full h-full bg-[#0B192C]">
        <img
          src={card.imageSrc}
          alt={card.imageAlt ?? card.title}
          referrerPolicy="no-referrer"
          onError={onPhotoError}
          className="w-full h-full object-cover object-[50%_40%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B192C]/55 via-transparent to-[#0B192C]/10"
        />
        <div className="absolute bottom-2.5 left-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-[#0B192C]/80 backdrop-blur-md border border-white/15 flex items-center justify-between text-[11px] font-mono text-slate-100 tabular-nums">
          <span>Target · Disease</span>
          <span className="text-[#33D2CF]">已关联</span>
        </div>
      </div>
    );
  }

  if (card.visualKind === 'compound-slice') {
    return (
      <div className="w-full h-full bg-[#0B192C] text-white p-3.5 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/12">
          <span className="font-mono text-[11px] font-semibold text-[#33D2CF] tabular-nums">
            CMPD-4082
          </span>
          <span className="text-[11px] font-mono text-slate-300 tabular-nums">
            IC50 12.4 nM
          </span>
        </div>

        <div className="space-y-2">
          {[
            { label: '结构与活性', code: 'SAR #18' },
            { label: '文献出处', code: 'PMID 3948' },
            { label: '同族专利', code: 'EP 3718 B1' },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.06] border border-white/10 px-2.5 py-1.5"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-200">
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[#33D2CF] shrink-0"
                />
                <span>{row.label}</span>
              </span>
              <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                {row.code}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
          <span>FTO 核对状态</span>
          <span className="text-[#33D2CF] font-medium">3 项已对齐</span>
        </div>
      </div>
    );
  }

  if (card.visualKind === 'pipeline-slice') {
    const lanes = [
      { code: 'CAND-A', stage: 'Phase III', pct: '86%', accent: 'bg-[#33D2CF]' },
      { code: 'COMP-B', stage: 'Phase II', pct: '62%', accent: 'bg-[#0B192C]' },
      { code: 'CAND-C', stage: 'Phase I', pct: '38%', accent: 'bg-[#8C8AEE]' },
    ];
    return (
      <div className="w-full h-full bg-[#F4F7FA] text-[#0B192C] p-3.5 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
          <span className="text-[11px] font-semibold text-[#0B192C]">
            同靶点管线阶段
          </span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            14 项对照
          </span>
        </div>

        <div className="space-y-2.5">
          {lanes.map((lane) => (
            <div key={lane.code} className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="font-semibold text-[#0B192C]">
                  {lane.code}
                </span>
                <span className="text-slate-500">{lane.stage}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  style={{ width: lane.pct }}
                  className={`h-full rounded-full ${lane.accent}`}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-1.5 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
          <span>终点窗口</span>
          <span className="font-mono font-semibold text-[#0B192C]">
            24w / 36w
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0B192C] text-white p-3.5 flex flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/12">
        <span className="text-[11px] font-semibold text-[#33D2CF]">
          AI 证据溯源
        </span>
        <span className="font-mono text-[11px] text-slate-300 tabular-nums">
          句级锚定
        </span>
      </div>

      <div className="rounded-lg bg-white/[0.06] border border-white/10 p-2.5 space-y-2">
        <p className="text-[11px] leading-relaxed text-slate-100">
          对照组在疾病进展后交叉用药占比{' '}
          <span className="font-mono text-[#33D2CF] tabular-nums">28.4%</span>
          ，需在立项复核时校准统计口径。
        </p>
        <div className="flex flex-wrap gap-1.5 font-mono text-[10px] tabular-nums">
          <span className="px-1.5 py-0.5 rounded bg-[#33D2CF]/15 border border-[#33D2CF]/40 text-[#33D2CF]">
            NCT05421890
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#33D2CF]/15 border border-[#33D2CF]/40 text-[#33D2CF]">
            EP 3718542
          </span>
        </div>
      </div>

      <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
        <span>原始出处</span>
        <span className="text-[#33D2CF] font-medium">一键定位原文</span>
      </div>
    </div>
  );
}

export function SolutionSubpageTemplate({
  config,
  onOpenModal,
  onNavigateSection,
  transitionPhase = 'idle',
}: SolutionSubpageTemplateProps) {
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [activeRoleFilter, setActiveRoleFilter] = useState<RoleFilterId>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const footerRef = useRef<HTMLElement | null>(null);

  const featuredReveal = useScreenReveal<HTMLElement>();
  const scenariosReveal = useScreenReveal<HTMLElement>();
  const faqReveal = useScreenReveal<HTMLElement>();
  const ctaReveal = useScreenReveal<HTMLElement>();

  const screens = useMemo<ScreenNavItem[]>(
    () => [
      { id: 'solutions-screen-hero', code: '01', label: config.banner.eyebrow },
      {
        id: config.featured.sectionId,
        code: '02',
        label: config.featured.eyebrow,
      },
      {
        id: config.scenarios.sectionId,
        code: '03',
        label: config.scenarios.eyebrow,
      },
      { id: config.faq.sectionId, code: '04', label: config.faq.eyebrow },
      {
        id: 'solutions-screen-cta',
        code: '05',
        label: config.bottomCta.eyebrow,
      },
    ],
    [
      config.banner.eyebrow,
      config.featured.sectionId,
      config.featured.eyebrow,
      config.scenarios.sectionId,
      config.scenarios.eyebrow,
      config.faq.sectionId,
      config.faq.eyebrow,
      config.bottomCta.eyebrow,
    ],
  );

  const { activeIndex, footerVisibility, jumpToScreen } = useScreenScrollSpy(
    screens,
    footerRef,
  );

  const roleTablistRef = useRef<HTMLDivElement | null>(null);
  const roleTabRefs = useRef<
    Partial<Record<RoleFilterId, HTMLButtonElement | null>>
  >({});
  const [roleIndicator, setRoleIndicator] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const updateRoleIndicator = useCallback(() => {
    const activeEl = roleTabRefs.current[activeRoleFilter];
    const listEl = roleTablistRef.current;
    if (!activeEl || !listEl) return;
    setRoleIndicator({
      x: activeEl.offsetLeft,
      y: activeEl.offsetTop,
      width: activeEl.offsetWidth,
      height: activeEl.offsetHeight,
      ready: true,
    });
  }, [activeRoleFilter]);

  useLayoutEffect(() => {
    updateRoleIndicator();
  }, [updateRoleIndicator, config.scenarios.roleFilters]);

  useEffect(() => {
    const listEl = roleTablistRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateRoleIndicator());
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [updateRoleIndicator]);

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

  const filteredCards =
    activeRoleFilter === 'all'
      ? config.scenarios.cards
      : config.scenarios.cards.filter((card) =>
          card.roles.includes(activeRoleFilter),
        );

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
      className="min-h-screen bg-[#F4F7FA] text-[#0B192C]"
    >
      <ScreenProgressHud
        screens={screens}
        activeIndex={activeIndex}
        footerVisibility={footerVisibility}
        onJumpToScreen={jumpToScreen}
      />

      {/* =====================================================================
          第一屏 · 顶部全宽科研实景叠加 Banner（全屏包裹上方导航栏 + 底部磨砂数据条）
         ===================================================================== */}
      <section
        id="solutions-screen-hero"
        aria-label={config.banner.ariaLabel}
        className="relative w-full min-h-[620px] sm:min-h-[680px] lg:min-h-[100svh] flex flex-col justify-between overflow-hidden bg-[#0B192C] text-white border-b border-white/10 shadow-[0_24px_64px_-24px_rgba(11,25,44,0.35)]"
      >
        {/* Full-Bleed Lab Photographic Backdrop Wrapping Behind Top Nav */}
        {!failedImages.banner && (
          <img
            src={config.banner.imageSrc}
            alt={config.banner.imageAlt}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedImages((prev) => ({ ...prev, banner: true }))
            }
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}

        {/* Left-to-Right Deep Navy Scrim (92% -> 35%) + Top Nav Legibility Vignette */}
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

        {/* Banner Main Copy + Dual CTAs (Padded to sit below floating AimedHeader) */}
        <div className="relative z-10 flex-1 flex items-center px-5 md:px-10 pt-[116px] sm:pt-[132px] pb-8 sm:pb-12">
          <div
            data-revealed={heroRevealed}
            style={{ transitionDelay: '0ms' }}
            className="solutions-reveal w-full max-w-7xl mx-auto"
          >
            <div className="max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-medium text-[#33D2CF]">
              <span
                className="inline-block w-6 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                aria-hidden="true"
              />
              <span>{config.banner.eyebrow}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-semibold tracking-tight text-white leading-[1.14] [text-wrap:balance] max-w-2xl">
              {config.banner.title}
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed lg:whitespace-nowrap">
              {config.banner.description}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenModal(config.banner.primaryCta.modal)}
                className="group aimed-press inline-flex items-center gap-2 min-h-[44px] px-6 py-3 bg-gradient-to-r from-[#33D2CF] to-[#2BB8BA] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#0B192C] text-sm font-semibold rounded-lg active:scale-[0.97] transition-[background-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{config.banner.primaryCta.label}</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => onOpenModal(config.banner.secondaryCta.modal)}
                className="aimed-press inline-flex items-center gap-2 min-h-[44px] px-5 py-3 bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/30 hover:border-[#8C8AEE]/65 text-sm font-medium text-white hover:text-[#C9C7FF] rounded-lg active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{config.banner.secondaryCta.label}</span>
              </button>
            </div>
            </div>
          </div>
        </div>

        {/* Full-Bleed Bottom Frosted Data Strip */}
        <div
          data-revealed={heroRevealed}
          style={{ transitionDelay: '140ms' }}
          className="solutions-reveal relative z-10 w-full bg-[#0B192C]/72 backdrop-blur-xl border-t border-white/12 px-5 md:px-10 py-4 sm:py-5"
        >
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-0 md:divide-x md:divide-white/12">
              {config.banner.metrics.map((metric, idx) => (
                <div
                  key={metric.label}
                  className={`${
                    idx === 0
                      ? 'md:pr-8'
                      : idx === 1
                        ? 'md:px-8'
                        : 'md:pl-8'
                  } flex items-baseline justify-between md:justify-start gap-4`}
                >
                  <span className="text-xl sm:text-[24px] lg:text-[26px] font-semibold font-mono tracking-tight text-white tabular-nums leading-none shrink-0">
                    {metric.value}
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-xs sm:text-sm font-semibold text-[#33D2CF]">
                      {metric.label}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {metric.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-300 leading-relaxed">
              {config.banner.note}
            </p>
          </div>
        </div>
      </section>

      {/* =====================================================================
          第二屏 · 特色主推横向大卡片（左 40% 科研实景大图 + 右 60% 5 维立项核对）
         ===================================================================== */}
      <section
        id={config.featured.sectionId}
        ref={featuredReveal.ref}
        aria-label={config.featured.ariaLabel}
        className="scroll-mt-[84px] py-16 sm:py-20 lg:py-24 px-5 md:px-10"
      >
        <div className="max-w-7xl w-full mx-auto space-y-6">
          <div
            data-revealed={featuredReveal.revealed}
            style={{ transitionDelay: '0ms' }}
            className="solutions-reveal flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#0B192C]"
          >
            <span
              className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
              aria-hidden="true"
            />
            <span>{config.featured.eyebrow}</span>
          </div>

          <div
            data-revealed={featuredReveal.revealed}
            style={{ transitionDelay: '100ms' }}
            className="solutions-reveal"
          >
            <article className="group solutions-card-interactive overflow-hidden bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_12px_36px_-18px_rgba(11,25,44,0.08)]">
            {/* Top Gradient Accent Hairline matching Homepage Ch.06 */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-[#33D2CF] via-[#625FE1] to-[#B4B2FF] opacity-85 group-hover:opacity-100 transition-opacity duration-200"
            />
            <div
              aria-hidden="true"
              className="solutions-card-sheen pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_14%,rgba(51,210,207,0.08)_0%,rgba(140,138,238,0.06)_44%,transparent_72%)]"
            />

            <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row gap-7 lg:gap-9 items-stretch">
              {/* Left 40% Cold-Blue Lab Photo */}
              <div className="lg:w-[40%] shrink-0 relative rounded-xl overflow-hidden min-h-[260px] lg:min-h-[380px] bg-[#0B192C]">
                {failedImages.featured ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                    <FileSearch className="w-9 h-9 text-[#33D2CF] mb-3" />
                    <span className="text-sm font-semibold">
                      {config.featured.title}
                    </span>
                  </div>
                ) : (
                  <img
                    src={config.featured.imageSrc}
                    alt={config.featured.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, featured: true }))
                    }
                    className="w-full h-full object-cover object-center"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B192C]/60 via-[#0B192C]/15 to-[#0B192C]/10"
                />
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0B192C]/82 backdrop-blur-md border border-white/15 text-xs font-medium text-white">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-[#33D2CF] shrink-0"
                  />
                  <span>{config.featured.imageBadge}</span>
                </div>
              </div>

              {/* Right 60% Structured 5-Dimension Ledger */}
              <div className="lg:w-[60%] flex flex-col justify-between gap-6 py-1">
                <div className="space-y-4">
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 leading-snug [text-wrap:balance]">
                    {config.featured.title}
                  </h2>

                  <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed xl:whitespace-nowrap">
                    {config.featured.description}
                  </p>

                  <div className="mt-2 space-y-1.5">
                    {config.featured.rows.map((row, rowIdx) => (
                      <div
                        key={row.label}
                        data-revealed={featuredReveal.revealed}
                        style={{ transitionDelay: `${160 + rowIdx * 55}ms` }}
                        className="group/row solutions-reveal solutions-table-row rounded-lg px-3 py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-5 items-baseline"
                      >
                        <div className="sm:col-span-3 text-xs font-semibold text-slate-500 group-hover/row:text-[#0E7490] transition-colors duration-150">
                          {row.label}
                        </div>
                        <div className="sm:col-span-9 text-sm leading-relaxed text-slate-700 group-hover/row:text-[#0B192C] transition-colors duration-150">
                          {row.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onOpenModal(config.featured.ctaModal)}
                    className="aimed-press inline-flex items-center gap-2 text-sm font-semibold text-[#0B192C] group-hover:text-[#4F46E5] active:scale-[0.97] transition-[color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer"
                  >
                    <span>{config.featured.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 text-[#33D2CF] group-hover:text-[#8C8AEE] transition-transform duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>
            </article>
          </div>
        </div>
      </section>

      {/* =====================================================================
          第三屏 · 角色筛选胶囊轨道 + 双列横向图文卡片网格
         ===================================================================== */}
      <section
        id={config.scenarios.sectionId}
        ref={scenariosReveal.ref}
        aria-label={config.scenarios.ariaLabel}
        className="scroll-mt-[84px] py-16 sm:py-20 lg:py-24 px-5 md:px-10"
      >
        <div className="max-w-7xl w-full mx-auto space-y-6">
          <div
            data-revealed={scenariosReveal.revealed}
            style={{ transitionDelay: '0ms' }}
            className="solutions-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#0B192C]">
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <span>{config.scenarios.eyebrow}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] leading-snug [text-wrap:balance]">
                {config.scenarios.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed lg:whitespace-nowrap">
                {config.scenarios.description}
              </p>
            </div>
          </div>

          {/* Pill-Shaped Role Filter Rail with Sliding Indicator */}
          <div
            ref={roleTablistRef}
            data-revealed={scenariosReveal.revealed}
            style={{ transitionDelay: '60ms' }}
            role="tablist"
            aria-label="按研发团队角色筛选"
            className="solutions-reveal relative flex flex-wrap items-center gap-2.5"
          >
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${roleIndicator.x}px, ${roleIndicator.y}px, 0)`,
                width: roleIndicator.width,
                height: roleIndicator.height,
                opacity: roleIndicator.ready ? 1 : 0,
              }}
              className="solutions-sliding-indicator z-0 rounded-full bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE] shadow-[0_8px_20px_-8px_rgba(51,210,207,0.45)]"
            />
            {config.scenarios.roleFilters.map((role) => {
              const isSelected = activeRoleFilter === role.id;
              return (
                <button
                  key={role.id}
                  ref={(el) => {
                    roleTabRefs.current[role.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveRoleFilter(role.id)}
                  className={`aimed-press relative z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm border active:scale-[0.97] transition-[background-color,color,border-color,transform] duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? roleIndicator.ready
                        ? 'bg-transparent text-[#0B192C] font-semibold border-transparent'
                        : 'bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE] text-[#0B192C] font-semibold border-transparent shadow-[0_8px_20px_-8px_rgba(51,210,207,0.45)]'
                      : 'bg-white text-slate-600 font-medium border-[#E2E8F0] hover:border-[#33D2CF]/70 hover:bg-[#33D2CF]/[0.06] hover:text-[#0B192C]'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#0B192C] shrink-0"
                    />
                  )}
                  {role.index && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isSelected ? 'text-[#0B192C]/75' : 'text-slate-400'
                      }`}
                    >
                      {role.index}
                    </span>
                  )}
                  <span>{role.label}</span>
                </button>
              );
            })}
          </div>

          {/* 2-Column Horizontal Cards Grid */}
          <div
            key={activeRoleFilter}
            className="solutions-panel-swap grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"
          >
            {filteredCards.map((card, idx) => (
              <div
                key={card.id}
                data-revealed={scenariosReveal.revealed}
                style={{ transitionDelay: `${130 + idx * 85}ms` }}
                className="solutions-reveal flex"
              >
                <article className="group w-full solutions-card-interactive overflow-hidden bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_10px_30px_-18px_rgba(11,25,44,0.08)] flex flex-col justify-between">
                  <div
                    aria-hidden="true"
                    className="solutions-card-sheen pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_84%_12%,rgba(51,210,207,0.09)_0%,rgba(140,138,238,0.07)_45%,transparent_72%)]"
                  />

                  {/* Upper Horizontal Visual + Structured Text */}
                  <div className="relative z-10 p-5 flex-1 flex flex-col sm:flex-row gap-5 items-stretch">
                    {/* Left Square/Portrait Visual or Micro UI Slice */}
                    <div className="w-full sm:w-[210px] lg:w-[224px] min-h-[196px] sm:min-h-[214px] shrink-0 rounded-xl overflow-hidden border border-[#E2E8F0] group-hover:border-[#33D2CF]/55 transition-colors duration-200">
                      <ScenarioMicroVisual
                        card={card}
                        photoFailed={Boolean(failedImages[card.id])}
                        onPhotoError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [card.id]: true,
                          }))
                        }
                      />
                    </div>

                    {/* Right Structured Summary & Points */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#0E7490] group-hover:text-[#4F46E5] transition-colors duration-200 tabular-nums">
                          {card.tag}
                        </span>
                        <span className="text-xs text-slate-400 truncate">
                          {card.roleLabels.join(' · ')}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-semibold text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 leading-snug">
                        {card.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {card.description}
                      </p>

                      <ul className="pt-1.5 border-t border-[#E2E8F0] space-y-1">
                        {card.points.map((point, pIdx) => (
                          <li
                            key={point}
                            className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 leading-snug"
                          >
                            <span className="font-semibold text-[#0E7490] shrink-0 tabular-nums">
                              {CIRCLED_NUMBERS[pIdx] ?? `${pIdx + 1}.`}
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Full-Bleed Interactive Footer Band (Unified with Homepage Ch.03) */}
                  <button
                    type="button"
                    onClick={() => onOpenModal(card.ctaModal)}
                    className="aimed-press solutions-card-footer relative z-10 w-full px-6 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="solutions-card-footer-fill pointer-events-none absolute inset-0"
                    />
                    <span className="relative z-10">{card.ctaLabel}</span>
                    <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          第四屏 · 常见问题（手风琴，独立占满单屏便于全量展示）
         ===================================================================== */}
      <section
        id={config.faq.sectionId}
        ref={faqReveal.ref}
        aria-label="常见问题与延伸参考"
        className="scroll-mt-[84px] py-16 sm:py-20 lg:py-24 px-5 md:px-10"
      >
        <div className="max-w-7xl w-full mx-auto">
          {/* FAQ Asymmetric 2-Column Split inside Unified White Rounded Block */}
          <div
            data-revealed={faqReveal.revealed}
            style={{ transitionDelay: '0ms' }}
            className="solutions-reveal bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#33D2CF]/50 shadow-[0_12px_36px_-18px_rgba(11,25,44,0.08)] transition-colors duration-200 overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-[#33D2CF] via-[#625FE1] to-[#B4B2FF] opacity-85"
            />
            <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Guide Rail + Nested Contact Helper Card (4 Columns) */}
              <div className="lg:col-span-4 space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#0B192C]">
                    <span
                      className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                      aria-hidden="true"
                    />
                    <span>{config.faq.eyebrow}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C] leading-snug [text-wrap:balance]">
                    {config.faq.title}
                  </h2>
                </div>

                {/* Nested Rounded-XL Contact Helper Card */}
                <div className="bg-[#F4F7FA] rounded-xl border border-[#E2E8F0] hover:border-[#33D2CF]/70 transition-colors duration-200 p-5 sm:p-6 space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold text-[#0B192C]">
                      仍有其他疑问？
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      欢迎联系我们的药械研究顾问，我们将在一个工作日内为您解答。
                    </p>
                  </div>

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                    <a
                      href="mailto:trans.med@aimed.cn"
                      className="aimed-press inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#0B192C] hover:text-[#0E7490] underline underline-offset-4 decoration-[#CBD5E1] hover:decoration-[#0E7490] active:scale-[0.97] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#0E7490] shrink-0" />
                      <span>trans.med@aimed.cn</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => onOpenModal(config.banner.primaryCta.modal)}
                      className="aimed-press inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E7490] hover:text-[#4F46E5] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>预约实机演示</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Single-Column Minimal Hairline Accordion (8 Columns) */}
              <div className="lg:col-span-8">
                {config.faq.items.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  const isLast = idx === config.faq.items.length - 1;
                  return (
                    <div
                      key={item.q}
                      data-revealed={faqReveal.revealed}
                      style={{ transitionDelay: `${90 + idx * 55}ms` }}
                      className={`solutions-reveal ${isLast ? '' : 'border-b border-[#E2E8F0]'} ${
                        idx === 0 ? 'pb-3.5 pt-1' : isLast ? 'pt-3.5 pb-1' : 'py-3.5'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="group aimed-press w-full text-left flex items-center justify-between gap-6 cursor-pointer active:scale-[0.97]"
                      >
                        <span className="text-base sm:text-lg font-semibold leading-snug text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]">
                          {item.q}
                        </span>

                        <span
                          aria-hidden="true"
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                            isOpen
                              ? 'bg-[#33D2CF] border-[#33D2CF] text-[#0B192C]'
                              : 'bg-[#F4F7FA] border-[#E2E8F0] text-slate-600 group-hover:border-[#33D2CF] group-hover:text-[#0E7490]'
                          }`}
                        >
                          <Plus
                            className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                              isOpen ? 'rotate-45' : 'rotate-0'
                            }`}
                          />
                        </span>
                      </button>

                      {isOpen && (
                        <div className="aimed-accordion-content pt-3 pr-12">
                          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                            {item.a}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          第五屏 · 相关资料 + 底部科研实景叠加 CTA 横幅（单屏完整呈现）
         ===================================================================== */}
      <section
        id="solutions-screen-cta"
        ref={ctaReveal.ref}
        aria-label="延伸参考与预约药物研发演示"
        className="scroll-mt-[84px] py-16 sm:py-20 lg:py-24 px-5 md:px-10"
      >
        <div className="max-w-7xl w-full mx-auto space-y-12">
          {/* Related Resources 3-Column Pure White Card Row (Aligned with Homepage Ch.03 & Ch.06) */}
          <div className="space-y-4">
            <div
              data-revealed={ctaReveal.revealed}
              style={{ transitionDelay: '0ms' }}
              className="solutions-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#0B192C]">
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                    aria-hidden="true"
                  />
                  <span>{config.resources.eyebrow}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0B192C]">
                  {config.resources.title}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {config.resources.items.map((res, idx) => (
                <div
                  key={res.title}
                  data-revealed={ctaReveal.revealed}
                  style={{ transitionDelay: `${85 + idx * 80}ms` }}
                  className="solutions-reveal flex"
                >
                  <article className="group w-full solutions-card-interactive overflow-hidden bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_10px_30px_-18px_rgba(11,25,44,0.08)] flex flex-col justify-between">
                    <div
                      aria-hidden="true"
                      className="h-[2px] w-full bg-gradient-to-r from-[#33D2CF] via-[#625FE1] to-[#B4B2FF] opacity-85 group-hover:opacity-100 transition-opacity duration-200"
                    />
                    <div
                      aria-hidden="true"
                      className="solutions-card-sheen pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_14%,rgba(51,210,207,0.09)_0%,rgba(140,138,238,0.07)_44%,transparent_72%)]"
                    />

                    <div className="relative z-10 p-6 space-y-2 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-[#0E7490] group-hover:text-[#4F46E5] transition-colors duration-200 tabular-nums">
                          0{idx + 1}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-medium text-slate-600">
                          {res.category}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-[#0B192C] group-hover:text-[#4F46E5] transition-colors duration-200 leading-snug">
                        {res.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenModal(res.modal)}
                      className="aimed-press solutions-card-footer relative z-10 w-full px-6 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className="solutions-card-footer-fill pointer-events-none absolute inset-0"
                      />
                      <span className="relative z-10">{res.cta}</span>
                      <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </article>
                </div>
              ))}
            </div>
          </div>

          <div
            data-revealed={ctaReveal.revealed}
            style={{ transitionDelay: '220ms' }}
            className="solutions-reveal relative rounded-3xl overflow-hidden bg-[#0B192C] text-white border border-[#0B192C]/15 shadow-[0_24px_64px_-20px_rgba(11,25,44,0.28)]"
          >
            {!failedImages.bottomCta && (
              <img
                src={config.bottomCta.imageSrc}
                alt={config.bottomCta.imageAlt}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, bottomCta: true }))
                }
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}

            <div
              aria-hidden="true"
              style={{
                background:
                  'linear-gradient(120deg, rgba(11, 25, 44, 0.92) 0%, rgba(11, 25, 44, 0.78) 55%, rgba(11, 25, 44, 0.68) 100%)',
              }}
              className="pointer-events-none absolute inset-0"
            />

            <div className="relative z-10 px-7 sm:px-12 lg:px-14 py-10 sm:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#33D2CF]">
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                    aria-hidden="true"
                  />
                  <span>{config.bottomCta.eyebrow}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight text-white leading-tight [text-wrap:balance]">
                  {config.bottomCta.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed xl:whitespace-nowrap">
                  {config.bottomCta.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onNavigateSection(config.bottomCta.secondarySectionId)
                  }
                  className="aimed-press min-h-[44px] px-5 py-3 text-sm font-medium text-white hover:text-[#C9C7FF] bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/25 hover:border-[#8C8AEE]/65 rounded-lg active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap cursor-pointer"
                >
                  {config.bottomCta.secondaryLabel}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal(config.bottomCta.primaryModal)}
                  className="group aimed-press inline-flex items-center gap-2 min-h-[44px] px-6 py-3 bg-gradient-to-r from-[#33D2CF] to-[#2BB8BA] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#0B192C] text-sm font-semibold rounded-lg active:scale-[0.97] transition-[background-color,transform] duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap cursor-pointer"
                >
                  <span>{config.bottomCta.primaryLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-[150ms] ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          全局深海蓝黑页脚（对齐首页第 07 屏 5 栏页脚）
         ===================================================================== */}
      <footer
        ref={footerRef}
        className="w-full bg-[#0B192C] text-slate-100 px-5 md:px-10 pt-14 pb-10 border-t border-white/10"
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
            <div>杭州慧医道科技有限公司 · 浙江省杭州市滨江区物联网街 369 号大华江虹 A 幢 9 楼</div>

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
                无障碍访问
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
