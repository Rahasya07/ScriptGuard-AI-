import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, Download, Filter, RotateCcw } from 'lucide-react';
import type { ContradictionSeverity, WorkspacePayload } from '../types/scriptguard';
import { exportReportAsCsv, exportReportAsJson, exportReportAsPdf } from '../utils/exportReports';
import type { NavSection } from './Sidebar';

interface ContradictionsViewProps {
  workspace: WorkspacePayload;
  onWorkspaceUpdate: (next: WorkspacePayload) => void;
  onNavigate: (section: NavSection) => void;
}

const SEVERITY_STYLES: Record<ContradictionSeverity, string> = {
  Critical: 'text-rose-300',
  High: 'text-orange-300',
  Medium: 'text-amber-300',
  Low: 'text-sky-300',
};

export function ContradictionsView({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}: ContradictionsViewProps) {
  const [episodeFilter, setEpisodeFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [characterFilter, setCharacterFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(
    workspace.contradictions[0]?.id ?? null
  );

  const categories = useMemo(
    () => Array.from(new Set(workspace.contradictions.map((c) => c.category))).sort(),
    [workspace.contradictions]
  );

  const characters = useMemo(
    () =>
      Array.from(new Set(workspace.contradictions.flatMap((c) => c.charactersInvolved))).sort(),
    [workspace.contradictions]
  );

  const episodeTags = useMemo(
    () => workspace.episodes.map((ep) => `EP${String(ep.episodeNumber).padStart(2, '0')}`),
    [workspace.episodes]
  );

  const filtered = useMemo(() => {
    return workspace.contradictions.filter((c) => {
      if (episodeFilter !== 'ALL' && !c.episodeRefs.includes(episodeFilter)) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (severityFilter !== 'ALL' && c.severity !== severityFilter) return false;
      if (characterFilter !== 'ALL' && !c.charactersInvolved.includes(characterFilter)) return false;
      return true;
    });
  }, [workspace.contradictions, episodeFilter, categoryFilter, severityFilter, characterFilter]);

  async function handleClearResults() {
    if (!workspace.activeProjectId) return;
    const res = await fetch(
      `/api/projects/${encodeURIComponent(workspace.activeProjectId)}/clear-results`,
      { method: 'POST' }
    );
    if (res.ok) {
      const data = await res.json();
      onWorkspaceUpdate(data.workspace);
    }
  }

  if (!workspace.activeProjectId) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#101423] p-12 text-center space-y-4">
        <h1 className="font-display text-xl font-semibold text-slate-100">
          No contradiction report yet
        </h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a script and run live RAG analysis to generate contradiction findings based solely
          on your script.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('scripts')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white"
        >
          Upload Script
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
            Contradiction Detection Reports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Script: <span className="text-sky-400">{workspace.seriesTitle}</span> ·{' '}
            {workspace.analytics.hasAnalysis
              ? `${filtered.length} of ${workspace.contradictions.length} findings`
              : 'Not analyzed yet'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspace.analytics.hasAnalysis && (
            <button
              type="button"
              onClick={handleClearResults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-medium text-amber-200 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Results
            </button>
          )}
          <button
            type="button"
            onClick={() => exportReportAsPdf(workspace)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => exportReportAsCsv(workspace)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => exportReportAsJson(workspace)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            JSON
          </button>
        </div>
      </div>

      {!workspace.analytics.hasAnalysis ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#101423] p-10 text-center space-y-4">
          <p className="text-sm text-slate-300">
            “{workspace.seriesTitle}” is indexed ({workspace.analytics.indexedScenes} scenes) and
            ready for analysis.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('analyze')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white"
          >
            Run Live RAG Analysis
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="rounded-xl border border-slate-800/80 bg-[#101423] p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="text-xs text-slate-400 space-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Filter className="h-3 w-3" aria-hidden="true" />
                Episode
              </span>
              <select
                value={episodeFilter}
                onChange={(e) => setEpisodeFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3 py-2 text-xs text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                <option value="ALL">All Episodes</option>
                {episodeTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-400 space-y-1">
              <span>Category</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3 py-2 text-xs text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                <option value="ALL">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-400 space-y-1">
              <span>Severity</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3 py-2 text-xs text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                <option value="ALL">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>

            <label className="text-xs text-slate-400 space-y-1">
              <span>Character</span>
              <select
                value={characterFilter}
                onChange={(e) => setCharacterFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3 py-2 text-xs text-slate-100 focus:border-violet-500 focus:outline-none"
              >
                <option value="ALL">All Characters</option>
                {characters.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-800/80 bg-[#101423] p-10 text-center text-sm text-slate-400">
              {workspace.contradictions.length === 0
                ? 'No continuity contradictions were found in this script.'
                : 'No contradictions match the active filters.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800/80 bg-[#101423] overflow-hidden">
              {filtered.map((item) => {
                const isOpen = expandedId === item.id;
                return (
                  <article key={item.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      className="w-full px-5 py-4 text-left hover:bg-slate-800/25 transition-colors focus-visible:outline-none"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          {isOpen ? (
                            <ChevronDown
                              className="h-4 w-4 text-violet-400 mt-1 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronRight
                              className="h-4 w-4 text-slate-500 mt-1 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono text-slate-400">{item.id}</span>
                              <span aria-hidden="true">·</span>
                              <span className={`font-semibold ${SEVERITY_STYLES[item.severity]}`}>
                                {item.severity}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-300">{item.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-sky-400">
                                {item.sceneRefs.join(' vs ')}
                              </span>
                            </div>
                            <h2 className="font-display text-base font-medium text-slate-100">
                              {item.title}
                            </h2>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono text-xs tabular-nums text-slate-200">
                            {item.confidenceScore}% conf.
                          </div>
                          <div className="text-[11px] text-slate-500">Live AI</div>
                        </div>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="bg-[#0B0E19] border-t border-slate-800/70 px-6 py-5 space-y-5 text-sm">
                        <div className="space-y-1.5">
                          <h3 className="text-xs font-medium text-slate-400">
                            Detailed Explanation
                          </h3>
                          <p className="text-slate-200 leading-relaxed">{item.explanation}</p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <h3 className="text-xs font-medium text-slate-400">
                              Conflicting Statements / Events
                            </h3>
                            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                              {item.conflictingStatements.map((stmt, idx) => (
                                <li
                                  key={idx}
                                  className="pb-2 border-b border-slate-800/60 last:border-0"
                                >
                                  {stmt}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="space-y-2">
                            <h3 className="text-xs font-medium text-slate-400">
                              Supporting Script Evidence
                            </h3>
                            <div className="space-y-3">
                              {item.supportingEvidence.map((ev, idx) => (
                                <div key={idx} className="space-y-1 text-xs">
                                  <div className="font-mono text-sky-400">
                                    EP{String(ev.episodeNumber).padStart(2, '0')}-S
                                    {String(ev.sceneNumber).padStart(2, '0')} · {ev.sceneHeading}
                                  </div>
                                  <blockquote className="text-slate-300 italic leading-relaxed">
                                    “{ev.quote}”
                                  </blockquote>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/70 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1 max-w-3xl">
                            <h3 className="text-xs font-medium text-emerald-400">
                              Suggested Narrative Correction
                            </h3>
                            <p className="text-xs text-slate-200 leading-relaxed">
                              {item.suggestedCorrection}
                            </p>
                          </div>
                          <div className="text-xs text-slate-400 shrink-0">
                            Characters: {item.charactersInvolved.join(', ') || '—'}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {workspace.intentionalNotes.length > 0 && (
            <section className="space-y-3 pt-2">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Cleared Intentional Elements (Not Flagged as Errors)
              </h2>
              <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800/80 bg-[#101423]">
                {workspace.intentionalNotes.map((note, idx) => (
                  <div key={idx} className="px-5 py-4 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-emerald-400 font-medium">{note.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-sky-400">{note.sceneRef}</span>
                    </div>
                    <div className="text-sm text-slate-200">{note.description}</div>
                    <div className="text-xs text-slate-400 leading-relaxed">{note.whyNotError}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
