export interface AboutHeroFact {
  id: string;
  value: string;
  label: string;
  targetScreenId: string;
}

export interface AboutCoreValue {
  index: string;
  title: string;
}

export interface AboutProfileBlock {
  id: string;
  title: string;
  content: string;
}

export interface MilestoneItem {
  year: string;
  summary: string;
}

export interface SecurityClause {
  index: string;
  segments: Array<{ text: string; highlight?: boolean }>;
}

export const ABOUT_HERO = {
  companyName: '杭州慧医道科技有限公司（AIMed）',
  eyebrow: '公司简介 · Company Profile',
  headline: '为每一次药物探索注入 AI 的确定性',
  englishSlogan:
    'Bringing AI-driven certainty to every translational medicine journey.',
  coreValuesTitle: '核心价值观',
  coreValues: [
    { index: '01', title: '专业至上' },
    { index: '02', title: '真诚谦逊' },
    { index: '03', title: '包容开放' },
  ] as AboutCoreValue[],
  heroFacts: [
    {
      id: 'founded',
      value: '2019年',
      label: '成立于杭州',
      targetScreenId: 'about-screen-milestones',
    },
    {
      id: 'ip',
      value: '38项',
      label: '累计专利及软件著作权',
      targetScreenId: 'about-screen-about',
    },
    {
      id: 'coverage',
      value: '150+',
      label: '覆盖国家/地区',
      targetScreenId: 'about-screen-products',
    },
    {
      id: 'compliance',
      value: 'ISO/IEC 27001',
      label: '信息安全管理体系认证',
      targetScreenId: 'about-screen-security',
    },
  ] as AboutHeroFact[],
};

export const ABOUT_PROFILE = {
  sectionTitle: '关于我们',
  blocks: [
    {
      id: 'positioning',
      title: '公司定位',
      content:
        'AIMed（杭州慧医道科技有限公司）成立于2019年，是一家以Medical AI技术为核心的创新企业，致力于融合全球生命科学知识与计算机科学，推动转化医学生态的智能化转型。公司以全球合作模式与顶尖科研机构共创专利算法，持续积累医药专业数据，是转化医学场景AI Agent产品的积极实践者与探索者。',
    },
    {
      id: 'vision',
      title: '公司愿景与使命',
      content:
        '公司以"让全球转化医学的成功基于可信的AI"为愿景，借助人工智能弥合从实验室发现到临床应用之间的鸿沟，让创新疗法更高效、更精准、更可及地惠及患者。',
    },
    {
      id: 'focus',
      title: '核心产品场景与未来方向',
      content:
        '依托技术与数据积累，AIMed围绕药物研发、知识产权管理、临床研究及商业化决策等关键场景，打造了专业的AI智能体产品与服务体系。其中，PharmaMark AI整合全球医药与专利信息，提供智能专利检索、技术特征分析、多专利对比及自由实施（FTO）分析辅助等服务，帮助药械企业更高效地获取专业信息、识别潜在风险，为研发创新、全球知识产权布局及海外市场决策提供支持。未来，慧医道将继续深化医药数据、人工智能与专业工作场景的融合，以持续创新的技术与服务，助力中国医药创新走向全球。',
    },
  ] as AboutProfileBlock[],
  qualificationsTitle: '资质荣誉与知识产权',
  qualificationsSummary:
    '公司已构建以专利和软件著作权为核心的知识产权体系，累计获得专利及软件著作权38项，为产品的技术创新与数据安全提供了坚实保障。',
  qualifications: [
    '高新技术企业',
    '软件企业',
    '浙江省专精特新中小企业',
    '浙江省创新型中小企业',
    '2025年度杭州高新区（滨江）瞪羚企业',
    '浙江省慧医道慧研智药企业研究院',
    '浙江省AAA级"守合同重信用"企业',
    'ISO/IEC 27001信息安全管理体系认证',
  ],
};

export const ABOUT_PRODUCT_SYSTEM = {
  title: '产品体系：Agent RaaS 覆盖转化医学全链路',
  subtitle:
    'AIMed为生命科学行业构建Agent RaaS（结果即服务）平台，产品矩阵覆盖立项、早研、临床、注册、准入、商业化与医患关怀全链路：',
  pipelineStages: [
    '立项',
    '早研',
    '临床',
    '注册',
    '准入',
    '商业化',
    '医患关怀',
  ],
  pharmaMark: {
    name: 'PharmaMark AI',
    tagline: '研发与出海合规',
    highlights: ['报告成本降低60–80%', '最快45分钟交付'],
    agents: [
      {
        name: 'PM FTO Agent',
        summary:
          '全球FTO自由实施分析、前置预警、侵权风险量化、多国法规对比与准入导航（美国/欧盟/日本/印度/巴西/东南亚及中东等），报告成本降低60–80%、最快45分钟交付',
      },
      {
        name: 'PM Markush Agent',
        summary:
          'Markush通式结构智能解构、动态枚举与权利要求边界推演，把专利不确定性转化为研发可执行的设计约束',
      },
      {
        name: 'TrialDesign（2026Q2）',
        summary: '临床试验设计智能体',
      },
    ],
  },
  commercialX: {
    name: 'ClinicMed / CommercialX',
    tagline: '商业化数字化',
    modules: [
      {
        name: '慧文内容引擎、慧讯智能问答、慧议学术交流',
        summary: 'AI赋能医学内容生产、解读与交流三大场景',
      },
      {
        name: 'CM RWE',
        summary: '提供真实世界研究CRO服务',
      },
      {
        name: 'iDoctor',
        summary: '聚焦医生群体的智能化触达与互动（HCP 360 + PI筛选 + 医患互动）',
      },
    ],
  },
};

export const ABOUT_MILESTONES = {
  title: '发展历程',
  honorsTitle: '资质与荣誉',
  honorsSummary:
    '公司已获高新技术企业、软件企业认定，并荣获数字医疗挑战赛"技术先锋奖"、中国AI创新创业大赛三等奖等荣誉。',
  honors: [
    '高新技术企业认定',
    '软件企业认定',
    '数字医疗挑战赛"技术先锋奖"',
    '中国AI创新创业大赛三等奖',
  ],
  timeline: [
    {
      year: '2019年',
      summary: '前身"火石数智"成立，深耕医药垂直领域数智化服务；',
    },
    {
      year: '2020年',
      summary:
        '行业首推智能医学机器人概念并在CMAC会议发布《数字化创新重塑医学价值传递体系白皮书》；',
    },
    {
      year: '2023年',
      summary:
        '发布自研AIGC平台"燧石"及慧系列应用引擎，与中科院自动化所达成战略合作；',
    },
    {
      year: '2024年',
      summary:
        '更名"慧医道科技"，燧石医疗大模型与武智院紫东太初联合发布，完成华睿资本领投的Pre-A轮及愉悦资本投资的PreA+轮融资；',
    },
    {
      year: '2025年',
      summary:
        'PharmaMark AI Agent系列上线，FTO Agent与Markush Agent相继发布；',
    },
    {
      year: '2026年',
      summary: '品牌升级为AIMed，持续建设业内领先的转化医学数据底座。',
    },
  ] as MilestoneItem[],
};

export const ABOUT_SECURITY = {
  title: '合规、安全与信任',
  clauses: [
    {
      index: '01',
      segments: [
        { text: '通过 ' },
        { text: 'ISO 27001', highlight: true },
        { text: ' 与' },
        { text: '等保三级测评', highlight: true },
      ],
    },
    {
      index: '02',
      segments: [
        { text: '完成国家网信办' },
        { text: '境内深度合成服务算法备案', highlight: true },
      ],
    },
    {
      index: '03',
      segments: [
        { text: '采用国家密码局认证的 ' },
        { text: 'HSM硬件加密', highlight: true },
        { text: '、' },
        { text: '零信任原则', highlight: true },
        { text: '与' },
        { text: '数据全链路加密', highlight: true },
      ],
    },
    {
      index: '04',
      segments: [
        { text: '支持 ' },
        { text: 'SSO单点登录', highlight: true },
        { text: '与' },
        { text: '客户VPN策略', highlight: true },
      ],
    },
    {
      index: '05',
      segments: [
        { text: '严格符合 ' },
        { text: 'HIPAA安全性规定', highlight: true },
      ],
    },
    {
      index: '06',
      segments: [
        { text: '建立覆盖' },
        {
          text: '数据分类分级、访问权限、生命周期与应急响应',
          highlight: true,
        },
        { text: '的完整内部安全制度体系' },
      ],
    },
  ] as SecurityClause[],
  ctaBand: {
    headline: '即刻开始转化医学的 AI 成功实践',
    email: 'trans.med@aimed.cn',
    website: 'www.aimed.cn',
    phone: '+86 0517-8512 5006',
    address: '浙江省杭州市滨江区物联网街 369 号大华江虹 A 幢 9 楼',
  },
};
