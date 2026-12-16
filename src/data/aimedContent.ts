import casePatentFtoImg from '../assets/images/case_patent_fto_1797315787260.jpg';
import caseProjectEvaluationImg from '../assets/images/case_project_evaluation_1797315787303.jpg';

export interface LuoshuPreset {
  id: string;
  tag: string;
  question: string;
  answerTitle: string;
  summary: string;
  evidenceItems: Array<{
    sourceType: string;
    code: string;
    detail: string;
  }>;
  recheckItems: string[];
  followUps: Array<{
    prompt: string;
    reply: string;
    citation: string;
  }>;
}

export interface SolutionItem {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  scope: string[];
  deliverables: string[];
  applicableTeams: string;
}

export interface CaseStudyItem {
  id: string;
  eyebrow: string;
  title: string;
  summary: string;
  ctaLabel: string;
  imageUrl: string;
  imageAlt: string;
  backgroundNote: string;
  verificationSteps: string[];
  keyFindings: string[];
}

export interface DataMetricItem {
  id: string;
  value: string;
  label: string;
  focusDom?: string;
  spanWide?: boolean;
}

export interface InsightArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  ctaLabel: string;
  readTime: string;
  highlights: string[];
  conclusion: string;
}

export interface FooterColumn {
  title: string;
  links: Array<{
    label: string;
    sectionId?: string;
    modalKind?: 'solutions' | 'data' | 'insights' | 'support' | 'demo' | 'about';
    itemId?: string;
  }>;
}

export const NAV_ITEMS = [
  { label: '解决方案', sectionId: 'chapter-03' },
  { label: '服务', sectionId: 'chapter-03' },
  { label: 'AIMed 智能体', sectionId: 'chapter-02' },
  { label: '行业', sectionId: 'chapter-04' },
  { label: 'AIMed 数据', sectionId: 'chapter-05' },
  { label: '资源', sectionId: 'chapter-06' },
  { label: '关于我们', sectionId: 'chapter-07-footer' },
] as const;

export const LUOSHU_PRESETS: LuoshuPreset[] = [
  {
    id: 'evaluation',
    tag: '立项评估',
    question: '这个候选药进入立项评审前，哪些临床证据需要先核对？',
    answerTitle: '立项评审前临床证据核对清单（示例）',
    summary:
      '已自动关联同类靶点 III 期试验登记、主要终点定义变更记录与随访窗差异，筛出 3 项需在立项会上优先复核的原始临床证据。',
    evidenceItems: [
      {
        sourceType: '临床试验登记',
        code: 'NCT05421890',
        detail: '核对主要终点评估时间窗（第 24 周 vs 第 36 周）及基线生物标志物分层标准。',
      },
      {
        sourceType: '随访更新文献',
        code: 'NEJM 2025 · PMID 39481022',
        detail: '确认对照组交叉用药比例与删失处理对 OS 风险比（HR）统计效力的实际影响。',
      },
      {
        sourceType: '生物标志物亚组',
        code: 'EMA/FDA 评审摘要',
        detail: '对比伴随诊断阈值界定差异，核验低表达亚组在既往试验中是否已排除。',
      },
    ],
    recheckItems: [
      '与统计团队复核历史研究入排标准是否覆盖目标二线人群',
      '对照核心化合物专利到期日与扩展适应症保护期',
    ],
    followUps: [
      {
        prompt: '对比竞品试验的基线入排差异',
        reply:
          '竞品 III 期入组队列中脑转移稳定患者占比为 14%，且排除了既往接受过两线以上系统治疗人群；若我方立项拟覆盖重度经治三线患者，需在敏感性分析中单独校准历史 ORR 基线。',
        citation: '依据 NCT05421890 Scheme v3.2 与 ESMO 2025 口头报告附表',
      },
      {
        prompt: '列出需要补充的专利与监管核查项',
        reply:
          '建议同步核查核心化合物优先权截止日、制剂晶型分案状态，以及 FDA 加速审评确认性试验终点是否与现行指南标准治疗一致。',
        citation: '关联立项评审底稿模板 · Section 4 风险边界',
      },
    ],
  },
  {
    id: 'fto',
    tag: 'FTO 专利分析',
    question: '在欧盟和日本推进该制剂改良方案时，哪些同族权利要求存在障碍风险？',
    answerTitle: '跨法域 FTO 权利要求拆解示例',
    summary:
      '按目标制剂辅料范围与晶型参数检索同族专利，对齐 EP 授权文本与 JP 审查意见通知书，定位 2 项需重点规避的独立权利要求特征。',
    evidenceItems: [
      {
        sourceType: '欧洲授权专利',
        code: 'EP 3718542 B1',
        detail: '权利要求 1 限定缓释微球粒径分布 D90 上限，且在核心适应症处于维持有效状态。',
      },
      {
        sourceType: '日本审查记录',
        code: 'JP 2021-548912 A',
        detail: '分案申请已提交补充实验数据，重点保护特定摩尔比共聚物载药体系。',
      },
      {
        sourceType: '法律状态追踪',
        code: 'PCT/US2019/052110',
        detail: '德国、法国国家阶段年费正常缴纳，英国脱欧后衍生专利同步有效。',
      },
    ],
    recheckItems: [
      '由专利律师比对现有配方实测粒径分布与权利要求边界',
      '核查涉案原研专利是否存在 SPC（补充保护证书）延长期',
    ],
    followUps: [
      {
        prompt: 'EP 授权文本的粒径规避边界是多少？',
        reply:
          'EP 3718542 B1 独立权利要求 1 限定 D90 ≤ 45 μm 且载体末端羧基比例高于 60%。若工艺将微球 D90 稳定控制在 52–65 μm 区间并改用酯端基封端，可与字面侵权范围形成清晰区隔。',
        citation: '依据 EP 3718542 B1 权利要求 1 & 说明书实施例 4',
      },
      {
        prompt: '核对日本分案当前的审查进度',
        reply:
          'JP 2021-548912 A 于上季度收到拒绝理由通知书，审查员引用了 2 篇现有技术文献质疑共聚物摩尔比创造性，目前处于答复期限内，建议持续追踪其修改后授权范围。',
        citation: '依据 JPO 审查信息公开包 · 通知书编号 2025-118402',
      },
    ],
  },
  {
    id: 'clinical',
    tag: '临床方案对标',
    question: '同类双抗 II 期试验的联合给药方案、预设终点与停药规则有哪些共同特征？',
    answerTitle: '同类双抗 II 期临床方案结构化对标',
    summary:
      '汇总近三年 14 项已披露双抗联合疗法 II 期设计，提炼剂量爬坡队列衔接规则、iRECIST 评估频次与 3 级以上不良事件停药阈值。',
    evidenceItems: [
      {
        sourceType: '联合方案对标',
        code: '14 项 II 期临床',
        detail: '86% 采用固定导入期（Cycle 1）监测 CRS，随后转入每 3 周一次联合给药。',
      },
      {
        sourceType: '疗效终点设置',
        code: 'ORR + DoR 协同评估',
        detail: 'BICR 盲态独立审评占主导，前 16 周每 6 周进行一次影像学复核。',
      },
      {
        sourceType: '安全性边界',
        code: 'CTCAE v5.0 规范',
        detail: '明确肝酶升高与细胞因子释放综合征的分级减量及永久停药触发条件。',
      },
    ],
    recheckItems: [
      '结合本品半衰期特征确认剂量扩展队列的 PK/PD 采样密集度',
      '确认伴随用药禁用清单与既往同类免疫调节剂的一致性',
    ],
    followUps: [
      {
        prompt: '展开 CRS 分级停药与阶梯给药规则',
        reply:
          '14 项方案中，11 项在第 1 周期设置 2 步或 3 步阶梯递增（Step-up Dosing）并在首次全剂量前强制留院观察 24 小时；若发生 3 级 CRS 且 48 小时内未降至 ≤1 级，则触发永久停药。',
        citation: '依据 11 项双抗 II 期方案 Protocol Appendix C 汇总',
      },
      {
        prompt: '对比 BICR 与研究者评估 ORR 偏差',
        reply:
          '历史同类试验中研究者评估 ORR 平均比 BICR 高出 3.8%–5.2%，主要差异来自淋巴结靶病灶测量与早期免疫假性进展（iUPD）确认窗口。',
        citation: '依据 ASCO 2024–2025 摘要与 FDA BLA 审评统计摘要',
      },
    ],
  },
  {
    id: 'regulatory',
    tag: '注册与审评信息',
    question: '检索同靶点创新药在中美欧近三年的上市批准条件与说明书更新演变？',
    answerTitle: '跨法域新药注册路径与审评依据对比',
    summary:
      '基于 NMPA CDE 与 FDA BLA/NDA 公开审评报告关联比对同靶点已获批药物的附条件批准条款、确证性临床终点与安全性警示修订记录。',
    evidenceItems: [
      {
        sourceType: 'NMPA 审评报告',
        code: 'CXSS2400081',
        detail: '附条件批准用于既往二线经治晚期患者，要求上市后提交确证性 III 期 OS 最终分析。',
      },
      {
        sourceType: 'FDA 补充审批',
        code: 'BLA 761314 / S-012',
        detail: '基于 5 年长期随访结果完成加速批准转完全批准，并更新联合用药剂量调整说明。',
      },
      {
        sourceType: 'EMA 审评纪要',
        code: 'EPAR EMEA/H/C/006118',
        detail: '收录伴随诊断实验室一致性桥接数据与特定基因变异亚组疗效分层结论。',
      },
    ],
    recheckItems: [
      '对照拟申报适应症线数与海外附条件批准确证性试验设计的衔接关系',
      '核查各法域说明书中黑框警告与肝毒性监测频次的文本差异',
    ],
    followUps: [
      {
        prompt: '查看加速批准转完全批准的关键临床终点要求',
        reply:
          'FDA 与 CDE 均要求确证性 III 期以盲态独立审评 PFS 或 OS 作为主要终点，并明确排除了单臂 II 期历史对照外推替代方案。',
        citation: '依据 CXSS2400081 审评要点与 FDA BLA S-012 Clinical Review',
      },
      {
        prompt: '比对伴随诊断试剂盒桥接验证范围',
        reply:
          'EMA EPAR 与 FDA 标签同步要求在入组中心采用经验证的 NGS 或 PCR 检测方法进行盲态回测比对，确保阳性判定阈值一致性 ≥ 95%。',
        citation: '依据 EPAR Section 3.4 Companion Diagnostic Bridging Summary',
      },
    ],
  },
  {
    id: 'device',
    tag: '器械注册信息',
    question: '检索同类三类有源植入医疗器械在中美欧的注册证规格、临床评价与召回警戒记录？',
    answerTitle: '跨法域医疗器械注册与警戒核查清单',
    summary:
      '贯通 NMPA 器械注册证、FDA PMA/510(k) 档案及 EU MDR 临床评价要求，同步关联近三年召回与不良事件信号，标出 3 项注册申报关键核查点。',
    evidenceItems: [
      {
        sourceType: 'NMPA 器械注册',
        code: '国械注准 20243120814',
        detail: '核对三类有源植入器械适用范围边界、结构组成及核心规格型号变更审批记录。',
      },
      {
        sourceType: 'FDA 审评档案',
        code: 'FDA PMA P230019',
        detail: '比对主要安全性/有效性复合终点随访窗及上市后继续研究（PAS）附带条件。',
      },
      {
        sourceType: '警戒与召回记录',
        code: 'MDR / MAUDE 8.5 万+',
        detail: '排查同类产品软件版本异常与电池封装相关一级/二级召回历史及整改边界。',
      },
    ],
    recheckItems: [
      '由法规注册团队核实拟申报型号是否纳入 NMPA 免于进行临床评价医疗器械目录',
      '比对国内外生物相容性及电磁兼容测试标准版本差异（GB 9706.1 vs IEC 60601）',
    ],
    followUps: [
      {
        prompt: '查看 EU MDR Class III 临床评价核心要求',
        reply:
          'EU MDR 2017/745 对 III 类植入器械要求原则上提供产品自身临床研究数据，若主张等同性路径，需证明技术、生物学与临床特性完全等价并获公告机构书面确认。',
        citation: '依据 EU MDR Annex XIV Part A & MDCG 2020-5 指南条款',
      },
      {
        prompt: '列出同类器械近两年主要召回风险点',
        reply:
          '统计显示 62% 的二级召回集中在配套软件固件通信超时与说明书 MRI 兼容条件警示不足，建议在技术审评资料中补充完整风险分析矩阵。',
        citation: '依据 FDA Medical Device Recalls & NMPA 不良事件通报汇总',
      },
    ],
  },
];

export interface GuidedDemoRound {
  id: string;
  sidebarLabel: string;
  presetId: string;
  prompt: string;
  leftCard: {
    title: string;
    meta: string;
    summary: string;
    items: Array<{ code: string; label: string }>;
  };
  rightCard: {
    title: string;
    meta: string;
    summary: string;
    items: string[];
  };
}

export const GUIDED_DEMO_ROUNDS: GuidedDemoRound[] = [
  {
    id: 'fto-patent',
    sidebarLabel: 'FTO专利信息',
    presetId: 'fto',
    prompt: '在欧盟和日本推进该制剂改良方案时，哪些同族权利要求存在 FTO 障碍风险？',
    leftCard: {
      title: '同族权利要求与法律状态',
      meta: 'EP / JP / US 对照',
      summary: '按制剂辅料范围与晶型参数检索同族专利，对齐 EP 授权文本与 JP 审查意见，定位关键独立权利要求边界。',
      items: [
        { code: 'EP 3718542 B1', label: 'Claim 1: 微球粒径 D90 ≤ 45 μm' },
        { code: 'JP 2021-548912 A', label: '75:25 共聚物摩尔比审查意见' },
        { code: 'PCT/US2019/052110', label: '德法英国家阶段维持与年费状态' },
      ],
    },
    rightCard: {
      title: '规避边界与出处核对',
      meta: '原文权利要求锚定',
      summary: '追溯各国审查档案与说明书实施例原文，标注需由专利律师复核的字面及等同侵权边界。',
      items: [
        '核对现有制剂实测粒径分布（52–65 μm）与 EP 授权权利要求上限的区隔',
        '确认原研核心专利在指定欧洲国家是否存在 SPC 补充保护证书延长期',
      ],
    },
  },
  {
    id: 'clinical-compare',
    sidebarLabel: '临床方案对比',
    presetId: 'clinical',
    prompt: '对比同类双抗 II 期临床试验的联合给药方案、主要终点设置与停药规则',
    leftCard: {
      title: '同类临床方案关键参数',
      meta: '14 项 II 期对标',
      summary: '结构化汇总近三年同类双抗联合疗法 II 期设计，提取导入期剂量递增、BICR 评估频次与主要终点定义。',
      items: [
        { code: 'NCT05421890', label: 'Step-up 导入期 + Q3W 联合给药' },
        { code: 'ORR + DoR 协同', label: '前 16 周每 6 周 BICR 影像复核' },
        { code: 'CTCAE v5.0 规范', label: '≥3 级 CRS 分级减量与停药阈值' },
      ],
    },
    rightCard: {
      title: '入排偏差与循证核对',
      meta: '原文附表可追溯',
      summary: '比对研究者评估与 BICR 盲态审评 ORR 偏差，提示交叉用药比例与前线洗脱窗对统计效力的影响。',
      items: [
        '同类试验研究者评估 ORR 平均较 BICR 高出 3.8%–5.2%，需校正评估窗口',
        '核查重度经治三线人群与基线脑转移稳定患者的入排标准一致性',
      ],
    },
  },
  {
    id: 'device-reg',
    sidebarLabel: '器械注册信息',
    presetId: 'device',
    prompt: '检索同类三类有源植入医疗器械在中美欧的注册证规格、临床评价与召回警戒记录',
    leftCard: {
      title: '器械注册与规格型号',
      meta: 'NMPA / FDA / MDR',
      summary: '贯通 59 万+ 器械注册证与 158 万+ 规格型号库，对比适用范围、分类目录与关键技术参数变更。',
      items: [
        { code: '国械注准 20243120814', label: '三类有源植入 · 适用范围与型号清单' },
        { code: 'FDA PMA P230019', label: 'FDA 上市前批准及补充变更档案' },
        { code: 'EU MDR 2017/745', label: 'Class III 临床评价与公告机构审评' },
      ],
    },
    rightCard: {
      title: '警戒信号与合规核对',
      meta: '召回与不良事件追溯',
      summary: '联动 8.5 万+ 器械不良事件与召回公告，定位说明书禁忌症修订及上市后监督（PMS）重点核查项。',
      items: [
        '核查同类型号近两年固件升级召回公告与包装灭菌有效期变更原因',
        '对照 NMPA 免临床评价目录边界与海外 PMA 临床随访终点差异',
      ],
    },
  },
];

export const SOLUTIONS_LIST: SolutionItem[] = [
  {
    id: 'drug-rd',
    title: '药物研发与立项',
    description:
      '查看同靶点或同适应症候选药的研发阶段、试验记录和已披露结果，为项目筛选与立项评估准备资料。',
    ctaLabel: '查看药品研发方案',
    scope: [
      '同靶点/同机制全球管线全景图谱与阶段分布',
      '关键临床读出、审评纪要与终端适应症变动追踪',
      '立项对比模板导出与原始证据一一溯源',
    ],
    deliverables: ['靶点竞争格局摘要表', '已披露临床终点对比库', '立项复核问题清单'],
    applicableTeams: '新药立项委员会、BD 评估团队、早期发现研发负责人',
  },
  {
    id: 'ip-fto',
    title: '知识产权与 FTO',
    description:
      '按拟实施方案和目标法域查找相关专利，整理权利要求、法律状态和原始出处，供专利团队复核。',
    ctaLabel: '了解专利检索与 FTO',
    scope: [
      '化合物、晶型、制剂工艺与新用途跨语种同族穿透',
      '独立/从属权利要求结构化拆分与法律状态动态监控',
      '核心法域审查历史（OA）与无效/异议程序关联溯源',
    ],
    deliverables: ['目标法域 FTO 风险矩阵', '同族法律状态时间轴', '权利要求特征比对底稿'],
    applicableTeams: '企业知识产权部、外部 FTO 律师团队、CMC 制剂工艺研发组',
  },
  {
    id: 'clinical-med',
    title: '临床与医学',
    description:
      '比较临床试验的入组人群、对照组和主要终点，查阅原始登记和文献，为方案讨论与医学资料准备提供依据。',
    ctaLabel: '查看临床与医学方案',
    scope: [
      '跨国多中心临床方案入排标准、给药周期与生物标志物对比',
      '阳性对照选择依据与既往文献安全性事件基线梳理',
      '医学事务沟通材料所需的原始文献与数据来源锚定',
    ],
    deliverables: ['临床方案关键参数矩阵', '对照组历史响应基线', '可追溯参考文献汇编'],
    applicableTeams: '临床开发医学总监、生物统计与方案撰写组、医学事务团队',
  },
  {
    id: 'regulatory-affairs',
    title: '注册与法规事务',
    description:
      '按药物分子、靶点或上市许可持有人查找公开审评档案，对照附条件批准条款、说明书变更及数据出处。',
    ctaLabel: '查看注册法规方案',
    scope: [
      'NMPA CDE、FDA、EMA 等多国创新药审评报告与适应症扩展记录归集',
      '加速审批/突破性疗法认定条件与上市后确证性研究要求比对',
      '说明书安全性修订、药物警戒信号及全球注册策略关联检索',
    ],
    deliverables: ['多法域审评档案汇总', '附条件批准条款对比表', '说明书修订沿革记录'],
    applicableTeams: '药品注册事务部、全球法规战略团队、药物警戒与合规团队',
  },
];

export const CASE_STUDIES: CaseStudyItem[] = [
  {
    id: 'case-eval',
    eyebrow: '应用示例 · 立项复核',
    title: '同赛道公布新结果后，如何重新评估候选药？',
    summary:
      '两项试验即使采用相似的主要终点，也可能因入组条件或评估时点不同而无法直接比较。查看 AIMed 智能体如何将两项研究的设计、出处和待核问题整理成一份立项评估材料。',
    ctaLabel: '阅读立项评估示例',
    imageUrl: caseProjectEvaluationImg,
    imageAlt: '医药研发团队围绕生存曲线与试验对比结果开展立项复核讨论',
    backgroundNote:
      '某抗肿瘤双抗项目立项阶段，海外竞品提前公布 II 期中期 ORR 数据。项目组需要判断该数据是否动摇本方分子的差异化立项假设。',
    verificationSteps: [
      '定位竞品与内部管线引用的全部公开临床登记（NCT 编号）与会议摘要全文',
      '自动拆解两组试验的既往治疗线数分布、肝转移基线占比及删失时间窗差异',
      '输出含 12 条可溯源原文链接的立项重审汇报底稿，标注需进一步统计敏感性检验的 3 项指标',
    ],
    keyFindings: [
      '竞品队列中仅纳入 18% 经治三线患者，与我方目标重度经治人群不可直接横向等比',
      '主要终点影像学确认时间窗相差 4 周，对早期假性进展判读产生 6.4% 统计偏移',
    ],
  },
  {
    id: 'case-fto',
    eyebrow: '应用示例 · 专利与 FTO',
    title: '改良制剂出海前置阶段，如何排查同族专利隐性门槛？',
    summary:
      '通过结构化拆分跨法域同族专利的权利要求与审查历史文档，帮助 IP 团队在一周内完成欧盟、美国与日本三地制剂辅料边界排查。',
    ctaLabel: '查看 FTO 排查示例',
    imageUrl: casePatentFtoImg,
    imageAlt: '透明专利案卷视图与精密卡尺体现严谨的专利权利要求边界测量',
    backgroundNote:
      '一款缓释注射微球项目计划开展海外桥接申报，需要快速摸清原研方围绕聚乳酸-羟基乙酸共聚物（PLGA）分子量与封端工艺的外围专利网。',
    verificationSteps: [
      '锁定 9 个关联同族下的 42 件公开文本，同步拉取最新年费缴纳与异议期状态',
      '对保护范围最宽的 6 项独立权利要求按辅料配比、工艺步骤逐条生成特征对比矩阵',
      '链接欧美日审查员引用的现有技术文献原文，协助专利顾问判断稳定性边界',
    ],
    keyFindings: [
      '原研欧专案 EP 主权利要求限定的末端羧基封端比例在特定工艺下可实现清晰规避',
      '日本分案存在针对特定溶剂残留检测限的窄保护要求，需提前调整 QC 放行标准',
    ],
  },
  {
    id: 'case-reg',
    eyebrow: '应用示例 · 注册与审评核查',
    title: '同靶点新药跨区申报前，如何核对审评依据与附条件条款？',
    summary:
      '聚合中美欧公开审评报告、生物标志物阈值要求与确证性研究设计，将同类获批药物的注册路径与合规边界并置核对。',
    ctaLabel: '查看注册核查示例',
    imageUrl: caseProjectEvaluationImg,
    imageAlt: '医药注册与临床开发团队系统核对多法域审评档案与试验指标',
    backgroundNote:
      '某精准肿瘤小分子靶向药团队拟同步推进中美加速批准/附条件批准申报，需要在 Pre-NDA 沟通前摸清同靶点已获批品种的审评尺度与伴随诊断桥接要求。',
    verificationSteps: [
      '检索并归一化近 3 年 NMPA CDE 与 FDA BLA/NDA 同机制药物的公开技术审评报告',
      '提取各品种主要终点、独立审评比例、伴随诊断阈值及上市后确证性研究义务清单',
      '关联关键学术会议长期随访更新及说明书安全性修订通知，标注重点沟通事项',
    ],
    keyFindings: [
      '近三年加速批准案例普遍要求同步提交生物标志物检测方法学桥接一致性数据',
      '部分品种在确证性 III 期因对照组交叉比例过高触发额外的灵敏度加权分析要求',
    ],
  },
];

export const DATA_METRICS: DataMetricItem[] = [
  { id: 'patents', value: '2 亿+', label: '医药专利', focusDom: 'ip' },
  { id: 'compounds', value: '1.2 亿+', label: '化合物', focusDom: 'rd' },
  { id: 'literature', value: '4,500 万+', label: '学术文献', focusDom: 'content' },
  { id: 'sequences', value: '4 亿+', label: '生物序列', focusDom: 'biomed' },
  { id: 'clinical', value: '100 万+', label: '临床试验', focusDom: 'clinical' },
  { id: 'drugs', value: '11 万+', label: '药物数据', focusDom: 'rd' },
  { id: 'bioactivity', value: '3 亿+', label: '生物活性数据', focusDom: 'biomed' },
  { id: 'targets', value: '17 万+', label: '靶点信息', focusDom: 'rd' },
];

export const DATA_ITEM_SUBS: Record<string, string> = {
  patents: '全球主要专利局全文与同族',
  compounds: '小分子与晶型结构库',
  literature: '期刊与国际会议全文文献',
  sequences: '核酸与蛋白生物序列',
  clinical: '全球多中心临床试验登记',
  drugs: '上市药物与在研管线库',
  bioactivity: '药效与构效测定活性记录',
  targets: '基因与蛋白靶点机制库',
};

export const DATA_COVERAGE_DETAILS = [
  {
    title: '医药专利与化合物图谱（2 亿+ 医药专利 · 1.2 亿+ 化合物）',
    desc: '收录全球主要专利局全文、马库什结构与同族归并关系，与 1.2 亿+ 化合物结构、晶型及法律状态变动精准关联。',
  },
  {
    title: '学术文献与生物序列（4,500 万+ 学术文献 · 4 亿+ 生物序列）',
    desc: '整合 PubMed 期刊及核心国际肿瘤/免疫/代谢会议全文与附图出处，穿透关联 4 亿+ 核酸与蛋白生物序列数据。',
  },
  {
    title: '临床试验与药物管线（100 万+ 临床试验 · 11 万+ 药物数据）',
    desc: '汇集 ClinicalTrials.gov、CDE、EU-CTR 等全球临床试验登记与 11 万+ 药物研发管线阶段、适应症及审评审批档案。',
  },
  {
    title: '生物活性与靶点信息（3 亿+ 生物活性数据 · 17 万+ 靶点信息）',
    desc: '结构化聚合 3 亿+ IC50/EC50/Kd 等药效与构效活性测定记录，全面映射 17 万+ 基因与蛋白靶点机制通路。',
  },
];

export const INSIGHTS_LIST: InsightArticle[] = [
  {
    id: 'insight-clinical-reassess',
    category: '研发决策',
    title: '新临床数据公布后，哪些立项判断要重审？',
    summary: '比较研究人群、终点与随访时点，看看新证据是否适用于原来的判断。',
    ctaLabel: '阅读文章',
    readTime: '6 分钟阅读',
    highlights: [
      '不要仅对比摘要里的顶线百分比（ORR 或中位 PFS），必须首先拆解基线年龄、前线治疗方案和耐药比例。',
      '关注对照组治疗标准随时间推移的演进，旧试验对照臂往往已不能代表当下指南标准治疗。',
      '结合独立盲态审评（BICR）与研究者评估之间的偏差，核验统计效能和停药率原因。',
    ],
    conclusion:
      '立项重审的核心不在于单次读出数值的高低，而在于重建两套临床体系在目标人群、测量尺度和随访窗口上是否具备可比基础。',
  },
  {
    id: 'insight-patent-family',
    category: '知识产权',
    title: '同一专利家族，为什么还要逐个市场核查？',
    summary: '了解权利要求、法律状态和核查日期如何影响目标市场的评估。',
    ctaLabel: '阅读文章',
    readTime: '5 分钟阅读',
    highlights: [
      '母案虽然共享同一优先权文本，但各国审查员对创造性、马库什通式和补充实验数据的接受尺度截然不同。',
      '分案申请、终端放弃声明（Terminal Disclaimer）以及专利期延长（PTE/SPC）会直接改变实际保护截止日。',
      '部分国家阶段未进入或中途因未缴年费失效，可能为制剂生产或商业化留出合法操作窗口。',
    ],
    conclusion:
      '使用 AIMed 智能体将同族所有授权国家的独立权利要求并置核查，可将跨市场 FTO 盲区降至最低。',
  },
  {
    id: 'insight-reg-alignment',
    category: '医药注册',
    title: '同靶点药物跨区申报，审评边界有何差异？',
    summary: '从审评报告与附条件批准条款入手，辨别哪些临床依据可直接互认参考。',
    ctaLabel: '阅读文章',
    readTime: '5 分钟阅读',
    highlights: [
      '同一作用机制下的不同上市申请，在中美欧三地对替代终点（ORR/PFS）与伴随诊断阈值要求存在细微差别。',
      '上市后确证性试验对照臂选择与区域标准治疗演进直接相关，需结合最新指南提前设计。',
      '追溯历次补充申请与说明书修订记录，能迅速识别监管机构关注的核心安全性信号。',
    ],
    conclusion:
      '结构化核对审评报告原文、临床终点定义与伴随诊断要求，是医药注册与临床团队开展跨区申报规划的起点。',
  },
];

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: '解决方案',
    links: [
      { label: '药物研发与立项', modalKind: 'solutions', itemId: 'drug-rd' },
      { label: '知识产权与 FTO', modalKind: 'solutions', itemId: 'ip-fto' },
      { label: '临床与医学', modalKind: 'solutions', itemId: 'clinical-med' },
      { label: '注册与法规事务', modalKind: 'solutions', itemId: 'regulatory-affairs' },
    ],
  },
  {
    title: '资源',
    links: [
      { label: '医药洞见', modalKind: 'insights' },
      { label: '任务示例', sectionId: 'chapter-04' },
      { label: '客户案例', modalKind: 'insights', itemId: 'insight-clinical-reassess' },
      { label: '报告与白皮书', modalKind: 'data' },
    ],
  },
  {
    title: 'AIMed 数据',
    links: [
      { label: '医药专利与化合物', modalKind: 'data' },
      { label: '学术文献与序列', modalKind: 'data' },
      { label: '临床试验与药物', modalKind: 'data' },
      { label: '活性数据与靶点', modalKind: 'data' },
    ],
  },
  {
    title: '关于慧医道',
    links: [
      { label: '公司介绍', sectionId: 'about-page' },
      { label: '发展历程', sectionId: 'about-page' },
      { label: '三维本体星图', sectionId: 'ontology-page' },
      { label: '新闻与公告', modalKind: 'insights', itemId: 'insight-patent-family' },
    ],
  },
];
