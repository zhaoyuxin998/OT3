import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { type CSSProperties, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AimedDataMatrix } from '../components/AimedDataMatrix';
import { AimedFooter } from '../components/AimedFooter';
import type { AimedModalState } from '../components/AimedModals';
import type { AppRoute } from '../components/Navbar';
import { PharmaLifeSection } from '../components/PharmaLifeSection';
import PharmaGalaxy3D, { type GalaxyStoryboardState, type GalaxyTooltip } from '../components/PharmaGalaxy3D';
import GalaxyTooltipCard from '../components/GalaxyTooltipCard';
import {
  ScreenProgressHud,
  type ScreenNavItem,
  useScreenScrollSpy,
} from '../components/ScreenProgressHud';
import {
  CASE_STUDIES,
  type DataMetricItem,
  GUIDED_DEMO_ROUNDS,
} from '../data/aimedContent';
import { fmt, ONTOLOGY_MODEL } from '../data/ontologyData';
import { CASE_LOGOS, HERO_SLIDES } from '../data/websiteData';

interface HomePageProps {
  onNavigate: (route: AppRoute, params?: { dom?: string; node?: string }) => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenModal: (modal: AimedModalState) => void;
}

const HOME_SCREENS: readonly ScreenNavItem[] = [
  { id: 'chapter-01', code: '01', label: '三维本体星图' },
  { id: 'chapter-capabilities', code: '02', label: '核心优势' },
  { id: 'chapter-02', code: '03', label: 'OntoMed™' },
  { id: 'chapter-05', code: '04', label: '数据底座' },
  { id: 'chapter-pharma-life', code: '05', label: '一个药的宇宙' },
  { id: 'chapter-04', code: '06', label: '应用示例' },
  { id: 'chapter-07', code: '07', label: '合作生态' },
];

interface KeyframePose {
  focusDoms: string[] | null;
  galaxyScale: number;
  viewOffsetX: number;
  viewOffsetY: number;
  distScale: number;
  rotY: number;
  elevation: number;
  globalOpacity: number;
}

const STORYBOARD_POSES: KeyframePose[] = [
  // Screen 1: 首屏 3 轮播 Banner — 右置全景展示与一级域标签（对齐参考图比例）
  {
    focusDoms: null,
    galaxyScale: 1,
    viewOffsetX: -0.18,
    viewOffsetY: 0.01,
    distScale: 1.38,
    rotY: 0,
    elevation: 0.64,
    globalOpacity: 1.0,
  },
  // Screen 2: 核心功能数字 — 向下滑动时整体比例适度缩小 + 柔和聚焦「药物研发」星团
  {
    focusDoms: ['rd'],
    galaxyScale: 1,
    viewOffsetX: -0.18,
    viewOffsetY: -0.05,
    distScale: 1.54,
    rotY: 0.24,
    elevation: 0.56,
    globalOpacity: 0.88,
  },
  // Screen 3: AIMed 智能体 — 保持适度缩小比例 + 反向微摆 (-15°)，聚焦「生物医学基础」星团
  {
    focusDoms: ['biomed'],
    galaxyScale: 1,
    viewOffsetX: 0.2,
    viewOffsetY: 0.03,
    distScale: 1.58,
    rotY: -0.26,
    elevation: 0.54,
    globalOpacity: 0.84,
  },
  // Screen 4: 数据底座 — 背景星系柔隐，交由右侧 60% 独立三维本体星图主导视觉焦点
  {
    focusDoms: null,
    galaxyScale: 1,
    viewOffsetX: 0,
    viewOffsetY: 0,
    distScale: 1.6,
    rotY: 0,
    elevation: 0.54,
    globalOpacity: 0.0,
  },
  // Screen 5: 一个药的宇宙 (PHARMA LIFE) — 背景星系柔隐，交由独立单药 3D 宇宙主导视觉焦点
  {
    focusDoms: null,
    galaxyScale: 1,
    viewOffsetX: 0,
    viewOffsetY: 0,
    distScale: 1.6,
    rotY: 0,
    elevation: 0.54,
    globalOpacity: 0.0,
  },
  // Screen 6: 应用场景 — 图一回归（适度缩小比例）+ 微摆 (-14°)，聚焦「注册与市场」星团
  {
    focusDoms: ['market'],
    galaxyScale: 1,
    viewOffsetX: 0.18,
    viewOffsetY: -0.06,
    distScale: 1.54,
    rotY: -0.24,
    elevation: 0.52,
    globalOpacity: 0.86,
  },
  // Screen 7: 合作生态 + 页脚 — 适度缩小比例并柔和拉远，聚焦「人与机构」星团渐隐至页脚
  {
    focusDoms: ['party'],
    galaxyScale: 1,
    viewOffsetX: -0.16,
    viewOffsetY: 0.08,
    distScale: 1.62,
    rotY: 0.18,
    elevation: 0.54,
    globalOpacity: 0.76,
  },
];

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const CORE_CAPABILITY_METRICS = [
  {
    id: 'hallucination',
    value: '< 1.2%',
    title: '极低事实幻觉率',
    desc: '原稿锚点强约束机制，关键结论强制绑定原始文献与专利出处。',
    tag: '原稿锚点 · 示例占位',
    deliverable: '交付 · 可溯源原稿定位底稿',
    ctaLabel: '查看药品研发方案',
    solutionId: 'drug-rd',
    focusDom: 'rd',
  },
  {
    id: 'sources',
    value: '8 大类',
    title: '核心医药数据源全打通',
    desc: '全面覆盖专利、化合物、文献、序列、临床、药物、活性与靶点。',
    tag: '全库对齐 · 示例占位',
    deliverable: '交付 · 跨库语义关系映射矩阵',
    ctaLabel: '查看临床与医学方案',
    solutionId: 'clinical-med',
    focusDom: 'biomed',
  },
  {
    id: 'jurisdictions',
    value: '150+',
    title: '国家与地区专利及法规覆盖',
    desc: '支持全球主要医药市场 FTO 检索与法律状态动态追踪。',
    tag: '全球法域 · 示例占位',
    deliverable: '交付 · 目标法域 FTO 风险矩阵',
    ctaLabel: '了解专利检索与 FTO',
    solutionId: 'ip-fto',
    focusDom: 'ip',
  },
  {
    id: 'traceable',
    value: '100%',
    title: '关键结论溯源可复核',
    desc: '完整记录引文定位、资料日期与待核查缺口，拒绝黑盒生成。',
    tag: '全程审计 · 示例占位',
    deliverable: '交付 · 多法域审评与复核清单',
    ctaLabel: '查看注册法规方案',
    solutionId: 'regulatory-affairs',
    focusDom: 'reg',
  },
] as const;

const DATA_GOVERNANCE_METRICS: DataMetricItem[] = [
  { id: 'entities', value: '2.6 亿+', label: '实体对象', focusDom: 'rd' },
  { id: 'relations', value: '3.2 亿+', label: '关系连接', focusDom: 'biomed' },
  { id: 'compounds', value: '1 亿+', label: '化合物', focusDom: 'rd' },
  { id: 'patents', value: '2.21 亿', label: '专利', focusDom: 'ip' },
  { id: 'literature', value: '5,000 万', label: '文献', focusDom: 'content' },
  { id: 'clinical_objs', value: '277 万+', label: '临床对象', focusDom: 'clinical' },
];

const DATA_GOVERNANCE_SUBS: Record<string, string> = {
  entities: '涵盖靶点、药物、适应症与企业主体',
  relations: '跨库实体语义关联与溯源链路',
  compounds: '小分子、晶型与化学结构全库校准',
  patents: '全球主要专利局全文与同族追踪',
  literature: '国际期刊与核心会议全文文献',
  clinical_objs: '全球多中心试验与临床结局记录',
};

const CASE_SHORT_LABELS = ['立项复核', '专利 FTO', '注册核查'] as const;

function CaseEmblem({
  symbol,
}: {
  symbol: (typeof CASE_LOGOS)[number]['symbol'];
}) {
  const c1 = '#33D2CF';
  const c2 = '#A8A9FA';
  switch (symbol) {
    case 'helix':
      return (
        <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6" aria-hidden="true">
          <path d="M8 4c0 6 12 6 12 10s-12 4-12 10" stroke={c1} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M20 4c0 6-12 6-12 10s12 4 12 10" stroke={c2} strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'orbit':
      return (
        <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6" aria-hidden="true">
          <circle cx="14" cy="14" r="9.5" stroke={c1} strokeWidth="1.7" strokeDasharray="4 3" />
          <ellipse cx="14" cy="14" rx="11" ry="4.5" transform="rotate(-30 14 14)" stroke={c2} strokeWidth="1.7" />
          <circle cx="14" cy="14" r="2.6" fill={c1} />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6" aria-hidden="true">
          <path d="M14 3.5L22 6.8v6.5c0 5-3.4 9.3-8 11.2-4.6-1.9-8-6.2-8-11.2V6.8L14 3.5z" stroke={c2} strokeWidth="1.8" />
          <path d="M10.5 14l2.4 2.4 4.8-4.8" stroke={c1} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6" aria-hidden="true">
          <polygon points="14,3.5 24,20.5 4,20.5" stroke={c1} strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="14" y1="3.5" x2="14" y2="20.5" stroke={c2} strokeWidth="1.5" />
        </svg>
      );
    case 'pulse':
      return (
        <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6" aria-hidden="true">
          <rect x="4" y="5" width="20" height="18" rx="3" stroke={c2} strokeWidth="1.7" />
          <path d="M6.5 14h4l2.2-4.5 3 9 2.2-4.5h3.6" stroke={c1} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'lattice':
      return (
        <svg viewBox="0 0 28 28" fill="none" className="h-6 w-6" aria-hidden="true">
          <circle cx="7" cy="8" r="2.4" fill={c1} />
          <circle cx="21" cy="8" r="2.4" fill={c2} />
          <circle cx="14" cy="21" r="2.4" fill={c1} />
          <path d="M9 9.2l10 0M8.2 10l4.6 9M19.8 10l-4.6 9" stroke="#7DD3FC" strokeWidth="1.5" />
        </svg>
      );
  }
}

export default function HomePage({
  onNavigate,
  onNavigateSection,
  onOpenModal,
}: HomePageProps) {
  // 3-screen hero carousel state (6000ms auto-cycle, hover-pause, manual interrupt reset)
  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [carouselCycleKey, setCarouselCycleKey] = useState(0);
  const slideIdxRef = useRef(0);
  const carouselRemainingMsRef = useRef(6000);
  const carouselStartedAtRef = useRef(0);
  const returnToSlide1CooldownUntilRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  // 3D Galaxy interactive state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [manualFocusDom, setManualFocusDom] = useState<string | null>(null);
  const [pickAnchor, setPickAnchor] = useState<{ x: number; y: number } | null>(null);
  const [flow, setFlow] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [zoomEnabled, setZoomEnabled] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [amToggleSignal, setAmToggleSignal] = useState(0);
  const [activeLetter, setActiveLetter] = useState<'A' | 'I' | 'M' | 'E' | 'D'>('A');
  const [hoverTip, setHoverTip] = useState<GalaxyTooltip | null>(null);
  const [viewportSize, setViewportSize] = useState({ w: 1280, h: 800 });

  // Screen 4: Embedded 3D Ontology Galaxy state (#chapter-05 right 60% module)
  const dataGalaxyBoxRef = useRef<HTMLDivElement | null>(null);
  const [dataGalaxySize, setDataGalaxySize] = useState({ w: 680, h: 580 });
  const [dataSelectedId, setDataSelectedId] = useState<string | null>(null);
  const [dataFocusDom, setDataFocusDom] = useState<string | null>(null);
  const [dataHoverTip, setDataHoverTip] = useState<GalaxyTooltip | null>(null);
  const [dataResetSignal, setDataResetSignal] = useState(0);

  // Screen 3: Guided Typewriter Auto-Demo state (ONTOMed #chapter-02)
  const [demoAutoPlay, setDemoAutoPlay] = useState(true);
  const [demoRoundIdx, setDemoRoundIdx] = useState(0);
  const [demoPhase, setDemoPhase] = useState<'typing' | 'paused' | 'deleting'>('typing');
  const [demoTypedText, setDemoTypedText] = useState('');
  const [reducedMotion, setReducedMotion] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);
  const shouldFocusInputRef = useRef(false);

  // Screen 6: Case Study 3-tab dossier (1:1 ChapterTrack #chapter-04, fixed height + L-to-R wipe)
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [prevCaseIdx, setPrevCaseIdx] = useState<number | null>(null);
  const [hasSwitchedCase, setHasSwitchedCase] = useState(false);
  const caseSwitchTimerRef = useRef<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Scroll storyboard state
  const [scrollMeta, setScrollMeta] = useState({
    sceneFloat: 0,
    nearestScene: 0,
    scrollY: 0,
    bottomFade: 0,
  });
  const [hideHeroDock, setHideHeroDock] = useState(false);
  const [revealedSections, setRevealedSections] = useState<{
    s2: boolean;
    s3: boolean;
    s4: boolean;
    s5: boolean;
    s6: boolean;
    s7: boolean;
  }>({
    s2: false,
    s3: false,
    s4: false,
    s5: false,
    s6: false,
    s7: false,
  });

  const heroTitleRef = useRef<HTMLHeadingElement | null>(null);
  const screen1Ref = useRef<HTMLElement | null>(null);
  const screen2Ref = useRef<HTMLElement | null>(null);
  const screen3Ref = useRef<HTMLElement | null>(null);
  const screen4Ref = useRef<HTMLElement | null>(null);
  const screen5Ref = useRef<HTMLElement | null>(null);
  const screen6Ref = useRef<HTMLElement | null>(null);
  const screen7Ref = useRef<HTMLElement | null>(null);
  const reveal2Ref = useRef<HTMLDivElement | null>(null);
  const reveal3Ref = useRef<HTMLDivElement | null>(null);
  const reveal4Ref = useRef<HTMLDivElement | null>(null);
  const reveal5Ref = useRef<HTMLDivElement | null>(null);
  const reveal6Ref = useRef<HTMLDivElement | null>(null);
  const reveal7Ref = useRef<HTMLDivElement | null>(null);
  const controlsDockRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const nodePopupRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);

  const {
    activeIndex: hudActiveIndex,
    footerVisibility: hudFooterVisibility,
    jumpToScreen: jumpToHomeScreen,
  } = useScreenScrollSpy(HOME_SCREENS, footerRef);

  const activeSlide = HERO_SLIDES[slideIdx];
  const activeGuidedRound = GUIDED_DEMO_ROUNDS[demoRoundIdx] ?? GUIDED_DEMO_ROUNDS[0];

  const handleSelectCase = useCallback(
    (idx: number) => {
      if (idx === activeCaseIdx) return;
      setPrevCaseIdx(activeCaseIdx);
      setActiveCaseIdx(idx);
      setHasSwitchedCase(true);
      if (caseSwitchTimerRef.current) {
        window.clearTimeout(caseSwitchTimerRef.current);
      }
      caseSwitchTimerRef.current = window.setTimeout(() => {
        setPrevCaseIdx(null);
        caseSwitchTimerRef.current = null;
      }, 1200);
    },
    [activeCaseIdx],
  );

  useEffect(() => {
    return () => {
      if (caseSwitchTimerRef.current) {
        window.clearTimeout(caseSwitchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setRevealedSections({ s2: true, s3: true, s4: true, s5: true, s6: true, s7: true });
      return;
    }
    const sectionEntries: Array<{
      key: 's2' | 's3' | 's4' | 's5' | 's6' | 's7';
      el: HTMLElement | null;
    }> = [
      { key: 's2', el: reveal2Ref.current },
      { key: 's3', el: reveal3Ref.current },
      { key: 's4', el: reveal4Ref.current },
      { key: 's5', el: reveal5Ref.current },
      { key: 's6', el: reveal6Ref.current },
      { key: 's7', el: reveal7Ref.current },
    ];

    const applyUpdate = (
      key: 's2' | 's3' | 's4' | 's5' | 's6' | 's7',
      nextValue: boolean,
    ) => {
      setRevealedSections((prev) =>
        prev[key] === nextValue ? prev : { ...prev, [key]: nextValue },
      );
    };

    const enterObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const match = sectionEntries.find((item) => item.el === entry.target);
          if (!match) continue;
          if (entry.isIntersecting) {
            applyUpdate(match.key, true);
          }
        }
      },
      { threshold: 0.02, rootMargin: '-68px 0px -10% 0px' },
    );

    const exitObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const match = sectionEntries.find((item) => item.el === entry.target);
          if (!match) continue;
          if (!entry.isIntersecting) {
            applyUpdate(match.key, false);
          }
        }
      },
      { threshold: 0, rootMargin: '-48px 0px 0px 0px' },
    );

    for (const item of sectionEntries) {
      if (item.el) {
        enterObserver.observe(item.el);
        exitObserver.observe(item.el);
      }
    }
    return () => {
      enterObserver.disconnect();
      exitObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Typewriter Auto-Demo state machine for Screen 3
  useEffect(() => {
    if (!demoAutoPlay) return;

    const currentRound = GUIDED_DEMO_ROUNDS[demoRoundIdx] ?? GUIDED_DEMO_ROUNDS[0];

    if (reducedMotion) {
      setDemoTypedText(currentRound.prompt);
      setDemoPhase('paused');
      return;
    }

    if (demoPhase === 'typing') {
      if (demoTypedText.length < currentRound.prompt.length) {
        const timer = window.setTimeout(() => {
          setDemoTypedText(currentRound.prompt.slice(0, demoTypedText.length + 1));
        }, 34);
        return () => window.clearTimeout(timer);
      }
      const timer = window.setTimeout(() => setDemoPhase('paused'), 120);
      return () => window.clearTimeout(timer);
    }

    if (demoPhase === 'paused') {
      const timer = window.setTimeout(() => setDemoPhase('deleting'), 2800);
      return () => window.clearTimeout(timer);
    }

    if (demoPhase === 'deleting') {
      if (demoTypedText.length > 0) {
        const timer = window.setTimeout(() => {
          setDemoTypedText((prev) => prev.slice(0, Math.max(0, prev.length - 1)));
        }, 16);
        return () => window.clearTimeout(timer);
      }
      const timer = window.setTimeout(() => {
        setDemoRoundIdx((prev) => (prev + 1) % GUIDED_DEMO_ROUNDS.length);
        setDemoPhase('typing');
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [demoAutoPlay, demoRoundIdx, demoPhase, demoTypedText, reducedMotion]);

  const inferRoundIndexFromQuery = useCallback((text: string): number | null => {
    const q = text.trim().toLowerCase();
    if (!q) return null;
    if (/fto|专利|权利要求|同族|侵权|知识产权|晶型|保护期|ep\s*\d|jp\s*\d|pct/.test(q)) {
      return 0;
    }
    if (/器械|注册证|医疗器械|规格型号|召回|有源|植入|mdr|pma|510k|国械/.test(q)) {
      return 2;
    }
    if (/临床|试验|方案|双抗|终点|orr|pfs|os|入排|适应症|管线|靶点|nct/.test(q)) {
      return 1;
    }
    return null;
  }, []);

  const handleGuidedTabSelect = useCallback((idx: number) => {
    const round = GUIDED_DEMO_ROUNDS[idx] ?? GUIDED_DEMO_ROUNDS[0];
    setDemoAutoPlay(false);
    setDemoRoundIdx(idx);
    setDemoTypedText(round.prompt);
    setDemoPhase('paused');
  }, []);

  const handleGuidedInputTakeover = useCallback(() => {
    if (!demoAutoPlay) return;
    const round = GUIDED_DEMO_ROUNDS[demoRoundIdx] ?? GUIDED_DEMO_ROUNDS[0];
    shouldFocusInputRef.current = true;
    setDemoAutoPlay(false);
    setDemoPhase('paused');
    if (demoTypedText.trim().length < 4) {
      setDemoTypedText(round.prompt);
    }
  }, [demoAutoPlay, demoRoundIdx, demoTypedText]);

  const handleGuidedInputChange = useCallback(
    (nextText: string) => {
      setDemoTypedText(nextText);
      const inferred = inferRoundIndexFromQuery(nextText);
      if (inferred !== null && inferred !== demoRoundIdx) {
        setDemoRoundIdx(inferred);
      }
    },
    [inferRoundIndexFromQuery, demoRoundIdx],
  );

  useEffect(() => {
    if (!demoAutoPlay && shouldFocusInputRef.current) {
      shouldFocusInputRef.current = false;
      guidedInputRef.current?.focus();
    }
  }, [demoAutoPlay]);

  const handlePauseAutoDemo = useCallback(() => {
    const round = GUIDED_DEMO_ROUNDS[demoRoundIdx] ?? GUIDED_DEMO_ROUNDS[0];
    setDemoAutoPlay(false);
    setDemoPhase('paused');
    if (demoTypedText.trim().length === 0) {
      setDemoTypedText(round.prompt);
    }
  }, [demoRoundIdx, demoTypedText]);

  const handleResumeAutoDemo = useCallback(() => {
    setDemoTypedText('');
    setDemoPhase('typing');
    setDemoAutoPlay(true);
  }, []);

  const handleDialogueSubmit = (e: FormEvent) => {
    e.preventDefault();
    onOpenModal({
      kind: 'luoshu',
      presetId: activeGuidedRound.presetId,
      customQuery: demoTypedText.trim() || activeGuidedRound.prompt,
    });
  };

  const isCarouselHalted =
    carouselPaused || scrollMeta.nearestScene > 0 || !!selectedId || !!manualFocusDom;

  const commitHeroSlide = useCallback((nextIdx: number) => {
    const normalized = ((nextIdx % HERO_SLIDES.length) + HERO_SLIDES.length) % HERO_SLIDES.length;
    slideIdxRef.current = normalized;
    setSlideIdx(normalized);
    setCarouselCycleKey((k) => k + 1);
  }, []);

  const handleSelectHeroSlide = useCallback(
    (nextIdx: number) => {
      carouselRemainingMsRef.current = 6000;
      carouselStartedAtRef.current = isCarouselHalted ? 0 : Date.now();
      commitHeroSlide(nextIdx);
    },
    [isCarouselHalted, commitHeroSlide],
  );

  // Auto-advance 3-screen hero carousel (6000ms synced with capsule progress fill, pauses on hover/inspection)
  useEffect(() => {
    if (isCarouselHalted) {
      if (carouselStartedAtRef.current > 0) {
        const elapsed = Date.now() - carouselStartedAtRef.current;
        carouselRemainingMsRef.current = Math.max(200, carouselRemainingMsRef.current - elapsed);
        carouselStartedAtRef.current = 0;
      }
      return;
    }

    const waitMs = Math.max(200, carouselRemainingMsRef.current);
    carouselStartedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      carouselRemainingMsRef.current = 6000;
      carouselStartedAtRef.current = 0;
      commitHeroSlide(slideIdxRef.current + 1);
    }, waitMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isCarouselHalted, carouselCycleKey, commitHeroSlide]);

  // Reset node popup/focus when switching hero banners or crossing storyboard screens
  useEffect(() => {
    setSelectedId(null);
    setManualFocusDom(null);
    setPickAnchor(null);
  }, [slideIdx, scrollMeta.nearestScene]);

  // Measure viewport
  useEffect(() => {
    const syncSize = () =>
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, []);

  // Forward wheel events over Screen 1 bottom 3D control dock when zoomEnabled is active
  useEffect(() => {
    const dock = controlsDockRef.current;
    if (!dock || !zoomEnabled || scrollMeta.nearestScene !== 0) return;
    const handleDockWheel = (e: WheelEvent) => {
      const canvas = stageRef.current?.querySelector('canvas');
      if (!canvas) return;
      e.preventDefault();
      canvas.dispatchEvent(
        new WheelEvent('wheel', {
          deltaX: e.deltaX,
          deltaY: e.deltaY,
          deltaZ: e.deltaZ,
          deltaMode: e.deltaMode,
          clientX: e.clientX,
          clientY: e.clientY,
          ctrlKey: e.ctrlKey,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
          metaKey: e.metaKey,
        }),
      );
    };
    dock.addEventListener('wheel', handleDockWheel, { passive: false });
    return () => dock.removeEventListener('wheel', handleDockWheel);
  }, [zoomEnabled, scrollMeta.nearestScene]);

  // When on Hero Slide 2 or 3, downward scroll/swipe returns to Slide 1 first before scrolling down the page
  useEffect(() => {
    const isBlockedByModal = (target: EventTarget | null) => {
      if (document.body.style.overflow === 'hidden') return true;
      if (target instanceof Element && target.closest('[role="dialog"], [aria-modal="true"]')) {
        return true;
      }
      return false;
    };

    const triggerReturnToSlide1 = () => {
      returnToSlide1CooldownUntilRef.current = Date.now() + 620;
      handleSelectHeroSlide(0);
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (zoomEnabled || isBlockedByModal(e.target)) return;
      if (window.scrollY > 24) return;
      if (e.deltaY <= 0) return;

      const now = Date.now();
      if (slideIdxRef.current !== 0 && e.deltaY > 4) {
        e.preventDefault();
        triggerReturnToSlide1();
        return;
      }
      if (now < returnToSlide1CooldownUntilRef.current) {
        e.preventDefault();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (zoomEnabled || isBlockedByModal(e.target)) return;
      if (window.scrollY > 24) return;
      const startY = touchStartYRef.current;
      const curY = e.touches[0]?.clientY;
      if (startY == null || curY == null) return;
      const dy = startY - curY; // positive = finger moving up = scroll down
      if (dy <= 0) return;

      const now = Date.now();
      if (slideIdxRef.current !== 0 && dy > 14) {
        e.preventDefault();
        touchStartYRef.current = curY;
        triggerReturnToSlide1();
        return;
      }
      if (now < returnToSlide1CooldownUntilRef.current) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [zoomEnabled, handleSelectHeroSlide]);

  // If user jumps/scrolls down past hero via scrollbar or HUD while on Slide 2/3, reset hero slide to 1
  useEffect(() => {
    if (scrollMeta.sceneFloat > 0.35 && slideIdxRef.current !== 0) {
      commitHeroSlide(0);
    }
  }, [scrollMeta.sceneFloat, commitHeroSlide]);

  // Continuous scroll listener for 6-screen camera choreography
  useEffect(() => {
    let rafId = 0;
    const computeScroll = () => {
      rafId = 0;
      const vh = window.innerHeight || 800;
      const y = window.scrollY;
      const refs = [
        screen1Ref.current,
        screen2Ref.current,
        screen3Ref.current,
        screen4Ref.current,
        screen5Ref.current,
        screen6Ref.current,
        screen7Ref.current,
      ];
      const anchors = refs.map((el, i) => (el ? el.offsetTop : i * vh));

      let sceneFloat = 0;
      if (y <= anchors[0]) {
        sceneFloat = 0;
      } else if (y >= anchors[anchors.length - 1]) {
        sceneFloat = anchors.length - 1;
      } else {
        for (let i = 0; i < anchors.length - 1; i++) {
          if (y >= anchors[i] && y <= anchors[i + 1]) {
            const span = Math.max(1, anchors[i + 1] - anchors[i]);
            sceneFloat = i + (y - anchors[i]) / span;
            break;
          }
        }
      }

      const footerEl = screen7Ref.current;
      let bottomFade = 0;
      if (footerEl) {
        const footerTop = footerEl.offsetTop;
        const fadeStart = footerTop + Math.max(80, vh * 0.14);
        const fadeSpan = Math.max(240, vh * 0.45);
        bottomFade = Math.max(0, Math.min(1, (y - fadeStart) / fadeSpan));
      }

      const titleRect = heroTitleRef.current?.getBoundingClientRect();
      setHideHeroDock(y > 20 && (titleRect ? titleRect.top <= 76 : true));

      setScrollMeta({
        sceneFloat,
        nearestScene: Math.max(0, Math.min(STORYBOARD_POSES.length - 1, Math.round(sceneFloat))),
        scrollY: y,
        bottomFade,
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(computeScroll);
    };

    computeScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const el = dataGalaxyBoxRef.current;
    if (!el) return;
    const syncSize = () => {
      setDataGalaxySize({
        w: Math.max(1, el.clientWidth),
        h: Math.max(1, el.clientHeight),
      });
    };
    syncSize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const storyboardState: GalaxyStoryboardState = useMemo(() => {
    const { sceneFloat, nearestScene, scrollY, bottomFade } = scrollMeta;
    const clamped = Math.max(0, Math.min(STORYBOARD_POSES.length - 1, sceneFloat));
    const i0 = Math.floor(clamped);
    const i1 = Math.min(STORYBOARD_POSES.length - 1, i0 + 1);
    const rawT = clamped - i0;
    const t =
      rawT < 0.5
        ? 4 * rawT * rawT * rawT
        : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

    const p0 = STORYBOARD_POSES[i0];
    const p1 = STORYBOARD_POSES[i1];
    const pNearest = STORYBOARD_POSES[nearestScene] ?? STORYBOARD_POSES[0];

    const galaxyScale = lerpNum(p0.galaxyScale, p1.galaxyScale, t);
    const viewOffsetX = lerpNum(p0.viewOffsetX, p1.viewOffsetX, t);
    const viewOffsetY = lerpNum(p0.viewOffsetY, p1.viewOffsetY, t);
    const distScale = lerpNum(p0.distScale, p1.distScale, t);
    const rotY = Math.max(-0.314, Math.min(0.314, lerpNum(p0.rotY, p1.rotY, t)));
    const elevation = lerpNum(p0.elevation, p1.elevation, t);
    const baseOpacity = lerpNum(p0.globalOpacity, p1.globalOpacity, t);

    const finalOpacity = Math.max(
      0,
      Math.min(1, baseOpacity * (1 - bottomFade)),
    );

    const isScreen1 = sceneFloat < 0.5;
    const highlightDoms = isScreen1
      ? manualFocusDom
        ? [manualFocusDom]
        : null
      : pNearest.focusDoms;
    const highlightOrbitDoms = isScreen1 ? null : pNearest.focusDoms;
    const labelMode: GalaxyStoryboardState['labelMode'] = isScreen1
      ? 'screen1'
      : finalOpacity < 0.08 || (sceneFloat >= 5.5 && bottomFade > 0.45)
        ? 'none'
        : 'focusedNodesOnly';

    return {
      galaxyScale,
      sceneFloat,
      viewOffsetX,
      viewOffsetY,
      distScale,
      rotY,
      elevation,
      globalOpacity: finalOpacity,
      highlightDoms,
      highlightNodes: null,
      highlightOrbitDoms,
      focusPairFrom: p0.focusDoms,
      focusPairTo: p1.focusDoms,
      focusPairT: t,
      labelMode,
      labelDoms: isScreen1 ? null : pNearest.focusDoms,
      labelNodes: null,
      maxNodeLabels: 3,
      interactiveHero: nearestScene === 0 && scrollY < 28,
      interactivePick:
        nearestScene !== 3 &&
        nearestScene !== 4 &&
        !(nearestScene === 6 && bottomFade > 0.45),
    };
  }, [scrollMeta, manualFocusDom]);

  const selectedNodeInfo = useMemo(() => {
    if (!selectedId || !ONTOLOGY_MODEL.byId[selectedId]) return null;
    const node = ONTOLOGY_MODEL.byId[selectedId];
    const dom = ONTOLOGY_MODEL.domOf[node.dom];
    const rels = ONTOLOGY_MODEL.links
      .filter((l) => l.f === node.id || l.t === node.id)
      .sort((a, b) => Number(a.p) - Number(b.p) || b.n - a.n)
      .slice(0, 4);
    return { node, dom, rels };
  }, [selectedId]);

  const handleResetView = () => {
    carouselRemainingMsRef.current = 6000;
    carouselStartedAtRef.current = 0;
    if (slideIdxRef.current !== 0) {
      commitHeroSlide(0);
    }
    setSelectedId(null);
    setManualFocusDom(null);
    setPickAnchor(null);
    setResetSignal((n) => n + 1);
    if (window.scrollY > 12) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Click anywhere outside the node detail popup (and outside 3D canvas/controls) to restore full panoramic galaxy
  useEffect(() => {
    if (!selectedId && !manualFocusDom) return;
    let downPos: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!downPos) return;
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5;
      downPos = null;
      if (moved || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (nodePopupRef.current?.contains(target)) return;
      if (stageRef.current?.contains(target)) return;
      if (controlsDockRef.current?.contains(target)) return;
      setSelectedId(null);
      setManualFocusDom(null);
      setPickAnchor(null);
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
    };
  }, [selectedId, manualFocusDom]);

  const canInteract3D =
    scrollMeta.nearestScene !== 3 &&
    scrollMeta.nearestScene !== 4 &&
    !(scrollMeta.nearestScene === 6 && scrollMeta.bottomFade > 0.45);

  return (
    <div className="relative min-h-screen bg-[#0B192C]">
      <ScreenProgressHud
        screens={HOME_SCREENS}
        activeIndex={hudActiveIndex}
        footerVisibility={hudFooterVisibility}
        onJumpToScreen={jumpToHomeScreen}
      />

      {/* Fixed Full-Screen 3D Galaxy Stage (position: fixed; inset: 0; z-index: 0; interactive across Screens 1-6) */}
      <div
        ref={stageRef}
        className={`fixed inset-0 z-0 ${canInteract3D ? '' : 'pointer-events-none'}`}
      >
        <PharmaGalaxy3D
          model={ONTOLOGY_MODEL}
          selectedId={canInteract3D ? selectedId : null}
          focusDom={scrollMeta.nearestScene === 0 ? manualFocusDom : null}
          scope="top"
          flow={flow}
          autoRotate={autoRotate}
          zoomEnabled={zoomEnabled}
          resetSignal={resetSignal}
          amToggleSignal={amToggleSignal}
          heroSlideIdx={scrollMeta.sceneFloat < 0.12 ? slideIdx : 0}
          onActiveLetterChange={setActiveLetter}
          flyOnFocus={false}
          storyboard={storyboardState}
          onPick={(id, anchor) => {
            setSelectedId(id);
            if (id) {
              if (anchor) setPickAnchor(anchor);
            } else {
              setManualFocusDom(null);
              setPickAnchor(null);
            }
          }}
          onFocusDom={(d, anchor) => {
            if (scrollMeta.nearestScene === 0) {
              const nextDom = manualFocusDom === d ? null : d;
              setManualFocusDom(nextDom);
              if (nextDom) {
                const leadNode = ONTOLOGY_MODEL.domOf[nextDom]?.ns[0];
                setSelectedId(leadNode ? leadNode.id : null);
                if (anchor) setPickAnchor(anchor);
              } else {
                setSelectedId(null);
                setPickAnchor(null);
              }
            } else {
              const leadNode = ONTOLOGY_MODEL.domOf[d]?.ns[0];
              if (leadNode) {
                const nextId = selectedId === leadNode.id ? null : leadNode.id;
                setSelectedId(nextId);
                if (nextId && anchor) setPickAnchor(anchor);
                else if (!nextId) setPickAnchor(null);
              }
            }
          }}
          onHoverTip={setHoverTip}
        />

        {canInteract3D && (
          <GalaxyTooltipCard
            tip={hoverTip && hoverTip.id === selectedId ? null : hoverTip}
            model={ONTOLOGY_MODEL}
            containerWidth={viewportSize.w}
            containerHeight={viewportSize.h}
          />
        )}
      </div>

      {/* Node Detail Popup anchored right below the clicked node/domain subject */}
      {selectedNodeInfo && canInteract3D && (() => {
        const cardW = 288;
        const cardEstH = 310;
        const left = pickAnchor
          ? Math.max(16, Math.min(pickAnchor.x - cardW / 2, viewportSize.w - cardW - 16))
          : Math.max(16, viewportSize.w - cardW - 40);
        const preferredTop = pickAnchor ? pickAnchor.y + 12 : 84;
        const top =
          preferredTop + cardEstH <= viewportSize.h - 16
            ? Math.max(80, preferredTop)
            : Math.max(80, Math.min(preferredTop, viewportSize.h - cardEstH - 16));
        return (
          <div
            ref={nodePopupRef}
            style={{ left: `${left}px`, top: `${top}px` }}
            className="pointer-events-auto fixed z-30 w-72 rounded-xl border border-[#33D2CF]/35 bg-[#0B192C]/94 p-4 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: selectedNodeInfo.dom.c }}
                />
                <span>{selectedNodeInfo.dom.name}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setManualFocusDom(null);
                  setPickAnchor(null);
                }}
                className="cursor-pointer text-xs text-slate-400 hover:text-white"
              >
                清除
              </button>
            </div>
            <div className="mt-1.5 text-base font-bold text-white">
              {selectedNodeInfo.node.l}
            </div>
            <div className="font-mono-num text-[11px] text-slate-400">
              {selectedNodeInfo.node.id} ·{' '}
              {selectedNodeInfo.node.p
                ? '规划中'
                : `${fmt(selectedNodeInfo.node.n)} 个对象`}
            </div>
            <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
              {selectedNodeInfo.rels.map((r) => {
                const otherId = r.f === selectedNodeInfo.node.id ? r.t : r.f;
                const other = ONTOLOGY_MODEL.byId[otherId];
                return (
                  <button
                    key={r.k}
                    type="button"
                    onClick={() => setSelectedId(otherId)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-1.5 py-1 text-left text-xs text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <span className="truncate">
                      {r.f === selectedNodeInfo.node.id ? '→' : '←'} {other?.l}（{r.l}）
                    </span>
                    <span className="font-mono-num shrink-0 text-[11px] text-[#33D2CF]">
                      {r.p ? '规划' : fmt(r.n)}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/ontology', { node: selectedNodeInfo.node.id })}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0B9E9B]/20 py-1.5 text-xs font-medium text-[#33D2CF] hover:bg-[#0B9E9B]/30"
            >
              <span>在三维星图工作台展开</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })()}

      {/* Foreground 6-Screen Content Flow */}
      <main className="pointer-events-none relative z-10">
        {/* ============================================================
            SCREEN 1: 首屏 3 张轮播 Banner + 右置 3D 星系全景
            ============================================================ */}
        <section
          id="chapter-01"
          ref={screen1Ref}
          aria-label="第 1 屏：首屏轮播与三维本体星图"
          className="relative mx-auto flex min-h-[calc(100vh-68px)] max-w-7xl flex-col px-5 md:px-10 pb-8 pt-6"
        >
          <div className="my-auto grid w-full items-center gap-10 py-6 lg:grid-cols-12">
            {/* Left: Editorial Carousel Copy */}
            <div
              onMouseEnter={() => setCarouselPaused(true)}
              onMouseLeave={() => setCarouselPaused(false)}
              className="pointer-events-auto lg:col-span-5"
            >
              {/* Locked-height copy block matching original proportions with zero jitter across all 3 slides */}
              <div>
                <div
                  key={`kicker-${activeSlide.id}-${carouselCycleKey}`}
                  className="hero-stagger-kicker flex min-h-[16px] items-center gap-3"
                >
                  <span className="h-[1px] w-5 bg-[#33D2CF]/70" aria-hidden="true" />
                  <span className="text-xs font-medium tracking-wider text-[#33D2CF]">
                    {activeSlide.kicker}
                  </span>
                </div>

                <div ref={heroTitleRef}>
                  <h1
                    key={`title-${activeSlide.id}-${carouselCycleKey}`}
                    className="hero-stagger-title mt-4 min-h-[78px] sm:min-h-[92px] lg:min-h-[106px] text-balance text-3xl font-bold leading-[1.18] tracking-tight text-white sm:text-4xl lg:text-[42px]"
                  >
                    {activeSlide.title}
                    <span className="mt-1.5 block bg-gradient-to-r from-[#33D2CF] via-[#7CE7E5] to-[#A8A9FA] bg-clip-text text-transparent">
                      {activeSlide.highlight}
                    </span>
                  </h1>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'demo', topic: activeSlide.kicker })}
                  className="aimed-press inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#33D2CF] px-5 py-2.5 text-sm font-semibold text-[#061322] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#52E0DD]"
                >
                  <span>申请试用</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeSlide.ctaRoute.startsWith('#')) {
                      onNavigateSection(activeSlide.ctaRoute.slice(1));
                    } else {
                      onNavigate(activeSlide.ctaRoute as AppRoute);
                    }
                  }}
                  className="aimed-press cursor-pointer whitespace-nowrap rounded-lg border border-white/25 bg-[#0B192C]/45 px-5 py-2.5 text-sm font-medium text-slate-100 transition-[border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#33D2CF]/60 hover:text-white"
                >
                  {activeSlide.ctaLabel}
                </button>
              </div>

              <div className="mt-8 flex max-w-md items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
                <div className="flex items-center gap-3 font-mono-num">
                  <span>
                    <strong className="text-white">{ONTOLOGY_MODEL.nodes.length}</strong> 类本体
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#33D2CF]">{fmt(ONTOLOGY_MODEL.stat.objs)}</strong> 对象
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#A8A9FA]">{fmt(ONTOLOGY_MODEL.stat.rels)}</strong> 关系
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="mr-1 font-mono text-[11px] text-slate-300 tabular-nums">
                    0{slideIdx + 1}/0{HERO_SLIDES.length}
                  </span>
                  {HERO_SLIDES.map((s, idx) => {
                    const isActive = idx === slideIdx;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectHeroSlide(idx)}
                        aria-label={`切换到第 ${idx + 1} 屏`}
                        className={`relative h-1.5 cursor-pointer overflow-hidden rounded-full transition-[width,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? 'w-5 bg-white/25'
                            : 'w-1.5 bg-white/25 hover:bg-white/45'
                        }`}
                      >
                        {isActive && (
                          <span
                            key={`pill-${carouselCycleKey}`}
                            aria-hidden="true"
                            style={{
                              animationPlayState: isCarouselHalted ? 'paused' : 'running',
                            }}
                            className="hero-pill-progress absolute inset-0 rounded-full bg-[#33D2CF]"
                          />
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleSelectHeroSlide(slideIdx - 1)}
                    aria-label="上一屏"
                    className="ml-1 cursor-pointer rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectHeroSlide(slideIdx + 1)}
                    aria-label="下一屏"
                    className="cursor-pointer rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Open Interactive 3D Viewport Area (all 3 slides render live auto-rotating 3D models) */}
            <div className="hidden min-h-[420px] flex-col items-end justify-between lg:col-span-7 lg:flex" />
          </div>

          {/* Bottom Centered Compact 3D Controls (fades out cleanly once hero headline scrolls past top) */}
          <div
            ref={controlsDockRef}
            className={`mx-auto mt-6 flex w-fit flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0B192C]/88 px-3 py-2 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              hideHeroDock
                ? 'pointer-events-none translate-y-2 opacity-0'
                : 'pointer-events-auto translate-y-0 opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                autoRotate
                  ? 'bg-[#0B9E9B]/25 text-[#33D2CF] ring-1 ring-[#33D2CF]/40'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span>自动旋转</span>
            </button>
            <button
              type="button"
              onClick={() => setFlow((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                flow
                  ? 'bg-[#5B57D9]/25 text-[#A8A9FA] ring-1 ring-[#A8A9FA]/40'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>光点流动</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomEnabled((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                zoomEnabled
                  ? 'bg-[#0B9E9B]/25 text-[#33D2CF] ring-1 ring-[#33D2CF]/40'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
              title="开启后可使用鼠标滚轮缩放三维星系"
            >
              {zoomEnabled ? <ZoomIn className="h-3.5 w-3.5" /> : <ZoomOut className="h-3.5 w-3.5" />}
              <span>{zoomEnabled ? '滚轮缩放: 开' : '滚轮缩放: 关'}</span>
            </button>
            {slideIdx === 0 && (
              <button
                type="button"
                onClick={() => {
                  setAmToggleSignal((n) => n + 1);
                }}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-[#5B57D9]/25 px-2.5 py-1 text-xs font-medium text-[#A8A9FA] ring-1 ring-[#A8A9FA]/40 transition-colors hover:bg-[#5B57D9]/35 hover:text-white"
                title="切换中心立体晶格字母 (A → I → M → E → D)"
              >
                <span className="font-mono-num font-bold">{activeLetter}</span>
                <span>切换 AIMED</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>回到全景</span>
            </button>
          </div>
          </section>

        {/* ============================================================
            SCREEN 2: 产品核心功能与优势 · 4 列等宽醒目大数字展示
            ============================================================ */}
        <section
          id="chapter-capabilities"
          ref={screen2Ref}
          data-revealed={revealedSections.s2 ? 'true' : 'false'}
          aria-label="第 2 屏：产品核心功能与优势"
          className="scroll-reveal-group relative mx-auto flex min-h-[calc(100vh-68px)] max-w-7xl flex-col justify-center px-5 md:px-10 py-10 sm:py-14"
        >
          <div ref={reveal2Ref} className="w-full space-y-6">
            <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div
                  style={{ '--reveal-delay': '0ms' } as CSSProperties}
                  className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-semibold text-[#33D2CF]"
                >
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA]"
                    aria-hidden="true"
                  />
                  <span>产品核心功能与优势</span>
                </div>
                <h2
                  style={{ '--reveal-delay': '130ms' } as CSSProperties}
                  className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white"
                >
                  以原稿锚点与本体语义边界，重塑医药 AI 可信度
                </h2>
              </div>

              <button
                type="button"
                onClick={() => onOpenModal({ kind: 'demo', topic: '产品核心能力演示' })}
                style={{ '--reveal-delay': '210ms' } as CSSProperties}
                className="scroll-reveal-tier aimed-press inline-flex cursor-pointer items-center gap-1.5 self-start sm:self-auto whitespace-nowrap rounded-xl border border-[#33D2CF]/35 bg-[#0B192C]/60 px-4 py-2 text-xs font-semibold text-[#33D2CF] transition-colors hover:border-[#33D2CF]/70 hover:text-white"
              >
                <span>申请试用</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 1:1 aimed1214 解决方案 Asymmetric Diagonal Plates */}
            <div className="pointer-events-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {CORE_CAPABILITY_METRICS.map((item, idx) => (
                <div
                  key={item.id}
                  style={{ '--reveal-delay': `${280 + idx * 120}ms` } as CSSProperties}
                  className="scroll-reveal-tier flex"
                >
                  <article className="aimed-solution-card glass-panel group relative w-full overflow-hidden rounded-none rounded-tr-[28px] rounded-bl-[28px] flex flex-col justify-between">
                    {/* Stepped Geometric Architectural Corner Motif */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 96 96"
                      className="pointer-events-none absolute top-0 right-0 w-20 h-20 text-[#A8A9FA]/[0.11] group-hover:text-[#A8A9FA]/[0.24] transition-colors"
                    >
                      <path d="M28 0H96V68L68 68L68 28L28 28Z" fill="currentColor" />
                    </svg>

                    <div className="relative z-10 p-6 sm:p-7 space-y-4">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-medium text-slate-300/80">
                          {item.tag}
                        </div>
                        <div className="font-mono-num text-4xl sm:text-[44px] font-extrabold tracking-tight text-[#33D2CF] tabular-nums leading-none">
                          {item.value}
                        </div>
                      </div>

                      <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                        {item.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-100/90 leading-relaxed">
                        {item.desc}
                      </p>

                      <div className="pt-2 text-xs text-slate-300 truncate">
                        {item.deliverable}
                      </div>
                    </div>

                    {/* Full-Bleed Interactive Footer Band */}
                    <button
                      type="button"
                      onClick={() =>
                        onOpenModal({ kind: 'solutions', itemId: item.solutionId })
                      }
                      className="aimed-solution-footer relative z-10 w-full px-6 sm:px-7 py-3.5 border-t border-white/12 flex items-center justify-between text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className="aimed-solution-footer-fill pointer-events-none absolute inset-0"
                      />
                      <span className="relative z-10">{item.ctaLabel}</span>
                      <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SCREEN 3: ONTOMed 智能体工作平台
            ============================================================ */}
        <section
          id="chapter-02"
          ref={screen3Ref}
          data-revealed={revealedSections.s3 ? 'true' : 'false'}
          aria-label="第 3 屏：OntoMed™ 智能体工作平台操作演示"
          className="scroll-reveal-group relative mx-auto flex min-h-[calc(100vh-68px)] max-w-7xl items-center px-5 md:px-10 py-4 sm:py-6"
        >
          <div ref={reveal3Ref} className="w-full space-y-4 sm:space-y-5">
            <div className="pointer-events-auto max-w-3xl mx-auto text-center pt-1 pb-1 sm:pt-2 sm:pb-2">
              <h2
                style={{ '--reveal-delay': '0ms' } as CSSProperties}
                className="scroll-reveal-tier text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white"
              >
                Onto
                <span className="bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA] bg-clip-text text-transparent">
                  Med
                </span>
                <sup className="ml-0.5 text-[0.42em] font-semibold text-[#A8A9FA] align-super">
                  ™
                </sup>
              </h2>
              <p
                style={{ '--reveal-delay': '130ms' } as CSSProperties}
                className="scroll-reveal-tier mt-2.5 text-xs sm:text-sm text-slate-200 max-w-3xl mx-auto leading-relaxed"
              >
                OntoMed™ 以医药本体关联全球药物管线、临床研究与专利，帮助团队发现机会，追溯关键判断的原始依据。
              </p>
            </div>

            <div
              style={{ '--reveal-delay': '250ms' } as CSSProperties}
              className="scroll-reveal-tier pointer-events-auto w-full glass-panel rounded-3xl overflow-hidden flex flex-col"
            >
              {/* Card Top Bar */}
              <div className="px-6 sm:px-8 py-3 bg-white/[0.04] border-b border-white/12 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-[#33D2CF]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A8A9FA]" aria-hidden="true" />
                  <span>OntoMed™-新一代全球医药可信智能体</span>
                </span>

                <div className="flex items-center gap-3 text-xs text-slate-200">
                  <button
                    type="button"
                    onClick={demoAutoPlay ? handlePauseAutoDemo : handleResumeAutoDemo}
                    aria-pressed={demoAutoPlay}
                    className={`aimed-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      demoAutoPlay
                        ? 'bg-[#33D2CF]/12 border-[#33D2CF]/35 text-[#A7F3D0] hover:bg-[#33D2CF]/20 hover:border-[#33D2CF]/60 hover:text-white'
                        : 'bg-white/[0.06] border-white/20 text-slate-200 hover:bg-white/[0.1] hover:border-[#33D2CF]/50 hover:text-white'
                    }`}
                  >
                    {demoAutoPlay ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>自动演示中 · 暂停</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>已暂停 · 开始演示</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Centered Dialogue + 3 Synced Tabs, Bottom-Anchored CTA, Single-Viewport Fit */}
              <div className="min-h-[340px] sm:min-h-[clamp(340px,50vh,440px)] px-5 sm:px-8 py-6 sm:py-8 flex flex-col items-center justify-between gap-5 bg-[#071629]/45">
                <div className="flex-1 w-full flex flex-col items-center justify-center gap-5">
                  <form
                    onSubmit={handleDialogueSubmit}
                    style={{ '--reveal-delay': '370ms' } as CSSProperties}
                    className="scroll-reveal-tier w-full max-w-4xl mx-auto min-h-[76px] sm:min-h-[88px] bg-[#05101E]/90 border border-[#33D2CF]/25 focus-within:border-[#33D2CF]/70 rounded-2xl px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 shadow-[inset_0_2px_16px_rgba(2,6,14,0.72)] transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <label htmlFor="luoshu-query-input" className="sr-only">
                        输入或查看医药研发问题
                      </label>

                      {demoAutoPlay ? (
                        <div
                          role="textbox"
                          tabIndex={0}
                          aria-label="医药研究问题自动演示框，点击可手动输入"
                          onClick={handleGuidedInputTakeover}
                          onFocus={handleGuidedInputTakeover}
                          className="min-h-[36px] sm:min-h-[42px] flex items-center text-sm sm:text-base font-medium text-white leading-relaxed cursor-text"
                        >
                          <span>
                            {demoTypedText}
                            <span
                              aria-hidden="true"
                              className="inline-block w-[2px] h-[1.15em] bg-[#33D2CF] align-middle ml-0.5 animate-pulse"
                            />
                          </span>
                        </div>
                      ) : (
                        <input
                          ref={guidedInputRef}
                          id="luoshu-query-input"
                          type="text"
                          value={demoTypedText}
                          onChange={(e) => handleGuidedInputChange(e.target.value)}
                          placeholder="输入您的医药研究问题，例如：FTO专利信息、临床方案对比或器械注册信息..."
                          className="w-full min-h-[36px] sm:min-h-[42px] text-sm sm:text-base font-medium text-white placeholder:text-slate-400 bg-transparent focus:outline-none leading-relaxed"
                        />
                      )}
                    </div>

                    <button
                      type="submit"
                      aria-label="查看完整示例结果"
                      className="aimed-press w-11 h-11 rounded-full bg-gradient-to-r from-[#A7F3D0] to-[#33D2CF] hover:from-[#BDF7DD] hover:to-[#51D1D1] text-[#06182C] flex items-center justify-center shrink-0 transition-colors shadow-[0_6px_18px_-4px_rgba(51,210,207,0.45)] cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  {/* 3 Synced Scenario Tabs Below Centered Dialogue */}
                  <div
                    role="tablist"
                    aria-label="OntoMed™ 研究场景切换"
                    style={{ '--reveal-delay': '490ms' } as CSSProperties}
                    className="scroll-reveal-tier flex flex-wrap items-center justify-center gap-2.5"
                  >
                    {GUIDED_DEMO_ROUNDS.map((round, idx) => {
                      const isSelected = idx === demoRoundIdx;
                      return (
                        <button
                          key={round.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => handleGuidedTabSelect(idx)}
                          className={`aimed-press inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-[color,background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap shrink-0 border ${
                            isSelected
                              ? 'bg-[#0B192C]/95 text-white border-[#33D2CF]/60 shadow-[0_8px_24px_-12px_rgba(51,210,207,0.48)]'
                              : 'bg-white/[0.03] text-slate-300 hover:text-white hover:bg-white/[0.08] border-white/10'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                              isSelected ? 'bg-[#33D2CF]' : 'bg-white/25'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{round.sidebarLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Centered Primary Action */}
                <div
                  style={{ '--reveal-delay': '600ms' } as CSSProperties}
                  className="scroll-reveal-tier shrink-0 flex items-center justify-center"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onOpenModal({
                        kind: 'luoshu',
                        presetId: activeGuidedRound.presetId,
                        customQuery: demoTypedText.trim() || activeGuidedRound.prompt,
                      })
                    }
                    className="aimed-press inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#A7F3D0] to-[#33D2CF] hover:from-[#BDF7DD] hover:to-[#51D1D1] text-[#06182C] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>立即开始体验</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCREEN 4: 数据底座 · 医药数据治理（无框全幅 3D 底层星图 + 上方横向标题 + 下方左 40% 卡片）
            ============================================================ */}
        <section
          id="chapter-05"
          ref={screen4Ref}
          data-revealed={revealedSections.s4 ? 'true' : 'false'}
          aria-label="第 4 屏：医药数据治理与三维本体星图"
          className="scroll-reveal-group relative flex min-h-screen flex-col justify-center overflow-x-clip py-16 md:py-20"
        >
          {/* Full-Section Unconstrained Transparent 3D Ontology Galaxy (desktop lg+ spans full section behind open right space; mobile stacks inline) */}
          <div
            ref={dataGalaxyBoxRef}
            className="pointer-events-auto relative order-2 mt-4 h-[380px] w-full sm:h-[440px] lg:absolute lg:inset-0 lg:z-0 lg:mt-0 lg:h-auto"
          >
            <PharmaGalaxy3D
              model={ONTOLOGY_MODEL}
              selectedId={dataSelectedId}
              focusDom={dataFocusDom}
              scope="top"
              flow={true}
              autoRotate={true}
              zoomEnabled={false}
              flyOnFocus={false}
              scaleFactor={0.9}
              viewOffsetX={viewportSize.w >= 1024 ? -0.19 : 0}
              viewOffsetY={viewportSize.w >= 1024 ? 0.02 : 0}
              resetSignal={dataResetSignal}
              transparentBg={true}
              compactLabels={true}
              onPick={(id) => {
                setDataSelectedId(id);
                if (!id) setDataFocusDom(null);
              }}
              onFocusDom={(d) => {
                const nextDom = dataFocusDom === d ? null : d;
                setDataFocusDom(nextDom);
                if (nextDom) {
                  const leadNode = ONTOLOGY_MODEL.domOf[nextDom]?.ns[0];
                  setDataSelectedId(leadNode ? leadNode.id : null);
                } else {
                  setDataSelectedId(null);
                }
              }}
              onHoverTip={setDataHoverTip}
            />

            <GalaxyTooltipCard
              tip={dataHoverTip}
              model={ONTOLOGY_MODEL}
              containerWidth={dataGalaxySize.w}
              containerHeight={dataGalaxySize.h}
            />
          </div>

          <div
            ref={reveal4Ref}
            className="relative z-10 pointer-events-none mx-auto w-full max-w-7xl px-5 md:px-10 space-y-6"
          >
            {/* Top Full-Width Horizontal Header (matching 医药本体动态切片) */}
            <div className="pointer-events-auto space-y-2.5">
              <div
                style={{ '--reveal-delay': '0ms' } as CSSProperties}
                className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-semibold text-[#33D2CF]"
              >
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA]"
                  aria-hidden="true"
                />
                <span>医药数据治理</span>
              </div>

              <h2
                style={{ '--reveal-delay': '120ms' } as CSSProperties}
                className="scroll-reveal-tier text-2xl sm:text-3xl font-bold tracking-tight text-white"
              >
                从一个产品查到相关研究记录
              </h2>

              <p
                style={{ '--reveal-delay': '220ms' } as CSSProperties}
                className="scroll-reveal-tier text-xs sm:text-sm text-slate-200 leading-relaxed lg:whitespace-nowrap"
              >
                经校准、验真、更新三道工序，每条数据可溯源并直接参与推理，让不同部门能够在各自权限范围内使用口径一致的专业信息。
              </p>
            </div>

            {/* Middle 40% : 60% Split — Left 2x3 Interactive Matrix Cards + Open Right Pass-Through Area */}
            <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
              <AimedDataMatrix
                metrics={DATA_GOVERNANCE_METRICS}
                subtitles={DATA_GOVERNANCE_SUBS}
                columns={2}
                onSelectMetric={() => onOpenModal({ kind: 'data' })}
              />

              <div className="hidden min-h-[500px] pointer-events-none lg:block" aria-hidden="true" />
            </div>

            {/* Bottom Interactive Guide + Reset View + Enter 3D Ontology Workbench + Next Section */}
            <div
              style={{ '--reveal-delay': '340ms' } as CSSProperties}
              className="scroll-reveal-tier pointer-events-auto glass-panel-subtle rounded-2xl px-4 py-3 sm:px-6 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                  <Orbit className="h-3.5 w-3.5 text-[#33D2CF]" aria-hidden="true" />
                  <span>左键拖拽 360° 探索本体星图</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Sparkles className="h-3.5 w-3.5 text-[#A8A9FA]" aria-hidden="true" />
                  <span>悬停或点击节点查看实体关系 · 点击左侧指标查看底座明细</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDataSelectedId(null);
                      setDataFocusDom(null);
                      setDataResetSignal((n) => n + 1);
                    }}
                    className="aimed-press inline-flex items-center gap-1 rounded-md bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3 text-[#33D2CF]" aria-hidden="true" />
                    <span>重置视角</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        '/ontology',
                        dataSelectedId ? { node: dataSelectedId } : undefined,
                      )
                    }
                    className="aimed-press inline-flex items-center gap-1 rounded-md border border-[#33D2CF]/35 bg-[#0B9E9B]/15 px-2.5 py-1 text-[11px] font-medium text-[#33D2CF] hover:border-[#33D2CF]/65 hover:bg-[#0B9E9B]/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>进入三维本体星图</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigateSection('chapter-pharma-life')}
                className="aimed-press inline-flex items-center gap-1.5 self-start sm:self-auto text-xs font-medium text-[#33D2CF] hover:text-[#7CE7E5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>以单药穿透亿级数据 · 进入本体动态切片</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCREEN 5: 一个药的宇宙 · PHARMA LIFE 单药 3D 动态切片
            ============================================================ */}
        <PharmaLifeSection
          ref={screen5Ref}
          revealTargetRef={reveal5Ref}
          revealed={revealedSections.s5}
          onScrollToNext={() => onNavigateSection('chapter-04')}
        />

        {/* ============================================================
            SCREEN 6: 应用示例 — 固定高度 + 从左向右平滑擦出切换
            ============================================================ */}
        <section
          id="chapter-04"
          ref={screen6Ref}
          data-revealed={revealedSections.s6 ? 'true' : 'false'}
          aria-label="第 6 屏：应用示例"
          className="scroll-reveal-group relative mx-auto flex min-h-screen max-w-7xl items-center px-5 md:px-10 py-16 md:py-20"
        >
          <div ref={reveal6Ref} className="w-full space-y-6">
            <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div
                  style={{ '--reveal-delay': '0ms' } as CSSProperties}
                  className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]"
                >
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                    aria-hidden="true"
                  />
                  <span>应用示例</span>
                </div>
                <h2
                  style={{ '--reveal-delay': '120ms' } as CSSProperties}
                  className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white"
                >
                  真实医药场景中的证据复核路径
                </h2>
              </div>

              <div
                style={{ '--reveal-delay': '200ms' } as CSSProperties}
                className="scroll-reveal-tier glass-panel-subtle p-1.5 rounded-xl inline-flex items-center gap-1 self-start sm:self-auto"
                role="tablist"
                aria-label="切换应用示例"
              >
                {CASE_STUDIES.map((cs, idx) => {
                  const selected = idx === activeCaseIdx;
                  return (
                    <button
                      key={cs.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleSelectCase(idx)}
                      className={`aimed-press px-4 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-gradient-to-r from-[#51D1D1] to-[#9B99F6] text-[#06182C] font-semibold'
                          : 'text-slate-100 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <span className="font-mono tabular-nums mr-1.5">0{idx + 1}</span>
                      <span>{CASE_SHORT_LABELS[idx] ?? '示例'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{ '--reveal-delay': '300ms' } as CSSProperties}
              className="scroll-reveal-tier pointer-events-auto glass-panel-strong rounded-2xl overflow-hidden grid"
            >
              {CASE_STUDIES.map((cs, idx) => {
                const isActive = idx === activeCaseIdx;
                const isLeaving = idx === prevCaseIdx && prevCaseIdx !== activeCaseIdx;
                const showImgFallback = !cs.imageUrl || failedImages[cs.id];

                return (
                  <div
                    key={cs.id}
                    aria-hidden={!isActive}
                    className={`col-start-1 row-start-1 grid grid-cols-1 lg:grid-cols-12 items-stretch ${
                      isActive
                        ? hasSwitchedCase
                          ? 'relative z-20 case-wipe-active'
                          : 'relative z-20'
                        : isLeaving
                          ? 'relative z-10 pointer-events-none select-none case-wipe-leaving'
                          : 'pointer-events-none select-none opacity-0 invisible z-0'
                    }`}
                  >
                    <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[340px] lg:min-h-[440px] bg-[#061222]">
                      {showImgFallback ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0F2744] to-[#08172B]">
                          <FileSpreadsheet className="w-10 h-10 text-[#51D1D1] mb-3" />
                          <div className="text-sm font-semibold text-white">
                            {cs.eyebrow}
                          </div>
                          <p className="mt-1 text-xs text-slate-200 max-w-xs">
                            {cs.imageAlt}
                          </p>
                        </div>
                      ) : (
                        <img
                          src={cs.imageUrl}
                          alt={cs.imageAlt}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [cs.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#05101F]/90 via-[#05101F]/30 to-transparent"
                      />
                      <div className="absolute bottom-5 left-6 right-6 text-xs sm:text-sm font-semibold text-[#B4B2FF]">
                        {cs.eyebrow}
                      </div>
                    </div>

                    <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 bg-[#08172B] flex flex-col justify-between gap-7">
                      <div className="space-y-4">
                        <h3 className="text-xl sm:text-2xl lg:text-[26px] font-bold text-white leading-snug [text-wrap:balance]">
                          {cs.title}
                        </h3>
                        <p className="text-sm text-slate-100/95 leading-relaxed">
                          {cs.summary}
                        </p>

                        <div className="pt-5 border-t border-white/15 space-y-3">
                          <div className="text-xs font-semibold text-[#51D1D1]">
                            复核结论要点
                          </div>
                          <ul className="space-y-2.5 text-sm text-slate-100 leading-relaxed">
                            {cs.keyFindings.map((finding) => (
                              <li key={finding} className="flex items-start gap-2.5">
                                <span className="text-[#A8A6FF] font-bold" aria-hidden="true">
                                  ·
                                </span>
                                <span>{finding}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 pt-2">
                        <button
                          type="button"
                          tabIndex={isActive ? 0 : -1}
                          onClick={() => onOpenModal({ kind: 'case', itemId: cs.id })}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>{cs.ctaLabel}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <span className="text-xs text-slate-300">
                          含完整溯源步骤与原始登记编号清单
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            SCREEN 7: 合作伙伴横向无限滚动 Marquee + 1:1 底部转化区与页脚
            ============================================================ */}
        <section
          id="chapter-07"
          ref={screen7Ref}
          data-revealed={revealedSections.s7 ? 'true' : 'false'}
          aria-label="第 7 屏：合作生态与页脚"
          className="scroll-reveal-group relative w-full pt-20"
        >
          <div ref={reveal7Ref} className="mx-auto max-w-7xl px-5 md:px-10 pb-12 space-y-6">
            <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div
                  style={{ '--reveal-delay': '0ms' } as CSSProperties}
                  className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-semibold text-[#33D2CF]"
                >
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA]"
                    aria-hidden="true"
                  />
                  <span>合作生态 · 人与机构网络</span>
                </div>
                <h2
                  style={{ '--reveal-delay': '130ms' } as CSSProperties}
                  className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white"
                >
                  服务创新药企、临床研究机构与生命科学产业基金
                </h2>
              </div>
            </div>

            {/* Horizontal Infinite Marquee (No Outer Border, Visible High-Contrast Frosted Surface) */}
            <div
              style={{ '--reveal-delay': '260ms' } as CSSProperties}
              className="scroll-reveal-tier pointer-events-auto aimed-marquee-viewport overflow-hidden py-2"
            >
              <div className="aimed-marquee-track gap-4">
                {[...CASE_LOGOS, ...CASE_LOGOS].map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="glass-panel-subtle group flex w-72 shrink-0 items-center gap-4 rounded-xl px-5 py-4 transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#33D2CF]/50"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#33D2CF]/35 bg-gradient-to-br from-[#33D2CF]/20 to-[#5B57D9]/25">
                      <CaseEmblem symbol={item.symbol} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">
                        {item.name}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-300">
                        {item.sector}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div ref={footerRef}>
            <AimedFooter
              onNavigateSection={onNavigateSection}
              onOpenModal={onOpenModal}
              showConversionRibbon={true}
              transparentBackdrop={true}
              scrollReveal={true}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
