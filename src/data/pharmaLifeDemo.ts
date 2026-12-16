export type FlagshipDrugId = 'pembrolizumab' | 'semaglutide' | 'zanubrutinib';

export interface DrugOptionMeta {
  id: FlagshipDrugId;
  label: string;
  cnName: string;
  mechanismTag: string;
}

export interface PharmaPlanetNode {
  id: string;
  k: string;
  f: string | null;
  label: string;
  cnt: number;
  col: string;
  am: number;
  pr: number;
  lit: number;
  itemLit: number[];
  satLit: number[];
  exact: boolean;
  ringIdx: number;
  ringTitle: string;
  ringSharePct: number;
}

export interface PharmaOrbitRing {
  ri: number;
  name: string;
  title: string;
  r: number;
  col: string;
  lit: number | null;
  planets: PharmaPlanetNode[];
}

export type PharmaMilestone = [year: number, title: string, color: string];

export interface PharmaUniverseModel {
  id: FlagshipDrugId;
  name: string;
  en: string;
  phase: string;
  yMin: number;
  yMax: number;
  ms: PharmaMilestone[];
  rings: PharmaOrbitRing[];
  hist: Record<number, number>;
  totalObjects: number;
}

export const FLAGSHIP_DRUGS: DrugOptionMeta[] = [
  {
    id: 'pembrolizumab',
    label: 'Pembrolizumab',
    cnName: '帕博利珠单抗',
    mechanismTag: 'PD-1 单抗 · 全球适应证最广肿瘤免疫基石',
  },
  {
    id: 'semaglutide',
    label: 'Semaglutide',
    cnName: '司美格鲁肽',
    mechanismTag: 'GLP-1 激动剂 · 代谢与心血管跨界重磅',
  },
  {
    id: 'zanubrutinib',
    label: 'Zanubrutinib',
    cnName: '泽布替尼',
    mechanismTag: 'BTK 抑制剂 · 中美欧多法域头对头突破',
  },
];

interface RawRow {
  n: string;
  ph?: string;
  dt?: string;
  j?: string;
  end?: string;
  c?: number;
  p?: string;
}

interface RawUniversePayload {
  id: FlagshipDrugId;
  name: string;
  en: string;
  phase: string;
  groups: Record<string, { label: string; rows: RawRow[] }>;
  totals: Record<string, number>;
}

const PH = (p?: string) => {
  const s = (p || '').toString();
  if (/IV|4|四/.test(s)) return 'IV 期';
  if (/III|3|三/.test(s)) return 'III 期';
  if (/II|2|二/.test(s)) return 'II 期';
  if (/I|1|一/.test(s)) return 'I 期';
  if (/观察|observ/i.test(s)) return '观察性';
  return '其他';
};

const SIG = (c?: number) => {
  const val = c || 0;
  return val >= 1000 ? '≥1000 例' : val >= 100 ? '100–999 例' : '<100 例';
};

type GroupSpec = [key: string, col: string, facet?: (r: RawRow) => string];

const RING_SPECS: Array<{ r: number; name: string; g: GroupSpec[] }> = [
  {
    r: 95,
    name: '分子与适应症',
    g: [
      ['Target', '#5eead4'],
      ['Mechanism', '#5eead4'],
      ['Indication', '#86efac'],
    ],
  },
  {
    r: 180,
    name: '研发与临床',
    g: [
      ['ClinicalTrial', '#60a5fa', (r) => PH(r.ph)],
      ['DrugEvent', '#93c5fd'],
    ],
  },
  {
    r: 262,
    name: '注册与上市',
    g: [
      ['Approval', '#fbbf24', (r) => r.j || '其他'],
      ['RegulatoryApplication', '#fcd34d'],
      ['ReviewEvent', '#fde68a', (r) => r.j || '其他'],
      ['RegulatoryDesignation', '#fbbf24'],
      ['DrugProduct', '#fdba74'],
      ['Reimbursement', '#f59e0b'],
      ['Deal', '#fcd34d'],
    ],
  },
  {
    r: 338,
    name: '保护与安全',
    g: [
      ['PatentListing', '#c4b5fd'],
      ['Exclusivity', '#a78bfa'],
      ['SafetySignal', '#f87171', (r) => SIG(r.c)],
    ],
  },
  {
    r: 405,
    name: '医学网络',
    g: [
      ['Hospital', '#f9a8d4', (r) => r.p || '其他'],
      ['Doctor', '#f472b6'],
      ['Company', '#93c5fd'],
    ],
  },
];

const DATED: Record<string, keyof RawRow> = {
  ClinicalTrial: 'dt',
  DrugProduct: 'dt',
  RegulatoryApplication: 'dt',
  Deal: 'dt',
  PatentListing: 'dt',
};

const yearOf = (s?: string): number | null =>
  s && /^\d{4}/.test(s) ? Number(s.slice(0, 4)) : null;

interface DrugSeedConfig {
  id: FlagshipDrugId;
  name: string;
  en: string;
  phase: string;
  yStart: number;
  spanYears: number;
  scale: number;
  firstRegYear: number;
  firstDealYear: number;
  patentStartYear: number;
  patentEndMax: number;
  counts: {
    Target: number;
    Mechanism: number;
    Indication: number;
    ClinicalTrial: number;
    DrugEvent: number;
    Approval: number;
    ReviewEvent: number;
    RegulatoryApplication: number;
    RegulatoryDesignation: number;
    DrugProduct: number;
    Reimbursement: number;
    Deal: number;
    PatentListing: number;
    Exclusivity: number;
    SafetySignal: number;
    Hospital: number;
    Doctor: number;
    Company: number;
  };
}

const DRUG_CONFIGS: Record<FlagshipDrugId, DrugSeedConfig> = {
  pembrolizumab: {
    id: 'pembrolizumab',
    name: '帕博利珠单抗',
    en: 'Pembrolizumab',
    phase: '已上市 · 全球多瘤种标准方案',
    yStart: 2010,
    spanYears: 16,
    scale: 1,
    firstRegYear: 2014,
    firstDealYear: 2012,
    patentStartYear: 2008,
    patentEndMax: 2036,
    counts: {
      Target: 2,
      Mechanism: 3,
      Indication: 42,
      ClinicalTrial: 680,
      DrugEvent: 118,
      Approval: 74,
      ReviewEvent: 38,
      RegulatoryApplication: 92,
      RegulatoryDesignation: 16,
      DrugProduct: 28,
      Reimbursement: 12,
      Deal: 24,
      PatentListing: 48,
      Exclusivity: 14,
      SafetySignal: 215,
      Hospital: 410,
      Doctor: 920,
      Company: 58,
    },
  },
  semaglutide: {
    id: 'semaglutide',
    name: '司美格鲁肽',
    en: 'Semaglutide',
    phase: '已上市 · 代谢/心血管拓展',
    yStart: 2011,
    spanYears: 15,
    scale: 0.78,
    firstRegYear: 2017,
    firstDealYear: 2015,
    patentStartYear: 2009,
    patentEndMax: 2034,
    counts: {
      Target: 1,
      Mechanism: 2,
      Indication: 18,
      ClinicalTrial: 440,
      DrugEvent: 84,
      Approval: 49,
      ReviewEvent: 26,
      RegulatoryApplication: 64,
      RegulatoryDesignation: 9,
      DrugProduct: 22,
      Reimbursement: 14,
      Deal: 16,
      PatentListing: 56,
      Exclusivity: 12,
      SafetySignal: 164,
      Hospital: 318,
      Doctor: 690,
      Company: 41,
    },
  },
  zanubrutinib: {
    id: 'zanubrutinib',
    name: '泽布替尼',
    en: 'Zanubrutinib',
    phase: '已上市 · 全球化突破品种',
    yStart: 2013,
    spanYears: 13,
    scale: 0.62,
    firstRegYear: 2019,
    firstDealYear: 2017,
    patentStartYear: 2012,
    patentEndMax: 2037,
    counts: {
      Target: 1,
      Mechanism: 2,
      Indication: 14,
      ClinicalTrial: 268,
      DrugEvent: 62,
      Approval: 36,
      ReviewEvent: 21,
      RegulatoryApplication: 48,
      RegulatoryDesignation: 11,
      DrugProduct: 14,
      Reimbursement: 8,
      Deal: 13,
      PatentListing: 34,
      Exclusivity: 9,
      SafetySignal: 96,
      Hospital: 224,
      Doctor: 486,
      Company: 29,
    },
  },
};

// Adapts demo.js deterministic dataset generation for offline zero-latency 3D lifecycle exploration
function buildRawPayload(cfg: DrugSeedConfig): RawUniversePayload {
  const groups: Record<string, { label: string; rows: RawRow[] }> = {};
  const totals: Record<string, number> = {};

  const add = (
    key: string,
    label: string,
    count: number,
    detail: (i: number) => Partial<RawRow> = () => ({}),
  ) => {
    totals[key] = count;
    groups[key] = {
      label,
      rows: Array.from({ length: count }, (_, i) => ({
        n: `${label} ${i + 1}`,
        ...detail(i),
      })),
    };
  };

  const c = cfg.counts;
  add('Target', '靶点', c.Target);
  add('Mechanism', '作用机制', c.Mechanism);
  add('Indication', '适应症', c.Indication);
  add('ClinicalTrial', '临床试验', c.ClinicalTrial, (i) => ({
    ph: ['I', 'II', 'III', 'IV', '观察性'][i % 5],
    dt: String(
      cfg.yStart + Math.floor(Math.sqrt(i / Math.max(1, c.ClinicalTrial)) * cfg.spanYears),
    ),
  }));
  add('DrugEvent', '研发事件', c.DrugEvent);

  for (const [key, label, n] of [
    ['Approval', '批准', c.Approval],
    ['ReviewEvent', '审评', c.ReviewEvent],
  ] as const) {
    add(key, label, n, (i) => ({
      j: ['中国', '美国', '欧盟', '日本'][i % 4],
    }));
  }

  add('RegulatoryApplication', '注册申请', c.RegulatoryApplication, (i) => ({
    dt: String(cfg.firstRegYear + (i % Math.max(1, 2025 - cfg.firstRegYear + 1))),
  }));
  add('RegulatoryDesignation', '特殊认定', c.RegulatoryDesignation);
  add('DrugProduct', '制剂', c.DrugProduct, (i) => ({
    dt: String(cfg.firstRegYear + (i % Math.max(1, 2025 - cfg.firstRegYear + 1))),
  }));
  add('Reimbursement', '医保', c.Reimbursement);
  add('Deal', '交易', c.Deal, (i) => ({
    dt: String(cfg.firstDealYear + (i % Math.max(1, 2025 - cfg.firstDealYear + 1))),
  }));
  add('PatentListing', '专利', c.PatentListing, (i) => ({
    dt: String(cfg.patentStartYear + (i % 9)),
    end: String(cfg.patentEndMax - (i % 6)),
  }));
  add('Exclusivity', '独占期', c.Exclusivity, (i) => ({
    end: String(cfg.patentEndMax - 2 - (i % 4)),
  }));
  add('SafetySignal', '安全信号', c.SafetySignal, (i) => ({
    c: [24, 340, 1300][i % 3],
  }));
  add('Hospital', '试验中心', c.Hospital, (i) => ({
    p: ['北京', '上海', '浙江', '广东', '江苏', '四川'][i % 6],
  }));
  add('Doctor', '研究者', c.Doctor);
  add('Company', '企业', c.Company);

  return {
    id: cfg.id,
    name: cfg.name,
    en: cfg.en,
    phase: cfg.phase,
    groups,
    totals,
  };
}

function buildMilestones(U: RawUniversePayload): PharmaMilestone[] {
  const m: PharmaMilestone[] = [];
  const G = U.groups;
  const yv = (k: string, f: keyof RawRow) =>
    (G[k]?.rows || []).map((r) => yearOf(r[f] as string | undefined)).filter((y): y is number => y !== null);

  const minVal = (arr: number[]) => (arr.length ? Math.min(...arr) : null);
  const maxVal = (arr: number[]) => (arr.length ? Math.max(...arr) : null);

  const t0 = minVal(yv('ClinicalTrial', 'dt'));
  if (t0) m.push([t0, '首个试验登记', '#60a5fa']);

  const a0 = minVal([...yv('DrugProduct', 'dt'), ...yv('RegulatoryApplication', 'dt')]);
  if (a0) m.push([a0, '首个制剂 / 申请获批', '#fbbf24']);

  const d0 = minVal(yv('Deal', 'dt'));
  if (d0) m.push([d0, '首笔 BD 交易', '#fcd34d']);

  const e1 = maxVal([...yv('PatentListing', 'end'), ...yv('Exclusivity', 'end')]);
  if (e1) m.push([e1, '专利 / 独占最晚到期', '#c4b5fd']);

  return m;
}

// Ports Page.vue layout() algorithm cleanly into TypeScript
function layoutUniverse(U: RawUniversePayload): PharmaUniverseModel {
  const G = U.groups;
  const tot = (k: string) => U.totals[k] ?? G[k]?.rows.length ?? 0;

  const ys: number[] = [];
  Object.entries(DATED).forEach(([k, f]) => {
    (G[k]?.rows || []).forEach((r) => {
      const y = yearOf(r[f] as string | undefined);
      if (y && y > 1990 && y <= 2026) ys.push(y);
    });
  });

  const y0 = ys.length ? Math.min(...ys, 2010) : 2010;
  const ms = buildMilestones(U);
  const y1 = Math.max(
    2025,
    ...ys,
    ...ms.map((x) => x[0]).filter((y) => y <= 2045),
  );
  const cl = (y: number) => Math.min(y1, Math.max(y0, y));

  const ringsRaw = RING_SPECS.map((R, ri) => {
    const gs = R.g.filter(([k]) => tot(k) > 0);
    const span = (Math.PI * 2) / Math.max(gs.length, 1);
    const planets: Array<{
      id: string;
      k: string;
      f: string | null;
      label: string;
      cnt: number;
      col: string;
      am: number;
      pr: number;
      items: Array<number | null>;
      sats: Array<number | null>;
      exact: boolean;
    }> = [];

    gs.forEach(([k, col, facet], gi) => {
      const a0 = -Math.PI / 2 + gi * span + span * 0.1 + ri * 0.55;
      const a1 = a0 + span * 0.8;
      const rows = G[k]?.rows || [];

      let clusters: Array<[string, RawRow[]]>;
      if (facet) {
        const grouped = new Map<string, RawRow[]>();
        rows.forEach((row) => {
          const key = facet(row);
          const bucket = grouped.get(key);
          if (bucket) bucket.push(row);
          else grouped.set(key, [row]);
        });
        clusters = Array.from(grouped.entries())
          .sort((a, b) => b[1].length - a[1].length)
          .slice(0, 6);
      } else {
        clusters = [[G[k]?.label || k, rows]];
      }

      const totalInClusters = clusters.reduce((sum, c) => sum + c[1].length, 0) || 1;
      const yr = (row: RawRow) => yearOf(row[DATED[k]] as string | undefined);

      let acc = 0;
      clusters.forEach(([fname, items]) => {
        const share = clusters.length > 1 ? items.length / totalInClusters : 1;
        const am = a0 + (a1 - a0) * (acc + share / 2);
        acc += share;
        const cnt = facet ? items.length : tot(k);
        planets.push({
          id: `${k}|${facet ? fname : ''}`,
          k,
          f: facet ? fname : null,
          label: facet ? fname : G[k]?.label || k,
          cnt,
          col,
          am,
          pr: Math.min(26, 5 + 3.4 * Math.log10(cnt + 1)),
          items: items.map(yr),
          sats: items.slice(0, k === 'ClinicalTrial' ? 220 : 36).map(yr),
          exact: items.length === cnt,
        });
      });
    });

    return {
      ri,
      name: R.name,
      title: R.name.replace(/ /g, ''),
      r: R.r,
      col: R.g[0][1],
      planets,
    };
  });

  const ringYears = ringsRaw.map((R) => {
    const valid = R.planets.flatMap((p) =>
      p.items.filter((y): y is number => y !== null).map(cl),
    );
    return valid.length ? Math.min(...valid) : null;
  });

  const L: number[] = new Array(5).fill(y0);
  L[0] = ringYears[0] ?? y0;
  L[1] = ringYears[1] ?? L[0];
  L[2] = ringYears[2] ?? L[1];
  L[3] = ringYears[3] ?? L[2];
  L[4] = L[1];

  const rings: PharmaOrbitRing[] = ringsRaw.map((R, ri) => {
    const lit = R.planets.length ? L[ri] : null;
    const ringTotalCnt = Math.max(
      1,
      R.planets.reduce((sum, p) => sum + p.cnt, 0),
    );
    const finalizedPlanets: PharmaPlanetNode[] = R.planets.map((p) => {
      const pValid = p.items.filter((y): y is number => y !== null).map(cl);
      const pLit = pValid.length ? Math.min(...pValid) : L[ri];
      return {
        id: p.id,
        k: p.k,
        f: p.f,
        label: p.label,
        cnt: p.cnt,
        col: p.col,
        am: p.am,
        pr: p.pr,
        lit: pLit,
        itemLit: p.items.map((y) => (y ? cl(y) : pLit)),
        satLit: p.sats.map((y) => (y ? cl(y) : pLit)),
        exact: p.exact,
        ringIdx: ri,
        ringTitle: R.title,
        ringSharePct: Math.max(1, Math.round((p.cnt / ringTotalCnt) * 100)),
      };
    });

    return {
      ri,
      name: R.name,
      title: R.title,
      r: R.r,
      col: R.col,
      lit,
      planets: finalizedPlanets,
    };
  });

  const hist: Record<number, number> = {};
  (G.ClinicalTrial?.rows || []).forEach((r) => {
    const y = yearOf(r.dt);
    if (y) hist[y] = (hist[y] || 0) + 1;
  });

  const totalObjects = Object.values(U.totals).reduce((sum, n) => sum + n, 0);

  return {
    id: U.id,
    name: U.name,
    en: U.en,
    phase: U.phase,
    yMin: y0,
    yMax: y1,
    ms,
    rings,
    hist,
    totalObjects,
  };
}

const MODEL_CACHE: Partial<Record<FlagshipDrugId, PharmaUniverseModel>> = {};

export function getPharmaUniverseModel(id: FlagshipDrugId): PharmaUniverseModel {
  if (!MODEL_CACHE[id]) {
    const cfg = DRUG_CONFIGS[id] ?? DRUG_CONFIGS.pembrolizumab;
    MODEL_CACHE[id] = layoutUniverse(buildRawPayload(cfg));
  }
  return MODEL_CACHE[id]!;
}

export function formatPharmaCount(n: number): string {
  if (n >= 1e4) {
    return `${(n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '')} 万`;
  }
  return (n || 0).toLocaleString();
}
