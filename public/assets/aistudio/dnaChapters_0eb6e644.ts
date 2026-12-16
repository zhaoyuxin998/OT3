export interface DnaChapterSpec {
  index: number;
  id: string;
  code: string;
  label: string;
}

export const DNA_CHAPTERS: DnaChapterSpec[] = [
  { index: 0, id: 'chapter-01', code: '01', label: '初见 · 概览' },
  { index: 1, id: 'chapter-02', code: '02', label: '靠近 · 智能体' },
  { index: 2, id: 'chapter-03', code: '03', label: '特写 · 方案' },
  { index: 3, id: 'chapter-04', code: '04', label: '绕行 · 示例' },
  { index: 4, id: 'chapter-05', code: '05', label: '延展 · 数据' },
  { index: 5, id: 'chapter-06', code: '06', label: '拉远 · 洞见' },
  { index: 6, id: 'chapter-07', code: '07', label: '落定 · 底部' },
];
