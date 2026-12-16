export interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  highlight: string;
  subtitle: string;
  focusDom: string | null;
  ctaLabel: string;
  ctaRoute: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'ontology-galaxy',
    kicker: 'OntoMed™ 可信医药智能体',
    title: '以本体语义为锚点',
    highlight: '重塑医药 AI 可信边界',
    subtitle:
      '每一条智能体推演均绑定真实文献、临床终点与专利原稿，支持多跳路径溯源与合规复核，彻底告别黑盒幻觉。',
    focusDom: null,
    ctaLabel: '体验 OntoMed™ 智能体',
    ctaRoute: '/agents',
  },
  {
    id: 'multi-agent',
    kicker: '全周期医药业务解决方案',
    title: '贯通研发立项、出海 FTO',
    highlight: '与商业化精准决策',
    subtitle:
      '深度适配药企、Biotech 与 CRO 核心业务流，从靶点管线评估、全球专利风险排查到市场准入，提供专家级交付。',
    focusDom: 'rd',
    ctaLabel: '探索三大场景方案',
    ctaRoute: '/cases',
  },
  {
    id: 'lifecycle-data',
    kicker: '医药数据治理与本体算法',
    title: '千万级实数沉淀与治理',
    highlight: '驱动毫秒级图谱推演',
    subtitle:
      '融合 102 类医药本体标准、自动化清洗质控与领域推理算法，打通全球专利、临床与监管数据，筑牢决策底座。',
    focusDom: 'clinical',
    ctaLabel: '进入三维本体星图',
    ctaRoute: '#chapter-05',
  },
];

export interface AgentPreset {
  id: string;
  tag: string;
  prompt: string;
  focusNode: string;
  focusDom: string;
  traceSteps: { entity: string; type: string; relation: string }[];
  summary: string;
  metrics: { label: string; value: string }[];
}

export const AGENT_PRESETS: AgentPreset[] = [
  {
    id: 'nsclc-pd1',
    tag: '管线竞品与 FTO 推演',
    prompt: '检索 PD-1 / PD-L1 靶点在非小细胞肺癌 III 期临床的管线推进与核心化合物专利布局',
    focusNode: 'ClinicalTrial',
    focusDom: 'clinical',
    traceSteps: [
      { entity: 'PD-1 / CD274', type: 'Target', relation: 'ACTS_ON · 46,719 条' },
      { entity: '非小细胞肺癌 III 期', type: 'ClinicalTrial', relation: 'TRIAL_INDICATION · 122.6 万条' },
      { entity: '主要终点 OS / PFS', type: 'Endpoint', relation: 'TRIAL_ENDPOINT · 178.2 万条' },
      { entity: '核心保护专利族', type: 'PatentFamily', relation: 'PATENT_DRUG · 33.6 万条' },
    ],
    summary:
      '已穿透关联 11,503 个靶点与 737,147 项临床试验记录。识别到国内/国际进入 III 期阶段的 48 项关键联合用药管线，其中 12 项涉及晶型与用途专利续展窗口，已自动对齐至对应上市许可持有人（MAH）。',
    metrics: [
      { label: '穿透实体节点', value: '4 跳 / 6 类' },
      { label: '匹配终点指标', value: '1,782,667' },
      { label: '关联专利族', value: '425,384' },
    ],
  },
  {
    id: 'safety-signal',
    tag: '药物警戒与说明书协同',
    prompt: '追踪 GLP-1 受体激动剂不良事件信号聚类及对应的说明书适应症核准动态',
    focusNode: 'SafetySignal',
    focusDom: 'network',
    traceSteps: [
      { entity: 'GLP-1R 激动剂', type: 'Drug', relation: 'SIGNAL_DRUG · 59.5 万条' },
      { entity: '胃肠道 / 胰腺信号', type: 'SafetySignal', relation: 'SIGNAL_EVENT · 59.5 万条' },
      { entity: '核准说明书版本', type: 'DrugLabel', relation: 'LABEL_DRUG · 2.6 万条' },
      { entity: '审评动态事件', type: 'ReviewEvent', relation: 'REVIEW_EVENT_DRUG · 1.3 万条' },
    ],
    summary:
      '基于 595,234 条结构化安全信号与 138,001 份官方药品说明书对齐比对，完成不良反应术语频次加权分析，并联动 FDA / NMPA 审评事件，精准标定潜在警示语更新风险。',
    metrics: [
      { label: '安全信号基数', value: '595,234' },
      { label: '对齐说明书', value: '138,001' },
      { label: '可信度溯源', value: '100%' },
    ],
  },
  {
    id: 'market-access',
    tag: '集采与医保准入沙盘',
    prompt: '分析创新制剂全国挂网、带量采购中选企业格局与医院科室临床覆盖匹配度',
    focusNode: 'Approval',
    focusDom: 'market',
    traceSteps: [
      { entity: '药品制剂文号', type: 'DrugProduct', relation: 'PRODUCT_OF · 9.7 万条' },
      { entity: '上市许可批准', type: 'Approval', relation: 'APPROVAL_HOLDER · 6.1 万条' },
      { entity: '集中带量采购', type: 'VolumeProcurement', relation: 'VBP_WINNER · 1,430 条' },
      { entity: '三甲医院执业科室', type: 'Department', relation: 'DOCTOR_DEPT · 263.9 万条' },
    ],
    summary:
      '贯通 127,344 个药品制剂批文、43,383 家医院及 581,461 个临床科室节点，自动构建“品种准入状态—竞品中选降幅—目标科室医生画像”三维商业化推进沙盘。',
    metrics: [
      { label: '药品制剂数据', value: '127,344' },
      { label: '覆盖医院机构', value: '43,383' },
      { label: '医生科室关联', value: '2,639,134' },
    ],
  },
];

export interface OrbitLayer {
  id: string;
  ring: string;
  name: string;
  desc: string;
  nodesCount: string;
  tone: 'mint' | 'indigo';
}

export const ORBIT_LAYERS: OrbitLayer[] = [
  {
    id: 'layer-core',
    ring: 'R1 · 核心图谱层',
    name: '医药本体语义底座',
    desc: '统一约束 101 类对象边界与 180+ 关系基数，实现跨库实体消歧与高精度 ID 对齐。',
    nodesCount: '1,246 万+ 对象',
    tone: 'mint',
  },
  {
    id: 'layer-logic',
    ring: 'R2 · 推理规则层',
    name: '循证逻辑与路径计算',
    desc: '内置加权最短路径算法与枢纽节点惩罚模型，屏蔽泛化噪声，直达关键科学因果链。',
    nodesCount: '1,634 万+ 边',
    tone: 'indigo',
  },
  {
    id: 'layer-agent',
    ring: 'R3 · 智能体协同层',
    name: 'AIMed 多智能体编排',
    desc: '研发情报、临床设计、IP FTO 与准入策略 Agent 协同工作，输出可验证的图谱引文。',
    nodesCount: '14 大业务域',
    tone: 'mint',
  },
  {
    id: 'layer-terminal',
    ring: 'R4 · 业务应用层',
    name: '企业级研发与商业决策',
    desc: '无缝接入药企知识中台、医学事务工作台与器械合规审评系统，秒级响应复杂业务提问。',
    nodesCount: '全场景 API / SaaS',
    tone: 'indigo',
  },
];

export interface CoverageCard {
  dom: string;
  title: string;
  subtitle: string;
  totalText: string;
  tone: 'mint' | 'indigo';
  items: { label: string; count: string }[];
}

export const COVERAGE_CARDS: CoverageCard[] = [
  {
    dom: 'rd',
    title: '药物研发与靶点机理',
    subtitle: '连接靶点、化合物、管线与生物大分子，刻画早期发现到临床前全貌。',
    totalText: '64.6 万+',
    tone: 'mint',
    items: [
      { label: '药物研发动态', count: '43.4 万' },
      { label: '药物实体', count: '15.8 万' },
      { label: '研发管线', count: '2.98 万' },
      { label: '靶点 / 化合物', count: '1.66 万' },
    ],
  },
  {
    dom: 'clinical',
    title: '全球临床试验与终点',
    subtitle: '结构化解析试验方案、入排标准、主要终点指标与真实世界数据源。',
    totalText: '252.8 万+',
    tone: 'mint',
    items: [
      { label: '临床试验', count: '73.7 万' },
      { label: '终点指标', count: '178.2 万' },
      { label: '试验结果', count: '8,751' },
      { label: 'RWD 数据源', count: '76' },
    ],
  },
  {
    dom: 'ip',
    title: '医药专利与法律事件',
    subtitle: '精确关联化合物通式、同族专利、专利声明与全球法律状态变更。',
    totalText: '205.6 万+',
    tone: 'indigo',
    items: [
      { label: '专利法律事件', count: '96.6 万' },
      { label: '专利文献', count: '64.9 万' },
      { label: '专利族', count: '42.5 万' },
      { label: '专利登记与独占', count: '9,936' },
    ],
  },
  {
    dom: 'network',
    title: '医学专家网络与警戒',
    subtitle: '构建医生执业科室、学术会议轨迹与上市后不良事件信号监测网。',
    totalText: '302.9 万+',
    tone: 'indigo',
    items: [
      { label: '执业医生', count: '177.0 万' },
      { label: '安全信号', count: '59.5 万' },
      { label: '临床科室', count: '58.1 万' },
      { label: '医院与学术会议', count: '5.7 万' },
    ],
  },
  {
    dom: 'device',
    title: '医疗器械与注册规格',
    subtitle: '完整覆盖器械注册证、百万级规格型号、分类目录及召回不良事件。',
    totalText: '280.0 万+',
    tone: 'mint',
    items: [
      { label: '规格型号', count: '158.4 万' },
      { label: '器械注册证', count: '59.1 万' },
      { label: '医疗器械', count: '53.2 万' },
      { label: '不良事件与召回', count: '8.5 万' },
    ],
  },
  {
    dom: 'market',
    title: '注册审评与商业准入',
    subtitle: '追踪药品制剂、核准说明书、特殊审评资格、医保目录与 DRG/DIP 分组。',
    totalText: '43.4 万+',
    tone: 'indigo',
    items: [
      { label: '官方说明书', count: '13.8 万' },
      { label: '药品制剂', count: '12.7 万' },
      { label: '生产场地', count: '8.5 万' },
      { label: '上市批准与审评', count: '7.8 万' },
    ],
  },
];

export interface CaseLogoItem {
  id: string;
  name: string;
  sector: string;
  outcome: string;
  metric: string;
  symbol: 'helix' | 'orbit' | 'shield' | 'pulse' | 'prism' | 'lattice';
}

export const CASE_LOGOS: CaseLogoItem[] = [
  {
    id: 'mnc-pharma',
    name: '某全球 TOP10 跨国药企',
    sector: '全球研发中心 · 管线情报部门',
    outcome: '构建跨肿瘤/自免领域本体图谱，实现竞品临床终点与专利悬崖自动预警。',
    metric: '调研周期缩短 68%',
    symbol: 'helix',
  },
  {
    id: 'top-biotech',
    name: '国内领先创新药研发集团',
    sector: '临床开发与注册事务部',
    outcome: '部署 AIMed 临床试验智能体，秒级匹配国内 4.3 万家医院及 PI 历史承接数据。',
    metric: '中心筛选提速 4.5x',
    symbol: 'orbit',
  },
  {
    id: 'ip-counsel',
    name: '头部医药知识产权服务机构',
    sector: 'FTO 检索与专利布局团队',
    outcome: '将 64 万+ 医药专利与化合物、晶型、适应症本体对齐，自动生成 FTO 风险链路。',
    metric: '漏检率降至 < 0.2%',
    symbol: 'shield',
  },
  {
    id: 'medtech-giant',
    name: '国内上市医疗器械龙头企业',
    sector: '法规注册与警戒监测中心',
    outcome: '接入 280 万+ 器械注册证与规格型号库，实现跨区域法规变更与召回信号实时联动。',
    metric: '合规审校人效 +240%',
    symbol: 'prism',
  },
  {
    id: 'cancer-hospital',
    name: '国家级肿瘤专科临床研究中心',
    sector: 'GCP 机构与真实世界研究部',
    outcome: '融合临床试验、生物标志物与指南文献本体，辅助研究者发起临床研究（IIT）设计。',
    metric: '入排校验效率 +190%',
    symbol: 'pulse',
  },
  {
    id: 'healthcare-vc',
    name: '专注生命科学头部产业基金',
    sector: '早期科学评估与尽职调查团队',
    outcome: '基于靶点—通路—融资—BD 交易四维星图，穿透评估管线差异化与交易估值锚点。',
    metric: '项目初筛覆盖 +320%',
    symbol: 'lattice',
  },
];

export const COVERAGE_CARDS_8: CoverageCard[] = [
  {
    dom: 'rd',
    title: '药物研发与靶点',
    subtitle: '贯通靶点、化合物、研发管线与生物大分子早期发现路径。',
    totalText: '64.6 万+',
    tone: 'mint',
    items: [
      { label: '药物研发动态', count: '43.4 万' },
      { label: '药物实体', count: '15.8 万' },
      { label: '研发管线', count: '2.98 万' },
      { label: '靶点 / 化合物', count: '1.66 万' },
    ],
  },
  {
    dom: 'biomed',
    title: '生物医学基础',
    subtitle: '对齐基因、蛋白结构域、生物活性实验与科研资助项目。',
    totalText: '39.2 万+',
    tone: 'indigo',
    items: [
      { label: '活性数据', count: '11.9 万' },
      { label: '生物活性实验', count: '10.2 万' },
      { label: '科研资助', count: '10.3 万' },
      { label: '基因 / 蛋白', count: '2.00 万' },
    ],
  },
  {
    dom: 'clinical',
    title: '全球临床试验',
    subtitle: '结构化解析试验方案、主要终点指标与真实世界数据源。',
    totalText: '252.8 万+',
    tone: 'mint',
    items: [
      { label: '临床试验', count: '73.7 万' },
      { label: '终点指标', count: '178.2 万' },
      { label: '试验结果', count: '8,751' },
      { label: 'RWD 数据源', count: '76' },
    ],
  },
  {
    dom: 'ip',
    title: '医药专利与法律',
    subtitle: '精确关联化合物专利、同族布局、法律事件与保护期独占。',
    totalText: '205.6 万+',
    tone: 'indigo',
    items: [
      { label: '专利法律事件', count: '96.6 万' },
      { label: '专利文献', count: '64.9 万' },
      { label: '专利族', count: '42.5 万' },
      { label: '登记与独占期', count: '9,936' },
    ],
  },
  {
    dom: 'network',
    title: '医学网络与警戒',
    subtitle: '构建执业医生、医院科室轨迹与上市后安全信号监测网络。',
    totalText: '302.9 万+',
    tone: 'indigo',
    items: [
      { label: '执业医生', count: '177.0 万' },
      { label: '安全信号', count: '59.5 万' },
      { label: '临床科室', count: '58.1 万' },
      { label: '医院与学术会议', count: '5.7 万' },
    ],
  },
  {
    dom: 'device',
    title: '医疗器械与规格',
    subtitle: '覆盖器械注册证、百万级规格型号及召回不良事件监测。',
    totalText: '280.0 万+',
    tone: 'mint',
    items: [
      { label: '规格型号', count: '158.4 万' },
      { label: '器械注册证', count: '59.1 万' },
      { label: '医疗器械', count: '53.2 万' },
      { label: '不良事件与召回', count: '8.5 万' },
    ],
  },
  {
    dom: 'market',
    title: '注册审评与准入',
    subtitle: '追踪核准说明书、上市批准、特殊审评与 DRG/DIP 支付分组。',
    totalText: '25.8 万+',
    tone: 'mint',
    items: [
      { label: '官方说明书', count: '13.8 万' },
      { label: '上市批准与注册', count: '4.94 万' },
      { label: '审评与特殊资格', count: '2.92 万' },
      { label: 'DRG/DIP 与交易', count: '2.85 万' },
    ],
  },
  {
    dom: 'cmc',
    title: '生产质量与生态',
    subtitle: '沉淀药品制剂文号、生产场地合规与企业/资本风险动态。',
    totalText: '39.0 万+',
    tone: 'indigo',
    items: [
      { label: '药品制剂', count: '12.7 万' },
      { label: '生产场地', count: '8.51 万' },
      { label: '企业与科研机构', count: '2.41 万' },
      { label: '风险与融资事件', count: '9.83 万' },
    ],
  },
];

export interface BusinessCaseCard {
  id: string;
  tag: string;
  title: string;
  client: string;
  summary: string;
  pathTags: string[];
  metricLabel: string;
  metricValue: string;
  tone: 'mint' | 'indigo';
}

export const CASE_STUDIES_3: BusinessCaseCard[] = [
  {
    id: 'pipeline-initiation',
    tag: '早期立项 × 临床竞品',
    title: '管线立项评估',
    client: '某全球 TOP10 跨国药企研发中心',
    summary:
      '贯通靶点生物学机制、生物活性实验与 73 万+ 全球临床试验终点，自动识别同靶点联合用药拥挤度与差异化适应症窗口。',
    pathTags: ['靶点机制', '临床终点', 'BD 交易锚点'],
    metricLabel: '立项尽调周期',
    metricValue: '缩短 68%',
    tone: 'mint',
  },
  {
    id: 'eu-us-fto',
    tag: '知识产权 × 法律事件',
    title: '欧美 FTO 排雷',
    client: '头部创新药企 IP 与法务部门',
    summary:
      '基于 64 万+ 医药专利与 96 万+ 法律状态事件，自动穿透化合物、晶型及适应症用途权利要求边界，实时定位欧美核心专利悬崖与规避路径。',
    pathTags: ['同族专利', '晶型/用途保护', '独占期校验'],
    metricLabel: '核心专利漏检率',
    metricValue: '< 0.2%',
    tone: 'indigo',
  },
  {
    id: 'complex-cmc',
    tag: '制剂工艺 × 审评质量',
    title: '复杂制剂方法学核查',
    client: '国内领先高端制剂研发集团',
    summary:
      '关联 12.7 万+ 药品制剂批文、8.5 万+ 生产场地及核准说明书变更记录，一键追溯参比制剂辅料登记与 GMP 合规风险点。',
    pathTags: ['药品制剂', '生产场地', '核准说明书'],
    metricLabel: '方法学审校效率',
    metricValue: '+240%',
    tone: 'mint',
  },
];
