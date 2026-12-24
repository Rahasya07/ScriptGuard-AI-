import { useEffect, useState } from 'react';
import { ArrowRight, Loader2, Search, Sparkles, Upload } from 'lucide-react';
import type { RetrievedSceneResult, WorkspacePayload } from '../types/scriptguard';
import type { NavSection } from './Sidebar';

interface RagAnalysisViewProps {
  workspace: WorkspacePayload;
  onWorkspaceUpdate: (next: WorkspacePayload) => void;
  onNavigate: (section: NavSection) => void;
}

const EXAMPLE_QUERIES = [
  'Does a character know a secret before discovering it?',
  'Are there any object continuity errors across scenes?',
  'Are the events chronologically consistent?',
  'Does a character contradict their previous statements?',
  'Are there any storyline inconsistencies?',
];

export function RagAnalysisView({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}: RagAnalysisViewProps) {
  const [query, setQuery] = useState(
    'Analyze this script for character knowledge, object continuity, dialogue, and timeline contradictions.'
  );
  const [selectedEpisodes, setSelectedEpisodes] = useState<number[]>(
    workspace.episodes.map((ep) => ep.episodeNumber)
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [retrievedScenes, setRetrievedScenes] = useState<RetrievedSceneResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [resultBanner, setResultBanner] = useState<{
    summary: string;
    found: number;
    score: number;
  } | null>(null);

  useEffect(() => {
    if (!analyzing) {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [analyzing]);

  // Keep episode selection and search hits strictly scoped to the active script
  useEffect(() => {
    setSelectedEpisodes(workspace.episodes.map((ep) => ep.episodeNumber));
    setRetrievedScenes([]);
    setResultBanner(null);
    setError(null);
  }, [workspace.activeProjectId, workspace.episodes.length]);

  if (!workspace.activeProjectId || workspace.episodes.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#101423] p-12 text-center space-y-4">
        <Upload className="h-8 w-8 mx-auto text-sky-400" aria-hidden="true" />
        <h1 className="font-display text-xl font-semibold text-slate-100">
          Upload a script to run continuity analysis
        </h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          No script is currently loaded. Upload a TXT, PDF, DOCX, or JSON file first—analysis runs
          strictly against your uploaded content.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('scripts')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white"
        >
          Go to Script Upload
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  function toggleEpisode(epNum: number) {
    setSelectedEpisodes((prev) =>
      prev.includes(epNum) ? prev.filter((n) => n !== epNum) : [...prev, epNum].sort((a, b) => a - b)
    );
  }

  async function runLiveAnalysis(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || !workspace.activeProjectId) return;
    setError(null);
    setResultBanner(null);
    setAnalyzing(true);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: workspace.activeProjectId,
          query: query.trim(),
          episodeNumbers: selectedEpisodes.length > 0 ? selectedEpisodes : undefined,
        }),
      });
      const raw = await res.text();
      let data: { error?: string; workspace?: WorkspacePayload; report?: { summary: string; contradictionsFound: number; consistencyScore: number } } | null = null;
      try {
        data = raw ? JSON.parse(raw) : null;
      } catch {
        data = null;
      }
      if (!res.ok) {
        throw new Error(data?.error || `Analysis request failed (HTTP ${res.status}).`);
      }
      if (!data?.workspace || !data.report) {
        throw new Error('Server returned an unexpected empty response.');
      }
      onWorkspaceUpdate(data.workspace);
      setResultBanner({
        summary: data.report.summary,
        found: data.report.contradictionsFound,
        score: data.report.consistencyScore,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete live RAG analysis.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSemanticSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim() || !workspace.activeProjectId) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery.trim())}&topK=6&projectId=${encodeURIComponent(
          workspace.activeProjectId
        )}`
      );
      const data = await res.json();
      if (res.ok) {
        setRetrievedScenes(data.results || []);
      }
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
          AI Continuity Analysis (RAG)
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Analyzing only <span className="text-sky-400 font-medium">{workspace.seriesTitle}</span>{' '}
          ({workspace.analytics.indexedScenes} indexed scenes) with {workspace.status.analysisModel}.
        </p>
      </div>

      {/* Main Query Card */}
      <form
        onSubmit={runLiveAnalysis}
        className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-5"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="rag-query" className="text-sm font-medium text-slate-200">
              Continuity Question
            </label>
            <span className="text-xs text-slate-400">
              {workspace.status.geminiConfigured
                ? 'Live Gemini RAG Ready'
                : 'Gemini API Key Missing'}
            </span>
          </div>
          <textarea
            id="rag-query"
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about character knowledge, object transfers, dates, or contradictory statements..."
            className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs text-slate-400">Example prompts</div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUERIES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setQuery(ex)}
                className="text-left px-3 py-1.5 rounded-md border border-slate-800 bg-[#0B0E19] hover:border-violet-500/50 text-xs text-slate-300 transition-colors"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        {workspace.episodes.length > 1 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-400">Episodes in this script</div>
              <button
                type="button"
                onClick={() =>
                  setSelectedEpisodes(
                    selectedEpisodes.length === workspace.episodes.length
                      ? []
                      : workspace.episodes.map((ep) => ep.episodeNumber)
                  )
                }
                className="text-xs text-sky-400 hover:text-sky-300"
              >
                {selectedEpisodes.length === workspace.episodes.length ? 'Clear all' : 'Select all'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {workspace.episodes.map((ep) => {
                const active = selectedEpisodes.includes(ep.episodeNumber);
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => toggleEpisode(ep.episodeNumber)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-500/40'
                        : 'bg-[#0B0E19] text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    EP{String(ep.episodeNumber).padStart(2, '0')} · {ep.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={analyzing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {analyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            {analyzing ? `Analyzing Script... ${elapsedSec}s` : 'Run Live RAG Analysis'}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {resultBanner && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-slate-100">
              Live Analysis Complete — {workspace.seriesTitle}
            </div>
            <div className="font-mono text-xs tabular-nums text-slate-200">
              {resultBanner.found} finding{resultBanner.found === 1 ? '' : 's'} · Score{' '}
              {resultBanner.score}/100
            </div>
          </div>
          <p className="text-sm text-slate-200/90 leading-relaxed">{resultBanner.summary}</p>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200"
          >
            Inspect Full Contradiction Report
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Semantic Retrieval Inspector */}
      <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Semantic Scene Retrieval Explorer
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Search strictly within scenes from “{workspace.seriesTitle}” to inspect retrieval
            scores before running Gemini analysis.
          </p>
        </div>

        <form onSubmit={handleSemanticSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search character name, prop, or event in this script..."
              className="w-full rounded-lg border border-slate-700 bg-[#090B14] pl-9 pr-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {searching && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Retrieve Scenes
          </button>
        </form>

        {retrievedScenes.length > 0 && (
          <div className="divide-y divide-slate-800/80 border-t border-slate-800/80 pt-2">
            {retrievedScenes.map((hit) => (
              <div key={hit.scene.id} className="py-3.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-medium text-sky-400">{hit.scene.id}</span>
                    <span className="text-slate-200 font-medium">{hit.scene.heading}</span>
                  </div>
                  <div className="font-mono text-xs tabular-nums text-violet-300">
                    Similarity {(hit.score * 100).toFixed(1)}% · {hit.matchReason}
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{hit.scene.summary}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
