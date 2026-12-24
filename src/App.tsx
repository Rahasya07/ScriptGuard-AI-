import { useEffect, useState } from 'react';
import { Loader2, Menu, Shield, Trash2 } from 'lucide-react';
import type { WorkspacePayload } from './types/scriptguard';
import { Sidebar, type NavSection } from './components/Sidebar';
import { HomeDashboard } from './components/HomeDashboard';
import { ScriptUploadView } from './components/ScriptUploadView';
import { RagAnalysisView } from './components/RagAnalysisView';
import { ContradictionsView } from './components/ContradictionsView';
import { CharactersView } from './components/CharactersView';
import { TimelineObjectsView } from './components/TimelineObjectsView';
import { AnalyticsView } from './components/AnalyticsView';

const SECTION_TITLES: Record<NavSection, string> = {
  home: 'Overview',
  scripts: 'Scripts & Indexing',
  analyze: 'RAG Analysis',
  reports: 'Contradictions',
  characters: 'Characters',
  timeline: 'Timeline & Objects',
  analytics: 'Analytics & Export',
};

export default function App() {
  const [section, setSection] = useState<NavSection>('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/workspace');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to load workspace data.');
        if (active) setWorkspace(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Network error loading workspace.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSelectProject(projectId: string) {
    try {
      const res = await fetch('/api/projects/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to switch script.');
      setWorkspace(data.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to switch script.');
    }
  }

  async function handleDeleteProject(projectId: string) {
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to delete script.');
      setWorkspace(data.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete script.');
    }
  }

  async function handleClearAllData() {
    setClearingAll(true);
    try {
      const res = await fetch('/api/data/clear-all', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to clear data.');
      setWorkspace(data.workspace);
      setConfirmClearAll(false);
      setSection('home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear all data.');
    } finally {
      setClearingAll(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090B14] flex flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-violet-400" aria-hidden="true" />
        <div className="text-sm font-medium">Loading ScriptGuard AI workspace...</div>
      </div>
    );
  }

  if (error && !workspace) {
    return (
      <div className="min-h-screen bg-[#090B14] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <Shield className="h-8 w-8 text-rose-400" aria-hidden="true" />
        <h1 className="font-display text-xl font-semibold text-slate-100">
          Unable to load ScriptGuard AI
        </h1>
        <p className="text-sm text-slate-400 max-w-md">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!workspace) return null;

  return (
    <div className="min-h-screen bg-[#090B14] text-slate-100 flex">
      <Sidebar
        active={section}
        onSelect={setSection}
        scriptCount={workspace.projects.length}
        contradictionCount={workspace.analytics.detectedContradictions}
        reportMode={workspace.latestReportMode}
        onRequestClearAll={() => setConfirmClearAll(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean top workspace header with active script switcher */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#090B14]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-white rounded-md"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-medium text-slate-100 whitespace-nowrap">
                {SECTION_TITLES[section]}
              </span>
              {workspace.projects.length > 0 && (
                <>
                  <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
                    /
                  </span>
                  <select
                    aria-label="Select active script"
                    value={workspace.activeProjectId ?? ''}
                    onChange={(e) => handleSelectProject(e.target.value)}
                    className="hidden sm:block max-w-[240px] rounded-md border border-slate-700 bg-[#101423] px-2.5 py-1 text-xs text-slate-200 focus:border-violet-500 focus:outline-none truncate"
                  >
                    {workspace.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sceneCount} scenes)
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setSection(
                workspace.projects.length === 0
                  ? 'scripts'
                  : section === 'analyze'
                  ? 'reports'
                  : 'analyze'
              )
            }
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            {workspace.projects.length === 0
              ? 'Upload Script'
              : section === 'analyze'
              ? 'View Reports'
              : 'Run Analysis'}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-7 sm:py-9">
          {error && (
            <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center justify-between gap-4">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-xs text-rose-300 hover:text-white underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {section === 'home' && (
            <HomeDashboard
              workspace={workspace}
              onNavigate={setSection}
              onSelectProject={handleSelectProject}
              onDeleteProject={(id) => handleDeleteProject(id)}
              onRequestClearAll={() => setConfirmClearAll(true)}
            />
          )}
          {section === 'scripts' && (
            <ScriptUploadView
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onSelectProject={handleSelectProject}
              onDeleteProject={(id) => handleDeleteProject(id)}
              onRequestClearAll={() => setConfirmClearAll(true)}
            />
          )}
          {section === 'analyze' && (
            <RagAnalysisView
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={setSection}
            />
          )}
          {section === 'reports' && (
            <ContradictionsView
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={setSection}
            />
          )}
          {section === 'characters' && <CharactersView workspace={workspace} />}
          {section === 'timeline' && <TimelineObjectsView workspace={workspace} />}
          {section === 'analytics' && <AnalyticsView workspace={workspace} />}
        </main>
      </div>

      {/* In-app Clear All Data confirmation dialog */}
      {confirmClearAll && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-all-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#101423] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400 shrink-0">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 id="clear-all-title" className="font-display text-lg font-semibold text-slate-50">
                Clear all stored data?
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              This will permanently delete all {workspace.projects.length} stored script
              {workspace.projects.length === 1 ? '' : 's'}, indexed scenes, vector embeddings, and
              analysis reports. You will start fresh with an empty dashboard.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={clearingAll}
                onClick={() => setConfirmClearAll(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearingAll}
                onClick={handleClearAllData}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white disabled:opacity-50"
              >
                {clearingAll && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Clear Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
