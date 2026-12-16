import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  FileCheck2,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  ABOUT_HERO,
  ABOUT_MILESTONES,
  ABOUT_PRODUCT_SYSTEM,
  ABOUT_PROFILE,
  ABOUT_SECURITY,
} from '../data/aboutPageData';
import { AimedFooter } from './AimedFooter';
import type { AimedModalState } from './AimedModals';
import {
  ScreenProgressHud,
  type ScreenNavItem,
  useScreenScrollSpy,
} from './ScreenProgressHud';

interface AboutPageProps {
  onOpenModal: (modal: AimedModalState) => void;
  onNavigateSection: (sectionId: string) => void;
}

const ABOUT_SCREENS: readonly ScreenNavItem[] = [
  { id: 'about-screen-hero', code: '01', label: '品牌与价值观' },
  { id: 'about-screen-about', code: '02', label: '关于我们' },
  { id: 'about-screen-products', code: '03', label: '产品体系' },
  { id: 'about-screen-milestones', code: '04', label: '发展历程' },
  { id: 'about-screen-security', code: '05', label: '合规与信任' },
];

const SECURITY_ICONS = [
  ShieldCheck,
  FileCheck2,
  KeyRound,
  Lock,
  Shield,
  ClipboardCheck,
] as const;

export function AboutPage({ onOpenModal, onNavigateSection }: AboutPageProps) {
  const [activeYear, setActiveYear] = useState(ABOUT_MILESTONES.timeline[0].year);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const footerRef = useRef<HTMLDivElement | null>(null);

  const { activeIndex, footerVisibility, jumpToScreen } = useScreenScrollSpy(
    ABOUT_SCREENS,
    footerRef,
  );

  const activeYearIdx = Math.max(
    0,
    ABOUT_MILESTONES.timeline.findIndex((t) => t.year === activeYear),
  );

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard?.writeText(ABOUT_SECURITY.ctaBand.email);
    } catch {
      // ignore clipboard errors
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="relative min-h-screen bg-[#0B192C] text-slate-100 overflow-x-clip">
      <ScreenProgressHud
        screens={ABOUT_SCREENS}
        activeIndex={activeIndex}
        footerVisibility={footerVisibility}
        onJumpToScreen={jumpToScreen}
      />

      {/* Screen 1: Brand & Hero Facts */}
      <section
        id="about-screen-hero"
        className="relative min-h-[88vh] flex flex-col justify-between bg-[radial-gradient(ellipse_90%_80%_at_75%_30%,rgba(51,210,207,0.14)_0%,rgba(91,87,217,0.12)_40%,rgba(11,25,44,1)_82%)] px-5 md:px-10 pt-28 pb-12 border-b border-white/10"
      >
        <div className="my-auto max-w-7xl mx-auto w-full space-y-6">
          <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#33D2CF]">
            <span className="h-px w-6 bg-gradient-to-r from-[#33D2CF] to-[#A8A9FA]" />
            <span>{ABOUT_HERO.eyebrow}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white max-w-4xl leading-tight">
            {ABOUT_HERO.headline}
          </h1>
          <p className="text-sm sm:text-base font-mono text-slate-300 max-w-2xl">
            {ABOUT_HERO.englishSlogan}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenModal({ kind: 'demo' })}
              className="aimed-press inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#33D2CF] to-[#0B9E9B] text-[#06182C] text-sm font-semibold cursor-pointer"
            >
              <span>申请试用与团队演示</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('ontology-page')}
              className="aimed-press px-5 py-2.5 rounded-lg border border-white/20 bg-white/5 hover:border-[#33D2CF]/50 text-sm font-medium text-white cursor-pointer"
            >
              探索三维本体星图
            </button>
          </div>

          <div className="pt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {ABOUT_HERO.heroFacts.map((fact) => (
              <button
                key={fact.id}
                type="button"
                onClick={() => jumpToScreen(fact.targetScreenId)}
                className="aimed-press glass-panel rounded-xl p-5 text-left hover:border-[#33D2CF]/50 cursor-pointer"
              >
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#33D2CF] tabular-nums">
                  {fact.value}
                </div>
                <div className="mt-1.5 text-xs sm:text-sm text-slate-200">
                  {fact.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto w-full pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
          <span>{ABOUT_HERO.companyName}</span>
          <div className="flex flex-wrap items-center gap-5">
            <span className="text-slate-400">{ABOUT_HERO.coreValuesTitle}：</span>
            {ABOUT_HERO.coreValues.map((val) => (
              <span key={val.index} className="inline-flex items-center gap-1.5 font-medium text-white">
                <span className="font-mono text-[#33D2CF]">{val.index}</span>
                <span>{val.title}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 2: About Profile & Qualifications */}
      <section id="about-screen-about" className="max-w-7xl mx-auto px-5 md:px-10 py-20 space-y-10">
        <div>
          <div className="text-xs font-semibold text-[#33D2CF]">杭州慧医道科技有限公司</div>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
            {ABOUT_PROFILE.sectionTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {ABOUT_PROFILE.blocks.map((block, idx) => (
            <div key={block.id} className="glass-panel rounded-2xl p-6 sm:p-7 space-y-3">
              <div className="font-mono text-xs font-semibold text-[#33D2CF]">
                0{idx + 1}
              </div>
              <h3 className="text-lg font-bold text-white">{block.title}</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {block.content}
              </p>
            </div>
          ))}
        </div>

        <div className="glass-panel-subtle rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h3 className="text-lg font-bold text-white">
              {ABOUT_PROFILE.qualificationsTitle}
            </h3>
            <span className="text-xs text-slate-300">
              {ABOUT_PROFILE.qualificationsSummary}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ABOUT_PROFILE.qualifications.map((item) => (
              <div
                key={item}
                className="rounded-xl border border-white/10 bg-[#081322]/85 px-4 py-3 text-xs sm:text-sm text-slate-100"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 3: Agent RaaS Product System */}
      <section id="about-screen-products" className="max-w-7xl mx-auto px-5 md:px-10 py-16 space-y-8">
        <div>
          <div className="text-xs font-semibold text-[#A8A9FA]">Agent RaaS</div>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
            {ABOUT_PRODUCT_SYSTEM.title}
          </h2>
          <p className="mt-2 text-sm text-slate-300 max-w-3xl">
            {ABOUT_PRODUCT_SYSTEM.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {ABOUT_PRODUCT_SYSTEM.pipelineStages.map((stage, i) => (
            <div
              key={stage}
              className="rounded-xl border border-white/12 bg-[#081322]/90 px-4 py-3 flex items-center gap-2"
            >
              <span className="font-mono text-xs text-[#33D2CF]">0{i + 1}</span>
              <span className="text-sm font-semibold text-white">{stage}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-white">
                  {ABOUT_PRODUCT_SYSTEM.pharmaMark.name}
                </h3>
                <div className="text-xs text-[#33D2CF] mt-0.5">
                  {ABOUT_PRODUCT_SYSTEM.pharmaMark.tagline}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {ABOUT_PRODUCT_SYSTEM.pharmaMark.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded-md bg-[#33D2CF]/15 border border-[#33D2CF]/35 px-2.5 py-1 text-[11px] font-medium text-[#33D2CF]"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
            <div className="space-y-3 border-t border-white/10 pt-4">
              {ABOUT_PRODUCT_SYSTEM.pharmaMark.agents.map((ag) => (
                <div key={ag.name} className="rounded-xl bg-white/[0.04] border border-white/10 p-4">
                  <div className="text-sm font-semibold text-white">{ag.name}</div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{ag.summary}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4">
            <div>
              <h3 className="text-xl font-bold text-white">
                {ABOUT_PRODUCT_SYSTEM.commercialX.name}
              </h3>
              <div className="text-xs text-[#A8A9FA] mt-0.5">
                {ABOUT_PRODUCT_SYSTEM.commercialX.tagline}
              </div>
            </div>
            <div className="space-y-3 border-t border-white/10 pt-4">
              {ABOUT_PRODUCT_SYSTEM.commercialX.modules.map((mod) => (
                <div key={mod.name} className="rounded-xl bg-white/[0.04] border border-white/10 p-4">
                  <div className="text-sm font-semibold text-white">{mod.name}</div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{mod.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Screen 4: Milestones */}
      <section id="about-screen-milestones" className="max-w-7xl mx-auto px-5 md:px-10 py-16 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            {ABOUT_MILESTONES.title}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setActiveYear(
                  ABOUT_MILESTONES.timeline[Math.max(0, activeYearIdx - 1)].year,
                )
              }
              aria-label="上一年"
              className="p-2 rounded-lg border border-white/15 bg-white/5 hover:border-[#33D2CF]/50 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveYear(
                  ABOUT_MILESTONES.timeline[
                    Math.min(ABOUT_MILESTONES.timeline.length - 1, activeYearIdx + 1)
                  ].year,
                )
              }
              aria-label="下一年"
              className="p-2 rounded-lg border border-white/15 bg-white/5 hover:border-[#33D2CF]/50 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ABOUT_MILESTONES.timeline.map((item, idx) => {
            const active = item.year === activeYear;
            return (
              <button
                key={item.year}
                type="button"
                onClick={() => setActiveYear(item.year)}
                className={`aimed-press rounded-2xl border p-5 text-left cursor-pointer ${
                  active
                    ? 'border-[#33D2CF]/60 bg-[#0B9E9B]/15'
                    : 'border-white/10 bg-[#081322]/90 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-lg font-bold text-[#33D2CF]">
                    {item.year}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    0{idx + 1}
                  </span>
                </div>
                <p className="mt-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {item.summary}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Screen 5: Security & Compliance */}
      <section id="about-screen-security" className="max-w-7xl mx-auto px-5 md:px-10 py-16 space-y-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-white">
          {ABOUT_SECURITY.title}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ABOUT_SECURITY.clauses.map((clause, i) => {
            const Icon = SECURITY_ICONS[i % SECURITY_ICONS.length];
            return (
              <div key={clause.index} className="glass-panel rounded-2xl p-5 flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#33D2CF]/15 border border-[#33D2CF]/30 text-[#33D2CF] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {clause.segments.map((seg, idx) =>
                    seg.highlight ? (
                      <strong key={idx} className="text-white font-semibold">
                        {seg.text}
                      </strong>
                    ) : (
                      <span key={idx}>{seg.text}</span>
                    ),
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="glass-panel-strong rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">
              {ABOUT_SECURITY.ctaBand.headline}
            </h3>
            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#33D2CF]" />
                {ABOUT_SECURITY.ctaBand.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#33D2CF]" />
                {ABOUT_SECURITY.ctaBand.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#33D2CF]" />
                {ABOUT_SECURITY.ctaBand.address}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="aimed-press inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/20 bg-white/5 text-xs font-medium text-white cursor-pointer"
            >
              {copiedEmail ? <Check className="w-3.5 h-3.5 text-[#33D2CF]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEmail ? '已复制邮箱' : '复制联系邮箱'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal({ kind: 'demo' })}
              className="aimed-press px-5 py-2 rounded-lg bg-[#33D2CF] hover:bg-[#5CE0DD] text-[#06182C] text-xs font-semibold cursor-pointer"
            >
              立即申请试用
            </button>
          </div>
        </div>
      </section>

      <div ref={footerRef}>
        <AimedFooter
          onNavigateSection={onNavigateSection}
          onOpenModal={onOpenModal}
          showConversionRibbon={false}
          transparentBackdrop={false}
        />
      </div>
    </div>
  );
}
