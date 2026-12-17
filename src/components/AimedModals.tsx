import { ArrowRight, CheckCircle2, FileSpreadsheet, FileText, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  CASE_STUDIES,
  DATA_COVERAGE_DETAILS,
  DATA_METRICS,
  INSIGHTS_LIST,
  LUOSHU_PRESETS,
  SOLUTIONS_LIST,
} from '../data/aimedContent';
import { OntologyFullscreenModal } from './OntologyFullscreenModal';

export type AimedModalState =
  | null
  | { kind: 'demo'; topic?: string }
  | { kind: 'luoshu'; presetId: string; customQuery?: string }
  | { kind: 'solutions'; itemId?: string }
  | { kind: 'case'; itemId: string }
  | { kind: 'data' }
  | { kind: 'insights'; itemId?: string }
  | { kind: 'search'; query: string }
  | { kind: 'support'; tab: 'support' | 'training' }
  | { kind: 'login' }
  | { kind: 'about' }
  | { kind: 'legal'; doc: 'legal' | 'privacy' | 'accessibility' }
  | { kind: 'ontology'; initialNode?: string | null; initialDom?: string | null };

interface AimedModalsProps {
  modal: AimedModalState;
  onClose: () => void;
  onOpenModal: (next: AimedModalState) => void;
  onJumpToSection: (sectionId: string) => void;
}

export function AimedModals({
  modal,
  onClose,
  onOpenModal,
  onJumpToSection,
}: AimedModalsProps) {
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [demoForm, setDemoForm] = useState({
    name: '',
    org: '',
    email: '',
    focus: '药物研发与立项',
  });
  const [loginStatus, setLoginStatus] = useState<'idle' | 'sent'>('idle');
  const [loginEmail, setLoginEmail] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!modal) return;
    setDemoSubmitted(false);
    setLoginStatus('idle');
    if (modal.kind === 'demo' && modal.topic) {
      setDemoForm((prev) => ({ ...prev, focus: modal.topic ?? prev.focus }));
    }
    if (modal.kind === 'search') {
      setSearchInput(modal.query);
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [modal, onClose]);

  if (!modal) return null;

  if (modal.kind === 'ontology') {
    return (
      <OntologyFullscreenModal
        initialNode={modal.initialNode}
        initialDom={modal.initialDom}
        onClose={onClose}
      />
    );
  }

  const handleDemoSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!demoForm.name.trim() || !demoForm.email.trim()) return;
    setDemoSubmitted(true);
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim()) return;
    setLoginStatus('sent');
  };

  const activeSolution =
    modal.kind === 'solutions' && modal.itemId
      ? SOLUTIONS_LIST.find((s) => s.id === modal.itemId)
      : null;

  const activeCase =
    modal.kind === 'case'
      ? CASE_STUDIES.find((c) => c.id === modal.itemId) ?? CASE_STUDIES[0]
      : null;

  const activeInsight =
    modal.kind === 'insights' && modal.itemId
      ? INSIGHTS_LIST.find((a) => a.id === modal.itemId)
      : null;

  const activeLuoshu =
    modal.kind === 'luoshu'
      ? LUOSHU_PRESETS.find((p) => p.id === modal.presetId) ?? LUOSHU_PRESETS[0]
      : null;

  const qLower = searchInput.trim().toLowerCase();
  const matchedSolutions = SOLUTIONS_LIST.filter(
    (s) =>
      !qLower ||
      s.title.toLowerCase().includes(qLower) ||
      s.description.toLowerCase().includes(qLower),
  );
  const matchedPresets = LUOSHU_PRESETS.filter(
    (p) =>
      !qLower ||
      p.tag.toLowerCase().includes(qLower) ||
      p.question.toLowerCase().includes(qLower),
  );
  const matchedInsights = INSIGHTS_LIST.filter(
    (a) =>
      !qLower ||
      a.title.toLowerCase().includes(qLower) ||
      a.category.toLowerCase().includes(qLower) ||
      a.summary.toLowerCase().includes(qLower),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040D1B]/75 backdrop-blur-md p-4 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl glass-panel-strong text-slate-100 rounded-2xl overflow-hidden my-auto">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white/[0.04] border-b border-white/10">
          <div className="text-xs font-semibold tracking-wide text-[#33D2CF]">
            {modal.kind === 'demo' && '申请试用与预约演示 · AIMed 慧医道'}
            {modal.kind === 'luoshu' && `OntoMed™ · ${activeLuoshu?.tag ?? '示例结果'}`}
            {modal.kind === 'solutions' &&
              (activeSolution ? `解决方案 · ${activeSolution.title}` : 'AIMed 全部解决方案')}
            {modal.kind === 'case' && activeCase?.eyebrow}
            {modal.kind === 'data' && 'AIMed 数据 · 覆盖范围与统计口径'}
            {modal.kind === 'insights' &&
              (activeInsight ? `医药洞见 · ${activeInsight.category}` : '全部医药洞见与资料')}
            {modal.kind === 'search' && '全站检索 · 产品、数据与资源'}
            {modal.kind === 'support' &&
              (modal.tab === 'training' ? '产品培训课程' : '客户支持中心')}
            {modal.kind === 'login' && 'AIMed 智能体工作台登录'}
            {modal.kind === 'about' && '关于杭州慧医道科技有限公司'}
            {modal.kind === 'legal' && '合规说明与页面政策'}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 md:p-8 max-h-[78vh] overflow-y-auto">
          {/* LUOSHU SAMPLE RESULT MODAL */}
          {modal.kind === 'luoshu' && activeLuoshu && (
            <div className="space-y-5">
              <div className="bg-white/[0.04] border border-white/10 rounded-xl p-4">
                <div className="text-xs font-semibold text-[#33D2CF]">
                  提问内容 · {activeLuoshu.tag}
                </div>
                <p className="mt-1 text-sm font-medium text-white">
                  {modal.customQuery?.trim() || activeLuoshu.question}
                </p>
              </div>

              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#33D2CF]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{activeLuoshu.answerTitle}</span>
                </div>
                <p className="mt-2 text-sm text-slate-200 leading-relaxed">
                  {activeLuoshu.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeLuoshu.evidenceItems.map((ev) => (
                  <div
                    key={ev.code}
                    className="border border-white/12 bg-white/[0.03] rounded-xl p-3.5"
                  >
                    <div className="text-[11px] font-semibold text-[#A8A9FA]">
                      {ev.sourceType}
                    </div>
                    <div className="mt-1 text-xs font-mono font-semibold text-white tabular-nums">
                      {ev.code}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                      {ev.detail}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2">
                <div className="text-xs font-semibold text-slate-300">
                  仍需人工复核事项
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200">
                  {activeLuoshu.recheckItems.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToSection('chapter-04');
                  }}
                  className="text-xs sm:text-sm text-slate-300 hover:text-[#33D2CF] cursor-pointer"
                >
                  查看完整应用示例 →
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({ kind: 'demo', topic: activeLuoshu.tag })
                  }
                  className="px-4 py-2 bg-gradient-to-r from-[#33D2CF] to-[#0B9E9B] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                >
                  预约完整工作台演示
                </button>
              </div>
            </div>
          )}

          {/* DEMO MODAL */}
          {modal.kind === 'demo' && (
            <>
              {demoSubmitted ? (
                <div className="py-6 space-y-4">
                  <div className="inline-flex items-center gap-2 text-[#33D2CF] font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>试用与预约请求已记录</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    感谢 {demoForm.name}（{demoForm.org || '贵机构'}）。我们的产品顾问将结合您关注的「
                    {demoForm.focus}」场景准备演示材料，并通过 {demoForm.email} 与您联系；亦可直接发送需求至{' '}
                    <span className="font-medium text-white">trans.med@aimed.cn</span>。
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 bg-[#33D2CF] hover:bg-[#5CE0DD] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    返回页面
                  </button>
                </div>
              ) : (
                <form onSubmit={handleDemoSubmit} className="space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      申请试用 / 预约 AIMed 智能体演示
                    </h3>
                    <p className="mt-1 text-sm text-slate-300">
                      根据您的研发立项、专利 FTO、临床医学或注册审评需求，安排一对一场景演示与资料试算。
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block text-xs font-medium text-slate-300">
                      姓名 *
                      <input
                        required
                        type="text"
                        value={demoForm.name}
                        onChange={(e) =>
                          setDemoForm((f) => ({ ...f, name: e.target.value }))
                        }
                        placeholder="请输入您的姓名"
                        className="mt-1.5 w-full h-9 px-3 text-sm text-white placeholder:text-slate-500 bg-[#0B192C]/80 border border-white/15 rounded-lg focus:outline-none focus:border-[#33D2CF]/60"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-300">
                      机构 / 企业名称
                      <input
                        type="text"
                        value={demoForm.org}
                        onChange={(e) =>
                          setDemoForm((f) => ({ ...f, org: e.target.value }))
                        }
                        placeholder="制药企业、生物科技公司或研究机构"
                        className="mt-1.5 w-full h-9 px-3 text-sm text-white placeholder:text-slate-500 bg-[#0B192C]/80 border border-white/15 rounded-lg focus:outline-none focus:border-[#33D2CF]/60"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block text-xs font-medium text-slate-300">
                      工作邮箱 *
                      <input
                        required
                        type="email"
                        value={demoForm.email}
                        onChange={(e) =>
                          setDemoForm((f) => ({ ...f, email: e.target.value }))
                        }
                        placeholder="name@company.com"
                        className="mt-1.5 w-full h-9 px-3 text-sm text-white placeholder:text-slate-500 bg-[#0B192C]/80 border border-white/15 rounded-lg focus:outline-none focus:border-[#33D2CF]/60"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-300">
                      核心关注方向
                      <select
                        value={demoForm.focus}
                        onChange={(e) =>
                          setDemoForm((f) => ({ ...f, focus: e.target.value }))
                        }
                        className="mt-1.5 w-full h-9 px-3 text-sm text-white bg-[#0B192C]/95 border border-white/15 rounded-lg focus:outline-none focus:border-[#33D2CF]/60"
                      >
                        <option value="药物研发与立项">药物研发与立项</option>
                        <option value="知识产权与 FTO">知识产权与 FTO</option>
                        <option value="临床与医学">临床与医学</option>
                        <option value="注册与法规事务">注册与法规事务</option>
                        <option value="AIMed 数据对接">AIMed 数据对接</option>
                      </select>
                    </label>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-4">
                    <span className="text-xs text-slate-400">
                      联系邮箱：trans.med@aimed.cn
                    </span>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-gradient-to-r from-[#33D2CF] to-[#0B9E9B] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#06182C] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      提交试用预约
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* SOLUTIONS MODAL */}
          {modal.kind === 'solutions' && (
            <div className="space-y-6">
              {activeSolution ? (
                <>
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      {activeSolution.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {activeSolution.description}
                    </p>
                  </div>

                  <div className="bg-white/[0.04] p-4 border border-white/10 rounded-xl">
                    <h4 className="text-xs font-semibold text-[#33D2CF]">
                      核心检索与关联能力
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-sm text-slate-200">
                      {activeSolution.scope.map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <span className="text-[#A8A9FA] mt-0.5">·</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-white/10 pt-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-400">
                        典型交付物
                      </div>
                      <div className="mt-2 space-y-1 text-slate-100">
                        {activeSolution.deliverables.map((d) => (
                          <div key={d}>{d}</div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-400">
                        适用团队
                      </div>
                      <p className="mt-2 text-slate-100 leading-relaxed">
                        {activeSolution.applicableTeams}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenModal({ kind: 'solutions' })}
                      className="text-sm font-medium text-slate-300 hover:text-[#33D2CF] cursor-pointer"
                    >
                      查看全部 4 项解决方案
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenModal({ kind: 'demo', topic: activeSolution.title })
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#33D2CF] to-[#0B9E9B] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      <span>预约该方案演示</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">
                    支持医药研究的业务工具
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {SOLUTIONS_LIST.map((s) => (
                      <div
                        key={s.id}
                        className="border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3 bg-white/[0.03]"
                      >
                        <div>
                          <h4 className="font-bold text-white">{s.title}</h4>
                          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                            {s.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenModal({ kind: 'solutions', itemId: s.id })
                          }
                          className="self-start text-xs font-medium text-[#33D2CF] hover:underline cursor-pointer"
                        >
                          查看方案细则 →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CASE STUDY MODAL */}
          {modal.kind === 'case' && activeCase && (
            <div className="space-y-5">
              {activeCase.imageUrl ? (
                <img
                  src={activeCase.imageUrl}
                  alt={activeCase.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-52 object-cover rounded-xl border border-white/15"
                />
              ) : (
                <div className="w-full h-36 rounded-xl border border-white/15 bg-gradient-to-br from-[#0F2744] via-[#0B192C] to-[#1D1B4B] p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#33D2CF]">
                      {activeCase.eyebrow}
                    </div>
                    <div className="text-sm text-slate-200 max-w-md leading-relaxed">
                      {activeCase.imageAlt}
                    </div>
                  </div>
                  <FileSpreadsheet className="w-10 h-10 shrink-0 text-[#A8A9FA]" />
                </div>
              )}

              <div>
                <h3 className="text-xl font-bold text-white">
                  {activeCase.title}
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  {activeCase.backgroundNote}
                </p>
              </div>

              <div className="bg-white/[0.04] p-4 border border-white/10 rounded-xl space-y-2">
                <h4 className="text-xs font-semibold text-[#33D2CF]">
                  智能体执行与溯源步骤
                </h4>
                <ol className="space-y-1.5 text-sm text-slate-200 list-decimal list-inside">
                  {activeCase.verificationSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2">
                <h4 className="text-xs font-semibold text-slate-400">
                  复核结论要点
                </h4>
                <ul className="space-y-1.5 text-sm text-slate-100">
                  {activeCase.keyFindings.map((finding) => (
                    <li key={finding}>· {finding}</li>
                  ))}
                </ul>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'demo', topic: activeCase.title })}
                  className="px-4 py-2 bg-[#33D2CF] hover:bg-[#5CE0DD] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                >
                  申请同场景示例数据包
                </button>
              </div>
            </div>
          )}

          {/* DATA COVERAGE MODAL */}
          {modal.kind === 'data' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-bold text-white">
                  AIMed 数据覆盖与统计口径
                </h3>
                <p className="mt-1.5 text-sm text-slate-300">
                  来源为 AIMed 2026 年 11 月产品介绍，统计范围为医药领域结构化对象及关系，数字采用公司统计口径。
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {DATA_METRICS.map((m) => (
                  <div
                    key={m.id}
                    className="border border-white/10 bg-white/[0.04] rounded-xl p-3.5"
                  >
                    <div className="text-xl font-bold text-[#33D2CF] tabular-nums">
                      {m.value}
                    </div>
                    <div className="mt-1 text-xs text-slate-300">{m.label}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-white/10 pt-4">
                {DATA_COVERAGE_DETAILS.map((item) => (
                  <div key={item.title} className="space-y-1">
                    <h4 className="text-sm font-bold text-white">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INSIGHTS MODAL */}
          {modal.kind === 'insights' && (
            <div className="space-y-5">
              {activeInsight ? (
                <>
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="font-semibold text-[#33D2CF]">
                      {activeInsight.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeInsight.readTime}</span>
                  </div>
                  <h3 className="text-xl font-bold text-white">
                    {activeInsight.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activeInsight.summary}
                  </p>
                  <div className="bg-white/[0.04] border border-white/10 rounded-xl p-4 space-y-2.5">
                    {activeInsight.highlights.map((h) => (
                      <p key={h} className="text-sm text-slate-200 leading-relaxed">
                        · {h}
                      </p>
                    ))}
                  </div>
                  <p className="text-sm font-medium text-[#7CE7E5] border-t border-white/10 pt-4">
                    {activeInsight.conclusion}
                  </p>
                  <div className="flex justify-between items-center pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenModal({ kind: 'insights' })}
                      className="text-sm text-slate-300 hover:text-[#33D2CF] cursor-pointer"
                    >
                      查看全部洞见列表
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenModal({ kind: 'demo' })}
                      className="px-4 py-2 bg-gradient-to-r from-[#33D2CF] to-[#0B9E9B] hover:from-[#5CE0DD] hover:to-[#33D2CF] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      获取完整研究简报
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-xl font-bold text-white">
                    AIMed 医药洞见与资料
                  </h3>
                  {INSIGHTS_LIST.map((art) => (
                    <div
                      key={art.id}
                      className="border border-white/10 bg-white/[0.03] rounded-xl p-4 flex flex-col gap-2"
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="text-[#33D2CF] font-semibold">
                          {art.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{art.readTime}</span>
                      </div>
                      <h4 className="font-bold text-white">{art.title}</h4>
                      <p className="text-xs text-slate-300">{art.summary}</p>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenModal({ kind: 'insights', itemId: art.id })
                        }
                        className="self-start text-xs font-medium text-[#33D2CF] hover:underline cursor-pointer"
                      >
                        阅读全文 →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SEARCH MODAL */}
          {modal.kind === 'search' && (
            <div className="space-y-5">
              <div className="flex items-center gap-2">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="输入关键词，例如：立项、FTO、靶点、临床试验..."
                  className="flex-1 h-10 px-3.5 text-sm text-white placeholder:text-slate-500 bg-[#0B192C]/80 border border-white/15 rounded-lg focus:outline-none focus:border-[#33D2CF]/60"
                />
              </div>

              <div className="space-y-4">
                {matchedPresets.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-2">
                      智能体示例任务 ({matchedPresets.length})
                    </div>
                    <div className="space-y-2">
                      {matchedPresets.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onJumpToSection('chapter-02');
                          }}
                          className="w-full text-left p-3 border border-white/10 hover:border-[#33D2CF]/40 bg-white/[0.03] rounded-xl cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#33D2CF]">
                            {p.tag}
                          </div>
                          <div className="text-sm text-white mt-0.5">
                            {p.question}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {matchedSolutions.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-2">
                      业务解决方案 ({matchedSolutions.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {matchedSolutions.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            onOpenModal({ kind: 'solutions', itemId: s.id })
                          }
                          className="text-left p-3 border border-white/10 hover:border-[#33D2CF]/40 bg-white/[0.03] rounded-xl cursor-pointer"
                        >
                          <div className="text-sm font-bold text-white">
                            {s.title}
                          </div>
                          <div className="text-xs text-slate-300 line-clamp-2 mt-1">
                            {s.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {matchedInsights.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-2">
                      医药洞见文章 ({matchedInsights.length})
                    </div>
                    <div className="space-y-2">
                      {matchedInsights.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            onOpenModal({ kind: 'insights', itemId: a.id })
                          }
                          className="w-full text-left p-3 border border-white/10 hover:border-[#33D2CF]/40 bg-white/[0.03] rounded-xl cursor-pointer"
                        >
                          <div className="text-xs text-[#33D2CF] font-semibold">
                            {a.category}
                          </div>
                          <div className="text-sm font-medium text-white mt-0.5">
                            {a.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {matchedPresets.length === 0 &&
                  matchedSolutions.length === 0 &&
                  matchedInsights.length === 0 && (
                    <p className="text-sm text-slate-400 py-6 text-center">
                      未检索到完全匹配的内容，您可以尝试输入“立项”、“FTO”或“注册”，或直接预约演示获取定制检索。
                    </p>
                  )}
              </div>
            </div>
          )}

          {/* SUPPORT / TRAINING MODAL */}
          {modal.kind === 'support' && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-white">
                {modal.tab === 'training'
                  ? 'AIMed 智能体团队培训体系'
                  : '客户支持与实施服务'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                为药企研发立项团队、知识产权团队与临床医学部门提供结构化检索、证据核验与工作台上线支持。
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="border border-white/10 rounded-xl p-4 bg-white/[0.03]">
                  <div className="font-bold text-white">专属客户支持</div>
                  <p className="mt-1 text-xs text-slate-300">
                    工作日 09:00–19:00 响应数据口径核对与检索策略调优：trans.med@aimed.cn
                  </p>
                </div>
                <div className="border border-white/10 rounded-xl p-4 bg-white/[0.03]">
                  <div className="font-bold text-white">分层专项培训</div>
                  <p className="mt-1 text-xs text-slate-300">
                    提供“新药立项证据比对”、“跨法域 FTO 核查”与“跨国注册审评检索”专题内训。
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'demo', topic: '团队培训与支持' })}
                  className="px-4 py-2 bg-[#33D2CF] hover:bg-[#5CE0DD] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                >
                  联系客服与培训顾问
                </button>
              </div>
            </div>
          )}

          {/* LOGIN MODAL */}
          {modal.kind === 'login' && (
            <div className="space-y-4">
              {loginStatus === 'sent' ? (
                <div className="py-4 space-y-3">
                  <div className="inline-flex items-center gap-2 text-[#33D2CF] font-semibold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>一次性安全登录链接已发送</span>
                  </div>
                  <p className="text-sm text-slate-300">
                    若 {loginEmail} 已开通杭州慧医道企业工作台权限，请在企业邮箱查收单点登录入口；如需开通试用席位，可点击下方预约演示。
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenModal({ kind: 'demo' })}
                    className="px-4 py-2 bg-[#33D2CF] hover:bg-[#5CE0DD] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    申请工作台试用账号
                  </button>
                </div>
              ) : (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <h3 className="text-xl font-bold text-white">
                    登录 AIMed 智能体工作台
                  </h3>
                  <p className="text-sm text-slate-300">
                    输入企业或机构认证邮箱，获取单点登录验证入口。
                  </p>
                  <input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@organization.com"
                    className="w-full h-10 px-3.5 text-sm text-white placeholder:text-slate-500 bg-[#0B192C]/80 border border-white/15 rounded-lg focus:outline-none focus:border-[#33D2CF]/60"
                  />
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenModal({ kind: 'demo' })}
                      className="text-xs text-[#33D2CF] hover:underline cursor-pointer"
                    >
                      暂无企业账号？预约演示开通
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#33D2CF] hover:bg-[#5CE0DD] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                    >
                      发送登录验证
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ABOUT MODAL */}
          {modal.kind === 'about' && (
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-white">
                杭州慧医道科技有限公司 · AIMed
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                慧医道聚焦医药研发决策底座建设，通过 AIMed 医药智能操作系统与智能体将分散的靶点管线、生物序列、临床试验、全球专利与权威学术文献结构化关联，让每项研发判断均可回溯至原始证据出处。
              </p>
              <div className="border border-white/10 bg-white/[0.03] rounded-xl p-4 text-xs text-slate-300 space-y-1.5">
                <div className="font-semibold text-white">官方联络方式</div>
                <div>客户与商务咨询：trans.med@aimed.cn</div>
                <div>联系电话：+86 0517-8512 5006</div>
                <div>杭州总部：浙江省杭州市滨江区物联网街 369 号大华江虹 A 幢 9 楼</div>
                <div>企业主体：杭州慧医道科技有限公司</div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'demo' })}
                  className="px-4 py-2 bg-[#33D2CF] hover:bg-[#5CE0DD] text-[#06182C] text-sm font-semibold rounded-lg cursor-pointer"
                >
                  联系 AIMed 团队
                </button>
              </div>
            </div>
          )}

          {/* LEGAL / PRIVACY / ACCESSIBILITY */}
          {modal.kind === 'legal' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#33D2CF]">
                <FileText className="w-4 h-4" />
                <h3 className="text-lg font-bold text-white">
                  {modal.doc === 'legal' && '法律声明'}
                  {modal.doc === 'privacy' && '隐私政策'}
                  {modal.doc === 'accessibility' && '无障碍访问说明'}
                </h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {modal.doc === 'legal' &&
                  '本站点所展示的 AIMed 智能体工作流示例及统计口径来源于杭州慧医道科技有限公司 2026 年 11 月公开产品资料，具体试验与专利法律状态判断请以目标法域官方公开登记原文为准。'}
                {modal.doc === 'privacy' &&
                  '我们仅在您主动提交演示预约或咨询请求时收集必要的联系信息，用于产品沟通与客户支持，不会向无关第三方披露或出售您的联系数据。'}
                {modal.doc === 'accessibility' &&
                  '本页面支持全键盘焦点导航、高对比度文字排版及系统级减弱动画偏好（prefers-reduced-motion），持续提升不同设备与辅助阅读工具下的访问体验。'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
