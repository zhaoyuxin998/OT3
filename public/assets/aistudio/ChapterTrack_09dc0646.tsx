import {
  ArrowRight,
  ArrowUpRight,
  FileSpreadsheet,
  RotateCcw,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  CASE_STUDIES,
  DATA_METRICS,
  FOOTER_COLUMNS,
  GUIDED_DEMO_ROUNDS,
  INSIGHTS_LIST,
  SOLUTIONS_LIST,
} from '../data/aimedContent';
import type { AimedModalState } from './AimedModals';

interface ChapterTrackProps {
  registerChapterRef: (index: number, el: HTMLElement | null) => void;
  registerFooterRef: (el: HTMLElement | null) => void;
  onJumpToSection: (sectionId: string) => void;
  onOpenModal: (modal: AimedModalState) => void;
}

const CASE_SHORT_LABELS = ['立项复核', '专利 FTO', '注册核查'] as const;

const DATA_ITEM_SUBS: Record<string, string> = {
  patents: '全球主要专利局全文与同族',
  compounds: '小分子与晶型结构库',
  literature: '期刊与国际会议全文文献',
  sequences: '核酸与蛋白生物序列',
  clinical: '全球多中心临床试验登记',
  drugs: '上市药物与在研管线库',
  bioactivity: '药效与构效测定活性记录',
  targets: '基因与蛋白靶点机制库',
};

export function ChapterTrack({
  registerChapterRef,
  registerFooterRef,
  onJumpToSection,
  onOpenModal,
}: ChapterTrackProps) {
  // Guided Typewriter Auto-Demo state (Starts on 02/04 深度研究 & loops cleanly)
  const [demoAutoPlay, setDemoAutoPlay] = useState(true);
  const [demoRoundIdx, setDemoRoundIdx] = useState(1);
  const [demoPhase, setDemoPhase] = useState<'typing' | 'paused' | 'deleting'>(
    'typing',
  );
  const [demoTypedText, setDemoTypedText] = useState('');
  const [reducedMotion, setReducedMotion] = useState(false);

  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const guidedInputRef = useRef<HTMLInputElement | null>(null);
  const shouldFocusInputRef = useRef(false);

  const activeGuidedRound =
    GUIDED_DEMO_ROUNDS[demoRoundIdx] ?? GUIDED_DEMO_ROUNDS[0];
  const showGuidedCards = !demoAutoPlay || demoPhase === 'paused';
  const activeCase = CASE_STUDIES[activeCaseIdx] ?? CASE_STUDIES[0];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Typewriter Auto-Demo state machine (type -> 2.8s pause -> fast backspace -> next scenario)
  useEffect(() => {
    if (!demoAutoPlay) return;

    const currentRound =
      GUIDED_DEMO_ROUNDS[demoRoundIdx] ?? GUIDED_DEMO_ROUNDS[0];

    if (reducedMotion) {
      setDemoTypedText(currentRound.prompt);
      setDemoPhase('paused');
      return;
    }

    if (demoPhase === 'typing') {
      if (demoTypedText.length < currentRound.prompt.length) {
        const timer = window.setTimeout(() => {
          setDemoTypedText(
            currentRound.prompt.slice(0, demoTypedText.length + 1),
          );
        }, 34);
        return () => window.clearTimeout(timer);
      }
      const timer = window.setTimeout(() => {
        setDemoPhase('paused');
      }, 120);
      return () => window.clearTimeout(timer);
    }

    if (demoPhase === 'paused') {
      const timer = window.setTimeout(() => {
        setDemoPhase('deleting');
      }, 2800);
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

  useEffect(() => {
    if (!demoAutoPlay && shouldFocusInputRef.current) {
      shouldFocusInputRef.current = false;
      guidedInputRef.current?.focus();
    }
  }, [demoAutoPlay]);

  const handleResumeAutoDemo = useCallback(() => {
    setDemoRoundIdx(1);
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

  return (
    <main className="relative z-10 pointer-events-none">
      {/* =====================================================================
          01 / 首页 — Pure Open Typography + Bottom Index Strip (No Card)
         ===================================================================== */}
      <section
        id="chapter-01"
        ref={(el) => registerChapterRef(0, el)}
        aria-label="第 01 屏：首页概览"
        className="min-h-[92vh] w-full flex items-center px-5 md:px-10 py-12 md:py-16"
      >
        <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 pointer-events-auto">
            <div className="flex items-center gap-3 text-xs sm:text-sm font-medium tracking-wide text-[#51D1D1]">
              <span className="inline-block w-6 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]" aria-hidden="true" />
              <span>AIMed · 医药智能操作系统</span>
            </div>

            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight text-white leading-[1.14] [text-wrap:balance]">
              让万物自书其体
            </h1>

            <p className="mt-6 text-sm sm:text-base lg:text-[17px] text-slate-100 leading-relaxed max-w-2xl">
              面向医药团队的医药智能操作系统。将药物、化合物、生物序列、临床试验、专利和文献关联起来，支持团队查找资料、比较证据和复核判断。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onJumpToSection('luoshu-page')}
                className="px-6 py-3 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                进入 AIMed 智能体工作台
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ kind: 'demo' })}
                className="px-5 py-3 text-sm font-medium text-white hover:text-[#C9C7FF] border border-white/30 hover:border-[#8C8AEE]/65 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                预约产品演示
              </button>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-6 h-[440px]" />
        </div>
      </section>

      {/* =====================================================================
          02 / AIMed 智能体 — Deep-Sea Frosted Workbench with 4 Modes & Typewriter Demo
         ===================================================================== */}
      <section
        id="chapter-02"
        ref={(el) => registerChapterRef(1, el)}
        aria-label="第 02 屏：AIMed 智能体工作平台操作演示"
        className="min-h-screen w-full flex items-center px-5 md:px-10 py-14 md:py-16"
      >
        <div className="max-w-7xl mx-auto w-full space-y-6">
          <div className="pointer-events-auto text-center">
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white">
              AIMed{' '}
              <span className="bg-gradient-to-r from-[#51D1D1] to-[#A8A6FF] bg-clip-text text-transparent">
                智能体
              </span>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-200 max-w-3xl mx-auto leading-relaxed">
              AIMed 智能体以全量结构化的医药知识图谱为基础。您可以从任意药物、化合物、基因靶点或临床试验出发，穿透查阅关联的医药专利、学术文献、生物序列与生物活性数据，并随时回到原始出处核对。
            </p>
          </div>

          {/* Deep-Sea Translucent Frosted Glass Workbench Card (3D DNA visible behind) */}
          <div className="pointer-events-auto w-full glass-panel-strong rounded-3xl overflow-hidden">
            {/* Card Top Bar */}
            <div className="px-6 sm:px-9 py-4 bg-white/[0.04] border-b border-white/12 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-2 font-semibold text-[#51D1D1]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A8A6FF]" aria-hidden="true" />
                <span>AIMed 智能体</span>
              </span>

              <div className="flex items-center gap-4 text-xs text-slate-200">
                {!demoAutoPlay && (
                  <button
                    type="button"
                    onClick={handleResumeAutoDemo}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/15 text-[#A7F3D0] hover:text-white hover:border-[#51D1D1]/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>恢复自动演示</span>
                  </button>
                )}
                <span>
                  {demoAutoPlay ? '自动演示中 · 预设问题' : '引导式体验 · 示例数据'}
                </span>
              </div>
            </div>

            {/* Split Bento Console: Left Deep-Sea Navigation Rail + Right Typewriter Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Research Mode Sidebar */}
              <aside
                aria-label="智能体研究模式切换"
                className="lg:col-span-4 xl:col-span-3 bg-[#061426]/65 p-5 sm:p-7 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-white/10"
              >
                <div className="space-y-4">
                  <div className="px-2 flex items-center justify-between text-xs font-medium text-[#A8A6FF]">
                    <span>选择一个研究模式</span>
                    <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                      0{demoRoundIdx + 1}/0{GUIDED_DEMO_ROUNDS.length}
                    </span>
                  </div>

                  <div
                    role="tablist"
                    aria-label="智能体能力模式"
                    className="space-y-2"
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
                          className={`w-full text-left px-3.5 py-3 rounded-xl text-sm font-medium transition-all flex items-center justify-between gap-2 cursor-pointer whitespace-nowrap shrink-0 border ${
                            isSelected
                              ? 'bg-[#0B2039]/90 text-white border-[#51D1D1]/60 shadow-[0_8px_24px_-12px_rgba(81,209,209,0.48)]'
                              : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <span
                              className={`text-[11px] font-mono tabular-nums ${
                                isSelected ? 'text-[#51D1D1]' : 'text-slate-400'
                              }`}
                            >
                              0{idx + 1}
                            </span>
                            <span className="truncate">
                              {round.sidebarLabel}
                            </span>
                          </span>
                          {isSelected && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#51D1D1] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="pt-4 border-t border-white/10 text-xs text-slate-300 leading-relaxed">
                  {demoAutoPlay
                    ? '正在自动循环演示核心检索场景；点击左侧模式或右侧输入框即可接管体验。'
                    : '已切换为手动交互模式；可编辑提问内容或直接进入工作台核对完整出处。'}
                </p>
              </aside>

              {/* Right Dynamic Demonstration Workspace */}
              <div className="lg:col-span-8 xl:col-span-9 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 bg-[#071629]/40">
                {/* Simulated Input Box with Typewriter Loop + Circular Mint Arrow Send Button */}
                <form
                  onSubmit={handleDialogueSubmit}
                  className="bg-[#05101E]/90 border border-[#51D1D1]/25 focus-within:border-[#51D1D1]/70 rounded-2xl px-5 py-3.5 flex items-center justify-between gap-4 shadow-[inset_0_2px_16px_rgba(2,6,14,0.72)] transition-colors"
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
                        className="min-h-[28px] flex items-center text-sm sm:text-base font-medium text-white leading-relaxed cursor-text"
                      >
                        <span>
                          {demoTypedText}
                          <span
                            aria-hidden="true"
                            className="inline-block w-[2px] h-[1.15em] bg-[#51D1D1] align-middle ml-0.5 animate-pulse"
                          />
                        </span>
                      </div>
                    ) : (
                      <input
                        ref={guidedInputRef}
                        id="luoshu-query-input"
                        type="text"
                        value={demoTypedText}
                        onChange={(e) => setDemoTypedText(e.target.value)}
                        placeholder="输入您的医药研究问题，例如：对比同靶点创新药中美欧上市批准条件或专利到期时间..."
                        className="w-full text-sm sm:text-base font-medium text-white placeholder:text-slate-400 bg-transparent focus:outline-none leading-relaxed"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    aria-label="查看完整示例结果"
                    className="w-10 h-10 rounded-full bg-gradient-to-r from-[#A7F3D0] to-[#33D2CF] hover:from-[#BDF7DD] hover:to-[#51D1D1] text-[#06182C] flex items-center justify-center shrink-0 transition-colors shadow-[0_6px_18px_-4px_rgba(51,210,207,0.45)] cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Two-Column Dark Frosted Glass Evidence & Patent/Verification Cards */}
                <div
                  className={`grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch min-h-[224px] transition-all duration-300 ease-out ${
                    showGuidedCards
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-1.5 pointer-events-none'
                  }`}
                >
                  {/* Left Evidence Card */}
                  <div className="bg-[#091D34]/75 border border-white/12 hover:border-[#51D1D1]/50 rounded-2xl overflow-hidden flex flex-col transition-colors">
                    <div
                      aria-hidden="true"
                      className="h-[2px] bg-gradient-to-r from-[#33D2CF] to-[#625FE1]"
                    />
                    <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#A7F3D0]">
                            {activeGuidedRound.leftCard.title}
                          </span>
                          <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                            {activeGuidedRound.leftCard.meta}
                          </span>
                        </div>
                        <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                          {activeGuidedRound.leftCard.summary}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-1.5">
                        {activeGuidedRound.leftCard.items.map((item) => (
                          <div
                            key={item.code}
                            className="flex items-center justify-between gap-3 text-xs"
                          >
                            <span className="font-mono font-semibold text-white tabular-nums truncate">
                              {item.code}
                            </span>
                            <span className="text-slate-300 truncate">
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Verification Card */}
                  <div className="bg-[#091D34]/75 border border-white/12 hover:border-[#8C8AEE]/50 rounded-2xl overflow-hidden flex flex-col transition-colors">
                    <div
                      aria-hidden="true"
                      className="h-[2px] bg-gradient-to-r from-[#625FE1] to-[#A8A6FF]"
                    />
                    <div className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#C9C7FF]">
                            {activeGuidedRound.rightCard.title}
                          </span>
                          <span className="text-[11px] font-mono text-slate-300">
                            {activeGuidedRound.rightCard.meta}
                          </span>
                        </div>
                        <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                          {activeGuidedRound.rightCard.summary}
                        </p>
                      </div>

                      <ul className="pt-3 border-t border-white/10 space-y-1.5 text-xs text-slate-200 leading-relaxed">
                        {activeGuidedRound.rightCard.items.map((line) => (
                          <li key={line} className="flex items-start gap-2">
                            <span
                              className="text-[#51D1D1] font-bold"
                              aria-hidden="true"
                            >
                              ·
                            </span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Bottom Card Action Buttons */}
                <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenModal({
                        kind: 'luoshu',
                        presetId: activeGuidedRound.presetId,
                        customQuery:
                          demoTypedText.trim() || activeGuidedRound.prompt,
                      })
                    }
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#A7F3D0] to-[#33D2CF] hover:from-[#BDF7DD] hover:to-[#51D1D1] text-[#06182C] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>立即开始体验</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenModal({
                        kind: 'demo',
                        topic: activeGuidedRound.sidebarLabel,
                      })
                    }
                    className="text-xs sm:text-sm font-medium text-slate-200 hover:text-[#A7F3D0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    预约实机演示 →
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* =====================================================================
          03 / 解决方案 — Asymmetric Diagonal Plates + Full-Bleed Action Footer
         ===================================================================== */}
      <section
        id="chapter-03"
        ref={(el) => registerChapterRef(2, el)}
        aria-label="第 03 屏：解决方案"
        className="min-h-screen w-full flex items-center px-5 md:px-10 py-16 md:py-20"
      >
        <div className="max-w-7xl mx-auto w-full space-y-8">
          <div className="pointer-events-auto">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
              <span className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]" aria-hidden="true" />
              <span>解决方案</span>
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              支持医药研究的业务工具
            </h2>
          </div>

          {/* Distinct Form: Asymmetric Diagonal-Corner Frosted Plates with Geometric Corner Accent & Full-Width Action Bar */}
          <div className="pointer-events-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SOLUTIONS_LIST.map((sol, idx) => (
              <article
                key={sol.id}
                className="group relative overflow-hidden glass-panel rounded-none rounded-tr-[28px] rounded-bl-[28px] flex flex-col justify-between hover:border-[#8C8AEE]/60 hover:-translate-y-1 transition-all duration-200"
              >
                {/* Stepped Geometric Architectural Corner Motif */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 96 96"
                  className="pointer-events-none absolute top-0 right-0 w-20 h-20 text-[#8C8AEE]/[0.11] group-hover:text-[#A8A6FF]/[0.22] transition-colors"
                >
                  <path d="M28 0H96V68L68 68L68 28L28 28Z" fill="currentColor" />
                </svg>

                <div className="relative z-10 p-6 sm:p-7 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-mono font-bold text-[#51D1D1] tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="text-[11px] font-medium text-white">
                      {sol.applicableTeams.split('、')[0]}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                    {sol.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-white leading-relaxed">
                    {sol.description}
                  </p>

                  <div className="pt-2 text-xs text-white truncate">
                    交付 · {sol.deliverables[0]}
                  </div>
                </div>

                {/* Full-Bleed Interactive Footer Band */}
                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({ kind: 'solutions', itemId: sol.id })
                  }
                  className="relative z-10 w-full px-6 sm:px-7 py-3.5 bg-white/[0.05] group-hover:bg-gradient-to-r group-hover:from-[#51D1D1] group-hover:to-[#8C8AEE] text-[#A8A6FF] group-hover:text-[#06182C] border-t border-white/12 flex items-center justify-between text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>{sol.ctaLabel}</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          04 / 应用示例 — Expanded Floating Glass Dossier Split
         ===================================================================== */}
      <section
        id="chapter-04"
        ref={(el) => registerChapterRef(3, el)}
        aria-label="第 04 屏：应用示例"
        className="min-h-screen w-full flex items-center px-5 md:px-10 py-16 md:py-20"
      >
        <div className="max-w-7xl mx-auto w-full space-y-6">
          <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                <span className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]" aria-hidden="true" />
                <span>应用示例</span>
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                真实医药场景中的证据复核路径
              </h2>
            </div>

            <div
              className="glass-panel-subtle p-1.5 rounded-xl inline-flex items-center gap-1 self-start sm:self-auto"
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
                    onClick={() => setActiveCaseIdx(idx)}
                    className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'bg-gradient-to-r from-[#51D1D1] to-[#9B99F6] text-[#06182C] font-semibold'
                        : 'text-slate-100 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="font-mono tabular-nums mr-1.5">
                      0{idx + 1}
                    </span>
                    <span>{CASE_SHORT_LABELS[idx] ?? '示例'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pointer-events-auto glass-panel-strong rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[340px] lg:min-h-[440px] bg-[#061222]">
              {failedImages[activeCase.id] ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0F2744] to-[#08172B]">
                  <FileSpreadsheet className="w-10 h-10 text-[#51D1D1] mb-3" />
                  <div className="text-sm font-semibold text-white">
                    {activeCase.eyebrow}
                  </div>
                  <p className="mt-1 text-xs text-slate-200 max-w-xs">
                    {activeCase.imageAlt}
                  </p>
                </div>
              ) : (
                <img
                  key={activeCase.id}
                  src={activeCase.imageUrl}
                  alt={activeCase.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({
                      ...prev,
                      [activeCase.id]: true,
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
                {activeCase.eyebrow}
              </div>
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-7">
              <div className="space-y-4">
                <h3 className="text-xl sm:text-2xl lg:text-[26px] font-bold text-white leading-snug [text-wrap:balance]">
                  {activeCase.title}
                </h3>
                <p className="text-sm text-slate-100/95 leading-relaxed">
                  {activeCase.summary}
                </p>

                <div className="pt-5 border-t border-white/15 space-y-3">
                  <div className="text-xs font-semibold text-[#51D1D1]">
                    复核结论要点
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-100 leading-relaxed">
                    {activeCase.keyFindings.map((finding) => (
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
                  onClick={() =>
                    onOpenModal({ kind: 'case', itemId: activeCase.id })
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{activeCase.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-300">
                  含完整溯源步骤与原始登记编号清单
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          05 / 医药与可信机制 · AIMed 数据 — Unified Multi-Pane Scientific Ledger
         ===================================================================== */}
      <section
        id="chapter-05"
        ref={(el) => registerChapterRef(4, el)}
        aria-label="第 05 屏：医药与可信机制及 AIMed 数据"
        className="min-h-screen w-full flex items-center px-5 md:px-10 py-16 md:py-20"
      >
        <div className="max-w-7xl mx-auto w-full space-y-4">
          {/* Distinct Form: Single Unified Architectural Matrix Ledger Divided by 1px Hairlines */}
          <div className="pointer-events-auto glass-panel-strong rounded-2xl overflow-hidden divide-y divide-white/15">
            {/* Upper Band: Narrative Intro */}
            <div className="p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-4 max-w-3xl">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                  <span className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]" aria-hidden="true" />
                  <span>医药与可信机制 · AIMed 数据底座</span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                  从一个产品查到相关研究记录
                </h2>

                <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                  覆盖 8 大结构化医药核心数据库与亿级跨库关联，每项指标均可核对统计口径与原始出处。
                </p>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'data' })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>查看数据覆盖与统计口径</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Lower Band: 4x2 Hairline-Separated Matrix Ledger Matching AIMed Data Base */}
            <div className="grid grid-cols-2 lg:grid-cols-4 bg-white/[0.02]">
              {DATA_METRICS.map((metric, idx) => (
                <button
                  key={metric.id}
                  type="button"
                  onClick={() => onOpenModal({ kind: 'data' })}
                  className={`text-left p-6 sm:p-8 hover:bg-[#8C8AEE]/[0.08] transition-colors cursor-pointer flex flex-col justify-between gap-2 border-white/12 ${
                    idx < 4 ? 'border-b' : ''
                  } ${idx < 6 ? 'lg:border-b-0' : ''} ${
                    idx < 4 ? 'lg:border-b' : ''
                  } ${idx % 2 === 0 ? 'border-r' : ''} ${
                    idx % 4 !== 3 ? 'lg:border-r' : 'lg:border-r-0'
                  }`}
                >
                  <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#51D1D1] tabular-nums leading-tight">
                    {metric.value}
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-white">
                    {metric.label}
                  </div>
                  <p className="text-xs text-slate-300/90 leading-relaxed">
                    {DATA_ITEM_SUBS[metric.id]}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <p className="pointer-events-auto text-xs text-slate-200/85 leading-relaxed">
            来源为 AIMed 2026 年 11 月产品介绍，统计范围为医药领域结构化对象及关系，数字采用公司统计口径。
          </p>
        </div>
      </section>

      {/* =====================================================================
          06 / 洞察与资源 — Top-Ruled Editorial Broadsheet Columns (Open Fade Glass)
         ===================================================================== */}
      <section
        id="chapter-06"
        ref={(el) => registerChapterRef(5, el)}
        aria-label="第 06 屏：洞察与资源"
        className="min-h-screen w-full flex items-center px-5 md:px-10 py-16 md:py-20"
      >
        <div className="max-w-7xl mx-auto w-full space-y-8">
          <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                <span className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]" aria-hidden="true" />
                <span>洞察与资源</span>
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                AIMed 医药洞见
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenModal({ kind: 'insights' })}
              className="self-start sm:self-auto glass-panel-subtle hover:border-[#8C8AEE]/55 px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:text-[#C9C7FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              查看全部洞见与资料
            </button>
          </div>

          {/* Distinct Form: Top-Ruled Editorial Broadsheet Glass Columns with Staggered Rhythm */}
          <div className="pointer-events-auto grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
            {INSIGHTS_LIST.map((article, idx) => (
              <article
                key={article.id}
                className="group relative overflow-hidden border-x border-b border-white/10 rounded-b-2xl bg-gradient-to-b from-[#0C213E]/88 via-[#091A33]/78 to-[#061324]/60 backdrop-blur-xl p-7 sm:p-8 flex flex-col justify-between gap-6 hover:-translate-y-1 transition-all duration-200"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#2EC5C6] via-[#625FE1] to-[#B4B2FF] opacity-85 group-hover:opacity-100 transition-opacity"
                />
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#51D1D1]">
                        {article.category}
                      </span>
                      <span aria-hidden="true" className="text-slate-500">
                        ·
                      </span>
                      <span>{article.readTime}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      篇目 0{idx + 1}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-white leading-snug [text-wrap:balance] group-hover:text-[#C9C7FF] transition-colors">
                    {article.title}
                  </h3>

                  <p className="text-sm text-slate-100/90 leading-relaxed">
                    {article.summary}
                  </p>

                  {/* Editorial Key Takeaway Line */}
                  <p className="pt-3 border-t border-white/10 text-xs text-white leading-relaxed">
                    核心结论：{article.conclusion}
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenModal({ kind: 'insights', itemId: article.id })
                    }
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#51D1D1] hover:text-[#A8A6FF] transition-colors cursor-pointer"
                  >
                    <span>{article.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          07 / 关于我们与底部 — Enlarged 3D DNA + Bottom-Anchored Glass Ribbon + Full-Bleed Footer
         ===================================================================== */}
      <section
        id="chapter-07"
        ref={(el) => registerChapterRef(6, el)}
        aria-label="第 07 屏：关于我们与底部"
        className="w-full"
      >
        <div className="min-h-[44vh] w-full flex items-end justify-center pb-10 px-5 md:px-10">
          <div className="pointer-events-auto max-w-7xl w-full glass-panel-strong rounded-xl px-6 py-6 sm:px-10 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#51D1D1]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A8A6FF]" aria-hidden="true" />
                <span>AIMed 慧医道 · 杭州慧医道科技有限公司</span>
              </p>
              <h2 className="mt-1.5 text-lg sm:text-2xl font-bold text-white">
                将结构化医药证据接入您的团队工作流
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onJumpToSection('about-page')}
                className="px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:text-[#C9C7FF] bg-white/10 hover:bg-white/15 border border-white/20 hover:border-[#8C8AEE]/50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                了解慧医道团队
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ kind: 'demo' })}
                className="px-5 py-2.5 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                预约团队演示
              </button>
            </div>
          </div>
        </div>

        {/* Full-Bleed Frosted-Glass 5-Column Footer */}
        <footer
          id="chapter-07-footer"
          ref={registerFooterRef}
          className="pointer-events-auto relative z-20 w-full glass-panel-footer text-slate-100 px-5 md:px-10 pt-14 pb-10"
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
                              onJumpToSection(lnk.sectionId);
                            } else if (lnk.modalKind) {
                              onOpenModal({
                                kind: lnk.modalKind,
                                itemId: lnk.itemId,
                              } as AimedModalState);
                            }
                          }}
                          className="hover:text-[#A8A6FF] transition-colors text-left cursor-pointer"
                        >
                          {lnk.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {/* Column 5: 客户中心 */}
              <div>
                <h3 className="text-sm font-semibold text-white">客户中心</h3>
                <ul className="mt-4 space-y-2.5 text-xs text-slate-200">
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenModal({ kind: 'support', tab: 'support' })
                      }
                      className="hover:text-[#A8A6FF] transition-colors cursor-pointer"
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
                      className="hover:text-[#A8A6FF] transition-colors cursor-pointer"
                    >
                      产品培训
                    </button>
                  </li>
                  <li>
                    <a
                      href="mailto:trans.med@aimed.cn"
                      className="hover:text-[#A8A6FF] transition-colors"
                    >
                      trans.med@aimed.cn
                    </a>
                  </li>
                  <li>
                    <a
                      href="tel:+86051785125006"
                      className="hover:text-[#A8A6FF] transition-colors font-mono"
                    >
                      +86 0517-8512 5006
                    </a>
                  </li>
                </ul>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => onOpenModal({ kind: 'demo' })}
                    className="px-4 py-2 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    联系 AIMed
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Legal & Company Row */}
            <div className="mt-12 pt-6 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-300">
              <div>杭州慧医道科技有限公司 · 浙江省杭州市滨江区物联网街 369 号大华江虹 A 幢 9 楼</div>

              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'legal', doc: 'legal' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  法律声明
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'legal', doc: 'privacy' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  隐私政策
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({ kind: 'legal', doc: 'accessibility' })
                  }
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  无障碍访问
                </button>
              </div>
            </div>
          </div>
        </footer>
      </section>
    </main>
  );
}
