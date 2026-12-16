import { ArrowRight, ChevronRight, FileSearch, Plus } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  type RoleFilterId,
  SOLUTIONS_RD_CONFIG,
  type ScenarioHorizontalCard,
} from '../data/solutionsSubpages';
import { AimedFooter } from './AimedFooter';
import type { AimedModalState } from './AimedModals';
import {
  ScreenProgressHud,
  type ScreenNavItem,
  useScreenScrollSpy,
} from './ScreenProgressHud';

interface SolutionsRdPageProps {
  onOpenModal: (modal: AimedModalState) => void;
  onNavigateSection: (sectionId: string) => void;
}

function ScenarioMicroVisual({ card }: { card: ScenarioHorizontalCard }) {
  if (card.visualKind === 'lab-photo') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0B192C] to-[#142D4C] flex flex-col justify-between p-4">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#33D2CF]">
          <span>Target · Disease</span>
          <span>已关联</span>
        </div>
        <div className="my-auto flex flex-col items-center justify-center text-center py-4">
          <FileSearch className="w-7 h-7 text-[#33D2CF] mb-2" />
          <span className="text-xs font-medium text-white">靶点与疾病关联验证</span>
        </div>
        <div className="pt-2 border-t border-white/10 text-[11px] text-slate-300 flex justify-between">
          <span>PubMed / 通路文献</span>
          <span className="text-[#A8A9FA]">可追溯</span>
        </div>
      </div>
    );
  }

  if (card.visualKind === 'compound-slice') {
    return (
      <div className="w-full h-full bg-[#0B192C] text-white p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/12">
          <span className="font-mono text-[11px] font-semibold text-[#33D2CF]">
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
              <span className="text-[11px] text-slate-200">{row.label}</span>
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
      { code: 'COMP-B', stage: 'Phase II', pct: '62%', accent: 'bg-[#5B57D9]' },
      { code: 'CAND-C', stage: 'Phase I', pct: '38%', accent: 'bg-[#A8A9FA]' },
    ];
    return (
      <div className="w-full h-full bg-[#09172A] text-white p-4 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/12">
          <span className="text-[11px] font-semibold text-white">同靶点管线阶段</span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            14 项对照
          </span>
        </div>
        <div className="space-y-2.5">
          {lanes.map((lane) => (
            <div key={lane.code} className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="font-semibold text-white">{lane.code}</span>
                <span className="text-slate-400">{lane.stage}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div style={{ width: lane.pct }} className={`h-full rounded-full ${lane.accent}`} />
              </div>
            </div>
          ))}
        </div>
        <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
          <span>终点窗口</span>
          <span className="font-mono font-semibold text-[#33D2CF]">24w / 36w</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0B192C] text-white p-4 flex flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/12">
        <span className="text-[11px] font-semibold text-[#33D2CF]">AI 证据溯源</span>
        <span className="font-mono text-[11px] text-slate-300 tabular-nums">句级锚定</span>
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
          <span className="px-1.5 py-0.5 rounded bg-[#A8A9FA]/15 border border-[#A8A9FA]/40 text-[#A8A9FA]">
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

export function SolutionsRdPage({
  onOpenModal,
  onNavigateSection,
}: SolutionsRdPageProps) {
  const config = SOLUTIONS_RD_CONFIG;
  const [activeRoleFilter, setActiveRoleFilter] = useState<RoleFilterId>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const footerRef = useRef<HTMLDivElement | null>(null);

  const screens = useMemo<ScreenNavItem[]>(
    () => [
      { id: 'solutions-screen-hero', code: '01', label: config.banner.eyebrow },
      { id: config.featured.sectionId, code: '02', label: config.featured.eyebrow },
      { id: config.scenarios.sectionId, code: '03', label: config.scenarios.eyebrow },
      { id: config.faq.sectionId, code: '04', label: config.faq.eyebrow },
    ],
    [config],
  );

  const { activeIndex, footerVisibility, jumpToScreen } = useScreenScrollSpy(
    screens,
    footerRef,
  );

  const filteredCards = useMemo(() => {
    if (activeRoleFilter === 'all') return config.scenarios.cards;
    return config.scenarios.cards.filter((c) => c.roles.includes(activeRoleFilter));
  }, [activeRoleFilter, config.scenarios.cards]);

  return (
    <div className="relative min-h-screen bg-[#0B192C] text-slate-100 overflow-x-clip">
      <ScreenProgressHud
        screens={screens}
        activeIndex={activeIndex}
        footerVisibility={footerVisibility}
        onJumpToScreen={jumpToScreen}
      />

      {/* Hero Banner */}
      <section
        id="solutions-screen-hero"
        className="relative px-5 md:px-10 pt-28 pb-16 bg-[radial-gradient(ellipse_90%_80%_at_80%_20%,rgba(51,210,207,0.14)_0%,rgba(91,87,217,0.10)_42%,rgba(11,25,44,1)_85%)] border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            {config.banner.breadcrumbs.map((bc, idx) => (
              <span key={bc.label} className="inline-flex items-center gap-2">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5" />}
                {bc.sectionId ? (
                  <button
                    type="button"
                    onClick={() => onNavigateSection(bc.sectionId!)}
                    className="hover:text-[#33D2CF] cursor-pointer"
                  >
                    {bc.label}
                  </button>
                ) : (
                  <span className="text-slate-200">{bc.label}</span>
                )}
              </span>
            ))}
          </div>

          <div className="text-xs sm:text-sm font-semibold text-[#33D2CF]">
            {config.banner.eyebrow}
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">
            {config.banner.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {config.banner.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenModal(config.banner.primaryCta.modal)}
              className="aimed-press inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#33D2CF] to-[#0B9E9B] text-[#06182C] text-sm font-semibold cursor-pointer"
            >
              <span>{config.banner.primaryCta.label}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModal(config.banner.secondaryCta.modal)}
              className="aimed-press px-5 py-2.5 rounded-lg border border-white/20 bg-white/5 hover:border-[#33D2CF]/50 text-sm font-medium text-white cursor-pointer"
            >
              {config.banner.secondaryCta.label}
            </button>
          </div>

          <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {config.banner.metrics.map((m) => (
              <div key={m.label} className="glass-panel rounded-xl p-5">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#33D2CF] tabular-nums">
                  {m.value}
                </div>
                <div className="mt-1 text-sm font-semibold text-white">{m.label}</div>
                <div className="mt-0.5 text-xs text-slate-400">{m.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Evidence Center */}
      <section id={config.featured.sectionId} className="max-w-7xl mx-auto px-5 md:px-10 py-16">
        <div className="glass-panel-strong rounded-2xl p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="text-xs font-semibold text-[#33D2CF]">
                {config.featured.eyebrow}
              </div>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
                {config.featured.title}
              </h2>
              <p className="mt-2 text-sm text-slate-300 max-w-2xl">
                {config.featured.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenModal(config.featured.ctaModal)}
              className="aimed-press inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#33D2CF] text-[#06182C] text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <span>{config.featured.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-white/10">
            {config.featured.rows.map((row) => (
              <div key={row.label} className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs sm:text-sm">
                <div className="sm:col-span-3 font-semibold text-[#33D2CF]">
                  {row.label}
                </div>
                <div className="sm:col-span-9 text-slate-100">{row.value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Filter & Scenarios */}
      <section id={config.scenarios.sectionId} className="max-w-7xl mx-auto px-5 md:px-10 py-12 space-y-8">
        <div>
          <div className="text-xs font-semibold text-[#A8A9FA]">
            {config.scenarios.eyebrow}
          </div>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
            {config.scenarios.title}
          </h2>
          <p className="mt-2 text-sm text-slate-300 max-w-2xl">
            {config.scenarios.description}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {config.scenarios.roleFilters.map((rf) => {
            const active = rf.id === activeRoleFilter;
            return (
              <button
                key={rf.id}
                type="button"
                onClick={() => setActiveRoleFilter(rf.id)}
                className={`aimed-press px-3.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  active
                    ? 'border-[#33D2CF]/60 bg-[#33D2CF]/15 text-[#33D2CF]'
                    : 'border-white/15 bg-white/[0.03] text-slate-300 hover:text-white'
                }`}
              >
                {rf.index ? `${rf.index} · ${rf.label}` : rf.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredCards.map((card) => (
            <div
              key={card.id}
              className="glass-panel rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12"
            >
              <div className="sm:col-span-5 border-b sm:border-b-0 sm:border-r border-white/10">
                <ScenarioMicroVisual card={card} />
              </div>
              <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-[#33D2CF]">{card.tag}</div>
                  <h3 className="mt-1 text-lg font-bold text-white">{card.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {card.description}
                  </p>
                  <ul className="mt-3 space-y-1 text-xs text-slate-200">
                    {card.points.map((pt) => (
                      <li key={pt}>· {pt}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenModal(card.ctaModal)}
                  className="aimed-press self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#33D2CF] hover:text-white cursor-pointer"
                >
                  <span>{card.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id={config.faq.sectionId} className="max-w-7xl mx-auto px-5 md:px-10 py-14 space-y-6">
        <div>
          <div className="text-xs font-semibold text-[#33D2CF]">
            {config.faq.eyebrow}
          </div>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
            {config.faq.title}
          </h2>
        </div>

        <div className="space-y-3">
          {config.faq.items.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="glass-panel rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-white">{item.q}</span>
                  <Plus
                    className={`w-4 h-4 text-[#33D2CF] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-45' : 'rotate-0'
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="aimed-accordion-content px-5 pb-4 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/10 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div ref={footerRef}>
        <AimedFooter
          onNavigateSection={onNavigateSection}
          onOpenModal={onOpenModal}
          showConversionRibbon={true}
          transparentBackdrop={false}
        />
      </div>
    </div>
  );
}
