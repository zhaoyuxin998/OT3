import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import type { AimedModalState } from './AimedModals';

export type AimedPageView = 'home' | 'luoshu' | 'solutions-rd' | 'about';

interface AimedHeaderProps {
  activePage: AimedPageView;
  layoutPage?: AimedPageView;
  portalHidden?: boolean;
  onNavigateSection: (sectionId: string) => void;
  onOpenModal: (modal: AimedModalState) => void;
  onSearchSubmit: (query: string) => void;
}

const PRIMARY_TABS = [
  { label: '首页', sectionId: 'chapter-01' },
  { label: 'AIMed 智能体', sectionId: 'luoshu-page' },
  { label: '解决方案', sectionId: 'chapter-03' },
  { label: '医药与可信机制', sectionId: 'chapter-05' },
  { label: '洞察与资源', sectionId: 'chapter-06' },
  { label: '关于我们', sectionId: 'about-page' },
] as const;

const SOLUTION_DROPDOWN_OPTIONS = [
  {
    id: 'rd' as const,
    index: '01',
    title: '研发立项',
    subtitle: '药物发现与立项评估工作台',
    status: '已上线',
    detail:
      '围绕药物、靶点、适应证、化合物与临床试验整合公开证据，支撑候选药筛选与立项评审。',
    implemented: true,
  },
  {
    id: 'fto' as const,
    index: '02',
    title: '出海 FTO',
    subtitle: '跨法域专利检索与侵权分析',
    status: '方案规划中',
    detail:
      '面向欧美日等目标市场梳理同族权利要求、法律状态与晶型边界，当前仅开放研发立项完整专题页。',
    implemented: false,
  },
  {
    id: 'commercial' as const,
    index: '03',
    title: '商业化',
    subtitle: '市场准入与竞品格局跟踪',
    status: '方案规划中',
    detail:
      '支持获批适应证演进、医保准入与临床指南定位跟踪，当前仅开放研发立项完整专题页。',
    implemented: false,
  },
];

export function AimedHeader({
  activePage,
  layoutPage,
  portalHidden = false,
  onNavigateSection,
  onOpenModal,
  onSearchSubmit,
}: AimedHeaderProps) {
  const [searchValue, setSearchValue] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [solutionsMenuOpen, setSolutionsMenuOpen] = useState(false);
  const [selectedSolutionKey, setSelectedSolutionKey] = useState<
    'rd' | 'fto' | 'commercial'
  >('rd');
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!solutionsMenuOpen) return;

    const handlePointerDown = (e: globalThis.PointerEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(e.target as Node)
      ) {
        setSolutionsMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSolutionsMenuOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [solutionsMenuOpen]);

  if (portalHidden) {
    return null;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setSolutionsMenuOpen(false);
    onSearchSubmit(searchValue.trim());
  };

  const handleNavClick = (sectionId: string) => {
    if (sectionId === 'chapter-03') {
      setSelectedSolutionKey('rd');
      setSolutionsMenuOpen((prev) => !prev);
      return;
    }
    setSolutionsMenuOpen(false);
    setMobileMenuOpen(false);
    onNavigateSection(sectionId);
  };

  const handleSelectSolutionOption = (
    optionId: 'rd' | 'fto' | 'commercial',
  ) => {
    setSelectedSolutionKey(optionId);
    setSolutionsMenuOpen(false);
    setMobileMenuOpen(false);
    if (optionId === 'rd') {
      onNavigateSection('solutions-rd');
      return;
    }
    const targetOption = SOLUTION_DROPDOWN_OPTIONS.find(
      (opt) => opt.id === optionId,
    );
    onOpenModal({ kind: 'demo', topic: targetOption?.title });
  };

  const effectiveLayoutPage = layoutPage ?? activePage;
  const headerPositionClass =
    effectiveLayoutPage === 'luoshu' ||
    effectiveLayoutPage === 'solutions-rd' ||
    effectiveLayoutPage === 'about'
      ? 'fixed top-0 left-0 right-0'
      : 'sticky top-0';

  return (
    <header
      ref={headerRef}
      className={`${headerPositionClass} z-40 w-full pt-3 px-5 md:px-10 pointer-events-none transition-opacity duration-300`}
    >
      <div className="pointer-events-auto max-w-7xl mx-auto glass-panel-strong rounded-2xl px-4 md:px-6 h-14 flex items-center justify-between gap-4 xl:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('chapter-01')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <span className="inline-flex items-center font-bold tracking-tight text-lg md:text-xl text-white leading-none">
            <span>AI</span>
            <span
              className="relative inline-block w-[17px] h-[17px] md:w-[19px] md:h-[19px] overflow-hidden mx-[1px] shrink-0"
              aria-hidden="true"
            >
              <img
                src="/assets/aistudio/AIMed_4055aee1.png"
                alt=""
                className="absolute max-w-none w-[448.94%] h-[103.89%] -left-[135.82%] -top-[2.83%] pointer-events-none select-none"
              />
            </span>
            <span>ed</span>
            <sup className="text-[10px] font-semibold text-[#A8A6FF] ml-0.5 self-start -mt-0.5">
              ®
            </sup>
          </span>
          <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
          <span className="text-xs md:text-sm font-medium tracking-wide text-slate-100 group-hover:text-[#51D1D1] transition-colors">
            慧医道
          </span>
        </button>

        {/* Zone 2: Top Navigation Tabs */}
        <nav
          aria-label="主导航"
          role="tablist"
          className="hidden lg:flex items-center gap-1 xl:gap-1.5"
        >
          {PRIMARY_TABS.map((tab) => {
            const isSolutionsTab = tab.sectionId === 'chapter-03';
            const isActive =
              activePage === 'luoshu'
                ? tab.sectionId === 'luoshu-page'
                : activePage === 'solutions-rd'
                  ? isSolutionsTab
                  : activePage === 'about'
                    ? tab.sectionId === 'about-page'
                    : isSolutionsTab
                      ? solutionsMenuOpen
                      : tab.sectionId === 'chapter-01' && !solutionsMenuOpen;

            if (!isSolutionsTab) {
              return (
                <button
                  key={tab.sectionId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleNavClick(tab.sectionId)}
                  className={`aimed-press inline-flex items-center gap-1 px-3 xl:px-3.5 py-1.5 text-xs xl:text-sm font-medium rounded-lg transition-[color,background-color,border-color,transform] duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#2EC5C6]/20 to-[#7C79EE]/20 text-[#C9C7FF] border border-[#8C8AEE]/45'
                      : 'text-slate-200 hover:text-white hover:bg-white/10 border border-transparent'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            }

            return (
              <div key={tab.sectionId} className="relative">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-expanded={solutionsMenuOpen}
                  onClick={() => handleNavClick(tab.sectionId)}
                  className={`aimed-press inline-flex items-center gap-1 px-3 xl:px-3.5 py-1.5 text-xs xl:text-sm font-medium rounded-lg transition-[color,background-color,border-color,transform] duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)] whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#2EC5C6]/20 to-[#7C79EE]/20 text-[#C9C7FF] border border-[#8C8AEE]/45'
                      : 'text-slate-200 hover:text-white hover:bg-white/10 border border-transparent'
                  }`}
                >
                  <span>{tab.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      solutionsMenuOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </button>

                {/* Desktop「解决方案」Popover anchored directly underneath the trigger button */}
                {solutionsMenuOpen && (
                  <div
                    role="dialog"
                    aria-label="解决方案导航面板"
                    className="aimed-popover-origin pointer-events-auto hidden lg:block absolute left-0 -ml-4 top-[calc(100%+18px)] w-[440px] max-w-[calc(100vw-48px)] z-50"
                  >
                    <div className="glass-panel-strong rounded-2xl overflow-hidden border border-[#8C8AEE]/30 shadow-[0_28px_72px_-16px_rgba(2,8,20,0.9)] p-3">
                      <div className="grid grid-cols-3 gap-2.5">
                        {SOLUTION_DROPDOWN_OPTIONS.map((opt) => {
                          const isSelected = selectedSolutionKey === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectSolutionOption(opt.id)}
                              className={`text-left px-3.5 py-3 rounded-xl border active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer flex flex-col gap-1.5 ${
                                isSelected
                                  ? 'bg-gradient-to-r from-[#2EC5C6]/22 to-[#7C79EE]/22 hover:from-[#2EC5C6]/28 hover:to-[#7C79EE]/28 text-[#C9C7FF] border-[#8C8AEE]/55'
                                  : 'bg-white/[0.03] text-slate-200 hover:text-white hover:bg-white/[0.11] border-white/10 hover:border-white/25'
                              }`}
                            >
                              <span
                                className={`text-xs font-mono font-semibold tabular-nums ${
                                  isSelected ? 'text-[#51D1D1]' : 'text-slate-400'
                                }`}
                              >
                                {opt.index}
                              </span>
                              <span className="text-sm font-semibold text-white whitespace-nowrap">
                                {opt.title}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Search Trigger + Login + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSolutionsMenuOpen(false);
              onSearchSubmit('');
            }}
            aria-label="检索产品、数据与资源"
            title="全站检索"
            className="aimed-press p-2 text-slate-200 hover:text-[#A8A6FF] hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSolutionsMenuOpen(false);
              onOpenModal({ kind: 'login' });
            }}
            className="aimed-press hidden sm:inline-flex px-3 py-1.5 text-xs md:text-sm font-medium text-slate-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            登录
          </button>

          <button
            type="button"
            onClick={() => {
              setSolutionsMenuOpen(false);
              onOpenModal({ kind: 'demo' });
            }}
            className="aimed-press px-4 py-1.5 text-xs md:text-sm font-semibold text-[#06182C] bg-gradient-to-r from-[#51D1D1] to-[#2BB8BA] hover:from-[#67DFDF] hover:to-[#3AC7C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            预约演示
          </button>

          <button
            type="button"
            onClick={() => {
              setSolutionsMenuOpen(false);
              setMobileMenuOpen((v) => !v);
            }}
            aria-label={mobileMenuOpen ? '关闭导航菜单' : '打开导航菜单'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 text-slate-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Floating Frosted Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="pointer-events-auto lg:hidden mt-2 max-w-7xl mx-auto glass-panel-strong rounded-2xl p-4 space-y-3">
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 pb-3 border-b border-white/10"
          >
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="检索产品、数据与资源"
              className="flex-1 h-9 px-3 text-sm text-white placeholder:text-slate-400 bg-[#071426]/80 border border-white/15 rounded-lg focus:outline-none focus:border-teal-300/60"
            />
            <button
              type="submit"
              className="h-9 px-4 bg-teal-300 hover:bg-teal-200 text-[#06182C] text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              检索
            </button>
          </form>

          <div className="grid grid-cols-2 gap-1.5">
            {PRIMARY_TABS.filter((t) => t.sectionId !== 'chapter-03').map(
              (tab) => {
                const isActive =
                  activePage === 'luoshu'
                    ? tab.sectionId === 'luoshu-page'
                    : activePage === 'about'
                      ? tab.sectionId === 'about-page'
                      : activePage === 'home' && tab.sectionId === 'chapter-01';
                return (
                  <button
                    key={tab.sectionId}
                    type="button"
                    onClick={() => handleNavClick(tab.sectionId)}
                    className={`text-left px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#2EC5C6]/20 to-[#7C79EE]/20 text-[#C9C7FF] border border-[#8C8AEE]/45'
                        : 'text-slate-100 hover:bg-white/10 hover:text-white border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              },
            )}
          </div>

          {/* Mobile Solutions Three Options */}
          <div className="pt-2 border-t border-white/10 space-y-1.5">
            <div className="px-1 text-[11px] font-semibold text-[#51D1D1]">
              解决方案
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {SOLUTION_DROPDOWN_OPTIONS.map((opt) => {
                const isActive =
                  activePage === 'solutions-rd' && opt.id === 'rd';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (opt.implemented) {
                        handleSelectSolutionOption('rd');
                      } else {
                        setMobileMenuOpen(false);
                        onOpenModal({ kind: 'demo', topic: opt.title });
                      }
                    }}
                    className={`text-left px-2.5 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                      isActive || opt.id === 'rd'
                        ? 'bg-gradient-to-r from-[#2EC5C6]/20 to-[#7C79EE]/20 text-[#C9C7FF] border-[#8C8AEE]/45'
                        : 'bg-white/[0.04] text-slate-300 border-white/10'
                    }`}
                  >
                    <div className="font-mono text-[10px] text-[#51D1D1]">
                      {opt.index}
                    </div>
                    <div className="mt-0.5 truncate">{opt.title}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-200">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenModal({ kind: 'support', tab: 'support' });
              }}
              className="py-1.5 hover:text-teal-300 cursor-pointer"
            >
              客户支持 & 培训
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenModal({ kind: 'login' });
              }}
              className="py-1.5 hover:text-teal-300 cursor-pointer"
            >
              工作台登录
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
