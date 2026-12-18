import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Download,
  FileSpreadsheet,
  FileText,
  Presentation,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import heroAgentBg from '../assets/images/ontomed_agent_hero_bg_1797326055602.jpg';
import { AimedFooter } from './AimedFooter';
import type { AimedModalState } from './AimedModals';
import type { AppRoute } from './Navbar';
import {
  ScreenProgressHud,
  type ScreenNavItem,
  useScreenScrollSpy,
} from './ScreenProgressHud';

interface OntoMedPageProps {
  onNavigate: (route: AppRoute, params?: { dom?: string; node?: string }) => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenModal: (modal: AimedModalState) => void;
}

const ONTOMED_SCREENS: readonly ScreenNavItem[] = [
  { id: 'ontomed-screen-hero', code: '01', label: 'OntoMed™ 智能体' },
  { id: 'ontomed-screen-dual', code: '02', label: '双端协同' },
  { id: 'ontomed-screen-core', code: '03', label: '核心能力' },
  { id: 'ontomed-screen-workflow', code: '04', label: '作业流程' },
  { id: 'ontomed-screen-outputs', code: '05', label: '交付结果' },
];

const CORE_ENGINES = [
  {
    code: '01',
    title: '专业意图拆解',
    description:
      '精准解析药械复杂诉求，自动路由至靶点机制、临床终点与法域专利子任务。',
    tag: '任务路由 · 靶点 / 终点 / 法域',
  },
  {
    code: '02',
    title: '本体图谱强锚定',
    description:
      '推理严格受限于 102 类医药本体边界，关键结论强制绑定原始文献与临床登记号。',
    tag: '102 类本体 · 原稿硬约束',
  },
  {
    code: '03',
    title: '多源交叉核验',
    description:
      '自动比对跨源入组条件与专利法律状态，主动标定数据缺口与统计偏移。',
    tag: '入排偏差 · 法律状态校验',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    code: '01',
    title: '需求澄清',
    description: '锁定适应症、目标法域与专利时间窗，明确分析边界。',
  },
  {
    code: '02',
    title: '跨库检索',
    description: '并行调取全球专利、临床、文献与药监数据，自动实体对齐。',
  },
  {
    code: '03',
    title: '本体推演',
    description: '执行多跳语义关联推理，生成竞品管线与 FTO 风险矩阵。',
  },
  {
    code: '04',
    title: '复核交付',
    description: '输出带原稿定位角标的结构化底稿，一键导出汇报文件。',
  },
] as const;

interface OutputTabItem {
  id: 'report' | 'fto' | 'brief';
  tabLabel: string;
  formatLabel: string;
  description: string;
  placeholderTitle: string;
  presetId: string;
}

const OUTPUT_TABS: readonly OutputTabItem[] = [
  {
    id: 'report',
    tabLabel: '立项评估研报',
    formatLabel: 'Word/PDF',
    description:
      '内置结构化目录、竞品临床终点对比矩阵及 [NCT / 文献] 原稿溯源角标。',
    placeholderTitle: '[ 立项评估研报 · Word / PDF 结构化底稿预览占位 ]',
    presetId: 'evaluation',
  },
  {
    id: 'fto',
    tabLabel: '出海 FTO 风险矩阵',
    formatLabel: 'Excel',
    description:
      '覆盖目标法域核心同族专利、实时法律状态、最晚到期日及风险分级。',
    placeholderTitle: '[ 出海 FTO 风险矩阵 · Excel 数据底稿预览占位 ]',
    presetId: 'fto',
  },
  {
    id: 'brief',
    tabLabel: '高管决策简报',
    formatLabel: '结论卡片',
    description:
      '提炼核心决策结论与待核查缺口清单，支持一键同步至「移动循证助手」。',
    placeholderTitle: '[ 高管决策简报 · 结论卡片结构预览占位 ]',
    presetId: 'regulatory',
  },
];

const SECURITY_COMMITMENTS = [
  '支持本地私有化部署',
  '企业数据严格隔离不用于模型训练',
  '全链路加密与权限审计',
] as const;

export function OntoMedPage({
  onNavigateSection,
  onOpenModal,
}: OntoMedPageProps) {
  const footerRef = useRef<HTMLDivElement | null>(null);
  const dualRef = useRef<HTMLElement | null>(null);
  const coreRef = useRef<HTMLElement | null>(null);
  const workflowRef = useRef<HTMLElement | null>(null);
  const outputsRef = useRef<HTMLElement | null>(null);
  const engineSpotlightRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const pointerFineRef = useRef<boolean | null>(null);
  const dualSwitchTimerRef = useRef<number | null>(null);
  const workflowTrackRef = useRef<HTMLDivElement | null>(null);
  const workflowBeamRef = useRef<HTMLDivElement | null>(null);
  const workflowCircleRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const [heroBgFailed, setHeroBgFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Screen 2 sticky scroll act (0: Desktop/Web, 1: Mobile App) with vertical wipe state
  const [dualAct, setDualAct] = useState<0 | 1>(0);
  const [prevDualAct, setPrevDualAct] = useState<0 | 1 | null>(null);
  const [hasSwitchedDual, setHasSwitchedDual] = useState(false);
  const [dualDirection, setDualDirection] = useState<'down' | 'up'>('down');

  // Screen 4 luminous axis state
  const [autoStepIdx, setAutoStepIdx] = useState(0);
  const [hoveredStepIdx, setHoveredStepIdx] = useState<number | null>(null);
  const [lockedStepIdx, setLockedStepIdx] = useState<number | null>(null);

  // Screen 5 deliverable tab state
  const [activeOutputTab, setActiveOutputTab] =
    useState<OutputTabItem['id']>('report');

  // Repeatable scroll reveal states
  const [revealed, setRevealed] = useState({
    dual: false,
    core: false,
    workflow: false,
    outputs: false,
  });

  const { activeIndex, footerVisibility, jumpToScreen } = useScreenScrollSpy(
    ONTOMED_SCREENS,
    footerRef,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    return () => {
      if (dualSwitchTimerRef.current) {
        window.clearTimeout(dualSwitchTimerRef.current);
      }
    };
  }, []);

  const triggerDualAct = useCallback((nextAct: 0 | 1) => {
    setDualAct((current) => {
      if (current === nextAct) return current;
      setPrevDualAct(current);
      setDualDirection(nextAct > current ? 'down' : 'up');
      setHasSwitchedDual(true);
      if (dualSwitchTimerRef.current) {
        window.clearTimeout(dualSwitchTimerRef.current);
      }
      dualSwitchTimerRef.current = window.setTimeout(() => {
        setPrevDualAct(null);
        dualSwitchTimerRef.current = null;
      }, 1200);
      return nextAct;
    });
  }, []);

  // Sticky-scroll act switcher for Screen 2
  useEffect(() => {
    let rafId = 0;
    const syncDualAct = () => {
      rafId = 0;
      const el = dualRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const progressed = Math.max(0, Math.min(1, -rect.top / scrollable));
      const nextAct: 0 | 1 = progressed >= 0.44 ? 1 : 0;
      triggerDualAct(nextAct);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(syncDualAct);
    };

    syncDualAct();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [triggerDualAct]);

  // Screen 4 traveling luminous axis beam spanning full container width and synced to actual node centers
  useEffect(() => {
    const manualIdx = hoveredStepIdx ?? lockedStepIdx;

    const getCircleCenterRatios = (): number[] => {
      const trackEl = workflowTrackRef.current;
      if (!trackEl) return [0.02, 0.27, 0.53, 0.78];
      const trackRect = trackEl.getBoundingClientRect();
      const trackW = Math.max(1, trackRect.width);
      return WORKFLOW_STEPS.map((_, idx) => {
        const cEl = workflowCircleRefs.current[idx];
        if (!cEl) return idx * 0.25 + 0.02;
        const cRect = cEl.getBoundingClientRect();
        return (cRect.left + cRect.width / 2 - trackRect.left) / trackW;
      });
    };

    const applyBeamPose = (progress: number, opacity: number) => {
      const trackEl = workflowTrackRef.current;
      const beamEl = workflowBeamRef.current;
      if (!trackEl || !beamEl) return;
      const trackWidth = trackEl.offsetWidth;
      const beamHalf = beamEl.offsetWidth / 2;
      const x = progress * trackWidth - beamHalf;
      beamEl.style.transform = `translate3d(${x}px, 0, 0)`;
      beamEl.style.opacity = String(opacity);
    };

    if (manualIdx !== null) {
      const ratios = getCircleCenterRatios();
      applyBeamPose(ratios[manualIdx] ?? 0, 1);
      return;
    }

    if (reducedMotion) {
      const ratios = getCircleCenterRatios();
      applyBeamPose(ratios[0] ?? 0, 1);
      setAutoStepIdx(0);
      return;
    }

    let rafId = 0;
    const duration = 9000;
    const startAt = performance.now();

    const tick = (now: number) => {
      const raw = ((now - startAt) % duration) / duration;
      const sweep = -0.05 + raw * 1.1;
      const clamped = Math.max(0, Math.min(1, sweep));
      const edgeFade =
        sweep < 0.04
          ? Math.max(0, (sweep + 0.05) / 0.09)
          : sweep > 0.96
            ? Math.max(0, (1.05 - sweep) / 0.09)
            : 1;

      applyBeamPose(clamped, edgeFade);

      const ratios = getCircleCenterRatios();
      let closest = 0;
      let minDist = Infinity;
      ratios.forEach((pos, idx) => {
        const d = Math.abs(clamped - pos);
        if (d < minDist) {
          minDist = d;
          closest = idx;
        }
      });
      setAutoStepIdx((prev) => (prev === closest ? prev : closest));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, hoveredStepIdx, lockedStepIdx]);

  // Repeatable layered scroll-reveal for Screens 2–5 (matched with HomePage enter/exit observers)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setRevealed({ dual: true, core: true, workflow: true, outputs: true });
      return;
    }

    const targets: Array<{
      key: keyof typeof revealed;
      el: HTMLElement | null;
    }> = [
      { key: 'dual', el: dualRef.current },
      { key: 'core', el: coreRef.current },
      { key: 'workflow', el: workflowRef.current },
      { key: 'outputs', el: outputsRef.current },
    ];

    const applyUpdate = (key: keyof typeof revealed, nextValue: boolean) => {
      setRevealed((prev) =>
        prev[key] === nextValue ? prev : { ...prev, [key]: nextValue },
      );
    };

    const enterObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const match = targets.find((item) => item.el === entry.target);
          if (!match) continue;
          if (entry.isIntersecting) {
            applyUpdate(match.key, true);
          }
        }
      },
      { threshold: 0.02, rootMargin: '-68px 0px -12% 0px' },
    );

    const exitObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const match = targets.find((item) => item.el === entry.target);
          if (!match) continue;
          if (!entry.isIntersecting) {
            applyUpdate(match.key, false);
          }
        }
      },
      { threshold: 0, rootMargin: '-48px 0px 0px 0px' },
    );

    for (const t of targets) {
      if (t.el) {
        enterObserver.observe(t.el);
        exitObserver.observe(t.el);
      }
    }
    return () => {
      enterObserver.disconnect();
      exitObserver.disconnect();
    };
  }, []);

  const isFinePointer = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return false;
    if (pointerFineRef.current === null && typeof window !== 'undefined') {
      pointerFineRef.current = window.matchMedia(
        '(hover: hover) and (pointer: fine)',
      ).matches;
    }
    return pointerFineRef.current ?? true;
  }, []);

  const syncEngineSpotlight = useCallback(
    (idx: number, e: ReactPointerEvent<HTMLElement>) => {
      if (!isFinePointer(e)) return;
      const spotlightEl = engineSpotlightRefs.current[idx];
      if (!spotlightEl) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      spotlightEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    },
    [isFinePointer],
  );

  const jumpToDualAct = useCallback((targetAct: 0 | 1) => {
    const el = dualRef.current;
    if (!el) return;
    const sectionTop = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetScrollY =
      targetAct === 0
        ? Math.max(0, sectionTop - 68)
        : sectionTop + scrollable * 0.65;
    window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
  }, []);

  const activeWorkflowIdx = hoveredStepIdx ?? lockedStepIdx ?? autoStepIdx;

  const currentOutput = useMemo(
    () =>
      OUTPUT_TABS.find((t) => t.id === activeOutputTab) ?? OUTPUT_TABS[0],
    [activeOutputTab],
  );

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <ScreenProgressHud
        screens={ONTOMED_SCREENS}
        activeIndex={activeIndex}
        footerVisibility={footerVisibility}
        onJumpToScreen={jumpToScreen}
      />

      {/* ============================================================
          SCREEN 1: 首屏 Banner（保持深色底与深蓝渐变不变）
          ============================================================ */}
      <div className="ontomed-canvas-bg relative text-slate-100 overflow-hidden">
        {/* Subtle Deep-Blue Atmospheric Gradients behind Hero Banner */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          {/* Top-left subtle midnight-blue cushion behind Hero copy */}
          <div className="absolute -top-24 -left-24 h-[620px] w-[70vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(18,46,88,0.26)_0%,rgba(12,30,60,0.10)_52%,transparent_76%)] blur-2xl" />
          {/* Upper-right deep-cobalt & cyan hint framing the agent network */}
          <div className="absolute top-[4%] -right-24 h-[640px] w-[56vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(24,68,128,0.20)_0%,rgba(51,210,207,0.08)_42%,transparent_74%)] blur-2xl" />
          {/* Ultra-fine 64px architectural grid sheen */}
          <div className="ontomed-surface-grid absolute inset-0 opacity-65" />
        </div>

        <section
          id="ontomed-screen-hero"
          aria-label="第 1 屏：OntoMed™ 智能体总览"
          className="relative z-10 min-h-screen flex flex-col justify-center overflow-hidden px-5 md:px-10 pt-28 md:pt-32 pb-20"
        >
          {/* AI Agent Multi-Hop Knowledge Graph Backdrop + Dark Midnight-Blue Reading Scrim */}
          <div className="pointer-events-none absolute inset-0 z-0 [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]">
            {!heroBgFailed ? (
              <img
                src={heroAgentBg}
                alt="OntoMed™ 医药本体智能体多跳语义推演网络背景"
                referrerPolicy="no-referrer"
                onError={() => setHeroBgFailed(true)}
                className="h-full w-full object-cover object-center opacity-80 mix-blend-screen"
              />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(ellipse_90%_80%_at_75%_25%,rgba(51,210,207,0.14)_0%,rgba(42,68,140,0.16)_42%,rgba(7,17,31,0)_84%)]" />
            )}

            {/* Left-side dark midnight-blue reading scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#060F1E]/92 via-[#09182E]/58 to-transparent"
            />
            {/* Subtle top/radial ambient highlight */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_72%_34%,rgba(51,210,207,0.10)_0%,rgba(11,25,44,0)_70%)]"
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto w-full text-left">
            <div className="max-w-4xl space-y-6">
              <div className="hero-stagger-kicker flex items-center gap-2.5 text-xs sm:text-sm font-semibold tracking-wider text-[#33D2CF]">
                <span>— OntoMed™ · 世界级医药本体智能体</span>
              </div>

              <h1 className="hero-stagger-title text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight text-white leading-[1.18] [text-wrap:balance]">
                世界首位全链路医药本体智能体
                <span className="mt-2 block bg-gradient-to-r from-[#33D2CF] via-[#7CE7E5] to-[#A8A9FA] bg-clip-text text-transparent">
                  以千万级实数定义药械决策新标准
                </span>
              </h1>

              <p className="hero-stagger-subtitle max-w-2xl text-sm sm:text-base text-slate-200 leading-relaxed">
                依托 102 类医药本体图谱与多源循证引擎，贯通研发立项、出海 FTO 与商业化全周期，提供零黑盒、可溯源的专业级决策支撑。
              </p>

              <div className="pt-3 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => jumpToScreen('ontomed-screen-dual')}
                  className="aimed-press inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#33D2CF] to-[#0B9E9B] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#06182C] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>获取双端客户端</span>
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({
                      kind: 'demo',
                      topic: 'OntoMed™ 全链路医药本体智能体',
                    })
                  }
                  className="aimed-press inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/25 bg-[#0B192C]/55 hover:border-[#33D2CF]/65 hover:bg-[#102442]/70 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>预约专属演示</span>
                  <ArrowRight className="w-4 h-4 text-[#33D2CF]" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ============================================================
          BELOW-BANNER LIGHT SECTION (Screens 2–5: 高可读性浅色主色调界面)
          ============================================================ */}
      <div className="ontomed-light-canvas-bg relative text-slate-950 border-t border-slate-300/80 overflow-x-clip">
        {/* Soft Mint-Cyan & Indigo Atmospheric Washes over Clinical Light Canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <div className="absolute -top-24 right-[-8%] h-[580px] w-[58vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(11,158,155,0.14)_0%,rgba(51,210,207,0.05)_48%,transparent_76%)] blur-3xl" />
          <div className="absolute top-[28%] left-[-6%] h-[660px] w-[62vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(78,74,201,0.11)_0%,rgba(11,158,155,0.05)_46%,transparent_76%)] blur-3xl" />
          <div className="absolute top-[64%] right-[4%] h-[620px] w-[64vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(11,158,155,0.12)_0%,rgba(78,74,201,0.08)_46%,transparent_78%)] blur-3xl" />
          <div className="ontomed-light-surface-grid absolute inset-0 opacity-90" />
        </div>

        {/* ============================================================
            SCREEN 2: 双端协同入口（200vh Sticky Scroll 纵向擦出切换 · 占位符展示）
            ============================================================ */}
        <section
          id="ontomed-screen-dual"
          ref={dualRef}
          data-revealed={revealed.dual ? 'true' : 'false'}
          aria-label="第 2 屏：双端协同入口"
          className="scroll-reveal-group relative z-10 max-w-7xl mx-auto px-5 md:px-10 py-14 lg:py-0 min-h-[185vh] lg:min-h-[200vh]"
        >
          <div className="sticky top-[84px] min-h-[calc(100vh-84px)] flex flex-col justify-center py-8 sm:py-12 space-y-10">
            {/* Left-aligned Section Header */}
            <div className="text-left max-w-3xl">
              <div
                style={{ '--reveal-delay': '0ms' } as CSSProperties}
                className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-bold text-[#066E6B]"
              >
                <span
                  className="inline-block w-5 h-[2px] bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9]"
                  aria-hidden="true"
                />
                <span>双端协同入口</span>
              </div>
              <h2
                style={{ '--reveal-delay': '100ms' } as CSSProperties}
                className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]"
              >
                双端协同，无缝衔接深度研究与即时决策
              </h2>
              <p
                style={{ '--reveal-delay': '190ms' } as CSSProperties}
                className="scroll-reveal-tier mt-2.5 text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed"
              >
                桌面端与移动端数据及任务流实时同步，精准适配药械全场景业务作业。
              </p>
            </div>

            {/* Left Minimalist Vertical Step Indicator + Dual-Act Sticky Stage (layered reveal per column) */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-8">
              {/* 01 桌面端 / 02 移动端 Vertical Indicator */}
              <div
                role="tablist"
                aria-label="双端入口切换"
                style={{ '--reveal-delay': '260ms' } as CSSProperties}
                className="scroll-reveal-tier flex lg:flex-col items-center lg:items-start gap-5 lg:gap-4 shrink-0 lg:w-28"
              >
                {[
                  { idx: 0 as const, code: '01', label: '桌面端' },
                  { idx: 1 as const, code: '02', label: '移动端' },
                ].map((item) => {
                  const isActive = dualAct === item.idx;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => jumpToDualAct(item.idx)}
                      className="group flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full transition-[transform,background-color,box-shadow] duration-300 ${
                          isActive
                            ? 'scale-110 bg-[#077A77] ring-4 ring-[#0B9E9B]/20'
                            : 'bg-slate-400 group-hover:bg-[#0B9E9B]/75'
                        }`}
                        aria-hidden="true"
                      />
                      <span
                        className={`font-mono text-xs tabular-nums transition-colors duration-200 ${
                          isActive
                            ? 'text-[#066E6B] font-bold'
                            : 'text-slate-700 font-medium group-hover:text-slate-950'
                        }`}
                      >
                        {item.code} {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Vertical Wipe Stacked Stage (matched 1150ms speed with HomePage case wipe) */}
              <div className="flex-1 grid">
                {/* ACT 1: Web / 桌面端 */}
                {(() => {
                  const isActive = dualAct === 0;
                  const isLeaving = prevDualAct === 0 && dualAct !== 0;
                  return (
                    <div
                      aria-hidden={!isActive}
                      className={`col-start-1 row-start-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center bg-transparent ${
                        isActive
                          ? hasSwitchedDual
                            ? dualDirection === 'down'
                              ? 'relative z-20 dual-wipe-active-down'
                              : 'relative z-20 dual-wipe-active-up'
                            : 'relative z-20'
                          : isLeaving
                            ? 'relative z-10 pointer-events-none select-none ontomed-wipe-leaving'
                            : 'pointer-events-none select-none opacity-0 invisible z-0'
                      }`}
                    >
                      {/* Left (~58% = 7/12): Desktop Interface Placeholder */}
                      <div
                        style={{ '--reveal-delay': '330ms' } as CSSProperties}
                        className="scroll-reveal-tier lg:col-span-7"
                      >
                        <div className="ontomed-light-glass-panel rounded-2xl aspect-[16/10] w-full flex flex-col items-center justify-center p-4 sm:p-5 text-center">
                          <div className="w-full h-full rounded-xl border border-slate-300/75 bg-gradient-to-br from-[#EEF4FA] via-[#F5F9FC] to-[#E9F5F6] flex items-center justify-center p-6">
                            <span className="text-sm sm:text-base font-semibold text-slate-700 tracking-wide">
                              [ 药械业务决策平台 · 桌面端界面占位符 ]
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right (~42% = 5/12): Title, Intro & Download Buttons */}
                      <div
                        style={{ '--reveal-delay': '430ms' } as CSSProperties}
                        className="scroll-reveal-tier lg:col-span-5 text-left space-y-5"
                      >
                        <div className="space-y-2.5">
                          <div className="font-mono text-xs text-[#066E6B] font-bold tabular-nums">
                            01 · 桌面端工作台
                          </div>
                          <h3 className="text-2xl sm:text-3xl font-bold text-slate-950 leading-snug">
                            药械业务决策平台
                          </h3>
                          <p className="text-sm text-slate-700 leading-relaxed">
                            面向研发立项与全球 FTO 排查，支持多维数据看板、批量文档解析及原稿级引用溯源。
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <button
                            type="button"
                            tabIndex={isActive ? 0 : -1}
                            onClick={() =>
                              onOpenModal({
                                kind: 'demo',
                                topic: '药械业务决策平台 Windows 版下载',
                              })
                            }
                            className="aimed-press inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#087A78] hover:from-[#087A78] hover:to-[#4E4AC9] text-white text-xs sm:text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(11,158,155,0.45)] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                            <span>Windows 版下载</span>
                          </button>
                          <button
                            type="button"
                            tabIndex={isActive ? 0 : -1}
                            onClick={() =>
                              onOpenModal({
                                kind: 'demo',
                                topic: '药械业务决策平台 macOS 版下载',
                              })
                            }
                            className="aimed-press inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:border-[#0B9E9B] hover:bg-[#EAF8F8] hover:text-[#066E6B] text-xs sm:text-sm font-semibold text-slate-900 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-[#066E6B]" />
                            <span>macOS 版下载</span>
                          </button>
                        </div>

                        <div>
                          <button
                            type="button"
                            tabIndex={isActive ? 0 : -1}
                            onClick={() =>
                              onOpenModal({ kind: 'luoshu', presetId: 'evaluation' })
                            }
                            className="aimed-press inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#066E6B] hover:text-[#4E4AC9] cursor-pointer"
                          >
                            <span>进入 Web 在线版</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* ACT 2: App 端 */}
                {(() => {
                  const isActive = dualAct === 1;
                  const isLeaving = prevDualAct === 1 && dualAct !== 1;
                  return (
                    <div
                      aria-hidden={!isActive}
                      className={`col-start-1 row-start-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center bg-transparent ${
                        isActive
                          ? hasSwitchedDual
                            ? dualDirection === 'down'
                              ? 'relative z-20 dual-wipe-active-down'
                              : 'relative z-20 dual-wipe-active-up'
                            : 'relative z-20'
                          : isLeaving
                            ? 'relative z-10 pointer-events-none select-none ontomed-wipe-leaving'
                            : 'pointer-events-none select-none opacity-0 invisible z-0'
                      }`}
                    >
                      {/* Left (~58% = 7/12): Portrait Mobile App Placeholder */}
                      <div
                        style={{ '--reveal-delay': '330ms' } as CSSProperties}
                        className="scroll-reveal-tier lg:col-span-7 flex items-center justify-center"
                      >
                        <div className="ontomed-light-glass-panel rounded-[30px] aspect-[9/17] w-[220px] sm:w-[248px] flex flex-col items-center justify-center p-3.5 text-center">
                          <div className="w-full h-full rounded-[22px] border border-slate-300/75 bg-gradient-to-br from-[#EEF4FA] via-[#F5F9FC] to-[#EEEEFC] flex items-center justify-center p-5">
                            <span className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                              [ 移动循证助手 · App 界面占位符 ]
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right (~42% = 5/12): Title, Intro & QR Placeholder Box */}
                      <div
                        style={{ '--reveal-delay': '430ms' } as CSSProperties}
                        className="scroll-reveal-tier lg:col-span-5 text-left space-y-5"
                      >
                        <div className="space-y-2.5">
                          <div className="font-mono text-xs text-[#4E4AC9] font-bold tabular-nums">
                            02 · 移动端助手
                          </div>
                          <h3 className="text-2xl sm:text-3xl font-bold text-slate-950 leading-snug">
                            移动循证助手
                          </h3>
                          <p className="text-sm text-slate-700 leading-relaxed">
                            面向 BD 谈判与学术会议现场，支持即时专业问答及全球管线、专利状态变更实时推送。
                          </p>
                        </div>

                        <button
                          type="button"
                          tabIndex={isActive ? 0 : -1}
                          onClick={() =>
                            onOpenModal({
                              kind: 'demo',
                              topic: '移动循证助手 iOS / Android 客户端开通',
                            })
                          }
                          className="aimed-press ontomed-light-glass-subtle group inline-flex items-center gap-4 rounded-xl hover:border-[#0B9E9B] hover:shadow-[0_14px_32px_-12px_rgba(11,158,155,0.22)] p-4 text-left cursor-pointer"
                        >
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-[#0B9E9B]/35 bg-[#E6F7F7] group-hover:bg-[#0B9E9B] text-[#066E6B] group-hover:text-white transition-colors duration-200">
                            <QrCode className="w-11 h-11 stroke-[1.5]" />
                          </div>
                          <div className="space-y-1">
                            <div className="text-sm font-bold text-slate-950 group-hover:text-[#066E6B] transition-colors duration-200">
                              扫码下载 App
                            </div>
                            <div className="text-xs font-medium text-slate-700">
                              支持 iOS &amp; Android
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SCREEN 3: 核心能力板块（完全复用首页卡片样式与悬浮交互）
            ============================================================ */}
        <section
          id="ontomed-screen-core"
          ref={coreRef}
          data-revealed={revealed.core ? 'true' : 'false'}
          aria-label="第 3 屏：核心能力"
          className="scroll-reveal-group relative z-10 max-w-7xl mx-auto px-5 md:px-10 py-20 sm:py-28 space-y-10"
        >
          {/* Left-aligned Section Header */}
          <div className="text-left max-w-3xl">
            <div
              style={{ '--reveal-delay': '0ms' } as CSSProperties}
              className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-bold text-[#066E6B]"
            >
              <span
                className="inline-block w-5 h-[2px] bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9]"
                aria-hidden="true"
              />
              <span>核心能力</span>
            </div>
            <h2
              style={{ '--reveal-delay': '90ms' } as CSSProperties}
              className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]"
            >
              三大核心引擎，确立医药 AI 循证标准
            </h2>
            <p
              style={{ '--reveal-delay': '170ms' } as CSSProperties}
              className="scroll-reveal-tier mt-2.5 text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed"
            >
              以确定性医药本体约束大模型推理边界，彻底消除严肃医学场景下的事实幻觉。
            </p>
          </div>

          {/* 3 Columns — Reusing Homepage Diagonal Plate + Mouse-Follow Radial Spotlight */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {CORE_ENGINES.map((engine, idx) => (
              <div
                key={engine.code}
                style={{ '--reveal-delay': `${230 + idx * 90}ms` } as CSSProperties}
                className="scroll-reveal-tier flex"
              >
                <article
                  onPointerEnter={(e) => syncEngineSpotlight(idx, e)}
                  onPointerMove={(e) => syncEngineSpotlight(idx, e)}
                  className="ontomed-engine-card ontomed-light-engine-card group relative w-full overflow-hidden rounded-none rounded-tr-[28px] rounded-bl-[28px] p-7 sm:p-8 flex flex-col justify-between gap-8"
                >
                  {/* Mouse-following radial spotlight (GPU transform + opacity only) */}
                  <span
                    ref={(el) => {
                      engineSpotlightRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="ontomed-engine-spotlight pointer-events-none absolute -left-[150px] -top-[150px] h-[300px] w-[300px] rounded-full"
                  />

                  {/* Stepped Geometric Architectural Corner Motif (matches HomePage capability cards) */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 96 96"
                    className="pointer-events-none absolute top-0 right-0 w-20 h-20 text-[#5B57D9]/[0.12] group-hover:text-[#4E4AC9]/[0.26] transition-colors duration-200"
                  >
                    <path
                      d="M28 0H96V68L68 68L68 28L28 28Z"
                      fill="currentColor"
                    />
                  </svg>

                  <div className="relative z-10 space-y-4">
                    <div className="font-mono-num text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-[#066E6B] group-hover:text-[#4E4AC9] transition-colors duration-200 leading-none">
                      {engine.code}
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-950 leading-snug">
                      {engine.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {engine.description}
                    </p>
                  </div>

                  <div className="relative z-10 pt-3 border-t border-slate-200/85 text-xs font-medium text-slate-600 group-hover:text-[#4E4AC9] group-hover:border-[#4E4AC9]/30 transition-colors duration-200">
                    {engine.tag}
                  </div>
                </article>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================================
            SCREEN 4: 业务工作流板块（动态光轴模组展示）
            ============================================================ */}
        <section
          id="ontomed-screen-workflow"
          ref={workflowRef}
          data-revealed={revealed.workflow ? 'true' : 'false'}
          aria-label="第 4 屏：工作流程"
          className="scroll-reveal-group relative z-10 max-w-7xl mx-auto px-5 md:px-10 py-20 sm:py-28 space-y-14"
        >
          {/* Left-aligned Section Header */}
          <div className="text-left max-w-3xl">
            <div
              style={{ '--reveal-delay': '0ms' } as CSSProperties}
              className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-bold text-[#066E6B]"
            >
              <span
                className="inline-block w-5 h-[2px] bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9]"
                aria-hidden="true"
              />
              <span>业务工作流</span>
            </div>
            <h2
              style={{ '--reveal-delay': '90ms' } as CSSProperties}
              className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]"
            >
              全链路可追溯的智能体作业流
            </h2>
            <p
              style={{ '--reveal-delay': '170ms' } as CSSProperties}
              className="scroll-reveal-tier mt-2.5 text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed"
            >
              从分析边界锁定到结构化底稿交付，推理过程全程透明可控、支持专家随时介入复核。
            </p>
          </div>

          {/* Full-Width Luminous Timeline Axis (matches max-w-7xl container width across HomePage & sections) */}
          <div
            style={{ '--reveal-delay': '240ms' } as CSSProperties}
            className="scroll-reveal-tier relative pt-2 pb-4"
          >
            <div className="relative grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-6">
              {/* Full-width Horizontal Track Passing Dead-Center Through All 4 Circles */}
              <div
                ref={workflowTrackRef}
                aria-hidden="true"
                className="hidden md:block pointer-events-none absolute top-[22px] left-0 right-0 w-full h-[1.5px] bg-slate-300"
              >
                <div
                  ref={workflowBeamRef}
                  className="absolute top-0 left-0 h-[3px] w-36 -mt-[0.75px] bg-gradient-to-r from-transparent via-[#0B9E9B] to-[#5B57D9] shadow-[0_0_12px_rgba(11,158,155,0.55)]"
                />
              </div>

              {WORKFLOW_STEPS.map((step, idx) => {
                const isActive = activeWorkflowIdx === idx;
                return (
                  <button
                    key={step.code}
                    type="button"
                    aria-label={`${step.code} ${step.title}：${step.description}`}
                    aria-pressed={isActive}
                    onMouseEnter={() => setHoveredStepIdx(idx)}
                    onMouseLeave={() => setHoveredStepIdx(null)}
                    onFocus={() => setHoveredStepIdx(idx)}
                    onBlur={() => setHoveredStepIdx(null)}
                    onClick={() =>
                      setLockedStepIdx((prev) => (prev === idx ? null : idx))
                    }
                    className="relative text-left group cursor-pointer focus-visible:outline-none"
                  >
                    {/* Node Circle Centered Vertically on Full-Width Track (44px, center at y=22px) */}
                    <div className="relative z-10 inline-flex items-center justify-center">
                      <span
                        ref={(el) => {
                          workflowCircleRefs.current[idx] = el;
                        }}
                        className={`flex h-11 w-11 items-center justify-center rounded-full border font-mono text-xs font-bold tabular-nums transition-[transform,border-color,background-color,box-shadow,color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isActive
                            ? 'scale-115 border-[#077A77] bg-gradient-to-br from-[#0B9E9B] to-[#087A78] text-white shadow-[0_6px_22px_rgba(11,158,155,0.38)]'
                            : 'scale-100 border-slate-300 bg-white text-slate-700 shadow-xs group-hover:border-[#0B9E9B] group-hover:bg-[#E8F8F8] group-hover:text-[#066E6B]'
                        }`}
                      >
                        {step.code}
                      </span>
                    </div>

                    {/* Step Title & Description: Keep non-active steps clearly readable while highlighting active step */}
                    <div
                      className={`mt-6 space-y-2 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isActive
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-80 translate-y-0 group-hover:opacity-100'
                      }`}
                    >
                      <h3
                        className={`text-lg font-bold transition-colors duration-200 ${
                          isActive
                            ? 'text-slate-950'
                            : 'text-slate-800 group-hover:text-slate-950'
                        }`}
                      >
                        <span
                          className={`font-mono mr-2 tabular-nums transition-colors duration-200 ${
                            isActive
                              ? 'text-[#066E6B]'
                              : 'text-[#066E6B]/85 group-hover:text-[#066E6B]'
                          }`}
                        >
                          {step.code}
                        </span>
                        <span>{step.title}</span>
                      </h3>
                      <p
                        className={`text-xs sm:text-sm leading-relaxed transition-colors duration-200 ${
                          isActive
                            ? 'text-slate-800'
                            : 'text-slate-700 group-hover:text-slate-800'
                        }`}
                      >
                        {step.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            SCREEN 5: 专业产出结果与安全收口（无分割线）
            ============================================================ */}
        <section
          id="ontomed-screen-outputs"
          ref={outputsRef}
          data-revealed={revealed.outputs ? 'true' : 'false'}
          aria-label="第 5 屏：产出结果与安全承诺"
          className="scroll-reveal-group relative z-10 max-w-7xl mx-auto px-5 md:px-10 py-20 sm:py-28 space-y-8"
        >
          {/* Left-aligned Section Header */}
          <div className="text-left max-w-3xl">
            <div
              style={{ '--reveal-delay': '0ms' } as CSSProperties}
              className="scroll-reveal-tier flex items-center gap-2.5 text-xs font-bold text-[#066E6B]"
            >
              <span
                className="inline-block w-5 h-[2px] bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9]"
                aria-hidden="true"
              />
              <span>专业产出结果</span>
            </div>
            <h2
              style={{ '--reveal-delay': '90ms' } as CSSProperties}
              className="scroll-reveal-tier mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]"
            >
              符合行业规范的专家级交付物
            </h2>
            <p
              style={{ '--reveal-delay': '170ms' } as CSSProperties}
              className="scroll-reveal-tier mt-2.5 text-xs sm:text-sm text-slate-700 max-w-3xl leading-relaxed"
            >
              超越碎片化对话气泡，直接产出可用于立项评审与 IP 决策的结构化报告与数据矩阵。
            </p>
          </div>

          {/* Left-aligned Tab Switcher */}
          <div
            style={{ '--reveal-delay': '220ms' } as CSSProperties}
            className="scroll-reveal-tier flex justify-start"
          >
            <div
              role="tablist"
              aria-label="交付物类型切换"
              className="ontomed-light-glass-subtle p-1.5 rounded-xl inline-flex flex-wrap items-center gap-1.5"
            >
              {OUTPUT_TABS.map((tab) => {
                const selected = tab.id === activeOutputTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveOutputTab(tab.id)}
                    className={`aimed-press px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'bg-gradient-to-r from-[#077A77] to-[#4E4AC9] text-white font-semibold shadow-sm'
                        : 'text-slate-700 hover:text-slate-950 hover:bg-slate-200/75'
                    }`}
                  >
                    <span>
                      {tab.tabLabel} {tab.formatLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Single Frosted-Glass Deliverable Structure Preview Placeholder Frame */}
          <div
            style={{ '--reveal-delay': '290ms' } as CSSProperties}
            className="scroll-reveal-tier"
          >
            <div
              key={currentOutput.id}
              className="ontomed-output-enter ontomed-light-glass-strong rounded-2xl p-7 sm:p-10 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2 text-left max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-[#066E6B]">
                    {currentOutput.id === 'report' && (
                      <FileText className="w-4 h-4" />
                    )}
                    {currentOutput.id === 'fto' && (
                      <FileSpreadsheet className="w-4 h-4" />
                    )}
                    {currentOutput.id === 'brief' && (
                      <Presentation className="w-4 h-4" />
                    )}
                    <span>
                      {currentOutput.tabLabel} · {currentOutput.formatLabel}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                    {currentOutput.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({
                      kind: 'luoshu',
                      presetId: currentOutput.presetId,
                    })
                  }
                  className="aimed-press self-start sm:self-center inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#0B9E9B]/55 bg-[#E6F7F7] hover:bg-[#0B9E9B] hover:border-[#0B9E9B] hover:text-white text-xs sm:text-sm font-semibold text-[#066E6B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>查看底稿样例</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-300/80 bg-gradient-to-br from-[#EDF3F9] via-[#F4F8FC] to-[#E9F5F6] min-h-[260px] sm:min-h-[300px] flex flex-col items-center justify-center p-8 text-center shadow-inner">
                <span className="text-sm sm:text-base font-semibold text-slate-700 tracking-wide">
                  {currentOutput.placeholderTitle}
                </span>
              </div>
            </div>
          </div>

          {/* Divider-Free Minimalist Security Commitment & CTA Closure */}
          <div
            style={{ '--reveal-delay': '350ms' } as CSSProperties}
            className="scroll-reveal-tier pt-14 sm:pt-18 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-medium text-slate-800 text-left">
              <ShieldCheck className="w-4 h-4 text-[#066E6B] shrink-0" />
              {SECURITY_COMMITMENTS.map((item, idx) => (
                <span key={item} className="inline-flex items-center gap-4">
                  <span>{item}</span>
                  {idx < SECURITY_COMMITMENTS.length - 1 && (
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenModal({
                  kind: 'demo',
                  topic: 'OntoMed™ 专属场景演示',
                })
              }
              className="aimed-press self-start sm:self-auto inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#087A78] hover:from-[#087A78] hover:to-[#4E4AC9] text-white text-xs sm:text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(11,158,155,0.45)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>预约专属场景演示</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>

      <div ref={footerRef} className="relative z-10">
        <AimedFooter
          onNavigateSection={onNavigateSection}
          onOpenModal={onOpenModal}
          showConversionRibbon={false}
          transparentBackdrop={true}
          backdropClassName="bg-gradient-to-b from-[#081529] to-[#060F1D]"
          scrollReveal={true}
        />
      </div>
    </div>
  );
}
