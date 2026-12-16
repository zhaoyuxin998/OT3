import casePatentFtoImg from '../assets/images/case_patent_fto_1796715873496.jpg';
import caseProjectEvaluationImg from '../assets/images/case_project_evaluation_1796715872413.jpg';
import labDiscoveryImg from '../assets/images/drug_discovery_lab_1796883473083.jpg';
import type { AimedModalState } from '../components/AimedModals';

export interface SubpageBreadcrumb {
  label: string;
  sectionId?: string;
}

export type RoleFilterId =
  | 'all'
  | 'discovery'
  | 'chemistry'
  | 'assistant'
  | 'data'
  | 'evaluation';

export interface RoleFilterOption {
  id: RoleFilterId;
  index?: string;
  label: string;
}

export type ScenarioVisualKind =
  | 'lab-photo'
  | 'compound-slice'
  | 'pipeline-slice'
  | 'ai-citation-slice';

export interface ScenarioHorizontalCard {
  id: string;
  tag: string;
  title: string;
  description: string;
  points: ReadonlyArray<string>;
  roles: ReadonlyArray<Exclude<RoleFilterId, 'all'>>;
  roleLabels: ReadonlyArray<string>;
  visualKind: ScenarioVisualKind;
  imageSrc?: string;
  imageAlt?: string;
  ctaLabel: string;
  ctaModal: AimedModalState;
}

export interface SolutionSubpageConfig {
  id: string;
  banner: {
    ariaLabel: string;
    breadcrumbs: ReadonlyArray<SubpageBreadcrumb>;
    eyebrow: string;
    title: string;
    description: string;
    imageSrc: string;
    imageAlt: string;
    primaryCta: { label: string; modal: AimedModalState };
    secondaryCta: { label: string; modal: AimedModalState };
    metrics: ReadonlyArray<{
      value: string;
      label: string;
      detail: string;
    }>;
    note: string;
  };
  featured: {
    sectionId: string;
    ariaLabel: string;
    eyebrow: string;
    imageSrc: string;
    imageAlt: string;
    imageBadge: string;
    title: string;
    description: string;
    rows: ReadonlyArray<{
      label: string;
      value: string;
      highlight?: boolean;
    }>;
    ctaLabel: string;
    ctaModal: AimedModalState;
  };
  scenarios: {
    sectionId: string;
    ariaLabel: string;
    eyebrow: string;
    title: string;
    description: string;
    roleFilters: ReadonlyArray<RoleFilterOption>;
    cards: ReadonlyArray<ScenarioHorizontalCard>;
  };
  faq: {
    sectionId: string;
    eyebrow: string;
    title: string;
    items: ReadonlyArray<{ q: string; a: string }>;
  };
  resources: {
    eyebrow: string;
    title: string;
    items: ReadonlyArray<{
      category: string;
      title: string;
      cta: string;
      modal: AimedModalState;
    }>;
  };
  bottomCta: {
    imageSrc: string;
    imageAlt: string;
    eyebrow: string;
    title: string;
    description: string;
    secondaryLabel: string;
    secondarySectionId: string;
    primaryLabel: string;
    primaryModal: AimedModalState;
  };
}

export const SOLUTIONS_RD_CONFIG: SolutionSubpageConfig = {
  id: 'solutions-rd',
  banner: {
    ariaLabel: '药物发现与立项评估工具概览',
    breadcrumbs: [
      { label: '首页', sectionId: 'chapter-01' },
      { label: '解决方案', sectionId: 'chapter-03' },
      { label: '药物发现与立项评估工具' },
    ],
    eyebrow: 'AIMed 洛书 · 药物研发与立项',
    title: '药物发现与立项评估工具',
    description:
      '统一关联药物、靶点、适应症、化合物、临床试验与专利资料，在同一处核对证据，支撑早期立项判断。',
    imageSrc: caseProjectEvaluationImg,
    imageAlt: '生物医药研发团队在深蓝调实验室中心研判临床研究与立项证据',
    primaryCta: {
      label: '预约药物研发演示',
      modal: { kind: 'demo', topic: '药物研发与立项' },
    },
    secondaryCta: {
      label: '登录洛书工作台',
      modal: { kind: 'login' },
    },
    metrics: [
      {
        value: '17 万+',
        label: '靶点信息',
        detail: '覆盖基因、通路与疾病关联',
      },
      {
        value: '1.2 亿+',
        label: '化合物',
        detail: '结构、活性与专利线索关联',
      },
      {
        value: '100 万+',
        label: '临床试验',
        detail: '终点指标与研发阶段追踪',
      },
    ],
    note: '支持在同一检索视图下穿透查阅试验终点、专利摘要与文献原文。',
  },
  featured: {
    sectionId: 'rd-featured',
    ariaLabel: '核心立项决策中枢',
    eyebrow: '核心立项决策中枢',
    imageSrc: labDiscoveryImg,
    imageAlt: '冷蓝调现代医药实验室科研人员开展显微观察与靶点研究',
    imageBadge: 'AI 证据链已对齐 · 5 维立项核对',
    title: '为研发团队的共同目标提供研究依据',
    description:
      '将分散的靶点文献、化合物专利与临床终点收拢进同一评审视图，明确已核实依据与待复核项。',
    rows: [
      {
        label: '研究问题',
        value: '候选靶点在目标适应症中的立项可行性边界',
      },
      {
        label: '目标对象',
        value: '核心靶点 / 苗头与先导化合物 / 竞品临床管线',
      },
      {
        label: '研究维度',
        value: '机制相关性、成药性线索、专利自由度与临床终点',
      },
      {
        label: '可核对依据',
        value: '已绑定原文出处、专利公开号与临床试验登记编号',
      },
      {
        label: '待复核项',
        value: '临床前毒理缺口与竞品近期披露的Ⅰ期安全性数据',
      },
    ],
    ctaLabel: '查看工作台演示',
    ctaModal: { kind: 'luoshu', presetId: 'evaluation' },
  },
  scenarios: {
    sectionId: 'rd-scenarios',
    ariaLabel: '角色筛选与核心立项场景',
    eyebrow: '按研发角色与业务流程探索',
    title: '围绕关键立项节点展开证据核对',
    description:
      '按团队职责筛选对应工作场景，从靶点验证、分子专利、管线格局到引文溯源快速定位所需依据。',
    roleFilters: [
      { id: 'all', label: '全部场景' },
      { id: 'discovery', index: '01', label: '药物发现团队' },
      { id: 'chemistry', index: '02', label: '药物化学团队' },
      { id: 'assistant', index: '03', label: 'AI 研究助手' },
      { id: 'data', index: '04', label: '生命科学数据' },
      { id: 'evaluation', index: '05', label: '研发与立项' },
    ],
    cards: [
      {
        id: 'target-validation',
        tag: '01 · 靶点验证',
        title: '靶点与疾病关联验证',
        description: '在投入湿实验前先厘清生物学机制与临床关联。',
        points: [
          '核对靶点与适应症文献支持度',
          '对比同通路已验证药物进展',
          '标记机制证据薄弱与待验证环节',
        ],
        roles: ['discovery', 'data'],
        roleLabels: ['药物发现团队', '生命科学数据'],
        visualKind: 'lab-photo',
        imageSrc: labDiscoveryImg,
        imageAlt: '科研人员在实验室开展靶点与化合物显微观察',
        ctaLabel: '查看靶点验证示例',
        ctaModal: { kind: 'luoshu', presetId: 'evaluation' },
      },
      {
        id: 'compound-patent',
        tag: '02 · 分子与专利',
        title: '化合物与专利线索整理',
        description: '围绕候选分子打通活性数据与专利公开记录。',
        points: [
          '关联化合物结构与活性文献',
          '梳理同族专利布局与保护范围',
          '导出候选分子对比清单供团队评审',
        ],
        roles: ['chemistry', 'evaluation'],
        roleLabels: ['药物化学团队', '研发与立项'],
        visualKind: 'compound-slice',
        ctaLabel: '查看专利线索对照',
        ctaModal: { kind: 'luoshu', presetId: 'fto' },
      },
      {
        id: 'pipeline-landscape',
        tag: '03 · 管线格局',
        title: '更早看清候选药研发位置',
        description: '在立项评审会前对齐竞品格局与差异化定位。',
        points: [
          '汇总同靶点全球在研管线阶段',
          '对比关键临床终点与入组人群',
          '生成立项评审基线与风险提示',
        ],
        roles: ['evaluation', 'discovery'],
        roleLabels: ['研发与立项', '药物发现团队'],
        visualKind: 'pipeline-slice',
        ctaLabel: '查看立项评估示例',
        ctaModal: { kind: 'case', itemId: 'case-eval' },
      },
      {
        id: 'ai-provenance',
        tag: '04 · 证据溯源',
        title: '复杂问题，带引用的回答',
        description: '每一条综合结论均锚定可追溯的原始文献与专利。',
        points: [
          '跨库检索并提炼多源证据要点',
          '句级标注原文出处与专利号',
          '支持一键跳转原文核对全文细节',
        ],
        roles: ['assistant', 'data'],
        roleLabels: ['AI 研究助手', '生命科学数据'],
        visualKind: 'ai-citation-slice',
        ctaLabel: '探索 AI 研究助手',
        ctaModal: { kind: 'luoshu', presetId: 'clinical' },
      },
    ],
  },
  faq: {
    sectionId: 'rd-faq',
    eyebrow: '研发立项问答',
    title: '常见问题',
    items: [
      {
        q: 'AIMed 智能体的药物研发工具适合谁？',
        a: '面向药物发现、药物化学、研发战略、临床及知识产权等团队，支持不同角色按一致口径核对靶点、分子与试验依据。',
      },
      {
        q: '如何申请演示？',
        a: '提供一个在研任务或可披露的靶点/化合物问题，我们将按实际立项评估场景安排一对一实机演示。',
      },
      {
        q: '它和 AIMed 智能体是什么关系？',
        a: '药物研发与立项是 AIMed 智能体中的核心业务应用，可围绕同一研究对象继续穿透查阅专利 FTO、临床方案与注册审评资料。',
      },
      {
        q: '在药物研发中怎样使用 AI？',
        a: '围绕研究问题组织多源公开资料，输出带句级引用与原文编号的示例对比，并主动列出仍待专业人员核实的事项。',
      },
      {
        q: '需要使用企业自有数据吗？',
        a: '可先基于公开文献、专利与临床试验底座或脱敏示例数据试用；企业内部资料的隔离接入与权限边界按项目确认。',
      },
      {
        q: '如何了解适用范围与费用？',
        a: '联系 AIMed 顾问团队，沟通所需数据覆盖范围、使用席位数量及具体研发课题。',
      },
    ],
  },
  resources: {
    eyebrow: '延伸参考 · 场景案例',
    title: '相关资料',
    items: [
      {
        category: '药物发现',
        title: '在靶点评估中，如何查阅公开研究资料？',
        cta: '查看药物发现示例',
        modal: { kind: 'luoshu', presetId: 'evaluation' },
      },
      {
        category: '立项评估',
        title: '新临床数据公布后，哪些立项判断要重审？',
        cta: '阅读行业洞见',
        modal: { kind: 'insights', itemId: 'insight-clinical-reassess' },
      },
      {
        category: '临床研究',
        title: '两项试验采用相近终点，结果可以直接比较吗？',
        cta: '查看临床方案对照',
        modal: { kind: 'luoshu', presetId: 'clinical' },
      },
    ],
  },
  bottomCta: {
    imageSrc: casePatentFtoImg,
    imageAlt: '透明专利案卷视图与精密卡尺体现严谨的立项证据核查深度',
    eyebrow: 'AIMed 慧医道 · 研发立项演示',
    title: '围绕您的在研管线开展一次立项评估演示',
    description:
      '选择一个正在评估的靶点、候选化合物或临床对照问题，现场核对检索依据与待复核清单。',
    secondaryLabel: '进入 AIMed 智能体',
    secondarySectionId: 'luoshu-page',
    primaryLabel: '预约药物研发演示',
    primaryModal: { kind: 'demo', topic: '药物研发与立项' },
  },
};
