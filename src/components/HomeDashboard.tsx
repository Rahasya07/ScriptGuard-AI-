import {
  ArrowRight,
  BarChart3,
  Clock,
  FileSearch,
  FileText,
  FileWarning,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type { WorkspacePayload } from '../types/scriptguard';
import type { NavSection } from './Sidebar';

interface HomeDashboardProps {
  workspace: WorkspacePayload;
  onNavigate: (section: NavSection) => void;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string, name: string) => void;
  onRequestClearAll: () => void;
}

const PIPELINE_STEPS = [
  'Script Upload',
  'Text Extraction',
  'Scene Segmentation',
  'Vector Embeddings',
  'Semantic Retrieval',
  'Gemini RAG Audit',
  'Structured Report',
];

export function HomeDashboard({
  workspace,
  onNavigate,
  onSelectProject,
  onDeleteProject,
  onRequestClearAll,
}: HomeDashboardProps) {
  const { analytics, status, seriesTitle, projects, activeProjectId } = workspace;
  const hasScripts = projects.length > 0;

  const quickModules: Array<{
    id: NavSection;
    title: string;
    description: string;
    icon: typeof Upload;
  }> = [
    {
      id: 'scripts',
      title: 'Script Upload & Indexing',
      description: 'Upload separate TXT, PDF, DOCX, or JSON scripts without mixing their results.',
      icon: Upload,
    },
    {
      id: 'analyze',
      title: 'AI Continuity Query',
      description: 'Run natural-language RAG queries strictly against the currently selected script.',
      icon: FileSearch,
    },
    {
      id: 'reports',
      title: 'Contradiction Reports',
      description: 'Inspect severity ratings, verbatim evidence quotes, and suggested rewrites.',
      icon: FileWarning,
    },
    {
      id: 'characters',
      title: 'Character Consistency',
      description: 'Track extracted characters, appearances, and contradictions for the active script.',
      icon: Users,
    },
    {
      id: 'timeline',
      title: 'Timeline & Objects',
      description: 'Review chronological scene order and prop mentions parsed from your upload.',
      icon: Clock,
    },
    {
      id: 'analytics',
      title: 'Analytics & Export',
      description: 'Explore isolated charts, audit history, and export PDF, JSON, or CSV reports.',
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Cinematic Hero Split */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#101423]">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="text-sky-400 font-medium">
                  {hasScripts ? `Active Script: ${seriesTitle}` : 'Workspace Empty'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {!hasScripts
                    ? '0 scripts stored'
                    : analytics.hasAnalysis
                    ? 'Live AI Report'
                    : 'Awaiting Analysis'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {status.vectorBackend === 'qdrant' ? 'Qdrant Index' : 'Isolated Vector Index'}
                </span>
              </div>

              <h1
                className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-slate-50 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                AI-Powered Script Continuity &amp; Narrative Consistency Analysis
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Every script you upload is stored separately with its own isolated scenes,
                embeddings, contradiction report, character ledger, and timeline—results are never
                combined across scripts unless you explicitly add another episode to the same
                project.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('scripts')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                {hasScripts ? 'Upload Another Script' : 'Upload First Script'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {hasScripts && (
                <button
                  type="button"
                  onClick={() => onNavigate('analyze')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800/80 text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Run Analysis on Active Script
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#090B14]">
            <img
              src="/src/assets/images/scriptguard_hero_cinema_1797954965236.jpg"
              alt="Prestige writers room desk with bound screenplay scripts under warm architectural lighting"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#101423] via-[#101423]/40 to-transparent lg:bg-gradient-to-r lg:from-[#101423] lg:via-[#101423]/25 lg:to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Primary KPI Strip (Strictly Active Script Data — 0 when empty) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Active script metrics">
        <div className="rounded-xl border border-slate-800/80 bg-[#101423] p-5">
          <div className="text-xs text-slate-400 font-medium">Uploaded Episodes</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-50">
            {analytics.totalEpisodes}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {hasScripts ? 'In active script' : 'Upload to begin'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#101423] p-5">
          <div className="text-xs text-slate-400 font-medium">Indexed Scenes</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-sky-400">
            {analytics.indexedScenes}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {hasScripts
              ? status.embeddingEngine === 'gemini-embedding-2'
                ? 'Gemini embeddings'
                : 'Hybrid vector index'
              : 'No scenes indexed'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#101423] p-5">
          <div className="text-xs text-slate-400 font-medium">Detected Contradictions</div>
          <div className="mt-2 font-mono text-3xl font-semibold tabular-nums text-violet-300">
            {analytics.detectedContradictions}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {analytics.hasAnalysis
              ? `${analytics.criticalCount} critical · ${analytics.highCount} high`
              : 'Not analyzed yet'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#101423] p-5">
          <div className="text-xs text-slate-400 font-medium">Narrative Consistency</div>
          <div className="mt-2 flex items-baseline gap-1 font-mono text-3xl font-semibold tabular-nums text-slate-50">
            <span>{analytics.consistencyScore === null ? '—' : analytics.consistencyScore}</span>
            {analytics.consistencyScore !== null && (
              <span className="text-base text-slate-500 font-normal">/ 100</span>
            )}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {analytics.consistencyScore === null ? 'Run RAG audit to score' : 'From latest live audit'}
          </div>
        </div>
      </section>

      {/* Stored Separate Scripts Library */}
      <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Stored Scripts ({projects.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Each script keeps its own isolated results. Select a script to inspect its report.
            </p>
          </div>
          {projects.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-200 transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All Data
            </button>
          )}
        </div>

        {projects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 bg-[#0B0E19] p-8 text-center space-y-3">
            <FileText className="h-7 w-7 mx-auto text-slate-500" aria-hidden="true" />
            <div className="text-sm font-medium text-slate-200">No scripts uploaded yet</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Upload a TXT, PDF, DOCX, or JSON screenplay to see real scene counts, character
              extraction, and continuity analysis strictly for that script.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('scripts')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload Script
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800/70 overflow-hidden bg-[#0B0E19]">
            {projects.map((proj) => {
              const isSelected = proj.id === activeProjectId;
              return (
                <div
                  key={proj.id}
                  className={`flex items-center justify-between gap-4 px-4 py-3.5 transition-colors ${
                    isSelected ? 'bg-violet-500/10' : 'hover:bg-slate-800/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProject(proj.id)}
                    className="flex-1 text-left min-w-0 focus-visible:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm text-slate-100 truncate">
                        {proj.name}
                      </span>
                      {isSelected && (
                        <span className="text-xs text-sky-400 font-medium">Active</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="tabular-nums">{proj.episodeCount} ep</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{proj.sceneCount} scenes</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {proj.contradictionCount} contradictions
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {proj.consistencyScore === null
                          ? 'Not analyzed'
                          : `Score ${proj.consistencyScore}/100`}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteProject(proj.id, proj.name)}
                    className="p-2 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                    aria-label={`Delete script ${proj.name}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* RAG Pipeline Flow */}
      <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            RAG Continuity Pipeline
          </h2>
          <div className="text-xs text-slate-400">
            Model: {status.analysisModel} · Vector Store:{' '}
            {status.vectorBackend === 'qdrant'
              ? `Qdrant (${status.qdrantCollection})`
              : 'Isolated Cosine Store'}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-y-3 gap-x-2 text-xs">
          {PIPELINE_STEPS.map((step, index) => (
            <div key={step} className="flex items-center gap-2">
              <span className="text-slate-200 font-medium whitespace-nowrap">
                <span className="font-mono text-violet-400 mr-1.5">
                  {String(index + 1).padStart(2, '0')}.
                </span>
                {step}
              </span>
              {index < PIPELINE_STEPS.length - 1 && (
                <ArrowRight className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Module Navigation Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-100">Workspace Modules</h2>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="group text-left rounded-xl border border-slate-800/80 bg-[#101423] p-5 hover:border-violet-500/50 hover:bg-[#14192C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                <div className="flex items-center justify-between mb-3">
                  <Icon className="h-5 w-5 text-sky-400" aria-hidden="true" />
                  <ArrowRight
                    className="h-4 w-4 text-slate-600 group-hover:text-violet-300 group-hover:translate-x-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {mod.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{mod.description}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
