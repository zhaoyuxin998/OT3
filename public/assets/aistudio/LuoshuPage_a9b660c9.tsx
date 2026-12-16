import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileSearch,
  FlaskConical,
  Link2,
  Mail,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FOOTER_COLUMNS,
  LUOSHU_PRESETS,
  type LuoshuPreset,
} from '../data/aimedContent';
import {
  type LuoshuAgentController,
  type LuoshuChoreographyEvents,
  type LuoshuTransitionPhase,
  mountLuoshuAgentWorld,
} from '../scene/LuoshuAgentEngine';
import type { AimedModalState } from './AimedModals';

interface LuoshuPageProps {
  onOpenModal: (modal: AimedModalState) => void;
  onPortalImmersionChange: (immersed: boolean) => void;
  onNavigateSection?: (sectionId: string) => void;
  resetSignal: number;
  transitionPhase?: LuoshuTransitionPhase;
  onReady?: () => void;
}

type LuoshuSubView = 'banner' | 'workbench';
type PortalPhase = 'hero' | 'aggregating' | 'expanding' | 'vial' | 'collapsing';

/**
 * Exact cubic-bezier(x1, y1, x2, y2) solver for requestAnimationFrame portal timing.
 */
function sampleCubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x: number,
): number {
  const clamped = Math.max(0, Math.min(1, x));
  if (clamped === 0 || clamped === 1) return clamped;

  const sampleX = (t: number) => {
    const inv = 1 - t;
    return 3 * inv * inv * t * x1 + 3 * inv * t * t * x2 + t * t * t;
  };
  const sampleY = (t: number) => {
    const inv = 1 - t;
    return 3 * inv * inv * t * y1 + 3 * inv * t * t * y2 + t * t * t;
  };

  let lo = 0;
  let hi = 1;
  let mid = clamped;
  for (let i = 0; i < 16; i++) {
    mid = (lo + hi) * 0.5;
    const xVal = sampleX(mid);
    if (Math.abs(xVal - clamped) < 1e-5) break;
    if (xVal < clamped) lo = mid;
    else hi = mid;
  }
  return sampleY(mid);
}

const CITATION_META: Record<
  string,
  { registry: string; updatedAt: string; excerpt: string; confidence: string }
> = {
  NCT05421890: {
    registry: 'ClinicalTrials.gov · III期随机对照方案 v3.2',
    updatedAt: '2025-11-18',
    excerpt:
      '主要终点 PFS 由盲态独立中心审评（BICR）按 RECIST v1.1 在第 24 周及第 36 周窗口评估；基线 PD-L1 CPS ≥ 10 分层入组占比 41.2%。',
    confidence: '原始登记原文已对齐',
  },
  'NEJM 2025 · PMID 39481022': {
    registry: 'The New England Journal of Medicine · 临床随访报告',
    updatedAt: '2025-10-04',
    excerpt:
      '对照组中 28.4% 患者在疾病进展后交叉接受后线研究药物；经 RPSFT 模型校正交叉偏倚后，OS 风险比由 0.78 调整为 0.71（95% CI: 0.59–0.86）。',
    confidence: '全文附表统计数据已核验',
  },
  'EMA/FDA 评审摘要': {
    registry: 'EMA EPAR & FDA Multidisciplinary Review',
    updatedAt: '2025-09-12',
    excerpt:
      '伴随诊断分析验证采用 22C3 与 SP263 桥接比对；低表达（<1%）亚组在既往验证试验中未纳入主要分析集。',
    confidence: '审评纪要第 3.4 节原文锚定',
  },
  'EP 3718542 B1': {
    registry: 'European Patent Office · 授权公告全文',
    updatedAt: '2025-08-29',
    excerpt:
      'Claim 1: A sustained-release microsphere composition comprising PLGA with carboxylic acid end-groups ≥60% and particle size D90 ≤ 45 μm.',
    confidence: '授权文本权利要求逐字拆解',
  },
  'JP 2021-548912 A': {
    registry: 'Japan Patent Office · 分案审查档案包',
    updatedAt: '2025-12-01',
    excerpt:
      '拒絶理由通知書引用文献 1（WO2017/104221）与文献 2 质疑共聚物 75:25 摩尔比的创造性，答复窗口截至次年 2 月。',
    confidence: 'JPO 审查历史日文译校完成',
  },
  'PCT/US2019/052110': {
    registry: 'WIPO PATENTSCOPE & National Registers',
    updatedAt: '2026-01-05',
    excerpt:
      'DE、FR 指定国年费已缴至第 7 年；GB 脱欧并行衍生专利 GB2584910B 同步处于有效维持状态。',
    confidence: '各国官费账簿状态同步',
  },
  '14 项 II 期临床': {
    registry: 'AIMed 全球双抗临床方案对标库（2023–2026）',
    updatedAt: '2026-01-14',
    excerpt:
      '14 项联合方案中 12 项于 Cycle 1 设置阶梯递增剂量导入期，并在 Cycle 2 起固定为 Q3W 静脉输注联合标准化疗或 ADC。',
    confidence: '跨 14 项方案结构化汇总',
  },
  'ORR + DoR 协同评估': {
    registry: 'ASCO / FDA BLA 审评标准归档',
    updatedAt: '2025-11-30',
    excerpt:
      '前 16 周每 6 周 ±7 天进行一次胸腹盆增强 CT/MRI 评估，确认缓解需在 ≥4 周后重复影像学复核。',
    confidence: 'BICR 与研究者评估对照已标出',
  },
  'CTCAE v5.0 规范': {
    registry: 'ASTCT CRS 分级 & NCI-CTCAE v5.0',
    updatedAt: '2025-10-22',
    excerpt:
      '出现 ≥3 级 CRS 且经托珠单抗干预 48 小时未缓解至 ≤1 级，或发生 4 级 ALT/AST 升高，方案均要求永久停药。',
    confidence: '安全性停药规则条款原文可查',
  },
  CXSS2400081: {
    registry: '国家药监局药品审评中心（NMPA CDE）',
    updatedAt: '2025-12-10',
    excerpt:
      '附条件批准用于既往二线经治晚期实体瘤患者，要求上市后提交确证性 III 期盲态独立审评 PFS 与最终 OS 随访分析。',
    confidence: 'CDE 审评报告全文锚定',
  },
  'BLA 761314 / S-012': {
    registry: 'U.S. FDA Biologics License Application Supplement',
    updatedAt: '2025-09-25',
    excerpt:
      'Confirmed clinical benefit based on 5-year OS follow-up (HR 0.72), supporting conversion from accelerated to regular approval and dose modification updates.',
    confidence: 'FDA 审评纪要全文已关联',
  },
  'EPAR EMEA/H/C/006118': {
    registry: 'European Medicines Agency · EPAR Assessment Report',
    updatedAt: '2025-11-02',
    excerpt:
      'Companion diagnostic bridging verified across NGS and PCR assays with ≥95% concordance in biomarker-positive subgroup stratification.',
    confidence: 'EPAR 第 3.4 节原文核对',
  },
};

const CORE_VALUE_CARDS = [
  {
    title: '以可追溯证据链为基础',
    description:
      '在结果中查看与判断相关的试验登记、文献、专利或注册记录，回到资料出处核对原文。',
  },
  {
    title: '从一个对象展开全局研究',
    description:
      '围绕药物、靶点、化合物或适应症，把问题拆成对象检索、相关记录查找和证据核对。',
  },
  {
    title: '把复杂证据整理成一致结构',
    description:
      '并列查看试验设计、专利条款、生物活性或注册审评字段，把多步检索放进同一项任务中，减少在不同资料之间反复整理同一信息。',
  },
  {
    title: '为专业审阅输出可核验的成果',
    description:
      '在研究材料中标明比较条件、引用依据和仍有疑问的事项，让专业人员能够直接核对。',
  },
] as const;

const WORKFLOW_CARDS = [
  {
    domain: '科研与研发',
    title: '对象探索器',
    description: '按药物、靶点、化合物或专利查找对象，核对名称及相关记录。',
    ctaLabel: '了解对象检索',
    action: 'workbench-eval' as const,
  },
  {
    domain: '医务与临床',
    title: '关系图',
    description: '从一个对象展开与它关联的试验、生物序列、专利或文献。',
    ctaLabel: '查看关系图示例',
    action: 'data' as const,
  },
  {
    domain: '市场与战略',
    title: '业务任务',
    description: '围绕立项、临床对标、专利分析或注册审评，按任务整理结果。',
    ctaLabel: '浏览医药解决方案',
    action: 'solutions' as const,
  },
] as const;

const SECURITY_CARDS = [
  {
    title: '数据隔离与加密',
    sub: '数据来源与授权',
    description: '区分公开资料与企业授权资料，全链路隔离并明确适用边界和授权范围。',
  },
  {
    title: '权限与访问控制',
    sub: '人员访问范围',
    description: '结合团队任务与组织角色配置哪些资料可以查看、使用、导出或交接。',
  },
  {
    title: '可追溯溯源',
    sub: '出处与复核',
    description: '在结果中保留原始引用、核对时点与待核问题，供专业团队逐项回查。',
  },
  {
    title: '合规与模型安全',
    sub: '企业部署评估',
    description: '支持在试点中确认私有化接入方式、数据处理规范与专业审阅要求。',
  },
] as const;

const PRACTICAL_CASE_CARDS = [
  {
    topLabel: '示例结果',
    topDesc: '候选药评估摘要 · 同类项目、试验进展、待核问题',
    title: '梳理候选药的立项依据',
    description: '查看同类项目和试验进展，找出资料差异与仍需核实的问题。',
    ctaLabel: '阅读立项评估示例',
    action: { kind: 'case' as const, itemId: 'case-eval' },
  },
  {
    topLabel: '示例结果',
    topDesc: 'FTO 复核清单 · 权利要求、法律状态、原文位置',
    title: '查找与目标市场有关的专利',
    description: '按拟实施方案、目标法域和核查时点整理候选专利及相关条款。',
    ctaLabel: '阅读 FTO 分析示例',
    action: { kind: 'case' as const, itemId: 'case-fto' },
  },
  {
    topLabel: '示例结果',
    topDesc: '临床方案对照 · 人群、对照方案、主要终点',
    title: '对比同类试验的设计',
    description: '并列查看入组人群、对照组和评估时点，说明哪些结果有可比性。',
    ctaLabel: '阅读临床方案对标示例',
    action: { kind: 'luoshu' as const, presetId: 'clinical' },
  },
  {
    topLabel: '示例结果',
    topDesc: '注册与审评对照 · 批准条款、适应症、审评出处',
    title: '核对同类药物的注册与审评信息',
    description: '从药物分子、靶点或上市许可持有人出发，对照中美欧公开审评档案与批准条款。',
    ctaLabel: '阅读注册核查示例',
    action: { kind: 'case' as const, itemId: 'case-reg' },
  },
] as const;

const LUOSHU_FAQ_ITEMS = [
  {
    question: '什么是 AIMed 智能体？',
    summary: '面向医药研究的智能体，支持查找、比较和整理证据。',
    detail:
      'AIMed 智能体以 2 亿+ 医药专利、1.2 亿+ 化合物、4,500 万+ 学术文献、4 亿+ 生物序列、100 万+ 临床试验、11 万+ 药物数据、3 亿+ 生物活性数据及 17 万+ 靶点信息为底座，围绕研发与审评问题生成带原始出处的核对结果。',
  },
  {
    question: '如何体验 AIMed 智能体？',
    summary: '先查看预设问题和示例结果，如需了解实际操作，可预约实机演示。',
    detail:
      '您可以在上方工作台卡片切换四类高频研发场景或直接点击「立即开始体验」进入实战演示工作台；如果希望结合团队真实课题试算，可点击「预约方案演示」安排一对一实机讲解。',
  },
  {
    question: '怎样核对 AIMed 智能体给出的结果？',
    summary: '沿结果中的引用回到资料出处，核对适用范围、时点和待复核事项。',
    detail:
      '每条结论均附带对应的临床登记编号（NCT/CDE）、专利公开号、审评受理号或文献 PMID。点击引用即可展开原文摘录、更新时间戳与来源登记库，并高亮标出需要额外验证的统计口径差异。',
  },
  {
    question: '结果可以直接作为专业判断吗？',
    summary: '结果用于辅助研究，与临床、知识产权和合规相关的判断由相应专业人员复核。',
    detail:
      'AIMed 智能体致力于缩短资料查找与交叉比对的耗时，并在输出末尾自动汇总「仍待复核」事项，支持一键整理交接清单交由医学总监、生物统计专家或专利律师做最终合规判断。',
  },
  {
    question: '企业自己的资料可以接入吗？',
    summary: '可在项目沟通中确认资料类型、使用权限、部署方式与审阅要求。',
    detail:
      '支持在企业试点评估阶段对接内部立项档案、试验方案与私有专利分析底稿。企业私有数据严格与公共底座隔离，按照组织角色控制查看、引用和导出权限。',
  },
  {
    question: '初次演示需要准备什么？',
    summary: '建议带一项正在做的任务、一份可脱敏的资料示例，以及预期结果样式。',
    detail:
      '我们会在 30 分钟内针对您提供的候选靶点、目标市场 FTO 范围或跨法域注册审评对比课题，现场演示从自然语言提问到原文核对与复核交接的完整工作流。',
  },
] as const;

const PROVENANCE_MICRO_TAGS = [
  '引用段落级定位',
  '数据时点快照',
  '冲突证据预警',
] as const;

const ENTITY_DISTRIBUTION_ITEMS = [
  '100万+ 临床试验',
  '2亿+ 医药专利',
  '4,500万+ 文献',
  '17万+ 靶点',
] as const;

export function LuoshuPage({
  onOpenModal,
  onPortalImmersionChange,
  onNavigateSection,
  resetSignal,
  transitionPhase = 'idle',
  onReady,
}: LuoshuPageProps) {
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const initialTransitionPhaseRef = useRef(transitionPhase);
  const [subView, setSubView] = useState<LuoshuSubView>('banner');
  const [portalPhase, setPortalPhase] = useState<PortalPhase>('hero');

  // Cursor & Idle Parallax state (Hero)
  const [cursorVisible, setCursorVisible] = useState(false);
  const [buttonHovered, setButtonHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const cursorPosRef = useRef({ x: 0, y: 0 });
  const parallaxRef = useRef({ x: 0, y: 0 });

  // DOM refs for silky 60fps imperative transforms without React re-render overhead
  const bannerRootRef = useRef<HTMLDivElement | null>(null);
  const heroBlockRef = useRef<HTMLDivElement | null>(null);
  const darkBand1Ref = useRef<HTMLDivElement | null>(null);
  const darkBand2Ref = useRef<HTMLDivElement | null>(null);
  const resultsCardRef = useRef<HTMLDivElement | null>(null);
  const coreCard4Ref = useRef<HTMLElement | null>(null);
  const faqFirstTitleRef = useRef<HTMLButtonElement | null>(null);
  const faqFirstTitleTextRef = useRef<HTMLSpanElement | null>(null);
  const cachedAnchorsRef = useRef({
    heroBottom: 860,
    resultsTopDocY: 860,
    resultsBottomDocY: 1320,
    resultsCardTopDocY: 920,
    resultsCardBottomDocY: 1280,
    resultsCardCenterXFrac: 0.68,
    coreTopDocY: 1320,
    coreBottomDocY: 1860,
    core4TopDocY: 1440,
    core4BottomDocY: 1800,
    core4CenterXFrac: 0.82,
    workflowTop: 1860,
    workflowBottom: 3615,
    dark1Top: 3780,
    dark1Bottom: 4950,
    dark2Top: 4950,
    dark2Bottom: 6100,
    faqTitleTopDocY: 6220,
    faqTitleCenterYDocY: 6238,
    faqTitleCenterXFrac: 0.48,
  });

  const [choreoEvents, setChoreoEvents] = useState<LuoshuChoreographyEvents>({
    resultsDripped: false,
    resultsDripOut: false,
    core4Dripped: false,
    core4DripOut: false,
    workflow01Dripped: false,
    faqTitleDripped: false,
  });
  const choreoEventsRef = useRef<LuoshuChoreographyEvents>({
    resultsDripped: false,
    resultsDripOut: false,
    core4Dripped: false,
    core4DripOut: false,
    workflow01Dripped: false,
    faqTitleDripped: false,
  });

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroTextLayerRef = useRef<HTMLDivElement | null>(null);
  const heroBgLayerRef = useRef<HTMLDivElement | null>(null);
  const cursorRingRef = useRef<HTMLDivElement | null>(null);
  const portalOverlayRef = useRef<HTMLDivElement | null>(null);
  const portalInnerScaleRef = useRef<HTMLDivElement | null>(null);

  // WebGL container refs & controllers
  const heroCanvasContainerRef = useRef<HTMLDivElement | null>(null);
  const heroAgentEngineRef = useRef<LuoshuAgentController | null>(null);
  const portalCanvasContainerRef = useRef<HTMLDivElement | null>(null);
  const portalAgentEngineRef = useRef<LuoshuAgentController | null>(null);

  // Pointer drag vs click detection inside pure 3D vial portal
  const portalPointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const portalRafRef = useRef<number>(0);

  // FAQ state (View A below Hero — 1st item open by default matching editorial accordion)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Staggered horizontal scroll reveal for Section 1 (了解智能体的结果) & Section 2 (核心能力)
  const resultsSectionRef = useRef<HTMLElement | null>(null);
  const [resultsRevealed, setResultsRevealed] = useState(false);
  const [coreCardsRevealed, setCoreCardsRevealed] = useState(false);
  const coreSectionRef = useRef<HTMLElement | null>(null);

  const workflowSectionRef = useRef<HTMLElement | null>(null);
  const workflowTrackRef = useRef<HTMLDivElement | null>(null);
  const workflowActRefs = useRef<Array<HTMLDivElement | null>>([]);
  const activeWorkflowStepRef = useRef(0);
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState<number>(0);

  // Light-mode Workbench state
  const [activePresetId, setActivePresetId] = useState<string>(
    LUOSHU_PRESETS[0].id,
  );
  const [queryInput, setQueryInput] = useState<string>(
    LUOSHU_PRESETS[0].question,
  );
  const [customBannerNote, setCustomBannerNote] = useState<string | null>(null);
  const [selectedEvidenceCode, setSelectedEvidenceCode] = useState<string>(
    LUOSHU_PRESETS[0].evidenceItems[0].code,
  );
  const [revealedFollowUps, setRevealedFollowUps] = useState<number[]>([0]);
  const [checkedRecheckItems, setCheckedRecheckItems] = useState<
    Record<string, boolean>
  >({});
  const [handoffNote, setHandoffNote] = useState('');
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(
    null,
  );

  const activePreset: LuoshuPreset = useMemo(
    () =>
      LUOSHU_PRESETS.find((p) => p.id === activePresetId) ?? LUOSHU_PRESETS[0],
    [activePresetId],
  );

  // Reset subview back to Banner if user clicks AIMed 洛书 tab again
  useEffect(() => {
    if (resetSignal > 0) {
      cancelAnimationFrame(portalRafRef.current);
      setPortalPhase('hero');
      setSubView('banner');
      onPortalImmersionChange(false);
      const resetState: LuoshuChoreographyEvents = {
        resultsDripped: false,
        resultsDripOut: false,
        core4Dripped: false,
        core4DripOut: false,
        workflow01Dripped: false,
        faqTitleDripped: false,
      };
      choreoEventsRef.current = resetState;
      setChoreoEvents(resetState);
    }
  }, [resetSignal, onPortalImmersionChange]);

  useEffect(() => {
    if (subView !== 'banner') {
      const resetState: LuoshuChoreographyEvents = {
        resultsDripped: false,
        resultsDripOut: false,
        core4Dripped: false,
        core4DripOut: false,
        workflow01Dripped: false,
        faqTitleDripped: false,
      };
      choreoEventsRef.current = resetState;
      setChoreoEvents(resetState);
    }
  }, [subView]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Scroll-triggered staggered horizontal reveal for 「了解智能体的结果」
  useEffect(() => {
    if (subView !== 'banner' || resultsRevealed) return;
    const node = resultsSectionRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined' || reducedMotion) {
      setResultsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setResultsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [subView, resultsRevealed, reducedMotion]);

  // Safety reveal for Core Capabilities if user scrolls directly past droplet contact
  useEffect(() => {
    if (subView !== 'banner' || coreCardsRevealed) return;
    const node = coreSectionRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined' || reducedMotion) {
      setCoreCardsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCoreCardsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [subView, coreCardsRevealed, reducedMotion]);

  // Notify App.tsx whenever portal fullscreen mode takes over (hides header cleanly)
  useEffect(() => {
    const immersed =
      subView === 'banner' &&
      (portalPhase === 'aggregating' ||
        portalPhase === 'expanding' ||
        portalPhase === 'vial' ||
        portalPhase === 'collapsing');
    onPortalImmersionChange(immersed);

    if (immersed) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [subView, portalPhase, onPortalImmersionChange]);

  // Ensure cleanup of immersion state on unmount
  useEffect(() => {
    return () => {
      onPortalImmersionChange(false);
    };
  }, [onPortalImmersionChange]);

  // Mount Global Fluid Agent WebGL World & Portal WebGL World when in banner subview
  useEffect(() => {
    if (subView !== 'banner') return;

    const heroEl = heroCanvasContainerRef.current;
    const portalEl = portalCanvasContainerRef.current;

    if (heroEl && !heroAgentEngineRef.current) {
      heroAgentEngineRef.current = mountLuoshuAgentWorld(
        heroEl,
        'hero',
        undefined,
        () => {
          onReadyRef.current?.();
        },
        (progress) => {
          const clampP = Math.max(0, Math.min(1, progress));
          const smoothStepLocal = (e0: number, e1: number, x: number) => {
            const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-4, e1 - e0)));
            return t * t * (3 - 2 * t);
          };

          // Act 1 (Left side): wider softened transition window (0.10 -> 0.34)
          const out1 = smoothStepLocal(0.1, 0.34, clampP);
          const op1 = 1 - out1;
          const act1El = workflowActRefs.current[0];
          if (act1El) {
            act1El.style.opacity = op1.toFixed(4);
            act1El.style.transform = `translate3d(${(-out1 * 26).toFixed(1)}px, ${(-out1 * 20).toFixed(1)}px, 0)`;
            act1El.style.pointerEvents = op1 > 0.35 ? 'auto' : 'none';
          }

          // Act 2 (Right side): gentle fade-in (0.20 -> 0.42), gentle exit (0.54 -> 0.74)
          const in2 = smoothStepLocal(0.2, 0.42, clampP);
          const out2 = smoothStepLocal(0.54, 0.74, clampP);
          const op2 = in2 * (1 - out2);
          const act2El = workflowActRefs.current[1];
          if (act2El) {
            const tx2 = (1 - in2) * 24 + out2 * 22;
            const ty2 = (1 - in2) * 18 - out2 * 20;
            act2El.style.opacity = op2.toFixed(4);
            act2El.style.transform = `translate3d(${tx2.toFixed(1)}px, ${ty2.toFixed(1)}px, 0)`;
            act2El.style.pointerEvents = op2 > 0.35 ? 'auto' : 'none';
          }

          // Act 3 (Left side): gentle emergence (0.64 -> 0.86)
          const in3 = smoothStepLocal(0.64, 0.86, clampP);
          const op3 = in3;
          const act3El = workflowActRefs.current[2];
          if (act3El) {
            const tx3 = -(1 - in3) * 24;
            const ty3 = (1 - in3) * 18;
            act3El.style.opacity = op3.toFixed(4);
            act3El.style.transform = `translate3d(${tx3.toFixed(1)}px, ${ty3.toFixed(1)}px, 0)`;
            act3El.style.pointerEvents = op3 > 0.35 ? 'auto' : 'none';
          }

          const nextStep = clampP < 0.28 ? 0 : clampP < 0.7 ? 1 : 2;
          if (nextStep !== activeWorkflowStepRef.current) {
            activeWorkflowStepRef.current = nextStep;
            setActiveWorkflowIdx(nextStep);
          }
        },
        initialTransitionPhaseRef.current,
        (nextEvents) => {
          const prev = choreoEventsRef.current;
          if (
            prev.resultsDripped !== nextEvents.resultsDripped ||
            prev.resultsDripOut !== nextEvents.resultsDripOut ||
            prev.core4Dripped !== nextEvents.core4Dripped ||
            prev.core4DripOut !== nextEvents.core4DripOut ||
            prev.workflow01Dripped !== nextEvents.workflow01Dripped ||
            prev.faqTitleDripped !== nextEvents.faqTitleDripped
          ) {
            choreoEventsRef.current = nextEvents;
            setChoreoEvents(nextEvents);
          }
        },
      );
    }
    if (portalEl && !portalAgentEngineRef.current) {
      portalAgentEngineRef.current = mountLuoshuAgentWorld(portalEl, 'portal');
      // Start paused until portal opens
      portalAgentEngineRef.current.updateState({ paused: true });
    }

    return () => {
      heroAgentEngineRef.current?.dispose();
      heroAgentEngineRef.current = null;
      portalAgentEngineRef.current?.dispose();
      portalAgentEngineRef.current = null;
    };
  }, [subView]);

  // Feed cached DOM section boundary offsets & continuous window.scrollY into the global 3D engine
  useEffect(() => {
    if (subView !== 'banner') return;

    const pushMetrics = () => {
      heroAgentEngineRef.current?.updateScrollMetrics({
        scrollY: window.scrollY || window.pageYOffset || 0,
        viewportHeight: window.innerHeight || 1,
        viewportWidth: window.innerWidth || 1,
        ...cachedAnchorsRef.current,
      });
    };

    const measureAnchors = () => {
      const sy = window.scrollY || window.pageYOffset || 0;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 860;
      const heroRect = heroBlockRef.current?.getBoundingClientRect();
      const resultsRect = resultsSectionRef.current?.getBoundingClientRect();
      const resultsCardRect = resultsCardRef.current?.getBoundingClientRect();
      const coreRect = coreSectionRef.current?.getBoundingClientRect();
      const core4Rect = coreCard4Ref.current?.getBoundingClientRect();
      const wfRect = workflowTrackRef.current?.getBoundingClientRect();
      const d1Rect = darkBand1Ref.current?.getBoundingClientRect();
      const d2Rect = darkBand2Ref.current?.getBoundingClientRect();
      const faqRect = faqFirstTitleRef.current?.getBoundingClientRect();
      const faqTextRect = faqFirstTitleTextRef.current?.getBoundingClientRect();

      const resultsTop = resultsRect ? resultsRect.top + sy : vh;
      const resultsBottom = resultsRect ? resultsRect.bottom + sy : vh * 1.55;
      const coreTop = coreRect ? coreRect.top + sy : vh * 1.55;
      const coreBottom = coreRect ? coreRect.bottom + sy : vh * 2.15;

      cachedAnchorsRef.current = {
        heroBottom: heroRect ? heroRect.bottom + sy : vh,
        resultsTopDocY: resultsTop,
        resultsBottomDocY: resultsBottom,
        resultsCardTopDocY: resultsCardRect
          ? resultsCardRect.top + sy
          : resultsTop + 60,
        resultsCardBottomDocY: resultsCardRect
          ? resultsCardRect.bottom + sy
          : resultsBottom - 40,
        resultsCardCenterXFrac: resultsCardRect
          ? (resultsCardRect.left + resultsCardRect.width * 0.5) / vw
          : 0.68,
        coreTopDocY: coreTop,
        coreBottomDocY: coreBottom,
        core4TopDocY: core4Rect ? core4Rect.top + sy : coreTop + 120,
        core4BottomDocY: core4Rect ? core4Rect.bottom + sy : coreBottom - 40,
        core4CenterXFrac: core4Rect
          ? (core4Rect.left + core4Rect.width * 0.5) / vw
          : 0.82,
        workflowTop: wfRect ? wfRect.top + sy : vh * 2.15,
        workflowBottom: wfRect ? wfRect.bottom + sy : vh * 4.1,
        dark1Top: d1Rect ? d1Rect.top + sy : vh * 4.3,
        dark1Bottom: d1Rect ? d1Rect.bottom + sy : vh * 5.8,
        dark2Top: d2Rect ? d2Rect.top + sy : vh * 5.8,
        dark2Bottom: d2Rect ? d2Rect.bottom + sy : vh * 7.0,
        faqTitleTopDocY: faqRect ? faqRect.top + sy : vh * 7.2,
        faqTitleCenterYDocY: faqTextRect
          ? faqTextRect.top + faqTextRect.height * 0.5 + sy
          : faqRect
            ? faqRect.top + 18 + sy
            : vh * 7.2 + 18,
        faqTitleCenterXFrac: faqTextRect
          ? (faqTextRect.left + faqTextRect.width * 0.5) / vw
          : faqRect
            ? (faqRect.left + Math.min(120, faqRect.width * 0.2)) / vw
            : 0.48,
      };
      pushMetrics();
    };

    measureAnchors();
    const rafInit = requestAnimationFrame(measureAnchors);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && bannerRootRef.current) {
      ro = new ResizeObserver(measureAnchors);
      ro.observe(bannerRootRef.current);
    }

    window.addEventListener('scroll', pushMetrics, { passive: true });
    window.addEventListener('resize', measureAnchors, { passive: true });

    return () => {
      cancelAnimationFrame(rafInit);
      ro?.disconnect();
      window.removeEventListener('scroll', pushMetrics);
      window.removeEventListener('resize', measureAnchors);
    };
  }, [subView]);

  // Keep WebGL pause states mutually exclusive where possible for crisp frame pacing
  useEffect(() => {
    if (subView !== 'banner') return;
    const heroActive =
      portalPhase === 'hero' ||
      portalPhase === 'aggregating' ||
      portalPhase === 'collapsing';
    const portalActive =
      portalPhase === 'expanding' ||
      portalPhase === 'vial' ||
      portalPhase === 'collapsing';

    heroAgentEngineRef.current?.updateState({
      mode: 'hero',
      paused: !heroActive,
      reducedMotion,
      transitionPhase,
    });
    portalAgentEngineRef.current?.updateState({
      mode: 'portal',
      paused: !portalActive,
      reducedMotion,
    });
  }, [subView, portalPhase, reducedMotion, transitionPhase]);

  // Clear button hover state whenever leaving banner hero interactive mode
  useEffect(() => {
    if (subView !== 'banner' || portalPhase !== 'hero') {
      setButtonHovered(false);
    }
  }, [subView, portalPhase]);

  // Apply Hero idle parallax & reset Hero transform styles cleanly when phase resets
  useEffect(() => {
    if (subView !== 'banner' || portalPhase !== 'hero') return;

    const px = reducedMotion ? 0 : parallaxRef.current.x * -20;
    const py = reducedMotion ? 0 : parallaxRef.current.y * -14;

    if (heroTextLayerRef.current) {
      heroTextLayerRef.current.style.opacity = '1';
      heroTextLayerRef.current.style.transform = `translate3d(${px}px, ${py}px, 0) scale(1)`;
    }
    if (heroBgLayerRef.current) {
      heroBgLayerRef.current.style.opacity = '1';
      heroBgLayerRef.current.style.transform = 'scale(1)';
    }
    if (portalOverlayRef.current) {
      portalOverlayRef.current.style.clipPath = 'circle(0px at 50% 50%)';
    }
    if (portalInnerScaleRef.current) {
      portalInnerScaleRef.current.style.transform = 'scale(0.55)';
    }
    if (cursorRingRef.current) {
      cursorRingRef.current.style.transform = `translate3d(${cursorPosRef.current.x}px, ${cursorPosRef.current.y}px, 0) translate(-50%, -50%) scaleY(1)`;
      cursorRingRef.current.style.background = 'transparent';
      cursorRingRef.current.style.borderColor = 'rgba(255, 255, 255, 0.88)';
      cursorRingRef.current.style.boxShadow = 'none';
    }
  }, [subView, portalPhase, reducedMotion]);

  const handleHeroPointerMove = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (portalPhase !== 'hero') return;
      if (e.pointerType === 'mouse') {
        setCursorVisible(true);
      }

      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      cursorPosRef.current = { x: e.clientX, y: e.clientY };

      if (cursorRingRef.current) {
        cursorRingRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }

      if (reducedMotion) return;

      const nx = (e.clientX / vw) * 2 - 1;
      const ny = (e.clientY / vh) * 2 - 1;
      parallaxRef.current = { x: nx, y: ny };

      if (heroTextLayerRef.current) {
        heroTextLayerRef.current.style.transform = `translate3d(${nx * -20}px, ${ny * -14}px, 0) scale(1)`;
      }
      heroAgentEngineRef.current?.updateState({
        parallaxX: nx,
        parallaxY: ny,
      });
    },
    [portalPhase, reducedMotion],
  );

  // Trigger Forward Portal Sequence (0 ~ 0.36s capsule flight -> 0.36s ~ 1.4s circular portal)
  const triggerForwardPortal = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      if (portalPhase !== 'hero') return;
      cancelAnimationFrame(portalRafRef.current);

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const centerX = vw * 0.5;
      const centerY = vh * 0.5;
      const startX = e.clientX || centerX;
      const startY = e.clientY || centerY;
      const maxRadius = Math.hypot(centerX, centerY) + 32;

      portalAgentEngineRef.current?.resetInspectRotation();

      if (reducedMotion) {
        if (heroTextLayerRef.current) {
          heroTextLayerRef.current.style.opacity = '0.56';
        }
        if (portalOverlayRef.current) {
          portalOverlayRef.current.style.clipPath = `circle(${maxRadius}px at 50% 50%)`;
        }
        if (portalInnerScaleRef.current) {
          portalInnerScaleRef.current.style.transform = 'scale(1)';
        }
        setPortalPhase('vial');
        return;
      }

      setPortalPhase('aggregating');
      const startTime = performance.now();
      const aggDuration = 360; // 0 ~ 0.36s
      const portalDuration = 1040; // 0.36s ~ 1.4s

      let expandedStarted = false;

      const step = (now: number) => {
        const elapsed = now - startTime;

        if (elapsed <= aggDuration) {
          const u = Math.min(1, elapsed / aggDuration);
          const eased = sampleCubicBezier(0.45, 0, 0.25, 1, u);

          const cx = startX + (centerX - startX) * eased;
          const cy = startY + (centerY - startY) * eased;
          // Stretch vertically into capsule mid-flight (22px -> 42px -> 22px)
          const stretch = Math.sin(u * Math.PI);
          const capsuleH = 22 + 20 * stretch;
          const fillOpacity = Math.min(1, u * 1.35);

          if (cursorRingRef.current) {
            const scaleY = capsuleH / 22;
            cursorRingRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%) scaleY(${scaleY.toFixed(4)})`;
            cursorRingRef.current.style.background = `linear-gradient(155deg, rgba(81, 209, 209, ${fillOpacity}), rgba(140, 138, 238, ${fillOpacity}))`;
            cursorRingRef.current.style.borderColor =
              'rgba(168, 166, 255, 0.95)';
            cursorRingRef.current.style.boxShadow = `0 0 ${18 * fillOpacity}px rgba(81, 209, 209, ${0.75 * fillOpacity})`;
          }

          portalRafRef.current = requestAnimationFrame(step);
          return;
        }

        if (!expandedStarted) {
          expandedStarted = true;
          setPortalPhase('expanding');
        }

        const pElapsed = elapsed - aggDuration;
        const rawT = Math.min(1, pElapsed / portalDuration);
        // Exact requested easing: cubic-bezier(0.6, 0, 0.18, 1)
        const eased = sampleCubicBezier(0.6, 0, 0.18, 1, rawT);

        // Keep Hero typography softly legible behind the translucent 3D agent portal
        const outScale = 1 - 0.04 * eased;
        const outOpacity = 1 - 0.44 * eased;
        if (heroTextLayerRef.current) {
          heroTextLayerRef.current.style.transform = `translate3d(${parallaxRef.current.x * -20 * (1 - eased)}px, ${parallaxRef.current.y * -14 * (1 - eased)}px, 0) scale(${outScale.toFixed(4)})`;
          heroTextLayerRef.current.style.opacity = `${outOpacity.toFixed(4)}`;
        }
        if (heroBgLayerRef.current) {
          heroBgLayerRef.current.style.transform = `scale(${(1 + 0.14 * eased).toFixed(4)})`;
          heroBgLayerRef.current.style.opacity = `${Math.max(0.14, 1 - 0.86 * eased).toFixed(4)}`;
        }

        // Incoming 3D Portal: clip-path circle(11px -> maxRadius at P) + scale(0.55 -> 1)
        const radius = 11 + (maxRadius - 11) * eased;
        const inScale = 0.55 + 0.45 * eased;

        if (portalOverlayRef.current) {
          portalOverlayRef.current.style.clipPath = `circle(${radius.toFixed(1)}px at 50% 50%)`;
        }
        if (portalInnerScaleRef.current) {
          portalInnerScaleRef.current.style.transform = `scale(${inScale.toFixed(4)})`;
        }

        if (rawT < 1) {
          portalRafRef.current = requestAnimationFrame(step);
        } else {
          setPortalPhase('vial');
        }
      };

      portalRafRef.current = requestAnimationFrame(step);
    },
    [portalPhase, reducedMotion],
  );

  // Reverse Circular Portal back to Banner
  const triggerReversePortal = useCallback(() => {
    if (portalPhase !== 'vial') return;
    cancelAnimationFrame(portalRafRef.current);

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const maxRadius = Math.hypot(vw * 0.5, vh * 0.5) + 32;

    if (reducedMotion) {
      if (portalOverlayRef.current) {
        portalOverlayRef.current.style.clipPath = 'circle(0px at 50% 50%)';
      }
      if (heroTextLayerRef.current) {
        heroTextLayerRef.current.style.opacity = '1';
        heroTextLayerRef.current.style.transform = 'scale(1)';
      }
      setPortalPhase('hero');
      return;
    }

    setPortalPhase('collapsing');
    const startTime = performance.now();
    const duration = 1040;

    const step = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / duration);
      const eased = sampleCubicBezier(0.6, 0, 0.18, 1, rawT);
      const inv = 1 - eased;

      // Incoming portal shrinks back to center P (maxRadius -> 0) & scale(1 -> 0.55)
      const radius = maxRadius * inv;
      const inScale = 0.55 + 0.45 * inv;
      if (portalOverlayRef.current) {
        portalOverlayRef.current.style.clipPath = `circle(${radius.toFixed(1)}px at 50% 50%)`;
      }
      if (portalInnerScaleRef.current) {
        portalInnerScaleRef.current.style.transform = `scale(${inScale.toFixed(4)})`;
      }

      // Restore Banner typography from translucent background state back to 1.0 (smoothly restoring parallax offset)
      const backScale = 1 - 0.04 * inv;
      const backOpacity = 0.56 + 0.44 * eased;
      const backPx = parallaxRef.current.x * -20 * eased;
      const backPy = parallaxRef.current.y * -14 * eased;
      if (heroTextLayerRef.current) {
        heroTextLayerRef.current.style.transform = `translate3d(${backPx.toFixed(2)}px, ${backPy.toFixed(2)}px, 0) scale(${backScale.toFixed(4)})`;
        heroTextLayerRef.current.style.opacity = `${backOpacity.toFixed(4)}`;
      }
      if (heroBgLayerRef.current) {
        heroBgLayerRef.current.style.transform = `scale(${(1 + 0.14 * inv).toFixed(4)})`;
        heroBgLayerRef.current.style.opacity = `${(0.14 + 0.86 * eased).toFixed(4)}`;
      }

      if (rawT < 1) {
        portalRafRef.current = requestAnimationFrame(step);
      } else {
        setPortalPhase('hero');
      }
    };

    portalRafRef.current = requestAnimationFrame(step);
  }, [portalPhase, reducedMotion]);

  // Clean click-vs-drag check inside fullscreen 3D vial portal
  const handlePortalPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      portalPointerDownRef.current = { x: e.clientX, y: e.clientY };
    },
    [],
  );

  const handlePortalPointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const down = portalPointerDownRef.current;
      portalPointerDownRef.current = null;
      if (!down || portalPhase !== 'vial') return;
      const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (dist < 6) {
        cursorPosRef.current = { x: e.clientX, y: e.clientY };
        setCursorVisible(e.pointerType === 'mouse');
        triggerReversePortal();
      }
    },
    [portalPhase, triggerReversePortal],
  );

  const handleJumpToWorkflowStep = useCallback(
    (stepIdx: number) => {
      const trackEl = workflowTrackRef.current;
      if (!trackEl) return;
      const sy = window.scrollY || window.pageYOffset || 0;
      const vh = window.innerHeight || 860;
      const rect = trackEl.getBoundingClientRect();
      const topDoc = rect.top + sy;
      const stickyTravel = Math.max(1, rect.height - vh);
      const targetFractions = [0.02, 0.48, 0.92];
      const frac = targetFractions[stepIdx] ?? 0.02;
      window.scrollTo({
        top: topDoc + stickyTravel * frac,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion],
  );

  // Strict isolated button action -> enter Light-Mode Workbench directly
  const handleEnterWorkbench = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      cancelAnimationFrame(portalRafRef.current);
      setButtonHovered(false);
      setCursorVisible(false);
      setPortalPhase('hero');
      setSubView('workbench');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  // Enter Light-Mode Workbench pre-focused on a chosen preset, optional query, & optional citation
  const handleLaunchPresetWorkbench = useCallback(
    (preset: LuoshuPreset, evidenceCode?: string, customText?: string) => {
      cancelAnimationFrame(portalRafRef.current);
      setButtonHovered(false);
      setCursorVisible(false);
      setPortalPhase('hero');
      setActivePresetId(preset.id);
      setQueryInput(customText?.trim() || preset.question);
      setCustomBannerNote(
        customText?.trim()
          ? `已带入研究问题「${customText.trim()}」并关联以下可溯源证据。`
          : null,
      );
      setSelectedEvidenceCode(
        evidenceCode ?? preset.evidenceItems[0]?.code ?? '',
      );
      setRevealedFollowUps([0]);
      setSubmittedTicketId(null);
      setSubView('workbench');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  // Workbench handlers
  const handleSelectPreset = (preset: LuoshuPreset) => {
    setActivePresetId(preset.id);
    setQueryInput(preset.question);
    setCustomBannerNote(null);
    setSelectedEvidenceCode(preset.evidenceItems[0]?.code ?? '');
    setRevealedFollowUps([0]);
    setSubmittedTicketId(null);
  };

  const handleQuerySubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed) return;

    const lower = trimmed.toLowerCase();
    let matched = activePreset;
    if (lower.includes('专利') || lower.includes('fto') || lower.includes('权利要求')) {
      matched = LUOSHU_PRESETS.find((p) => p.id === 'fto') ?? activePreset;
    } else if (
      lower.includes('注册') ||
      lower.includes('审评') ||
      lower.includes('批准')
    ) {
      matched = LUOSHU_PRESETS.find((p) => p.id === 'regulatory') ?? activePreset;
    } else if (
      lower.includes('双抗') ||
      lower.includes('方案') ||
      lower.includes('停药')
    ) {
      matched = LUOSHU_PRESETS.find((p) => p.id === 'clinical') ?? activePreset;
    } else if (
      lower.includes('立项') ||
      lower.includes('候选') ||
      lower.includes('临床')
    ) {
      matched = LUOSHU_PRESETS.find((p) => p.id === 'evaluation') ?? activePreset;
    }

    setActivePresetId(matched.id);
    setSelectedEvidenceCode(matched.evidenceItems[0]?.code ?? '');
    setRevealedFollowUps([0]);
    setSubmittedTicketId(null);
    setCustomBannerNote(
      `已围绕「${trimmed}」穿透关联 ${matched.evidenceItems.length} 类原始医药证据，并生成待复核问题清单。`,
    );
  };

  const handleRevealFollowUp = (idx: number) => {
    setRevealedFollowUps((prev) =>
      prev.includes(idx) ? prev : [...prev, idx],
    );
  };

  const handleSubmitHandoff = () => {
    const serial = Math.floor(1000 + Math.random() * 8999);
    setSubmittedTicketId(`LR-2026-${serial}`);
  };

  const activeCitationDetail = useMemo(() => {
    const item =
      activePreset.evidenceItems.find(
        (ev) => ev.code === selectedEvidenceCode,
      ) ?? activePreset.evidenceItems[0];
    const meta = item ? CITATION_META[item.code] : undefined;
    return { item, meta };
  }, [activePreset, selectedEvidenceCode]);

  const foregroundTransitionStyle: CSSProperties =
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

  // ---------------------------------------------------------------------------
  // VIEW B: 「智能体实战演示」 DEEP-SEA FROSTED WORKBENCH (Unified with Homepage Ch.02)
  // ---------------------------------------------------------------------------
  if (subView === 'workbench') {
    return (
      <div
        style={foregroundTransitionStyle}
        className="min-h-screen bg-[radial-gradient(ellipse_95%_85%_at_18%_12%,#122349_0%,#0B2039_54%,#0D182D_100%)] text-slate-100 pt-24 pb-20"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-10 space-y-8">
          {/* Top Context & Navigation Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/12">
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setButtonHovered(false);
                  setCursorVisible(false);
                  setSubView('banner');
                  setPortalPhase('hero');
                }}
                className="aimed-press inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-100 hover:text-white bg-white/[0.06] hover:bg-white/[0.1] border border-white/20 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[#51D1D1]" />
                <span>返回智能体概览</span>
              </button>

              <div className="space-y-1">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                    aria-hidden="true"
                  />
                  <span>AIMed 智能体工作台 · 实战演示</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  面向医药研究的证据检索与协同复核
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenModal({ kind: 'data' })}
                className="aimed-press inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:text-[#C9C7FF] bg-white/[0.06] hover:bg-white/[0.1] border border-white/20 hover:border-[#8C8AEE]/50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 text-[#51D1D1]" />
                <span>查看数据底座覆盖</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ kind: 'demo' })}
                className="aimed-press inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-[#06182C] bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>预约团队演示</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scenario Tabs + Live Query Bar */}
          <section className="glass-panel-strong rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {LUOSHU_PRESETS.map((preset) => {
                  const selected = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`aimed-press px-4 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer border ${
                        selected
                          ? 'bg-[#0B2039]/90 text-white border-[#51D1D1]/60'
                          : 'bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08] border-white/12'
                      }`}
                    >
                      {preset.tag}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-mono text-slate-300 tabular-nums">
                已接入 8 大医药数据底座 · 证据链可溯源
              </span>
            </div>

            <form
              onSubmit={handleQuerySubmit}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="relative flex-1">
                <FileSearch className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="输入医药研究问题（如：对比同靶点 III 期试验终点 / 排查欧盟制剂 FTO 权利要求）"
                  className="w-full h-11 pl-11 pr-4 text-sm text-white placeholder:text-slate-400 bg-[#05101E]/90 border border-[#51D1D1]/25 rounded-xl focus:outline-none focus:border-[#51D1D1]/70 transition-[border-color] duration-150"
                />
              </div>
              <button
                type="submit"
                className="aimed-press h-11 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#06182C] bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>生成可追溯证据</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {customBannerNote && (
              <div
                key={customBannerNote}
                className="aimed-enter-surface px-4 py-3 bg-[#51D1D1]/10 border border-[#51D1D1]/35 rounded-xl text-xs sm:text-sm text-[#A7F3D0] flex items-center gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[#51D1D1] shrink-0" />
                <span>{customBannerNote}</span>
              </div>
            )}
          </section>

          {/* Main Asymmetric Grid: Evidence Canvas (8 cols) + Human Handoff Rail (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Main Research & Evidence Area */}
            <div className="lg:col-span-8 space-y-6">
              {/* Synthesis Conclusion */}
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#51D1D1]">
                    证据聚合结论 · {activePreset.tag}
                  </span>
                  <span className="text-xs font-mono text-slate-300 tabular-nums">
                    核验依据：{activePreset.evidenceItems.length} 条原始引用
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {activePreset.answerTitle}
                </h2>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {activePreset.summary}
                </p>
              </div>

              {/* Clickable Evidence Chain + Inline Original Citation Drawer */}
              <div className="glass-panel-strong rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-[#51D1D1]" />
                    <span>关联证据与原始出处（点击条目核对原文摘录）</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {activePreset.evidenceItems.map((ev) => {
                    const isSelected =
                      ev.code === activeCitationDetail.item?.code;
                    return (
                      <button
                        key={ev.code}
                        type="button"
                        onClick={() => setSelectedEvidenceCode(ev.code)}
                        className={`aimed-press text-left p-4 rounded-xl border cursor-pointer space-y-2 ${
                          isSelected
                            ? 'bg-[#0B2039]/90 border-[#51D1D1]/60'
                            : 'bg-white/[0.04] border-white/12 hover:bg-white/[0.07] hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#51D1D1]">
                          {ev.sourceType}
                        </div>
                        <div className="text-sm font-mono font-semibold text-white tabular-nums">
                          {ev.code}
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {ev.detail}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Source Citation Inspection Panel */}
                {activeCitationDetail.item && (
                  <div
                    key={activeCitationDetail.item.code}
                    className="aimed-enter-surface p-5 bg-[#05101E]/85 border border-white/12 rounded-xl space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-mono text-white font-semibold">
                        <ShieldCheck className="w-4 h-4 text-[#51D1D1]" />
                        <span>
                          原始出处核对 · {activeCitationDetail.item.code}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-slate-300 tabular-nums">
                        {activeCitationDetail.meta?.registry ??
                          activeCitationDetail.item.sourceType}{' '}
                        · 更新{' '}
                        {activeCitationDetail.meta?.updatedAt ?? '2026-01'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-100 leading-relaxed">
                      “
                      {activeCitationDetail.meta?.excerpt ??
                        activeCitationDetail.item.detail}
                      ”
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs font-medium text-[#A7F3D0]">
                      <span>
                        {activeCitationDetail.meta?.confidence ??
                          '原始档案已定位'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenModal({ kind: 'demo' })}
                        className="aimed-press inline-flex items-center gap-1.5 text-[#51D1D1] hover:text-[#A8A6FF] cursor-pointer whitespace-nowrap"
                      >
                        <span>在完整工作台打开原文附件</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Follow-Up Questions */}
              <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="text-sm sm:text-base font-semibold text-white">
                  围绕当前问题继续深挖
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {activePreset.followUps.map((fu, idx) => {
                    const isOpen = revealedFollowUps.includes(idx);
                    return (
                      <button
                        key={fu.prompt}
                        type="button"
                        onClick={() => handleRevealFollowUp(idx)}
                        className={`aimed-press px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border cursor-pointer ${
                          isOpen
                            ? 'bg-[#51D1D1]/15 text-[#A7F3D0] border-[#51D1D1]/50'
                            : 'bg-white/[0.04] text-slate-200 hover:bg-white/[0.08] border-white/12'
                        }`}
                      >
                        + {fu.prompt}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3 pt-2">
                  {revealedFollowUps.map((idx) => {
                    const fu = activePreset.followUps[idx];
                    if (!fu) return null;
                    return (
                      <div
                        key={fu.prompt}
                        className="aimed-enter-surface p-4 sm:p-5 bg-[#05101E]/75 border border-white/12 rounded-xl space-y-2"
                      >
                        <div className="text-xs font-semibold text-[#51D1D1]">
                          追问：{fu.prompt}
                        </div>
                        <p className="text-sm text-slate-100 leading-relaxed">
                          {fu.reply}
                        </p>
                        <div className="text-xs font-mono text-slate-300">
                          引用来源：{fu.citation}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Sidebar: Specialist Handoff & Human Verification Checklist */}
            <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <div className="glass-panel-strong rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#51D1D1]">
                    <ClipboardCheck className="w-4 h-4" />
                    <span>人工复核清单</span>
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    将待核问题交给专业人员
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    勾选需由医学、专利或注册专家二次确认的条目，并附上团队说明。
                  </p>
                </div>

                <div className="space-y-2.5">
                  {activePreset.recheckItems.map((item) => {
                    const checked = Boolean(checkedRecheckItems[item]);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setCheckedRecheckItems((prev) => ({
                            ...prev,
                            [item]: !prev[item],
                          }))
                        }
                        className={`aimed-press w-full text-left p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer ${
                          checked
                            ? 'bg-[#51D1D1]/12 border-[#51D1D1]/50'
                            : 'bg-white/[0.04] border-white/12 hover:bg-white/[0.08]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-[background-color,border-color,color] duration-150 ${
                            checked
                              ? 'bg-[#51D1D1] border-[#51D1D1] text-[#06182C]'
                              : 'bg-transparent border-white/30'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="luoshu-handoff-note"
                    className="block text-xs font-medium text-slate-200"
                  >
                    补充背景或项目截止日期（选填）
                  </label>
                  <textarea
                    id="luoshu-handoff-note"
                    rows={3}
                    value={handoffNote}
                    onChange={(e) => setHandoffNote(e.target.value)}
                    placeholder="例如：请专利顾问重点复核欧盟国家阶段权利要求 1 粒径限制..."
                    className="w-full p-3 text-xs sm:text-sm text-white placeholder:text-slate-400 bg-[#05101E]/90 border border-white/15 rounded-xl focus:outline-none focus:border-[#51D1D1]/70 transition-[border-color] duration-150 resize-none"
                  />
                </div>

                {submittedTicketId ? (
                  <div className="aimed-enter-surface p-4 bg-[#51D1D1]/12 border border-[#51D1D1]/40 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#A7F3D0]">
                      <CheckCircle2 className="w-4 h-4 text-[#51D1D1]" />
                      <span>已转交对应专业人员复核</span>
                    </div>
                    <p className="text-xs font-mono text-white tabular-nums">
                      复核工单编号：{submittedTicketId}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitHandoff}
                    className="aimed-press w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#06182C] bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] rounded-lg cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>提交待核问题清单</span>
                  </button>
                )}

                <div className="pt-3 border-t border-white/12 text-xs text-slate-300 flex items-center justify-between">
                  <span>需定制私有知识库对接？</span>
                  <button
                    type="button"
                    onClick={() => onOpenModal({ kind: 'demo' })}
                    className="aimed-press text-[#51D1D1] hover:text-[#A8A6FF] font-medium cursor-pointer"
                  >
                    预约团队演示
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // VIEW A: 「AIMed 智能体」 UNIFIED DEEP-SEA HERO + 3D FLUID AGENT + BENTO SECTIONS
  // ---------------------------------------------------------------------------
  const isPortalVisible =
    portalPhase === 'expanding' ||
    portalPhase === 'vial' ||
    portalPhase === 'collapsing';

  const isBannerPointerActive = portalPhase === 'hero';

  return (
    <div
      ref={bannerRootRef}
      className="relative w-full bg-[radial-gradient(ellipse_95%_85%_at_18%_12%,#122349_0%,#0B2039_54%,#0D182D_100%)] text-slate-100"
    >
      {/* =====================================================================
          SINGLE GLOBAL FIXED 3D FLUID AGENT CANVAS (pointer-events-none)
          root deep-sea backdrop -> global fluid orb z-10 -> interactive copy/cards z-20
         ===================================================================== */}
      <div
        ref={heroBgLayerRef}
        aria-hidden="true"
        className="fixed inset-0 z-10 pointer-events-none will-change-transform origin-center"
      >
        <div ref={heroCanvasContainerRef} className="w-full h-full" />
      </div>

      {/* =====================================================================
          FIRST SCREEN: FULL-VIEWPORT DARK HERO + 3D FLUID AGENT + PORTAL
         ===================================================================== */}
      <div
        ref={heroBlockRef}
        style={foregroundTransitionStyle}
        className="relative w-full pt-[68px] overflow-x-clip select-none"
      >
        {/* 1. OUTGOING / IDLE HERO BANNER LAYER (Clicks anywhere except buttons launch portal) */}
        <section
          ref={heroSectionRef}
          aria-label="AIMed 智能体 概览"
          onPointerMove={handleHeroPointerMove}
          onPointerLeave={() => setCursorVisible(false)}
          onClick={triggerForwardPortal}
          className={`relative z-20 min-h-[92vh] w-full flex items-center px-5 md:px-10 py-12 md:py-16 ${
            isBannerPointerActive ? 'cursor-none' : 'pointer-events-none'
          }`}
        >
          {/* Left-Aligned 12-Col Editorial Hero Copy Matching Homepage Chapter 01 (-20px idle parallax) */}
          <div
            ref={heroTextLayerRef}
            className="relative z-20 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center will-change-transform origin-center"
          >
            <div className="lg:col-span-6">
              <div className="flex items-center gap-3 text-xs sm:text-sm font-medium tracking-wide text-[#51D1D1]">
                <span
                  className="inline-block w-6 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <span>AIMed · 医药智能操作系统</span>
              </div>

              <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight text-white leading-[1.14] [text-wrap:balance]">
                面向医药研究的智能体
              </h1>

              <p className="mt-6 text-sm sm:text-base lg:text-[17px] text-slate-100 leading-relaxed max-w-xl">
                AIMed 智能体以 AIMed 的医药知识数据为基础，将药物、化合物、生物序列、临床试验、专利、生物活性和文献关联起来。您可以围绕研究问题查看相关证据，沿引用核对资料出处，并把待核问题交给专业人员。
              </p>

              {/* Action Buttons matching Homepage Chapter 01 sizing & rhythm */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onPointerEnter={() => setButtonHovered(true)}
                  onPointerLeave={() => setButtonHovered(false)}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleEnterWorkbench}
                  className="aimed-press px-6 py-3 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  查看智能体实战演示
                </button>
                <button
                  type="button"
                  onPointerEnter={() => setButtonHovered(true)}
                  onPointerLeave={() => setButtonHovered(false)}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setButtonHovered(false);
                    setCursorVisible(false);
                    onOpenModal({ kind: 'demo' });
                  }}
                  className="aimed-press px-5 py-3 text-sm font-medium text-white hover:text-[#C9C7FF] border border-white/30 hover:border-[#8C8AEE]/65 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  预约产品演示
                </button>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-6 h-[440px]" />
          </div>
        </section>

        {/* 2. CUSTOM CURSOR RING / AGGREGATING CAPSULE (22x22px -> 42px vertical stretch -> screen center P) */}
        {(portalPhase === 'hero' || portalPhase === 'aggregating') && (
          <div
            ref={cursorRingRef}
            aria-hidden="true"
            className={`fixed top-0 left-0 z-50 rounded-full border-[1.5px] border-white/90 pointer-events-none transition-opacity duration-150 will-change-transform ${
              portalPhase === 'aggregating'
                ? 'opacity-100'
                : cursorVisible && !buttonHovered
                  ? 'opacity-100'
                  : 'opacity-0'
            }`}
            style={{ width: 22, height: 22 }}
          />
        )}

        {/* 3. INCOMING CIRCULAR PORTAL LAYER (TRANSPARENT BACKDROP SO TYPOGRAPHY REMAINS VISIBLE) */}
        <div
          ref={portalOverlayRef}
          aria-label="纯享三维流体智能体空间"
          onPointerDown={handlePortalPointerDown}
          onPointerUp={handlePortalPointerUp}
          className={`fixed inset-0 z-50 bg-[#0B2039]/14 will-change-[clip-path] ${
            isPortalVisible
              ? 'pointer-events-auto cursor-grab active:cursor-grabbing'
              : 'pointer-events-none'
          }`}
          style={{ clipPath: 'circle(0px at 50% 50%)' }}
        >
          <div
            ref={portalInnerScaleRef}
            className="w-full h-full will-change-transform origin-center"
            style={{ transform: 'scale(0.55)' }}
          >
            <div ref={portalCanvasContainerRef} className="w-full h-full" />
          </div>
        </div>
      </div>

      {/* =====================================================================
          BELOW HERO: 了解智能体的结果 + 核心能力 + 工作流程 + 研究提问 + 信任安全 + 示例 + CTA + FAQ
          Unified Deep-Sea Frosted Glass System Matching Confirmed Homepage Design
         ===================================================================== */}
      <div style={foregroundTransitionStyle} className="relative overflow-x-clip">
        {/* -------------------------------------------------------------------
            SECTION 1: 了解智能体的结果（5+7 左右布局 + 深海磨砂主指标卡）
           ------------------------------------------------------------------- */}
        <section
          ref={resultsSectionRef}
          aria-label="了解智能体的结果"
          className="relative z-20 min-h-screen flex items-center py-16 md:py-20 max-w-7xl mx-auto px-5 md:px-10"
        >
          {(() => {
            const shown = resultsRevealed || reducedMotion;
            const staggerStyle = (layer: number) => ({
              opacity: shown ? 1 : 0,
              transform: shown ? 'translateX(0px)' : 'translateX(-24px)',
              transition: reducedMotion
                ? 'none'
                : `transform 640ms cubic-bezier(0.22, 1, 0.36, 1) ${layer * 100}ms, opacity 580ms cubic-bezier(0.22, 1, 0.36, 1) ${layer * 100}ms`,
            });

            return (
              <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Left Column: Editorial Lead + Inline Provenance Highlights */}
                <div className="lg:col-span-5 space-y-5">
                  <div
                    style={staggerStyle(0)}
                    className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1] will-change-[transform,opacity]"
                  >
                    <span
                      className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                      aria-hidden="true"
                    />
                    <span>了解智能体的结果</span>
                  </div>

                  <h2
                    style={staggerStyle(1)}
                    className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance] will-change-[transform,opacity]"
                  >
                    研究结果从何而来，您可以逐项核对
                  </h2>

                  <p
                    style={staggerStyle(2)}
                    className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl will-change-[transform,opacity]"
                  >
                    在研究和评审中，答案的出处和适用范围与结论本身同样重要。AIMed 智能体基于 AIMed 组织的医药资料建立关联，结果保留引用和核对时点，便于您判断哪些信息可用、哪些仍需要求证。
                  </p>

                  {/* Quiet Inline Provenance Points (No Pill Clutter) */}
                  <div
                    style={staggerStyle(3)}
                    className="pt-4 border-t border-white/12 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-200 will-change-[transform,opacity]"
                  >
                    {PROVENANCE_MICRO_TAGS.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-2 whitespace-nowrap"
                      >
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-[#51D1D1]"
                        />
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Column: Core Metric Glass Card */}
                <div className="lg:col-span-7">
                  <div
                    style={staggerStyle(3)}
                    className="will-change-[transform,opacity]"
                  >
                    <div
                      ref={resultsCardRef}
                      className={`aimed-card-interactive relative overflow-hidden glass-panel-strong rounded-2xl ${
                        choreoEvents.resultsDripped
                          ? 'aimed-card-infused animate-droplet-impact border-[#51D1D1]/70 shadow-[0_24px_68px_-14px_rgba(81,209,209,0.34)]'
                          : ''
                      }`}
                    >
                      {/* Interruptible GPU radial sheen (scale 0.95 + opacity 0 -> 1) + concentric ripples */}
                      <div
                        aria-hidden="true"
                        className={`aimed-sheen-layer pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(81,209,209,0.20)_0%,rgba(140,138,238,0.10)_42%,transparent_72%)] ${
                          choreoEvents.resultsDripped ? 'is-active' : ''
                        }`}
                      />
                      {choreoEvents.resultsDripped && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-[26%] left-1/2 w-56 h-56 rounded-full border border-[#51D1D1]/75 animate-droplet-ripple-primary"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-[26%] left-1/2 w-56 h-56 rounded-full border border-[#A8A6FF]/65 animate-droplet-ripple-secondary"
                          />
                        </>
                      )}

                      {/* Bottom edge drip-out ripple as droplet detaches toward 核心能力 04 */}
                      {choreoEvents.resultsDripOut && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-1 left-1/2 w-24 h-8 rounded-full bg-radial from-[#51D1D1]/50 to-transparent blur-[2px] animate-droplet-exit-ripple"
                        />
                      )}

                      <div className="relative z-10 p-7 sm:p-9 space-y-6">
                        <div
                          style={staggerStyle(4)}
                          className="text-4xl sm:text-5xl font-bold tracking-tight text-[#51D1D1] tabular-nums leading-tight will-change-[transform,opacity]"
                        >
                          <span className="relative inline-block">
                            <span
                              className={`transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                                choreoEvents.resultsDripped
                                  ? 'opacity-0'
                                  : 'opacity-100'
                              }`}
                            >
                              2.6 亿+ 实体对象
                            </span>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-[#51D1D1] to-[#8C8AEE] bg-clip-text text-transparent transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                                choreoEvents.resultsDripped
                                  ? 'opacity-100 drop-shadow-[0_0_16px_rgba(140,138,238,0.42)]'
                                  : 'opacity-0'
                              }`}
                            >
                              2.6 亿+ 实体对象
                            </span>
                          </span>
                        </div>

                        <p
                          style={staggerStyle(5)}
                          className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-2xl will-change-[transform,opacity]"
                        >
                          涵盖药械研究中的结构化对象。通过对象之间的关联，可以从一条研究线索继续查阅相关试验、专利、文献和注册资料。
                        </p>

                        {/* Structured Data Distribution Hairline Strip */}
                        <div
                          style={staggerStyle(6)}
                          className="pt-5 border-t border-white/12 space-y-2 will-change-[transform,opacity]"
                        >
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm font-mono tabular-nums text-[#A7F3D0] font-medium">
                            <span className="text-slate-300 font-sans font-normal">
                              涵盖：
                            </span>
                            {ENTITY_DISTRIBUTION_ITEMS.map((item, idx) => (
                              <span
                                key={item}
                                className="inline-flex items-center gap-3"
                              >
                                <span>{item}</span>
                                {idx < ENTITY_DISTRIBUTION_ITEMS.length - 1 && (
                                  <span
                                    aria-hidden="true"
                                    className="text-white/25"
                                  >
                                    ·
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                          <div className="text-xs text-slate-300">
                            AIMed 2026 年 11 月产品介绍 · 中国医药领域结构化对象，公司统计口径
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </section>
      </div>

      {/* ---------------------------------------------------------------------
          SECTION 2: 核心能力 4 列竖向卡片网格（平滑错落浮现 + 无跳跃顺滑切换）
         --------------------------------------------------------------------- */}
      <section
        ref={coreSectionRef}
        aria-label="核心能力 · 从提问到发现"
        className="relative bg-transparent text-white py-16 md:py-20 px-5 md:px-10 overflow-x-clip"
      >
        <div className="relative z-20 max-w-7xl mx-auto space-y-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
              <span
                className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                aria-hidden="true"
              />
              <span>核心能力</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
              从提问到发现
            </h2>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              从一项具体的医药研究任务出发，查找资料、建立关联、比较差异，再将结果整理成可审阅的材料。
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {CORE_VALUE_CARDS.map((card, idx) => {
              const shown = coreCardsRevealed || reducedMotion;
              const isCard4 = idx === 3;
              const isCoreInfused = choreoEvents.core4Dripped;
              const isCard4Impact = isCard4 && isCoreInfused;
              return (
                <div
                  key={card.title}
                  style={{
                    opacity: shown ? 1 : 0,
                    transform: shown
                      ? 'translate3d(0px, 0px, 0)'
                      : 'translate3d(0px, 24px, 0)',
                    transition: reducedMotion
                      ? 'none'
                      : `transform 620ms cubic-bezier(0.23, 1, 0.32, 1) ${idx * 60}ms, opacity 540ms cubic-bezier(0.23, 1, 0.32, 1) ${idx * 60}ms`,
                  }}
                  className="flex will-change-[transform,opacity]"
                >
                  <article
                    ref={isCard4 ? coreCard4Ref : undefined}
                    className={`group aimed-card-interactive aimed-hover-glow aimed-core-card relative overflow-hidden glass-panel-strong rounded-none rounded-tr-[28px] rounded-bl-[28px] p-6 sm:p-7 min-h-[260px] lg:min-h-[300px] w-full flex flex-col gap-8 ${
                      isCoreInfused
                        ? `aimed-card-infused border-[#51D1D1]/70 shadow-[0_24px_68px_-14px_rgba(81,209,209,0.34)] ${
                            isCard4Impact ? 'animate-droplet-impact' : ''
                          }`
                        : ''
                    }`}
                  >
                    {/* Stepped Geometric Architectural Corner Motif (matches Homepage Solutions card shape) */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 96 96"
                      className={`pointer-events-none absolute top-0 right-0 w-20 h-20 transition-colors duration-200 ${
                        isCoreInfused
                          ? 'text-[#51D1D1]/[0.18] group-hover:text-[#A8A6FF]/[0.26]'
                          : 'text-[#8C8AEE]/[0.11] group-hover:text-[#A8A6FF]/[0.24]'
                      }`}
                    >
                      <path
                        d="M28 0H96V68L68 68L68 28L28 28Z"
                        fill="currentColor"
                      />
                    </svg>

                    <div
                      aria-hidden="true"
                      className={`aimed-sheen-layer pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(81,209,209,0.20)_0%,rgba(140,138,238,0.10)_42%,transparent_72%)] ${
                        isCoreInfused ? 'is-active' : ''
                      }`}
                    />
                    {isCard4Impact && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-[26%] left-1/2 w-56 h-56 rounded-full border border-[#51D1D1]/75 animate-droplet-ripple-primary"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-[26%] left-1/2 w-56 h-56 rounded-full border border-[#A8A6FF]/65 animate-droplet-ripple-secondary"
                        />
                      </>
                    )}

                    {isCard4 && choreoEvents.core4DripOut && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 left-1/2 w-24 h-8 rounded-full bg-radial from-[#51D1D1]/50 to-transparent blur-[2px] animate-droplet-exit-ripple"
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="text-2xl font-mono font-bold tabular-nums text-[#51D1D1]">
                        0{idx + 1}
                      </span>
                    </div>
                    <div className="relative z-10 space-y-3">
                      <h3 className="text-lg font-bold text-white leading-snug lg:min-h-[3.125rem]">
                        <span className="relative inline-block">
                          <span className="aimed-core-title-base transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]">
                            {card.title}
                          </span>
                          <span
                            aria-hidden="true"
                            className="aimed-core-title-gradient pointer-events-none absolute inset-0 bg-gradient-to-r from-[#51D1D1] to-[#8C8AEE] bg-clip-text text-transparent drop-shadow-[0_0_16px_rgba(140,138,238,0.42)] opacity-0 transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                          >
                            {card.title}
                          </span>
                        </span>
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-200 transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:text-slate-100">
                        {card.description}
                      </p>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------------
          SECTION 3: 工作流程粘性滚动分镜（195vh 轨道 + 柔缓阻尼三幕交替穿梭）
         --------------------------------------------------------------------- */}
      <section
        ref={workflowSectionRef}
        aria-label="工作流程 · 在您熟悉的工作流程中使用智能体"
        className="relative bg-transparent text-white"
      >
        <div ref={workflowTrackRef} className="relative h-[195vh]">
          <div className="sticky top-0 h-screen w-full overflow-hidden">
            <div className="relative z-20 h-full max-w-7xl mx-auto px-5 md:px-10 pt-[84px] sm:pt-[92px] pb-12 sm:pb-16 flex flex-col justify-between">
              {/* Top Fixed Chapter Header & 3-Step Clickable Indicator */}
              <div className="shrink-0 flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-4">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                    <span
                      className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                      aria-hidden="true"
                    />
                    <span>工作流程</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                    在您熟悉的工作流程中使用智能体
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    从对象探索器确认您正在研究的产品，沿关系图找到相关记录，再按业务任务整理材料。
                  </p>
                </div>

                {/* Lightweight Interactive 3-Step Indicator */}
                <div className="w-full lg:w-[460px] shrink-0">
                  <div
                    role="tablist"
                    aria-label="工作流程分镜步骤"
                    className="grid grid-cols-3 gap-2"
                  >
                    {WORKFLOW_CARDS.map((step, idx) => {
                      const isActive = activeWorkflowIdx === idx;
                      const isWf1Landed = idx === 0 && choreoEvents.workflow01Dripped;
                      return (
                        <button
                          key={step.title}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => handleJumpToWorkflowStep(idx)}
                          className={`aimed-press group relative overflow-hidden text-left px-3 py-2 rounded-lg border cursor-pointer ${
                            isActive
                              ? isWf1Landed
                                ? 'border-[#51D1D1]/80 bg-[#51D1D1]/14 text-white shadow-[0_0_24px_-6px_rgba(81,209,209,0.5)]'
                                : 'border-[#51D1D1]/60 bg-white/[0.08] text-white'
                              : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {isWf1Landed && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1/2 left-1/2 w-24 h-24 rounded-full border border-[#51D1D1]/70 animate-title-droplet-ripple"
                            />
                          )}
                          <div className="relative z-10 flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
                            <span
                              className={
                                isActive
                                  ? 'text-[#A7F3D0] font-semibold'
                                  : 'text-slate-400'
                              }
                            >
                              0{idx + 1}
                            </span>
                            <span className="truncate font-sans text-xs font-semibold">
                              {step.title}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Center Stage: Left (Act 1) <-> Right (Act 2) <-> Left (Act 3) Opposing Copy */}
              <div className="relative flex-1 w-full min-h-[260px]">
                {WORKFLOW_CARDS.map((card, idx) => {
                  const isRightSide = idx === 1;
                  return (
                    <div
                      key={card.title}
                      ref={(el) => {
                        workflowActRefs.current[idx] = el;
                      }}
                      style={{
                        opacity: idx === 0 ? 1 : 0,
                        transform:
                          idx === 0
                            ? 'translate3d(0px, 0px, 0)'
                            : isRightSide
                              ? 'translate3d(24px, 18px, 0)'
                              : 'translate3d(-24px, 18px, 0)',
                        pointerEvents: idx === 0 ? 'auto' : 'none',
                      }}
                      className={`absolute inset-y-0 flex items-center w-full lg:w-[46%] max-w-2xl will-change-[transform,opacity] ${
                        isRightSide ? 'right-0' : 'left-0'
                      }`}
                    >
                      <article className="w-full rounded-2xl bg-[#0B192C]/55 sm:bg-transparent backdrop-blur-sm sm:backdrop-blur-none p-5 sm:p-0 border border-white/10 sm:border-transparent space-y-5">
                        <div className="flex items-center gap-3">
                          <span className="text-xs sm:text-sm font-mono font-semibold text-[#A7F3D0] tabular-nums">
                            0{idx + 1}
                          </span>
                          <span
                            className="inline-block w-6 h-px bg-gradient-to-r from-[#33D2CF] to-[#8C8AEE]"
                            aria-hidden="true"
                          />
                          <span className="text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#51D1D1] to-[#8C8AEE] bg-clip-text text-transparent drop-shadow-[0_0_16px_rgba(140,138,238,0.42)] tracking-wide">
                            {card.domain}
                          </span>
                        </div>

                        <h3 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-[1.16] [text-wrap:balance]">
                          {card.title}
                        </h3>

                        <p className="text-sm sm:text-base lg:text-[17px] text-slate-200 leading-relaxed max-w-lg">
                          {card.description}
                        </p>

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (card.action === 'workbench-eval') {
                                handleLaunchPresetWorkbench(LUOSHU_PRESETS[0]);
                              } else if (card.action === 'data') {
                                onOpenModal({ kind: 'data' });
                              } else {
                                onOpenModal({ kind: 'solutions' });
                              }
                            }}
                            className="aimed-press inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[#51D1D1] hover:text-[#A7F3D0] cursor-pointer"
                          >
                            <span>{card.ctaLabel}</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Enterprise Integration Strip Seamlessly Connected Beneath Act 3 */}
        <div className="relative z-20 max-w-7xl mx-auto px-5 md:px-10 -mt-20 sm:-mt-28 pb-16 md:pb-20">
          <div className="relative overflow-hidden glass-panel-strong rounded-xl px-6 py-6 sm:px-10 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-white/15">
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-white">
                在企业现有工具中开展评估
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                从一个项目开始讨论资料来源、权限、工作流程和交付方式，具体接入与部署范围按项目确认。
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenModal({ kind: 'demo', topic: '企业部署评估' })
              }
              className="aimed-press px-5 py-2.5 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              交流企业部署需求
            </button>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------------
          SECTION 4 & 5: 研究提问 + 信任与安全（暗流伴随显现，不滴入卡片，与「应用示例」同尺度）
         --------------------------------------------------------------------- */}
      <div ref={darkBand1Ref} className="relative">
        <section
          aria-label="研究提问 · 用您熟悉的业务语言提出问题"
          className="relative bg-transparent text-white py-16 md:py-20 px-5 md:px-10 overflow-x-clip"
        >
          <div className="relative z-20 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <span>研究提问</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                用您熟悉的业务语言提出问题
              </h2>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                先描述正在评估的药物、靶点或专利、比较对象和希望核对的资料，AIMed 智能体可将问题组织为可核查的记录和比较维度。
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="aimed-card-interactive relative glass-panel-strong rounded-2xl overflow-hidden">
                <div className="relative z-10 p-6 sm:p-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
                    <span className="text-xs font-semibold text-[#51D1D1] w-20 shrink-0">
                      示例问题
                    </span>
                    <p className="text-base sm:text-lg font-bold text-white leading-snug">
                      两项同类试验的主要终点相近，结果可以直接比较吗？
                    </p>
                  </div>

                  <div className="border-t border-white/12 pt-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
                    <span className="text-xs font-semibold text-[#A8A6FF] w-20 shrink-0">
                      核对维度
                    </span>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      入组人群、对照方案、主要终点定义、评估时点和原文出处。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="信任与安全 · 守护您的研究资料与专业判断"
          className="relative bg-transparent text-white py-16 md:py-20 px-5 md:px-10 overflow-x-clip"
        >
          <div className="relative z-20 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <span>信任与安全</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                守护您的研究资料与专业判断
              </h2>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                面向机构的方案评估从数据来源、使用范围和访问权限开始。对于涉及企业资料的任务，可进一步确认部署、数据处理和专业复核安排。
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SECURITY_CARDS.map((item, idx) => (
                <article
                  key={item.title}
                  className="aimed-card-interactive relative glass-panel rounded-2xl overflow-hidden p-6 sm:p-7"
                >
                  <div className="relative z-10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#51D1D1]">
                        {item.sub}
                      </span>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        0{idx + 1}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ---------------------------------------------------------------------
          SECTION 6 & 7: 实战任务案例 + 底部行动召唤展台（暗流凝结重现区 2）
         --------------------------------------------------------------------- */}
      <div ref={darkBand2Ref} className="relative">
        <section
          aria-label="应用示例 · 看看智能体如何处理实际研究任务"
          className="relative bg-transparent text-white py-16 md:py-20 px-5 md:px-10 overflow-x-clip"
        >
          <div className="relative z-20 max-w-7xl mx-auto space-y-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <span>应用示例</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                看看智能体如何处理实际研究任务
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                从研究问题开始，查看 AIMed 智能体如何组织有关资料，以及把哪些事项交给专业人员复核。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {PRACTICAL_CASE_CARDS.map((card) => (
                <article
                  key={card.title}
                  className="group aimed-solution-card relative glass-panel rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  {/* Upper Recessed Glass Header */}
                  <div className="relative z-10 bg-white/[0.04] px-6 sm:px-8 py-4 border-b border-white/12 space-y-1">
                    <div className="text-xs font-semibold text-[#A8A6FF]">
                      {card.topLabel}
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-slate-100">
                      {card.topDesc}
                    </div>
                  </div>

                  {/* Lower Frosted Conclusion Body */}
                  <div className="relative z-10 p-6 sm:p-8 flex-1 flex flex-col justify-center space-y-2.5">
                    <h3 className="text-lg sm:text-xl font-bold text-white">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {card.description}
                    </p>
                  </div>

                  {/* Full-Bleed Interactive Footer Band (matches Homepage Solutions card hover) */}
                  <button
                    type="button"
                    onClick={() => onOpenModal(card.action)}
                    className="aimed-press aimed-solution-footer relative z-10 w-full px-6 sm:px-8 py-3.5 border-t border-white/12 flex items-center justify-between text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="aimed-solution-footer-fill pointer-events-none absolute inset-0"
                    />
                    <span className="relative z-10">{card.ctaLabel}</span>
                    <ArrowUpRight className="relative z-10 w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 7: 底部行动召唤展台（对齐首页第 07 屏紧凑条幅比例） */}
        <section
          aria-label="查看 AIMed 智能体实战演示"
          className="relative bg-transparent text-white pb-16 pt-4 px-5 md:px-10 overflow-x-clip"
        >
          <div className="relative z-20 max-w-7xl mx-auto">
            <div className="glass-panel-strong rounded-2xl px-6 py-10 sm:px-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                  <span
                    className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                    aria-hidden="true"
                  />
                  <span>AIMed 智能体 · 实战演示</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                  查看 AIMed 智能体实战演示
                </h2>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  带来一个团队正在研究的问题，一起确认所需资料、结果样式和核对方式。
                </p>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'demo' })}
                  className="aimed-press inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>预约方案演示</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ---------------------------------------------------------------------
          SECTION 8: 常见问题非对称双栏手风琴（深海玻璃细线结构）
         --------------------------------------------------------------------- */}
      <section
        aria-label="常见问题"
        className="relative bg-transparent text-white py-16 md:py-20 px-5 md:px-10"
      >
        <div className="relative z-20 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left Sticky Guide Rail (4 Columns) */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#51D1D1]">
                <span
                  className="inline-block w-5 h-px bg-gradient-to-r from-[#3AC7C8] to-[#8C8AEE]"
                  aria-hidden="true"
                />
                <span>常见问题</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                常见问题，为您解答
              </h2>
            </div>

            {/* Deep-Sea Glass Contact Helper Card */}
            <div className="glass-panel-strong rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-white">
                  仍有其他疑问？
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  欢迎联系我们的药械研究顾问，我们将在一个工作日内为您解答。
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <a
                  href="mailto:trans.med@aimed.cn"
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white hover:text-[#51D1D1] underline underline-offset-4 decoration-white/25 hover:decoration-[#51D1D1] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#51D1D1] shrink-0" />
                  <span>trans.med@aimed.cn</span>
                </a>

                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'demo' })}
                  className="aimed-press inline-flex items-center gap-1.5 text-xs font-semibold text-[#51D1D1] hover:text-[#A8A6FF] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>预约实机演示</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Single-Column Minimal Hairline Accordion (8 Columns) */}
          <div className="lg:col-span-8">
            {LUOSHU_FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.question}
                  className={`border-b border-white/12 ${
                    idx === 0 ? 'pb-6 pt-1' : 'py-6'
                  }`}
                >
                  <button
                    ref={idx === 0 ? faqFirstTitleRef : undefined}
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="aimed-press aimed-faq-trigger w-full text-left flex items-center justify-between gap-6 cursor-pointer"
                  >
                    <span
                      ref={idx === 0 ? faqFirstTitleTextRef : undefined}
                      className="aimed-faq-title relative inline-block text-base sm:text-lg font-semibold leading-snug text-white"
                    >
                      {idx === 0 && choreoEvents.faqTitleDripped && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-1/2 w-28 h-28 rounded-full border border-[#51D1D1]/75 animate-title-droplet-ripple"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-1/2 w-28 h-28 rounded-full border border-[#A8A6FF]/65 animate-droplet-ripple-secondary"
                          />
                        </>
                      )}
                      <span className="relative z-10 inline-block">
                        <span
                          className={`transition-opacity duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                            idx === 0 && choreoEvents.faqTitleDripped
                              ? 'opacity-0'
                              : 'opacity-100'
                          }`}
                        >
                          {faq.question}
                        </span>
                        {idx === 0 && (
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-[#51D1D1] to-[#8C8AEE] bg-clip-text text-transparent transition-opacity duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                              choreoEvents.faqTitleDripped
                                ? 'opacity-100 drop-shadow-[0_0_16px_rgba(140,138,238,0.45)]'
                                : 'opacity-0'
                            }`}
                          >
                            {faq.question}
                          </span>
                        )}
                      </span>
                    </span>

                    <span
                      aria-hidden="true"
                      className={`aimed-faq-icon w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                        isOpen
                          ? 'bg-[#51D1D1] border-[#51D1D1] text-[#06182C]'
                          : 'bg-white/[0.04] border-white/20 text-slate-200'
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
                    <div className="aimed-accordion-content pt-4 pr-12 space-y-2">
                      <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                        {faq.summary}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {faq.detail}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5-Column Full-Bleed Official Footer Matching Homepage Chapter 07 */}
      <div className="relative z-20">
        <footer className="w-full glass-panel-footer text-slate-100 px-5 md:px-10 pt-14 pb-10">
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
                            if (lnk.sectionId && onNavigateSection) {
                              onNavigateSection(lnk.sectionId);
                            } else if (lnk.modalKind) {
                              onOpenModal({
                                kind: lnk.modalKind,
                                itemId: lnk.itemId,
                              } as AimedModalState);
                            }
                          }}
                          className="aimed-press hover:text-[#A8A6FF] text-left cursor-pointer"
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
                      className="aimed-press hover:text-[#A8A6FF] cursor-pointer"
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
                      className="aimed-press hover:text-[#A8A6FF] cursor-pointer"
                    >
                      产品培训
                    </button>
                  </li>
                  <li>
                    <a
                      href="mailto:trans.med@aimed.cn"
                      className="hover:text-[#A8A6FF] transition-colors duration-150"
                    >
                      trans.med@aimed.cn
                    </a>
                  </li>
                  <li>
                    <a
                      href="tel:+86051785125006"
                      className="hover:text-[#A8A6FF] transition-colors duration-150 font-mono"
                    >
                      +86 0517-8512 5006
                    </a>
                  </li>
                </ul>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => onOpenModal({ kind: 'demo' })}
                    className="aimed-press px-4 py-2 bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] text-[#06182C] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="aimed-press hover:text-white cursor-pointer"
                >
                  法律声明
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal({ kind: 'legal', doc: 'privacy' })}
                  className="aimed-press hover:text-white cursor-pointer"
                >
                  隐私政策
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({ kind: 'legal', doc: 'accessibility' })
                  }
                  className="aimed-press hover:text-white cursor-pointer"
                >
                  无障碍访问
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
