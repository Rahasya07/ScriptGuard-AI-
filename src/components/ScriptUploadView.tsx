import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  FolderPlus,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Episode, WorkspacePayload } from '../types/scriptguard';

interface ScriptUploadViewProps {
  workspace: WorkspacePayload;
  onWorkspaceUpdate: (next: WorkspacePayload) => void;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onRequestClearAll: () => void;
}

export function ScriptUploadView({
  workspace,
  onWorkspaceUpdate,
  onSelectProject,
  onDeleteProject,
  onRequestClearAll,
}: ScriptUploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  // Default ALWAYS to uploading each script separately so results are never combined
  const [targetMode, setTargetMode] = useState<'new' | 'existing'>('new');
  const [customTitle, setCustomTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteEpNum, setPasteEpNum] = useState('1');
  const [pasteText, setPasteText] = useState('');
  const [expandedEpisodeId, setExpandedEpisodeId] = useState<string | null>(null);

  function readFileAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error(`Unable to read "${file.name}" from your device.`));
      reader.readAsDataURL(file);
    });
  }

  async function parseResponseJson(res: Response, fallbackMsg: string) {
    const raw = await res.text();
    let data: Record<string, unknown> | null = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      const msg =
        (data && typeof data.error === 'string' && data.error) ||
        `${fallbackMsg} (HTTP ${res.status})`;
      throw new Error(msg);
    }
    if (!data) {
      throw new Error(`${fallbackMsg}: received an unexpected empty response from server.`);
    }
    return data;
  }

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    setError(null);
    setNotice(null);
    setUploading(true);

    let latestWorkspace = workspace;
    let uploadedCount = 0;

    try {
      const effectiveTarget =
        targetMode === 'existing' && workspace.activeProjectId ? 'existing' : 'new';

      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`"${file.name}" exceeds the 10 MB upload limit.`);
        }
        if (file.size === 0) {
          throw new Error(`"${file.name}" is empty.`);
        }

        setProgressText(
          effectiveTarget === 'new'
            ? `Creating separate script for ${file.name} (${i + 1}/${list.length})...`
            : `Adding ${file.name} as episode in "${workspace.seriesTitle}" (${i + 1}/${list.length})...`
        );

        const lower = file.name.toLowerCase();
        const isPlainText =
          lower.endsWith('.txt') || lower.endsWith('.fountain') || lower.endsWith('.json');

        const payload: Record<string, unknown> = {
          fileName: file.name,
          targetMode: effectiveTarget,
          projectId: effectiveTarget === 'existing' ? workspace.activeProjectId ?? undefined : undefined,
          title: customTitle.trim() && list.length === 1 ? customTitle.trim() : undefined,
        };

        if (isPlainText) {
          payload.contentText = await file.text();
        } else {
          payload.contentBase64 = await readFileAsBase64(file);
        }

        let res: Response;
        try {
          res = await fetch('/api/episodes/upload-json', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
        } catch {
          throw new Error(
            'Connection to the ScriptGuard server was interrupted during upload. Please wait a second and try again.'
          );
        }

        const data = await parseResponseJson(res, `Failed to upload ${file.name}`);
        latestWorkspace = data.workspace as WorkspacePayload;
        uploadedCount += 1;
      }

      onWorkspaceUpdate(latestWorkspace);
      setCustomTitle('');
      setExpandedEpisodeId(latestWorkspace.episodes[0]?.id ?? null);
      setNotice(
        effectiveTarget === 'new'
          ? `Stored ${uploadedCount} separate script${uploadedCount === 1 ? '' : 's'} with isolated results.`
          : `Added ${uploadedCount} episode${uploadedCount === 1 ? '' : 's'} to "${latestWorkspace.seriesTitle}".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setProgressText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handlePasteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setUploading(true);
    setProgressText('Segmenting scenes & generating vector embeddings...');
    try {
      const effectiveTarget =
        targetMode === 'existing' && workspace.activeProjectId ? 'existing' : 'new';

      const res = await fetch('/api/episodes/paste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pasteTitle.trim() || `Script ${workspace.projects.length + 1}`,
          episodeNumber: Number(pasteEpNum) || 1,
          content: pasteText,
          targetMode: effectiveTarget,
          projectId: effectiveTarget === 'existing' ? workspace.activeProjectId ?? undefined : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to index script text.');
      }
      onWorkspaceUpdate(data.workspace);
      setExpandedEpisodeId(data.episode.id);
      setPasteTitle('');
      setPasteText('');
      setPasteEpNum('1');
      setNotice(
        effectiveTarget === 'new'
          ? `Created separate script "${data.episode.title}" (${data.episode.sceneCount} scenes).`
          : `Added Episode ${data.episode.episodeNumber} to "${data.workspace.seriesTitle}".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit script.');
    } finally {
      setUploading(false);
      setProgressText('');
    }
  }

  async function handleDeleteEpisode(ep: Episode) {
    if (!workspace.activeProjectId) return;
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/episodes/${encodeURIComponent(ep.id)}?projectId=${encodeURIComponent(
          workspace.activeProjectId
        )}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete episode.');
      onWorkspaceUpdate(data.workspace);
      setNotice(`Removed Episode ${ep.episodeNumber} (${ep.title}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function handleClearActiveResults() {
    if (!workspace.activeProjectId) return;
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/projects/${encodeURIComponent(workspace.activeProjectId)}/clear-results`,
        { method: 'POST' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to clear analysis results.');
      onWorkspaceUpdate(data.workspace);
      setNotice(`Cleared analysis results for "${workspace.seriesTitle}". The script remains stored.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear results.');
    }
  }

  async function handleLoadSampleOptional() {
    setError(null);
    setNotice(null);
    setUploading(true);
    setProgressText('Loading optional sample series as its own separate script...');
    try {
      const res = await fetch('/api/projects/load-sample', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load sample script.');
      onWorkspaceUpdate(data.workspace);
      setExpandedEpisodeId(data.workspace.episodes[0]?.id ?? null);
      setNotice(
        'Loaded "The Glass Meridian (Sample)" as a separate project without affecting your uploaded scripts.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample.');
    } finally {
      setUploading(false);
      setProgressText('');
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
            Scripts &amp; Vector Indexing
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Every uploaded script is stored separately with isolated scenes, embeddings, and
            analysis results. Existing scripts are preserved when you upload new ones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={uploading}
            onClick={handleLoadSampleOptional}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Load Sample Script
          </button>
          {workspace.projects.length > 0 && (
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
      </div>

      {/* Upload Target Isolation Selector */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex p-1 rounded-lg bg-[#101423] border border-slate-800">
          <button
            type="button"
            onClick={() => setTargetMode('new')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              targetMode === 'new'
                ? 'bg-violet-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Save as Separate Script
          </button>
          {workspace.activeProjectId && (
            <button
              type="button"
              onClick={() => setTargetMode('existing')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                targetMode === 'existing'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Add Episode to “{workspace.seriesTitle}”
            </button>
          )}
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#101423] border border-slate-800">
          <button
            type="button"
            onClick={() => setInputMode('file')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              inputMode === 'file'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => setInputMode('paste')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              inputMode === 'paste'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Paste Text
          </button>
        </div>
      </div>

      {inputMode === 'file' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border border-dashed p-8 text-center transition-colors ${
            dragActive
              ? 'border-sky-400 bg-sky-500/10'
              : 'border-slate-700 bg-[#101423] hover:border-violet-500/60'
          }`}
        >
          <Upload className="h-8 w-8 mx-auto text-sky-400 mb-3" aria-hidden="true" />
          <h2 className="font-display text-lg font-medium text-slate-100">
            {targetMode === 'new'
              ? 'Drop script file(s) — each file becomes its own separate stored script'
              : `Add episode file(s) to "${workspace.seriesTitle}"`}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Supported: TXT, Fountain, PDF, DOCX, JSON · Max 10 MB per file
          </p>

          <div className="mt-4 max-w-sm mx-auto">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Optional custom script name (single file)"
              className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none text-center"
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".txt,.pdf,.docx,.json,.fountain"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) uploadFiles(e.target.files);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden="true" />
            )}
            {uploading ? 'Processing...' : 'Select Script File'}
          </button>
        </div>
      ) : (
        <form
          onSubmit={handlePasteSubmit}
          className="rounded-xl border border-slate-800 bg-[#101423] p-6 space-y-4"
        >
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3">
              <label htmlFor="paste-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                {targetMode === 'new' ? 'New Script Name' : 'Episode Title'}
              </label>
              <input
                id="paste-title"
                type="text"
                required
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="e.g., Harbor Blackout"
                className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="paste-epnum" className="block text-xs font-medium text-slate-300 mb-1.5">
                Episode #
              </label>
              <input
                id="paste-epnum"
                type="number"
                min={1}
                max={999}
                required
                value={pasteEpNum}
                onChange={(e) => setPasteEpNum(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3.5 py-2 text-sm font-mono text-slate-100 focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="paste-body" className="block text-xs font-medium text-slate-300 mb-1.5">
              Screenplay Text
            </label>
            <textarea
              id="paste-body"
              rows={8}
              required
              minLength={20}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`INT. OBSERVATORY - NIGHT\nSUPER: FRIDAY, OCTOBER 16 — 21:00.\nCHARACTER: Dialogue goes here.`}
              className="w-full rounded-lg border border-slate-700 bg-[#090B14] px-3.5 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {uploading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {targetMode === 'new' ? 'Store as Separate Script' : 'Add Episode to Active Script'}
          </button>
        </form>
      )}

      {progressText && (
        <div className="flex items-center gap-2.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          <span>{progressText}</span>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}

      {/* All Stored Separate Scripts */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Stored Scripts Library ({workspace.projects.length})
        </h2>
        {workspace.projects.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#101423] p-8 text-center text-sm text-slate-400">
            No scripts stored yet. Upload a screenplay above to create your first isolated script
            workspace.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800/80 bg-[#101423] overflow-hidden">
            {workspace.projects.map((proj) => {
              const isSelected = proj.id === workspace.activeProjectId;
              return (
                <div
                  key={proj.id}
                  className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 ${
                    isSelected ? 'bg-violet-500/10' : 'hover:bg-slate-800/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectProject(proj.id)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-medium text-slate-100">{proj.name}</span>
                      {isSelected && <span className="text-xs text-sky-400">Active</span>}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="tabular-nums">{proj.episodeCount} episode(s)</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{proj.sceneCount} scenes</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{proj.contradictionCount} findings</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {proj.consistencyScore === null
                          ? 'Not analyzed'
                          : `${proj.consistencyScore}/100`}
                      </span>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => onSelectProject(proj.id)}
                        className="px-3 py-1.5 rounded-md border border-slate-700 text-xs text-slate-200 hover:bg-slate-800"
                      >
                        Open
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      className="p-2 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      aria-label={`Delete script ${proj.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Script Episodes Breakdown */}
      {workspace.activeProjectId && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Episodes in “{workspace.seriesTitle}” ({workspace.episodes.length})
            </h2>
            {workspace.analytics.hasAnalysis && (
              <button
                type="button"
                onClick={handleClearActiveResults}
                className="text-xs text-amber-300 hover:text-amber-200 underline"
              >
                Clear Analysis Results (Keep Script)
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800/80 bg-[#101423] overflow-hidden">
            {workspace.episodes.map((ep) => {
              const isOpen = expandedEpisodeId === ep.id;
              return (
                <div key={ep.id}>
                  <div className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-800/25 transition-colors">
                    <button
                      type="button"
                      onClick={() => setExpandedEpisodeId(isOpen ? null : ep.id)}
                      className="flex-1 flex items-center gap-3 text-left min-w-0 focus-visible:outline-none"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-violet-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                      )}
                      <FileText className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-violet-300">
                            EP{String(ep.episodeNumber).padStart(2, '0')}
                          </span>
                          <span className="font-medium text-slate-100 truncate">{ep.title}</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>{ep.format}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{ep.sceneCount} scenes</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{ep.characterCount} characters</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{ep.wordCount} words</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">Indexed</span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteEpisode(ep)}
                      className="p-2 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                      aria-label={`Delete Episode ${ep.episodeNumber}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="bg-[#0B0E19] border-t border-slate-800/70 px-5 py-4 space-y-3">
                      <p className="text-xs text-slate-400 leading-relaxed">{ep.synopsis}</p>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-2 pr-4 font-medium">Scene</th>
                              <th className="py-2 pr-4 font-medium">Heading</th>
                              <th className="py-2 pr-4 font-medium">Timeline</th>
                              <th className="py-2 pr-4 font-medium">Characters</th>
                              <th className="py-2 font-medium">Objects</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50">
                            {ep.scenes.map((scene) => (
                              <tr key={scene.id} className="hover:bg-slate-800/20">
                                <td className="py-2.5 pr-4 font-mono text-sky-400 whitespace-nowrap">
                                  {scene.id}
                                </td>
                                <td className="py-2.5 pr-4 text-slate-200 max-w-xs truncate">
                                  {scene.heading}
                                </td>
                                <td className="py-2.5 pr-4 text-slate-400 whitespace-nowrap">
                                  {scene.isFlashback
                                    ? `Flashback · ${scene.timelineMarker}`
                                    : scene.timelineMarker}
                                </td>
                                <td className="py-2.5 pr-4 text-slate-300">
                                  {scene.characters.join(', ') || '—'}
                                </td>
                                <td className="py-2.5 text-slate-400">
                                  {scene.objects.join(', ') || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
