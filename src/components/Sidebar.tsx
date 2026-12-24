import {
  BarChart3,
  Clock,
  FileSearch,
  FileWarning,
  Home,
  Shield,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';

export type NavSection =
  | 'home'
  | 'scripts'
  | 'analyze'
  | 'reports'
  | 'characters'
  | 'timeline'
  | 'analytics';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  scriptCount: number;
  contradictionCount: number;
  reportMode: 'live' | 'demo' | 'none';
  onRequestClearAll: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Overview', icon: Home },
  { id: 'scripts', label: 'Scripts & Indexing', icon: Upload },
  { id: 'analyze', label: 'RAG Analysis', icon: FileSearch },
  { id: 'reports', label: 'Contradictions', icon: FileWarning },
  { id: 'characters', label: 'Characters', icon: Users },
  { id: 'timeline', label: 'Timeline & Objects', icon: Clock },
  { id: 'analytics', label: 'Analytics & Export', icon: BarChart3 },
];

export function Sidebar({
  active,
  onSelect,
  scriptCount,
  contradictionCount,
  reportMode,
  onRequestClearAll,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-[#0C0F1B] border-r border-slate-800/80">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/70">
        <button
          type="button"
          onClick={() => {
            onSelect('home');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-sky-500 text-white shrink-0">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-semibold tracking-tight text-slate-50 whitespace-nowrap">
            ScriptGuard AI
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const count =
            item.id === 'scripts'
              ? scriptCount
              : item.id === 'reports'
              ? contradictionCount
              : undefined;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                isActive
                  ? 'bg-violet-500/15 text-violet-200 ring-1 ring-inset ring-violet-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof count === 'number' && (
                <span className="font-mono text-xs tabular-nums text-slate-400">{count}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-slate-800/70 space-y-3">
        <div className="px-1 text-xs text-slate-400 space-y-0.5">
          <div className="text-slate-300 font-medium">Active script status</div>
          <div className="text-slate-400">
            {scriptCount === 0
              ? 'No scripts uploaded'
              : reportMode === 'live'
              ? 'Analyzed with Gemini'
              : 'Indexed · Not analyzed yet'}
          </div>
        </div>

        {scriptCount > 0 && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onRequestClearAll();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-200 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All Data
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
