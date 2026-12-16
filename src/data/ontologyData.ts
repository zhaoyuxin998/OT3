// 1:1 Port of galaxy.js + full real ontology dataset D from 本体三维星图预览_20261111.html
// Color palette mapped strictly to AIMed dual brand gradients:
//   - Medical Mint-Cyan Gradient: #0B9E9B -> #33D2CF
//   - Insight Indigo-Violet Gradient: #5B57D9 -> #A8A9FA

export interface RawTypeEntry {
  l: string;
  p: boolean;
  n: number;
}

export interface RawRelEntry {
  k: string;
  f: string;
  t: string;
  l: string;
  p: boolean;
  n: number;
}

export interface OntologyNode {
  id: string;
  l: string;
  p: boolean;
  n: number;
  dom: string;
}

export interface OntologyLink {
  k: string;
  f: string;
  t: string;
  l: string;
  p: boolean;
  n: number;
  sl: boolean;
}

export interface OntologyDomain {
  d: string;
  name: string;
  c: string;
  tone: 'mint' | 'indigo';
  ns: OntologyNode[];
  k: number;
  kp: number;
  n: number;
}

export interface OntologyModel {
  nodes: OntologyNode[];
  byId: Record<string, OntologyNode>;
  links: OntologyLink[];
  draw: OntologyLink[];
  strong: Set<OntologyLink>;
  nbr: Record<string, Set<string>>;
  deg: Record<string, number>;
  doms: OntologyDomain[];
  domOf: Record<string, OntologyDomain>;
  stat: {
    doms: number;
    types: number;
    planned: number;
    objs: number;
    links: number;
    rels: number;
  };
  maxN: number;
  maxL: number;
  version: string;
}

export const ORDER = [
  'rd',
  'biomed',
  'clinical',
  'ip',
  'market',
  'cmc',
  'policy',
  'content',
  'network',
  'party',
  'capital',
  'event',
  'tech',
  'device',
] as const;

export const DOMAIN_META: Record<string, { name: string; c: string; tone: 'mint' | 'indigo' }> = {
  // 医疗薄荷青渐变 (#0B9E9B -> #33D2CF) — 核心生命科学、研发、临床、生产与器械轴
  rd: { name: '药物研发', c: '#0B9E9B', tone: 'mint' },
  biomed: { name: '生物医学基础', c: '#13A9A6', tone: 'mint' },
  clinical: { name: '临床试验', c: '#1BB5B2', tone: 'mint' },
  cmc: { name: '生产与质量', c: '#22C0BD', tone: 'mint' },
  market: { name: '注册与市场', c: '#2ACBC8', tone: 'mint' },
  device: { name: '医疗器械', c: '#17B0AD', tone: 'mint' },
  tech: { name: '技术与产品', c: '#33D2CF', tone: 'mint' },

  // 睿智靛紫渐变 (#5B57D9 -> #A8A9FA) — 知识产权、政策监管、医学网络、资本与机构轴
  ip: { name: '知识产权', c: '#5B57D9', tone: 'indigo' },
  policy: { name: '政策与监管', c: '#6B67DF', tone: 'indigo' },
  network: { name: '医学网络与安全', c: '#7A76E5', tone: 'indigo' },
  content: { name: '内容与合规', c: '#8986EC', tone: 'indigo' },
  party: { name: '人与机构', c: '#9694F2', tone: 'indigo' },
  capital: { name: '产业资本', c: '#A8A9FA', tone: 'indigo' },
  event: { name: '事件与评估', c: '#736FE3', tone: 'indigo' },
};

const FIX: Record<string, string> = {
  RwdSource: 'clinical',
  ToxicityResult: 'biomed',
  DrugEvent: 'rd',
  IpIntel: 'ip',
  TcmMaterial: 'rd',
  TcmFormulation: 'rd',
  Grant: 'biomed',
};

export const fmt = (n: number): string =>
  n >= 1e8
    ? (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + ' 亿'
    : n >= 1e4
      ? (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' 万'
      : (n || 0).toLocaleString();

export const lg = (n: number): number => Math.log10((n || 0) + 1);

export const RAW_ONTOLOGY: {
  version: string;
  types: Record<string, RawTypeEntry>;
  rels: RawRelEntry[];
  dom: Record<string, string>;
} = {
  version: '0.1.108',
  types: {
    Company: { l: '企业', p: false, n: 12064 },
    Person: { l: '股东及董监高', p: false, n: 21006 },
    Patent: { l: '专利', p: false, n: 649786 },
    RiskEvent: { l: '风险事件', p: false, n: 68679 },
    Product: { l: '产品', p: false, n: 928 },
    Policy: { l: '政策', p: false, n: 52604 },
    Standard: { l: '标准', p: false, n: 18155 },
    Investor: { l: '投资机构', p: false, n: 15740 },
    FinancingEvent: { l: '融资事件', p: false, n: 29668 },
    Target: { l: '靶点', p: false, n: 11503 },
    Compound: { l: '化合物', p: false, n: 5138 },
    Drug: { l: '药物', p: false, n: 158635 },
    Pipeline: { l: '研发管线', p: false, n: 29871 },
    Indication: { l: '适应症', p: false, n: 5602 },
    Mechanism: { l: '作用机制', p: false, n: 1817 },
    ClinicalTrial: { l: '临床试验', p: false, n: 737147 },
    Endpoint: { l: '终点指标', p: false, n: 1782667 },
    PatentFamily: { l: '专利族', p: false, n: 425384 },
    Markush: { l: '通式结构', p: true, n: 0 },
    FtoOpinion: { l: 'FTO 结论', p: false, n: 15 },
    Deal: { l: 'BD 交易', p: false, n: 9979 },
    Approval: { l: '上市批准', p: false, n: 21102 },
    Reimbursement: { l: '医保与价格', p: false, n: 3902 },
    Doctor: { l: '医生', p: false, n: 1770200 },
    Hospital: { l: '医院', p: false, n: 43383 },
    AcademicEvent: { l: '学术活动', p: false, n: 4216 },
    Literature: { l: '文献', p: false, n: 15065 },
    AdverseEvent: { l: '不良事件术语', p: false, n: 14770 },
    SafetyReport: { l: '个例安全报告', p: true, n: 0 },
    SafetySignal: { l: '安全信号', p: false, n: 595234 },
    HealthAgency: { l: '医药主管部门', p: false, n: 1000 },
    VolumeProcurement: { l: '集中带量采购', p: false, n: 14 },
    Guideline: { l: '指南', p: false, n: 2595 },
    ComplianceRule: { l: '规则', p: true, n: 0 },
    PatentListing: { l: '专利登记与独占', p: false, n: 8301 },
    RegulatoryApplication: { l: '注册申请', p: false, n: 28315 },
    DrugLabel: { l: '说明书', p: false, n: 138001 },
    CrystalForm: { l: '晶型', p: true, n: 0 },
    MarketingContent: { l: '内容与营销主张', p: true, n: 0 },
    ClientSolution: { l: '客户方案', p: true, n: 0 },
    SalesRecord: { l: '销量', p: true, n: 0 },
    Department: { l: '科室', p: false, n: 581461 },
    Expert: { l: '医药专家', p: false, n: 7894 },
    ResearchInstitution: { l: '科研机构', p: false, n: 12086 },
    Society: { l: '医药社会组织', p: false, n: 971 },
    MedicalDevice: { l: '医疗器械', p: false, n: 532490 },
    DeviceRegistration: { l: '器械注册证', p: false, n: 591127 },
    DeviceCategory: { l: '器械分类目录', p: false, n: 7140 },
    DeviceModel: { l: '规格型号', p: false, n: 1584249 },
    DeviceAdverseEvent: { l: '器械不良事件', p: false, n: 70526 },
    DeviceRecall: { l: '器械召回', p: false, n: 15136 },
    PriceRecord: { l: '价格', p: true, n: 0 },
    Exclusivity: { l: '独占与保护期', p: false, n: 1635 },
    PolicyClause: { l: '法规条款', p: true, n: 0 },
    PolicyEvent: { l: '政策事件', p: true, n: 0 },
    Disease: { l: '疾病', p: false, n: 5119 },
    BiologicMolecule: { l: '生物大分子', p: false, n: 589 },
    MedicalCase: { l: '病例', p: true, n: 0 },
    Gene: { l: '基因', p: false, n: 8596 },
    Protein: { l: '蛋白', p: false, n: 11430 },
    Pathway: { l: '通路', p: false, n: 2994 },
    ProteinDomain: { l: '蛋白结构域', p: false, n: 3953 },
    BioAssay: { l: '生物活性实验', p: false, n: 102786 },
    ActivityResult: { l: '活性数据', p: false, n: 119361 },
    CellLine: { l: '细胞系', p: false, n: 2129 },
    Taxonomy: { l: '物种', p: false, n: 4224 },
    Anatomy: { l: '组织解剖', p: false, n: 782 },
    Conference: { l: '学术会议', p: false, n: 13669 },
    PopSciContent: { l: '科普内容', p: false, n: 243118 },
    Consultation: { l: '问诊记录', p: true, n: 0 },
    AccessMetric: { l: '访问数据', p: true, n: 0 },
    Grant: { l: '科研资助', p: false, n: 103151 },
    Biomarker: { l: '生物标志物', p: false, n: 41 },
    PreclinicalStudy: { l: '临床前研究', p: true, n: 0 },
    TrialResult: { l: '试验结果', p: false, n: 8751 },
    RegulatoryDesignation: { l: '特殊审评资格', p: false, n: 15335 },
    ReviewEvent: { l: '审评事件', p: false, n: 13924 },
    DrugProduct: { l: '药品制剂', p: false, n: 127344 },
    ManufacturingSite: { l: '生产场地', p: false, n: 85171 },
    GmpInspection: { l: 'GMP 检查', p: true, n: 0 },
    DmfFiling: { l: '原辅包登记', p: true, n: 0 },
    ReimbursementCatalog: { l: '医保目录', p: false, n: 2 },
    HospitalListing: { l: '挂网与进院', p: true, n: 0 },
    PaymentGroup: { l: 'DRG / DIP 分组', p: false, n: 18531 },
    PrescriptionStat: { l: '处方统计', p: true, n: 0 },
    SalesRep: { l: '医药代表', p: true, n: 0 },
    InteractionRecord: { l: '互动记录', p: true, n: 0 },
    RetailOutlet: { l: '零售终端', p: true, n: 0 },
    PatientPopulation: { l: '患者人群', p: false, n: 215 },
    RiskManagementPlan: { l: '风险管理计划', p: true, n: 0 },
    LabelChange: { l: '说明书变更', p: true, n: 0 },
    DrugRecall: { l: '药品召回', p: false, n: 18075 },
    PatentLegalEvent: { l: '专利法律事件', p: false, n: 966178 },
    HonorariumRecord: { l: '劳务与讲课费', p: true, n: 0 },
    PaymentDisclosure: { l: '利益冲突披露', p: true, n: 0 },
    SanctionRecord: { l: '处罚记录', p: false, n: 2969 },
    DrugEvent: { l: '药物研发动态', p: false, n: 434796 },
    IpIntel: { l: '知识产权情报', p: false, n: 5020 },
    TcmMaterial: { l: '中药材', p: false, n: 1910 },
    TcmFormulation: { l: '中成药', p: false, n: 1607 },
    ToxicityResult: { l: '毒理结果', p: false, n: 48486 },
    RwdSource: { l: '真实世界数据源', p: false, n: 76 },
  },
  rels: [
    { k: 'HOLDS', f: 'Company', t: 'Company', l: '持股', p: false, n: 878 },
    { k: 'OWNS_PATENT', f: 'Patent', t: 'Company', l: '专利权人', p: false, n: 409455 },
    { k: 'RISK_PARTY', f: 'RiskEvent', t: 'Company', l: '风险当事人', p: false, n: 68679 },
    { k: 'PERSON_COMPANY', f: 'Person', t: 'Company', l: '任职 / 持股', p: false, n: 21040 },
    { k: 'MAKES', f: 'Company', t: 'Product', l: '生产 / 提供', p: false, n: 928 },
    { k: 'DRAFTED', f: 'Company', t: 'Standard', l: '起草', p: false, n: 1206 },
    { k: 'INVESTED_IN', f: 'Investor', t: 'FinancingEvent', l: '参与投资', p: false, n: 51614 },
    { k: 'FINANCED', f: 'FinancingEvent', t: 'Company', l: '融资方', p: false, n: 4759 },
    { k: 'ACTS_ON', f: 'Drug', t: 'Target', l: '作用于', p: false, n: 46719 },
    { k: 'HAS_MECHANISM', f: 'Drug', t: 'Mechanism', l: '作用机制', p: false, n: 10545 },
    { k: 'MECHANISM_TARGET', f: 'Mechanism', t: 'Target', l: '机制靶点', p: true, n: 0 },
    { k: 'ACTIVE_INGREDIENT', f: 'Drug', t: 'Compound', l: '活性成分', p: false, n: 5188 },
    { k: 'TARGET_INDICATION', f: 'Target', t: 'Indication', l: '靶点关联疾病', p: false, n: 11384 },
    { k: 'PIPELINE_DRUG', f: 'Pipeline', t: 'Drug', l: '管线药物', p: false, n: 29850 },
    { k: 'PIPELINE_INDICATION', f: 'Pipeline', t: 'Indication', l: '管线适应症', p: false, n: 60482 },
    { k: 'PIPELINE_OWNER', f: 'Pipeline', t: 'Company', l: '管线持有方', p: false, n: 23638 },
    { k: 'TRIAL_DRUG', f: 'ClinicalTrial', t: 'Drug', l: '试验药物', p: false, n: 240042 },
    { k: 'TRIAL_INDICATION', f: 'ClinicalTrial', t: 'Indication', l: '试验适应症', p: false, n: 1226466 },
    { k: 'TRIAL_SPONSOR', f: 'ClinicalTrial', t: 'Company', l: '申办方', p: false, n: 110122 },
    { k: 'TRIAL_SITE', f: 'ClinicalTrial', t: 'Hospital', l: '试验中心', p: false, n: 225278 },
    { k: 'TRIAL_PI', f: 'ClinicalTrial', t: 'Doctor', l: '主要研究者', p: true, n: 0 },
    { k: 'TRIAL_ENDPOINT', f: 'ClinicalTrial', t: 'Endpoint', l: '终点指标', p: false, n: 1782667 },
    { k: 'FAMILY_MEMBER', f: 'Patent', t: 'PatentFamily', l: '属于专利族', p: false, n: 649921 },
    { k: 'PATENT_COVERS', f: 'Patent', t: 'Compound', l: '覆盖化合物', p: false, n: 330527 },
    { k: 'PATENT_DRUG', f: 'Patent', t: 'Drug', l: '保护药物', p: false, n: 336152 },
    { k: 'MARKUSH_OF', f: 'Markush', t: 'Patent', l: '出自专利', p: true, n: 0 },
    { k: 'MARKUSH_COVERS', f: 'Markush', t: 'Compound', l: '通式覆盖化合物', p: true, n: 0 },
    { k: 'FTO_DRUG', f: 'FtoOpinion', t: 'Drug', l: '评估药物', p: false, n: 15 },
    { k: 'FTO_PATENT', f: 'FtoOpinion', t: 'Patent', l: '风险专利', p: false, n: 1 },
    { k: 'DEAL_DRUG', f: 'Deal', t: 'Drug', l: '交易药物', p: false, n: 12309 },
    { k: 'DEAL_PARTY', f: 'Deal', t: 'Company', l: '交易方', p: false, n: 19902 },
    { k: 'APPROVAL_DRUG', f: 'Approval', t: 'Drug', l: '批准药物', p: false, n: 21102 },
    { k: 'APPROVAL_INDICATION', f: 'Approval', t: 'Indication', l: '批准适应症', p: false, n: 123131 },
    { k: 'APPROVAL_HOLDER', f: 'Approval', t: 'Company', l: '上市许可持有人', p: false, n: 61190 },
    { k: 'REIMB_DRUG', f: 'Reimbursement', t: 'Drug', l: '医保药品', p: false, n: 1880 },
    { k: 'PRACTICES_AT', f: 'Doctor', t: 'Hospital', l: '执业医院', p: false, n: 1821846 },
    { k: 'EVENT_SPEAKER', f: 'AcademicEvent', t: 'Doctor', l: '讲者', p: false, n: 473 },
    { k: 'EVENT_SPONSOR', f: 'AcademicEvent', t: 'Company', l: '主办药企', p: true, n: 0 },
    { k: 'EVENT_DRUG', f: 'AcademicEvent', t: 'Drug', l: '活动涉及药物', p: true, n: 0 },
    { k: 'LIT_DRUG', f: 'Literature', t: 'Drug', l: '文献涉及药物', p: false, n: 12386 },
    { k: 'LIT_TARGET', f: 'Literature', t: 'Target', l: '文献涉及靶点', p: true, n: 0 },
    { k: 'LIT_TRIAL', f: 'Literature', t: 'ClinicalTrial', l: '报告试验结果', p: true, n: 0 },
    { k: 'LIT_AUTHOR', f: 'Literature', t: 'Doctor', l: '作者', p: true, n: 0 },
    { k: 'ICSR_DRUG', f: 'SafetyReport', t: 'Drug', l: '可疑药物', p: true, n: 0 },
    { k: 'ICSR_EVENT', f: 'SafetyReport', t: 'AdverseEvent', l: '报告事件', p: true, n: 0 },
    { k: 'ICSR_MAH', f: 'SafetyReport', t: 'Company', l: '报告持有人', p: true, n: 0 },
    { k: 'ICSR_LIT', f: 'SafetyReport', t: 'Literature', l: '文献来源', p: true, n: 0 },
    { k: 'SIGNAL_DRUG', f: 'SafetySignal', t: 'Drug', l: '信号药物', p: false, n: 595234 },
    { k: 'SIGNAL_EVENT', f: 'SafetySignal', t: 'AdverseEvent', l: '信号事件', p: false, n: 595234 },
    { k: 'PRODUCT_DRUG', f: 'Product', t: 'Drug', l: '对应药物', p: true, n: 0 },
    { k: 'AGENCY_PARENT', f: 'HealthAgency', t: 'HealthAgency', l: '上级主管部门', p: true, n: 0 },
    { k: 'POLICY_ISSUER', f: 'Policy', t: 'HealthAgency', l: '发布部门', p: false, n: 4244 },
    { k: 'POLICY_DRUG', f: 'Policy', t: 'Drug', l: '政策涉及药物', p: true, n: 0 },
    { k: 'POLICY_INDICATION', f: 'Policy', t: 'Indication', l: '政策涉及疾病', p: true, n: 0 },
    { k: 'REIMB_ISSUER', f: 'Reimbursement', t: 'HealthAgency', l: '医保目录发布部门', p: false, n: 3902 },
    { k: 'APPROVAL_ISSUER', f: 'Approval', t: 'HealthAgency', l: '批准部门', p: false, n: 6661 },
    { k: 'HOSPITAL_AUTHORITY', f: 'Hospital', t: 'HealthAgency', l: '主管卫健委', p: true, n: 0 },
    { k: 'VBP_ORGANIZER', f: 'VolumeProcurement', t: 'HealthAgency', l: '集采组织部门', p: true, n: 0 },
    { k: 'VBP_DRUG', f: 'VolumeProcurement', t: 'Drug', l: '集采品种', p: false, n: 472 },
    { k: 'VBP_WINNER', f: 'VolumeProcurement', t: 'Company', l: '中选企业', p: false, n: 1430 },
    { k: 'FORM_OF', f: 'CrystalForm', t: 'Compound', l: '晶型所属化合物', p: true, n: 0 },
    { k: 'PATENT_FORM', f: 'Patent', t: 'CrystalForm', l: '保护晶型', p: true, n: 0 },
    { k: 'PATENT_INDICATION', f: 'Patent', t: 'Indication', l: '用途专利保护适应症', p: false, n: 223707 },
    { k: 'LIT_INDICATION', f: 'Literature', t: 'Indication', l: '文献讲哪个病', p: true, n: 0 },
    { k: 'GUIDELINE_INDICATION', f: 'Guideline', t: 'Indication', l: '指南针对疾病', p: false, n: 2226 },
    { k: 'GUIDELINE_DRUG', f: 'Guideline', t: 'Drug', l: '指南推荐药物', p: true, n: 0 },
    { k: 'GUIDELINE_CITES', f: 'Guideline', t: 'Literature', l: '推荐条目引用文献', p: true, n: 0 },
    { k: 'RULE_SOURCE', f: 'ComplianceRule', t: 'Policy', l: '规则出自条款', p: true, n: 0 },
    { k: 'LISTING_PATENT', f: 'PatentListing', t: 'Patent', l: '登记的专利', p: false, n: 281 },
    { k: 'LISTING_DRUG', f: 'PatentListing', t: 'Drug', l: '登记的药品', p: false, n: 6880 },
    { k: 'LISTING_RULE', f: 'PatentListing', t: 'ComplianceRule', l: '适用规则', p: true, n: 0 },
    { k: 'APPLICATION_DECLARES', f: 'RegulatoryApplication', t: 'PatentListing', l: '专利声明', p: false, n: 8301 },
    { k: 'APPLICATION_DRUG', f: 'RegulatoryApplication', t: 'Drug', l: '申报药物', p: false, n: 23115 },
    { k: 'APPLICANT', f: 'RegulatoryApplication', t: 'Company', l: '申请人', p: false, n: 14669 },
    { k: 'APPLICATION_INDICATION', f: 'RegulatoryApplication', t: 'Indication', l: '申报适应症', p: true, n: 0 },
    { k: 'APPLICATION_TRIAL', f: 'RegulatoryApplication', t: 'ClinicalTrial', l: '申报依据的试验', p: true, n: 0 },
    { k: 'APPLICATION_APPROVAL', f: 'RegulatoryApplication', t: 'Approval', l: '获得批准', p: true, n: 0 },
    { k: 'LABEL_DRUG', f: 'DrugLabel', t: 'Drug', l: '说明书所属药物', p: false, n: 26395 },
    { k: 'LABEL_APPROVAL', f: 'DrugLabel', t: 'Approval', l: '说明书对应批准', p: true, n: 0 },
    { k: 'LABEL_INDICATION', f: 'DrugLabel', t: 'Indication', l: '说明书适应症', p: true, n: 0 },
    { k: 'CLAIM_DRUG', f: 'MarketingContent', t: 'Drug', l: '主张涉及药物', p: true, n: 0 },
    { k: 'CLAIM_INDICATION', f: 'MarketingContent', t: 'Indication', l: '所属治疗领域', p: true, n: 0 },
    { k: 'CLAIM_LIT', f: 'MarketingContent', t: 'Literature', l: '证据：文献段落', p: true, n: 0 },
    { k: 'CLAIM_GUIDELINE', f: 'MarketingContent', t: 'Guideline', l: '证据：指南推荐', p: true, n: 0 },
    { k: 'CLAIM_LABEL', f: 'MarketingContent', t: 'DrugLabel', l: '证据：说明书章节', p: true, n: 0 },
    { k: 'CLAIM_RULE', f: 'MarketingContent', t: 'ComplianceRule', l: '合规检查', p: true, n: 0 },
    { k: 'CONTENT_CUSTOMER', f: 'MarketingContent', t: 'Company', l: '内容所属客户', p: true, n: 0 },
    { k: 'EVENT_CONTENT', f: 'AcademicEvent', t: 'MarketingContent', l: '活动使用内容', p: true, n: 0 },
    { k: 'EVENT_PARTICIPANT', f: 'AcademicEvent', t: 'Doctor', l: '参与医生', p: true, n: 0 },
    { k: 'SOLUTION_CUSTOMER', f: 'ClientSolution', t: 'Company', l: '方案所属客户', p: true, n: 0 },
    { k: 'SOLUTION_COMPOUND', f: 'ClientSolution', t: 'Compound', l: '客户分子', p: true, n: 0 },
    { k: 'SOLUTION_FORM', f: 'ClientSolution', t: 'CrystalForm', l: '客户晶型', p: true, n: 0 },
    { k: 'SOLUTION_INDICATION', f: 'ClientSolution', t: 'Indication', l: '方案用途', p: true, n: 0 },
    { k: 'FTO_SOLUTION', f: 'FtoOpinion', t: 'ClientSolution', l: 'FTO 评估对象', p: true, n: 0 },
    { k: 'SALES_DRUG', f: 'SalesRecord', t: 'Drug', l: '销售药品', p: true, n: 0 },
    { k: 'SALES_HOSPITAL', f: 'SalesRecord', t: 'Hospital', l: '卖到哪家医院', p: true, n: 0 },
    { k: 'DEPT_OF', f: 'Department', t: 'Hospital', l: '所属医院', p: false, n: 581461 },
    { k: 'DOCTOR_DEPT', f: 'Doctor', t: 'Department', l: '所在科室', p: false, n: 2639134 },
    { k: 'DEPT_AREA', f: 'Department', t: 'Indication', l: '科室疾病领域', p: true, n: 0 },
    { k: 'DOCTOR_SPECIALTY', f: 'Doctor', t: 'Indication', l: '医生擅长病种', p: false, n: 936873 },
    { k: 'EXPERT_IS_DOCTOR', f: 'Expert', t: 'Doctor', l: '对应医生', p: true, n: 0 },
    { k: 'EXPERT_AT_HOSPITAL', f: 'Expert', t: 'Hospital', l: '任职医院', p: false, n: 358 },
    { k: 'EXPERT_AT_INSTITUTION', f: 'Expert', t: 'ResearchInstitution', l: '任职科研机构', p: false, n: 13 },
    { k: 'EXPERT_AREA', f: 'Expert', t: 'Indication', l: '专家领域', p: true, n: 0 },
    { k: 'EXPERT_GUIDELINE', f: 'Expert', t: 'Guideline', l: '指南执笔', p: true, n: 0 },
    { k: 'EXPERT_SOCIETY', f: 'Expert', t: 'Society', l: '学会任职', p: false, n: 1876 },
    { k: 'EXPERT_ADVISES', f: 'Expert', t: 'Company', l: '顾问', p: true, n: 0 },
    { k: 'LIT_EXPERT', f: 'Literature', t: 'Expert', l: '文献作者（专家）', p: true, n: 0 },
    { k: 'EVENT_EXPERT', f: 'AcademicEvent', t: 'Expert', l: '活动讲者（专家）', p: false, n: 7636 },
    { k: 'INSTITUTION_PARENT', f: 'ResearchInstitution', t: 'ResearchInstitution', l: '上级机构', p: false, n: 2572 },
    { k: 'INSTITUTION_HOSPITAL', f: 'ResearchInstitution', t: 'Hospital', l: '附属医院', p: false, n: 3058 },
    { k: 'INSTITUTION_OWNS_PATENT', f: 'Patent', t: 'ResearchInstitution', l: '专利权人（科研机构）', p: false, n: 123531 },
    { k: 'INSTITUTION_TARGET', f: 'ResearchInstitution', t: 'Target', l: '研究靶点', p: true, n: 0 },
    { k: 'INSTITUTION_TRIAL', f: 'ClinicalTrial', t: 'ResearchInstitution', l: '参与试验', p: false, n: 2284 },
    { k: 'INSTITUTION_DEAL', f: 'Deal', t: 'ResearchInstitution', l: '交易方（科研机构）', p: true, n: 0 },
    { k: 'LIT_INSTITUTION', f: 'Literature', t: 'ResearchInstitution', l: '作者单位', p: true, n: 0 },
    { k: 'GUIDELINE_SOCIETY', f: 'Guideline', t: 'Society', l: '发布学会', p: false, n: 3143 },
    { k: 'EVENT_SOCIETY', f: 'AcademicEvent', t: 'Society', l: '主办社会组织', p: true, n: 0 },
    { k: 'SOCIETY_MEMBER', f: 'Society', t: 'Company', l: '会员企业', p: true, n: 0 },
    { k: 'SOCIETY_SUPERVISOR', f: 'Society', t: 'HealthAgency', l: '业务主管单位', p: true, n: 0 },
    { k: 'SOCIETY_FUNDS_TRIAL', f: 'Society', t: 'ClinicalTrial', l: '资助试验', p: true, n: 0 },
    { k: 'SOCIETY_FUNDS_INSTITUTION', f: 'Society', t: 'ResearchInstitution', l: '资助科研机构', p: true, n: 0 },
    { k: 'REGISTRATION_DEVICE', f: 'DeviceRegistration', t: 'MedicalDevice', l: '注册的器械', p: false, n: 590633 },
    { k: 'REGISTRANT', f: 'DeviceRegistration', t: 'Company', l: '注册人', p: false, n: 9936 },
    { k: 'REGISTRATION_ISSUER', f: 'DeviceRegistration', t: 'HealthAgency', l: '发证部门', p: false, n: 399075 },
    { k: 'DEVICE_CATEGORY', f: 'MedicalDevice', t: 'DeviceCategory', l: '所属分类', p: false, n: 362159 },
    { k: 'CATEGORY_PARENT', f: 'DeviceCategory', t: 'DeviceCategory', l: '上级分类', p: false, n: 6883 },
    { k: 'MODEL_OF', f: 'DeviceModel', t: 'MedicalDevice', l: '型号所属器械', p: false, n: 1584249 },
    { k: 'DEVICE_INDICATION', f: 'MedicalDevice', t: 'Indication', l: '适用范围（疾病）', p: true, n: 0 },
    { k: 'DEVICE_STANDARD', f: 'MedicalDevice', t: 'Standard', l: '执行标准', p: true, n: 0 },
    { k: 'PATENT_DEVICE', f: 'Patent', t: 'MedicalDevice', l: '保护器械', p: true, n: 0 },
    { k: 'TRIAL_DEVICE', f: 'ClinicalTrial', t: 'MedicalDevice', l: '试验器械', p: true, n: 0 },
    { k: 'APPLICATION_DEVICE', f: 'RegulatoryApplication', t: 'MedicalDevice', l: '申报器械', p: true, n: 0 },
    { k: 'DAE_DEVICE', f: 'DeviceAdverseEvent', t: 'MedicalDevice', l: '涉及器械', p: false, n: 14897 },
    { k: 'DAE_HOSPITAL', f: 'DeviceAdverseEvent', t: 'Hospital', l: '报告医院', p: true, n: 0 },
    { k: 'RECALL_DEVICE', f: 'DeviceRecall', t: 'MedicalDevice', l: '召回器械', p: false, n: 136 },
    { k: 'RECALL_COMPANY', f: 'DeviceRecall', t: 'Company', l: '召回企业', p: false, n: 1413 },
    { k: 'VBP_DEVICE', f: 'VolumeProcurement', t: 'MedicalDevice', l: '集采耗材', p: true, n: 0 },
    { k: 'SALES_DEVICE', f: 'SalesRecord', t: 'MedicalDevice', l: '销售器械', p: true, n: 0 },
    { k: 'POLICY_DEVICE', f: 'Policy', t: 'MedicalDevice', l: '政策涉及器械', p: true, n: 0 },
    { k: 'DEAL_DEVICE', f: 'Deal', t: 'MedicalDevice', l: '交易器械', p: true, n: 0 },
    { k: 'DEVICE_DRUG', f: 'MedicalDevice', t: 'Drug', l: '药械组合 / 伴随诊断', p: true, n: 0 },
    { k: 'DEVICE_TARGET', f: 'MedicalDevice', t: 'Target', l: '检测靶点', p: true, n: 0 },
    { k: 'PRICE_DRUG', f: 'PriceRecord', t: 'Drug', l: '药品价格', p: true, n: 0 },
    { k: 'PRICE_DEVICE', f: 'PriceRecord', t: 'MedicalDevice', l: '器械价格', p: true, n: 0 },
    { k: 'PRICE_COMPANY', f: 'PriceRecord', t: 'Company', l: '报价企业', p: true, n: 0 },
    { k: 'PRICE_ISSUER', f: 'PriceRecord', t: 'HealthAgency', l: '公布部门', p: true, n: 0 },
    { k: 'PRICE_PROCUREMENT', f: 'PriceRecord', t: 'VolumeProcurement', l: '来自集采', p: true, n: 0 },
    { k: 'EXCLUSIVITY_DRUG', f: 'Exclusivity', t: 'Drug', l: '独占药物', p: false, n: 1406 },
    { k: 'EXCLUSIVITY_LISTING', f: 'Exclusivity', t: 'PatentListing', l: '所在登记', p: false, n: 10430 },
    { k: 'EXCLUSIVITY_APPLICATION', f: 'Exclusivity', t: 'RegulatoryApplication', l: '触发申请', p: false, n: 1635 },
    { k: 'EXCLUSIVITY_PATENT', f: 'Exclusivity', t: 'Patent', l: '补充保护的专利', p: true, n: 0 },
    { k: 'CLAUSE_OF', f: 'PolicyClause', t: 'Policy', l: '所属法规', p: true, n: 0 },
    { k: 'RULE_CLAUSE', f: 'ComplianceRule', t: 'PolicyClause', l: '规则出自条款（条款级）', p: true, n: 0 },
    { k: 'POLICY_EVENT_OF', f: 'PolicyEvent', t: 'Policy', l: '事件所属政策', p: true, n: 0 },
    { k: 'POLICY_EVENT_AGENCY', f: 'PolicyEvent', t: 'HealthAgency', l: '事件发布部门', p: true, n: 0 },
    { k: 'POLICY_AMENDS', f: 'Policy', t: 'Policy', l: '修订 / 废止', p: true, n: 0 },
    { k: 'INDICATION_DISEASE', f: 'Indication', t: 'Disease', l: '对应疾病', p: false, n: 3478 },
    { k: 'DISEASE_PARENT', f: 'Disease', t: 'Disease', l: '上级疾病', p: false, n: 5099 },
    { k: 'LIT_DISEASE', f: 'Literature', t: 'Disease', l: '文献涉及疾病', p: true, n: 0 },
    { k: 'GUIDELINE_DISEASE', f: 'Guideline', t: 'Disease', l: '指南针对疾病（主数据）', p: false, n: 2261 },
    { k: 'TRIAL_CONDITION', f: 'ClinicalTrial', t: 'Disease', l: '试验疾病', p: false, n: 1081154 },
    { k: 'TARGET_DISEASE', f: 'Target', t: 'Disease', l: '靶点关联疾病（主数据）', p: true, n: 0 },
    { k: 'DISEASE_ANATOMY', f: 'Disease', t: 'Anatomy', l: '病变部位', p: true, n: 0 },
    { k: 'DRUG_BIOLOGIC', f: 'Drug', t: 'BiologicMolecule', l: '活性成分（生物大分子）', p: false, n: 402 },
    { k: 'BIOSIMILAR_OF', f: 'Drug', t: 'Drug', l: '生物类似药参照药', p: true, n: 0 },
    { k: 'BIOLOGIC_TARGET', f: 'BiologicMolecule', t: 'Target', l: '结合靶点', p: true, n: 0 },
    { k: 'PATENT_BIOLOGIC', f: 'Patent', t: 'BiologicMolecule', l: '保护生物大分子', p: true, n: 0 },
    { k: 'APPLICATION_AGENCY', f: 'RegulatoryApplication', t: 'HealthAgency', l: '受理机构', p: false, n: 28315 },
    { k: 'LABEL_AGENCY', f: 'DrugLabel', t: 'HealthAgency', l: '说明书核准机构', p: false, n: 138001 },
    { k: 'LISTING_AGENCY', f: 'PatentListing', t: 'HealthAgency', l: '登记机构', p: false, n: 8301 },
    { k: 'CASE_DISEASE', f: 'MedicalCase', t: 'Disease', l: '病例疾病', p: true, n: 0 },
    { k: 'CASE_DRUG', f: 'MedicalCase', t: 'Drug', l: '病例用药', p: true, n: 0 },
    { k: 'CASE_DEVICE', f: 'MedicalCase', t: 'MedicalDevice', l: '病例用械', p: true, n: 0 },
    { k: 'CASE_HOSPITAL', f: 'MedicalCase', t: 'Hospital', l: '病例医院', p: true, n: 0 },
    { k: 'CASE_DOCTOR', f: 'MedicalCase', t: 'Doctor', l: '病例医生', p: true, n: 0 },
    { k: 'EVENT_CASE', f: 'AcademicEvent', t: 'MedicalCase', l: '活动病例', p: true, n: 0 },
    { k: 'CASE_LIT', f: 'MedicalCase', t: 'Literature', l: '病例出处', p: true, n: 0 },
    { k: 'SAFETY_CASE', f: 'SafetyReport', t: 'MedicalCase', l: '安全报告对应病例', p: true, n: 0 },
    { k: 'GENE_ENCODES', f: 'Gene', t: 'Protein', l: '编码蛋白', p: false, n: 5103 },
    { k: 'TARGET_GENE', f: 'Target', t: 'Gene', l: '靶点基因', p: false, n: 7045 },
    { k: 'TARGET_PROTEIN', f: 'Target', t: 'Protein', l: '靶点蛋白', p: false, n: 3541 },
    { k: 'PROTEIN_DOMAIN', f: 'Protein', t: 'ProteinDomain', l: '含结构域', p: false, n: 21544 },
    { k: 'PROTEIN_PATHWAY', f: 'Protein', t: 'Pathway', l: '参与通路（蛋白）', p: false, n: 78927 },
    { k: 'GENE_PATHWAY', f: 'Gene', t: 'Pathway', l: '参与通路（基因）', p: false, n: 52698 },
    { k: 'GENE_DISEASE', f: 'Gene', t: 'Disease', l: '基因关联疾病', p: true, n: 0 },
    { k: 'PROTEIN_TAXON', f: 'Protein', t: 'Taxonomy', l: '所属物种', p: false, n: 11389 },
    { k: 'GENE_TAXON', f: 'Gene', t: 'Taxonomy', l: '基因所属物种', p: false, n: 8596 },
    { k: 'COMPOUND_PATHWAY', f: 'Compound', t: 'Pathway', l: '化合物参与通路', p: true, n: 0 },
    { k: 'ASSAY_TARGET', f: 'BioAssay', t: 'Protein', l: '实验靶标', p: false, n: 68242 },
    { k: 'ASSAY_CELLLINE', f: 'BioAssay', t: 'CellLine', l: '实验细胞系', p: false, n: 35130 },
    { k: 'ASSAY_LIT', f: 'BioAssay', t: 'Literature', l: '实验出处', p: true, n: 0 },
    { k: 'RESULT_OF', f: 'ActivityResult', t: 'BioAssay', l: '所属实验', p: false, n: 211753 },
    { k: 'RESULT_COMPOUND', f: 'ActivityResult', t: 'Compound', l: '受试化合物', p: true, n: 0 },
    { k: 'RESULT_BIOLOGIC', f: 'ActivityResult', t: 'BiologicMolecule', l: '受试生物大分子', p: false, n: 2 },
    { k: 'CELLLINE_DISEASE', f: 'CellLine', t: 'Disease', l: '细胞系疾病来源', p: true, n: 0 },
    { k: 'CELLLINE_ANATOMY', f: 'CellLine', t: 'Anatomy', l: '细胞系组织来源', p: false, n: 88 },
    { k: 'CELLLINE_TAXON', f: 'CellLine', t: 'Taxonomy', l: '细胞系物种', p: false, n: 1952 },
    { k: 'LIT_GENE', f: 'Literature', t: 'Gene', l: '文献涉及基因', p: true, n: 0 },
    { k: 'LIT_COMPOUND', f: 'Literature', t: 'Compound', l: '文献涉及化合物', p: true, n: 0 },
    { k: 'LIT_GRANT', f: 'Literature', t: 'Grant', l: '受资助', p: true, n: 0 },
    { k: 'GRANT_INSTITUTION', f: 'Grant', t: 'ResearchInstitution', l: '承担机构', p: false, n: 94187 },
    { k: 'GRANT_EXPERT', f: 'Grant', t: 'Expert', l: '项目负责人', p: true, n: 0 },
    { k: 'CONF_SOCIETY', f: 'Conference', t: 'Society', l: '主办学会', p: false, n: 935 },
    { k: 'CONF_SPEAKER', f: 'Conference', t: 'Expert', l: '会议讲者', p: false, n: 6036 },
    { k: 'CONF_DISEASE', f: 'Conference', t: 'Disease', l: '会议领域', p: true, n: 0 },
    { k: 'LIT_CONFERENCE', f: 'Literature', t: 'Conference', l: '会议摘要出处', p: true, n: 0 },
    { k: 'CONF_SPONSOR', f: 'Conference', t: 'Company', l: '赞助企业', p: true, n: 0 },
    { k: 'POPSCI_DISEASE', f: 'PopSciContent', t: 'Disease', l: '科普疾病', p: false, n: 41645 },
    { k: 'POPSCI_DRUG', f: 'PopSciContent', t: 'Drug', l: '科普药物', p: true, n: 0 },
    { k: 'POPSCI_AUTHOR', f: 'PopSciContent', t: 'Doctor', l: '科普作者 / 审核医生', p: false, n: 129965 },
    { k: 'POPSCI_SPONSOR', f: 'PopSciContent', t: 'Company', l: '科普出品方', p: true, n: 0 },
    { k: 'POPSCI_EVENT', f: 'PopSciContent', t: 'AcademicEvent', l: '所属活动', p: true, n: 0 },
    { k: 'CONSULT_DISEASE', f: 'Consultation', t: 'Disease', l: '问诊疾病', p: true, n: 0 },
    { k: 'CONSULT_DOCTOR', f: 'Consultation', t: 'Doctor', l: '接诊医生', p: true, n: 0 },
    { k: 'CONSULT_HOSPITAL', f: 'Consultation', t: 'Hospital', l: '互联网医院', p: true, n: 0 },
    { k: 'CONSULT_DRUG', f: 'Consultation', t: 'Drug', l: '处方药品', p: true, n: 0 },
    { k: 'METRIC_POPSCI', f: 'AccessMetric', t: 'PopSciContent', l: '访问的科普内容', p: true, n: 0 },
    { k: 'METRIC_CONTENT', f: 'AccessMetric', t: 'MarketingContent', l: '访问的营销内容', p: true, n: 0 },
    { k: 'METRIC_DRUG', f: 'AccessMetric', t: 'Drug', l: '访问涉及药物', p: true, n: 0 },
    { k: 'METRIC_DISEASE', f: 'AccessMetric', t: 'Disease', l: '访问涉及疾病', p: true, n: 0 },
    { k: 'BIOMARKER_GENE', f: 'Biomarker', t: 'Gene', l: '标志物基因', p: false, n: 6 },
    { k: 'BIOMARKER_DISEASE', f: 'Biomarker', t: 'Disease', l: '标志物疾病', p: false, n: 34 },
    { k: 'TRIAL_BIOMARKER', f: 'ClinicalTrial', t: 'Biomarker', l: '试验标志物', p: true, n: 0 },
    { k: 'DEVICE_BIOMARKER', f: 'MedicalDevice', t: 'Biomarker', l: '检测标志物', p: true, n: 0 },
    { k: 'DRUG_BIOMARKER', f: 'Drug', t: 'Biomarker', l: '用药标志物', p: true, n: 0 },
    { k: 'PRECLIN_DRUG', f: 'PreclinicalStudy', t: 'Drug', l: '临床前研究药物', p: true, n: 0 },
    { k: 'PRECLIN_CRO', f: 'PreclinicalStudy', t: 'Company', l: '承担机构', p: true, n: 0 },
    { k: 'PRECLIN_LIT', f: 'PreclinicalStudy', t: 'Literature', l: '研究出处', p: true, n: 0 },
    { k: 'TRIAL_CRO', f: 'ClinicalTrial', t: 'Company', l: 'CRO', p: true, n: 0 },
    { k: 'TRIAL_INVESTIGATOR', f: 'ClinicalTrial', t: 'Doctor', l: '研究者', p: false, n: 152647 },
    { k: 'RESULT_TRIAL', f: 'TrialResult', t: 'ClinicalTrial', l: '结果所属试验', p: false, n: 9114 },
    { k: 'RESULT_ENDPOINT', f: 'TrialResult', t: 'Endpoint', l: '结果终点', p: true, n: 0 },
    { k: 'RESULT_LIT', f: 'TrialResult', t: 'Literature', l: '结果出处（文献）', p: true, n: 0 },
    { k: 'RESULT_CONFERENCE', f: 'TrialResult', t: 'Conference', l: '结果发布会议', p: true, n: 0 },
    { k: 'DESIGNATION_DRUG', f: 'RegulatoryDesignation', t: 'Drug', l: '资格药物', p: false, n: 15334 },
    { k: 'DESIGNATION_INDICATION', f: 'RegulatoryDesignation', t: 'Indication', l: '资格适应症', p: false, n: 4527 },
    { k: 'DESIGNATION_APPLICATION', f: 'RegulatoryDesignation', t: 'RegulatoryApplication', l: '资格对应申请', p: true, n: 0 },
    { k: 'DESIGNATION_AGENCY', f: 'RegulatoryDesignation', t: 'HealthAgency', l: '授予机构', p: false, n: 13673 },
    { k: 'REVIEW_EVENT_OF', f: 'ReviewEvent', t: 'RegulatoryApplication', l: '事件所属申请', p: true, n: 0 },
    { k: 'PRODUCT_OF', f: 'DrugProduct', t: 'Drug', l: '制剂所属药物', p: false, n: 97765 },
    { k: 'PRODUCT_APPROVAL', f: 'DrugProduct', t: 'Approval', l: '制剂批准', p: false, n: 482 },
    { k: 'MANUFACTURED_AT', f: 'DrugProduct', t: 'ManufacturingSite', l: '生产场地', p: true, n: 0 },
    { k: 'MANUFACTURER', f: 'DrugProduct', t: 'Company', l: '生产企业', p: false, n: 110813 },
    { k: 'SITE_OWNER', f: 'ManufacturingSite', t: 'Company', l: '场地所属企业', p: false, n: 535 },
    { k: 'INSPECTION_SITE', f: 'GmpInspection', t: 'ManufacturingSite', l: '受检场地', p: true, n: 0 },
    { k: 'INSPECTION_AGENCY', f: 'GmpInspection', t: 'HealthAgency', l: '检查机构', p: true, n: 0 },
    { k: 'DMF_HOLDER', f: 'DmfFiling', t: 'Company', l: '登记人', p: true, n: 0 },
    { k: 'DMF_COMPOUND', f: 'DmfFiling', t: 'Compound', l: '登记原料药', p: true, n: 0 },
    { k: 'PRODUCT_DMF', f: 'DrugProduct', t: 'DmfFiling', l: '关联审评的原辅包', p: true, n: 0 },
    { k: 'REFERENCE_PRODUCT', f: 'DrugProduct', t: 'DrugProduct', l: '参比制剂', p: true, n: 0 },
    { k: 'REIMB_CATALOG', f: 'Reimbursement', t: 'ReimbursementCatalog', l: '所属医保目录', p: false, n: 3902 },
    { k: 'CATALOG_ISSUER', f: 'ReimbursementCatalog', t: 'HealthAgency', l: '目录发布部门', p: false, n: 2 },
    { k: 'LISTING_PRODUCT', f: 'HospitalListing', t: 'DrugProduct', l: '准入制剂', p: true, n: 0 },
    { k: 'LISTING_HOSPITAL', f: 'HospitalListing', t: 'Hospital', l: '进院医院', p: true, n: 0 },
    { k: 'LISTING_PLATFORM', f: 'HospitalListing', t: 'HealthAgency', l: '挂网平台', p: true, n: 0 },
    { k: 'GROUP_DISEASE', f: 'PaymentGroup', t: 'Disease', l: '病组疾病', p: false, n: 12301 },
    { k: 'GROUP_AGENCY', f: 'PaymentGroup', t: 'HealthAgency', l: '病组发布部门', p: false, n: 10589 },
    { k: 'GROUP_POLICY', f: 'PaymentGroup', t: 'Policy', l: '病组依据政策', p: true, n: 0 },
    { k: 'PRESC_DRUG', f: 'PrescriptionStat', t: 'Drug', l: '处方药品', p: true, n: 0 },
    { k: 'PRESC_HOSPITAL', f: 'PrescriptionStat', t: 'Hospital', l: '处方医院', p: true, n: 0 },
    { k: 'PRESC_DEPT', f: 'PrescriptionStat', t: 'Department', l: '处方科室', p: true, n: 0 },
    { k: 'PRICE_PRODUCT', f: 'PriceRecord', t: 'DrugProduct', l: '制剂价格', p: true, n: 0 },
    { k: 'SALES_PRODUCT', f: 'SalesRecord', t: 'DrugProduct', l: '销售制剂', p: true, n: 0 },
    { k: 'REP_COMPANY', f: 'SalesRep', t: 'Company', l: '所属企业', p: true, n: 0 },
    { k: 'INTERACTION_DOCTOR', f: 'InteractionRecord', t: 'Doctor', l: '互动医生', p: true, n: 0 },
    { k: 'INTERACTION_REP', f: 'InteractionRecord', t: 'SalesRep', l: '互动代表', p: true, n: 0 },
    { k: 'INTERACTION_CONTENT', f: 'InteractionRecord', t: 'MarketingContent', l: '互动内容', p: true, n: 0 },
    { k: 'INTERACTION_DRUG', f: 'InteractionRecord', t: 'Drug', l: '互动产品', p: true, n: 0 },
    { k: 'OUTLET_SELLS', f: 'RetailOutlet', t: 'DrugProduct', l: '终端在售', p: true, n: 0 },
    { k: 'DISTRIBUTES', f: 'Company', t: 'DrugProduct', l: '经销', p: true, n: 0 },
    { k: 'COMPETES_WITH', f: 'Drug', t: 'Drug', l: '竞品', p: true, n: 0 },
    { k: 'POPULATION_DISEASE', f: 'PatientPopulation', t: 'Disease', l: '人群疾病', p: false, n: 197 },
    { k: 'PATIENT_ORG_DISEASE', f: 'Society', t: 'Disease', l: '患者组织关注疾病', p: true, n: 0 },
    { k: 'RMP_DRUG', f: 'RiskManagementPlan', t: 'Drug', l: '计划所属药物', p: true, n: 0 },
    { k: 'RMP_SIGNAL', f: 'RiskManagementPlan', t: 'SafetySignal', l: '计划覆盖信号', p: true, n: 0 },
    { k: 'LABELCHANGE_LABEL', f: 'LabelChange', t: 'DrugLabel', l: '变更的说明书', p: true, n: 0 },
    { k: 'LABELCHANGE_SIGNAL', f: 'LabelChange', t: 'SafetySignal', l: '变更起因（信号）', p: true, n: 0 },
    { k: 'DRUGRECALL_PRODUCT', f: 'DrugRecall', t: 'DrugProduct', l: '召回制剂', p: false, n: 8248 },
    { k: 'DRUGRECALL_COMPANY', f: 'DrugRecall', t: 'Company', l: '召回企业', p: false, n: 3599 },
    { k: 'REPORTED_BY', f: 'SafetyReport', t: 'Doctor', l: '报告人（医生）', p: true, n: 0 },
    { k: 'PLE_PATENT', f: 'PatentLegalEvent', t: 'Patent', l: '涉及专利', p: false, n: 966178 },
    { k: 'PLE_PARTY', f: 'PatentLegalEvent', t: 'Company', l: '当事人', p: true, n: 0 },
    { k: 'PLE_APPLICATION', f: 'PatentLegalEvent', t: 'RegulatoryApplication', l: '涉及申请', p: true, n: 0 },
    { k: 'DOCTOR_DISEASE', f: 'Doctor', t: 'Disease', l: '擅长疾病', p: true, n: 0 },
    { k: 'DOCTOR_GUIDELINE', f: 'Doctor', t: 'Guideline', l: '指南编写', p: true, n: 0 },
    { k: 'DOCTOR_INVENTOR', f: 'Patent', t: 'Doctor', l: '专利发明人', p: true, n: 0 },
    { k: 'DOCTOR_SOCIETY', f: 'Doctor', t: 'Society', l: '学会任职（医生）', p: true, n: 0 },
    { k: 'GRANT_DOCTOR', f: 'Grant', t: 'Doctor', l: '基金负责人（医生）', p: false, n: 16632 },
    { k: 'MENTOR_OF', f: 'Doctor', t: 'Doctor', l: '师承', p: true, n: 0 },
    { k: 'COLLABORATES_WITH', f: 'Doctor', t: 'Doctor', l: '合作者', p: true, n: 0 },
    { k: 'EVENT_ATTENDEE', f: 'AcademicEvent', t: 'Doctor', l: '听众', p: true, n: 0 },
    { k: 'CONTENT_REACH', f: 'MarketingContent', t: 'Doctor', l: '内容触达', p: true, n: 0 },
    { k: 'HONORARIUM_DOCTOR', f: 'HonorariumRecord', t: 'Doctor', l: '收款医生', p: true, n: 0 },
    { k: 'HONORARIUM_PAYER', f: 'HonorariumRecord', t: 'Company', l: '支付方', p: true, n: 0 },
    { k: 'HONORARIUM_EVENT', f: 'HonorariumRecord', t: 'AcademicEvent', l: '对应活动', p: true, n: 0 },
    { k: 'DISCLOSURE_DOCTOR', f: 'PaymentDisclosure', t: 'Doctor', l: '披露医生', p: true, n: 0 },
    { k: 'DISCLOSURE_PAYER', f: 'PaymentDisclosure', t: 'Company', l: '披露支付方', p: true, n: 0 },
    { k: 'SANCTION_DOCTOR', f: 'SanctionRecord', t: 'Doctor', l: '受处罚医生', p: true, n: 0 },
    { k: 'SANCTION_HOSPITAL', f: 'SanctionRecord', t: 'Hospital', l: '受处罚医院', p: true, n: 0 },
    { k: 'SANCTION_COMPANY', f: 'SanctionRecord', t: 'Company', l: '受处罚企业', p: false, n: 2969 },
    { k: 'SANCTION_AGENCY', f: 'SanctionRecord', t: 'HealthAgency', l: '处罚机关', p: false, n: 535 },
    { k: 'COMPANY_TARGET', f: 'Company', t: 'Target', l: '研发靶点', p: false, n: 42739 },
    { k: 'DEVEVENT_DRUG', f: 'DrugEvent', t: 'Drug', l: '动态涉及药物', p: false, n: 434696 },
    { k: 'DEVEVENT_INDICATION', f: 'DrugEvent', t: 'Indication', l: '动态涉及适应症', p: false, n: 1507963 },
    { k: 'DEVEVENT_TARGET', f: 'DrugEvent', t: 'Target', l: '动态涉及靶点', p: false, n: 88690 },
    { k: 'DRUG_INDICATION', f: 'Drug', t: 'Indication', l: '已知适应症', p: false, n: 39520 },
    { k: 'FORMULA_INGREDIENT', f: 'TcmFormulation', t: 'TcmMaterial', l: '处方组成', p: false, n: 12125 },
    { k: 'FORMULA_INDICATION', f: 'TcmFormulation', t: 'Indication', l: '主治', p: false, n: 1007 },
    { k: 'TCM_INDICATION', f: 'TcmMaterial', t: 'Indication', l: '主治', p: false, n: 1900 },
    { k: 'MATERIAL_COMPONENT', f: 'TcmMaterial', t: 'Compound', l: '主要化学成分', p: false, n: 2568 },
    { k: 'FORMULA_DRUG', f: 'TcmFormulation', t: 'Drug', l: '对应药物', p: false, n: 2 },
    { k: 'PATENT_TARGET', f: 'Patent', t: 'Target', l: '涉及靶点', p: false, n: 72621 },
    { k: 'CONF_PARTICIPANT', f: 'Conference', t: 'Doctor', l: '参加会议', p: false, n: 1159273 },
    { k: 'GRANT_HOSPITAL', f: 'Grant', t: 'Hospital', l: '依托医院', p: false, n: 5840 },
    { k: 'PRODUCT_OF_TCM', f: 'DrugProduct', t: 'TcmFormulation', l: '中成药品种', p: false, n: 4325 },
    { k: 'RESULT_DRUG', f: 'ActivityResult', t: 'Drug', l: '受试药物', p: false, n: 119361 },
    { k: 'RESULT_TARGET', f: 'ActivityResult', t: 'Target', l: '作用靶点', p: false, n: 45158 },
    { k: 'EVENT_CONFERENCE', f: 'AcademicEvent', t: 'Conference', l: '所属会议', p: false, n: 4216 },
    { k: 'LABEL_PRODUCT', f: 'DrugLabel', t: 'DrugProduct', l: '对应药品（批准文号）', p: false, n: 42401 },
    { k: 'REVIEW_EVENT_DRUG', f: 'ReviewEvent', t: 'Drug', l: '涉及药物', p: false, n: 13923 },
    { k: 'REVIEW_EVENT_AGENCY', f: 'ReviewEvent', t: 'HealthAgency', l: '审评机构', p: false, n: 11308 },
    { k: 'REGISTRATION_SITE', f: 'DeviceRegistration', t: 'ManufacturingSite', l: '生产场地', p: false, n: 410435 },
    { k: 'GUIDELINE_BIOMARKER', f: 'Guideline', t: 'Biomarker', l: '提到的标志物', p: false, n: 639 },
    { k: 'DRUGRECALL_DRUG', f: 'DrugRecall', t: 'Drug', l: '涉及药物', p: false, n: 2197 },
    { k: 'PATHWAY_PARENT', f: 'Pathway', t: 'Pathway', l: '上级通路', p: false, n: 2905 },
    { k: 'TOX_RESULT_DRUG', f: 'ToxicityResult', t: 'Drug', l: '受试药物', p: false, n: 48486 },
    { k: 'TOX_RESULT_OF', f: 'ToxicityResult', t: 'BioAssay', l: '来自实验', p: false, n: 71476 },
    { k: 'RWD_SOURCE_DISEASE', f: 'RwdSource', t: 'Disease', l: '覆盖疾病', p: false, n: 73 },
    { k: 'RWD_SOURCE_HOSPITAL', f: 'RwdSource', t: 'Hospital', l: '牵头医院', p: false, n: 13 },
    { k: 'TRIAL_RWD_SOURCE', f: 'ClinicalTrial', t: 'RwdSource', l: '使用数据源', p: false, n: 135 },
    { k: 'GROUP_PARENT', f: 'PaymentGroup', t: 'PaymentGroup', l: '上级分组', p: false, n: 5973 },
  ],
  dom: {
    Company: 'party',
    Person: 'party',
    Patent: 'ip',
    RiskEvent: 'event',
    Product: 'tech',
    Policy: 'policy',
    Standard: 'tech',
    Investor: 'capital',
    FinancingEvent: 'capital',
    Target: 'rd',
    Compound: 'rd',
    Drug: 'rd',
    Pipeline: 'rd',
    Indication: 'rd',
    Mechanism: 'rd',
    ClinicalTrial: 'clinical',
    Endpoint: 'clinical',
    PatentFamily: 'ip',
    Markush: 'ip',
    FtoOpinion: 'ip',
    Deal: 'market',
    Approval: 'market',
    Reimbursement: 'market',
    Doctor: 'network',
    Hospital: 'network',
    AcademicEvent: 'network',
    Literature: 'network',
    AdverseEvent: 'network',
    SafetyReport: 'network',
    SafetySignal: 'network',
    HealthAgency: 'policy',
    VolumeProcurement: 'market',
    Guideline: 'content',
    ComplianceRule: 'content',
    PatentListing: 'ip',
    RegulatoryApplication: 'market',
    DrugLabel: 'market',
    CrystalForm: 'rd',
    MarketingContent: 'content',
    ClientSolution: 'ip',
    SalesRecord: 'market',
    Department: 'network',
    Expert: 'network',
    ResearchInstitution: 'party',
    Society: 'party',
    MedicalDevice: 'device',
    DeviceRegistration: 'device',
    DeviceCategory: 'device',
    DeviceModel: 'device',
    DeviceAdverseEvent: 'device',
    DeviceRecall: 'device',
    PriceRecord: 'market',
    Exclusivity: 'ip',
    PolicyClause: 'policy',
    PolicyEvent: 'policy',
    Disease: 'rd',
    BiologicMolecule: 'rd',
    MedicalCase: 'clinical',
    Gene: 'biomed',
    Protein: 'biomed',
    Pathway: 'biomed',
    ProteinDomain: 'biomed',
    BioAssay: 'biomed',
    ActivityResult: 'biomed',
    CellLine: 'biomed',
    Taxonomy: 'biomed',
    Anatomy: 'biomed',
    Conference: 'network',
    PopSciContent: 'content',
    Consultation: 'network',
    AccessMetric: 'content',
    Grant: 'biomed',
    Biomarker: 'rd',
    PreclinicalStudy: 'rd',
    TrialResult: 'clinical',
    RegulatoryDesignation: 'market',
    ReviewEvent: 'market',
    DrugProduct: 'cmc',
    ManufacturingSite: 'cmc',
    GmpInspection: 'cmc',
    DmfFiling: 'cmc',
    ReimbursementCatalog: 'market',
    HospitalListing: 'market',
    PaymentGroup: 'market',
    PrescriptionStat: 'market',
    SalesRep: 'network',
    InteractionRecord: 'network',
    RetailOutlet: 'market',
    PatientPopulation: 'network',
    RiskManagementPlan: 'network',
    LabelChange: 'network',
    DrugRecall: 'network',
    PatentLegalEvent: 'ip',
    HonorariumRecord: 'content',
    PaymentDisclosure: 'content',
    SanctionRecord: 'content',
    DrugEvent: 'rd',
    IpIntel: 'ip',
    TcmMaterial: 'rd',
    TcmFormulation: 'rd',
    ToxicityResult: 'biomed',
    RwdSource: 'clinical',
  },
};

export function buildOntologyModel(): OntologyModel {
  const nodes: OntologyNode[] = Object.entries(RAW_ONTOLOGY.types).map(([id, entry]) => {
    const rawDom = FIX[id] || RAW_ONTOLOGY.dom[id] || 'party';
    const dom = DOMAIN_META[rawDom] ? rawDom : 'party';
    return { id, l: entry.l, p: entry.p, n: entry.n, dom };
  });

  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const links: OntologyLink[] = RAW_ONTOLOGY.rels
    .filter((l) => byId[l.f] && byId[l.t])
    .map((l) => ({
      k: l.k,
      f: l.f,
      t: l.t,
      l: l.l,
      p: l.p,
      n: l.n,
      sl: l.f === l.t,
    }));

  const draw = links.filter((l) => !l.sl);
  const strong = new Set(
    draw
      .filter((l) => !l.p)
      .sort((a, b) => b.n - a.n)
      .slice(0, 80),
  );

  const nbr: Record<string, Set<string>> = {};
  nodes.forEach((n) => {
    nbr[n.id] = new Set([n.id]);
  });
  links.forEach((l) => {
    nbr[l.f].add(l.t);
    nbr[l.t].add(l.f);
  });

  const deg: Record<string, number> = {};
  links.forEach((l) => {
    if (l.sl) {
      deg[l.f] = (deg[l.f] || 0) + 1;
      return;
    }
    deg[l.f] = (deg[l.f] || 0) + 1;
    deg[l.t] = (deg[l.t] || 0) + 1;
  });

  const doms: OntologyDomain[] = ORDER.filter((d) => nodes.some((n) => n.dom === d)).map((d) => {
    const ns = nodes.filter((n) => n.dom === d).sort((a, b) => Number(a.p) - Number(b.p) || b.n - a.n);
    const meta = DOMAIN_META[d];
    return {
      d,
      name: meta.name,
      c: meta.c,
      tone: meta.tone,
      ns,
      k: ns.filter((n) => !n.p).length,
      kp: ns.filter((n) => n.p).length,
      n: ns.reduce((acc, n) => acc + n.n, 0),
    };
  });

  const domOf = Object.fromEntries(doms.map((x) => [x.d, x]));
  const stat = {
    doms: doms.length,
    types: nodes.filter((n) => !n.p).length,
    planned: nodes.filter((n) => n.p).length,
    objs: nodes.reduce((acc, n) => acc + n.n, 0),
    links: links.filter((l) => !l.p).length,
    rels: links.reduce((acc, l) => acc + l.n, 0),
  };

  return {
    nodes,
    byId,
    links,
    draw,
    strong,
    nbr,
    deg,
    doms,
    domOf,
    stat,
    maxN: Math.max(1, ...nodes.map((n) => n.n)),
    maxL: Math.max(1, ...draw.map((l) => l.n)),
    version: RAW_ONTOLOGY.version,
  };
}

export const ONTOLOGY_MODEL = buildOntologyModel();
