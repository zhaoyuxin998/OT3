export type AppRoute = '/' | '/ontology' | '/agents' | '/coverage' | '/cases';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenDemo: () => void;
}

const NAV_ITEMS: { route: AppRoute; label: string }[] = [
  { route: '/', label: '首页' },
  { route: '/ontology', label: '本体星图' },
  { route: '/agents', label: '智能体引擎' },
  { route: '/coverage', label: '数据覆盖' },
  { route: '/cases', label: '标杆案例' },
];

export default function Navbar({ currentRoute, onNavigate, onOpenDemo }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 h-[68px] w-full border-b border-white/10 bg-[#0B192C]/92">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Brand wordmark (single-line, clean dual-tone AIMed SVG mark) */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-tight text-white transition-opacity hover:opacity-90"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <defs>
              <linearGradient id="aimed-mint" x1="2" y1="28" x2="22" y2="6" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0B9E9B" />
                <stop offset="100%" stopColor="#33D2CF" />
              </linearGradient>
              <linearGradient id="aimed-indigo" x1="12" y1="4" x2="30" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#5B57D9" />
                <stop offset="100%" stopColor="#A8A9FA" />
              </linearGradient>
            </defs>
            <circle cx="16" cy="16" r="12.5" stroke="url(#aimed-mint)" strokeWidth="2.2" strokeDasharray="48 16" />
            <ellipse
              cx="16"
              cy="16"
              rx="13.5"
              ry="5.5"
              transform="rotate(-28 16 16)"
              stroke="url(#aimed-indigo)"
              strokeWidth="1.8"
            />
            <circle cx="16" cy="16" r="3.4" fill="url(#aimed-mint)" />
            <circle cx="24.5" cy="11.5" r="2" fill="#A8A9FA" />
          </svg>
          <span className="font-display text-[19px] font-bold tracking-tight text-white">
            AI<span className="text-[#33D2CF]">Med</span>
          </span>
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="主导航" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={`#${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors ${
                  active ? 'text-[#33D2CF]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-[#0B9E9B] via-[#33D2CF] to-[#A8A9FA]" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenDemo}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9] px-4 py-2 text-xs font-semibold text-white transition-transform duration-150 hover:brightness-110 active:scale-[0.98]"
          >
            预约产品演示
          </button>
        </div>
      </div>

      {/* Mobile Secondary Quick Nav Strip (keeps <=15% mobile height) */}
      <div className="flex items-center gap-4 overflow-x-auto border-t border-white/5 bg-[#0B192C]/95 px-4 py-2 md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = currentRoute === item.route;
          return (
            <a
              key={item.route}
              href={`#${item.route}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.route);
              }}
              className={`shrink-0 whitespace-nowrap text-xs font-medium ${
                active ? 'text-[#33D2CF]' : 'text-slate-400'
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </div>
    </header>
  );
}
