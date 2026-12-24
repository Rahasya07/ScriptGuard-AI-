import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import type { WorkspacePayload } from '../types/scriptguard';

interface TimelineObjectsViewProps {
  workspace: WorkspacePayload;
}

export function TimelineObjectsView({ workspace }: TimelineObjectsViewProps) {
  const [tab, setTab] = useState<'timeline' | 'objects'>('timeline');
  const [expandedObject, setExpandedObject] = useState<string | null>(
    workspace.objects[0]?.name ?? null
  );

  if (!workspace.activeProjectId || (workspace.timeline.length === 0 && workspace.objects.length === 0)) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#101423] p-10 text-center text-sm text-slate-400">
        No timeline events or objects extracted yet. Upload a script to inspect chronological order
        and tracked props.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
            Timeline &amp; Object Continuity
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Script: <span className="text-sky-400">{workspace.seriesTitle}</span> · Extracted from
            indexed scenes only.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-[#101423] border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setTab('timeline')}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'timeline'
                ? 'bg-violet-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Chronological Timeline ({workspace.timeline.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('objects')}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'objects'
                ? 'bg-violet-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Object Ledger ({workspace.objects.length})
          </button>
        </div>
      </div>

      {tab === 'timeline' ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#101423] divide-y divide-slate-800/70">
          {workspace.timeline.map((ev) => (
            <div key={ev.id} className="p-5 grid md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-3 space-y-0.5">
                <div className="font-mono text-xs text-sky-400">{ev.dateLabel}</div>
                <div className="text-xs text-slate-400">{ev.timeLabel}</div>
                {ev.isFlashback && (
                  <div className="text-xs text-violet-300 font-medium pt-0.5">
                    Explicit Flashback
                  </div>
                )}
              </div>

              <div className="md:col-span-9 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-slate-300">
                      EP{String(ev.episodeNumber).padStart(2, '0')}-S
                      {String(ev.sceneNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-100">{ev.sceneHeading}</span>
                  </div>
                  {ev.hasConflict && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-300">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Conflict flagged
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{ev.event}</p>
                {ev.conflictReason && (
                  <div className="text-xs text-rose-300/90">Issue: {ev.conflictReason}</div>
                )}
                <div className="text-xs text-slate-500">
                  Characters: {ev.characters.join(', ') || '—'}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : workspace.objects.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#101423] p-10 text-center text-sm text-slate-400">
          No recurring props detected automatically in this script’s text.
        </div>
      ) : (
        <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800/80 bg-[#101423] overflow-hidden">
          {workspace.objects.map((obj) => {
            const isOpen = expandedObject === obj.name;
            return (
              <div key={obj.name}>
                <button
                  type="button"
                  onClick={() => setExpandedObject(isOpen ? null : obj.name)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-800/25 transition-colors focus-visible:outline-none"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-violet-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-medium text-slate-100">{obj.name}</span>
                        <span className="text-xs text-slate-500">{obj.category}</span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono">
                          {obj.firstSeen} → {obj.lastSeen}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Last seen with: {obj.currentOwner}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                      obj.hasError ? 'text-rose-300' : 'text-emerald-400'
                    }`}
                  >
                    {obj.hasError ? 'Continuity error' : 'No error flagged'}
                  </span>
                </button>

                {isOpen && (
                  <div className="bg-[#0B0E19] border-t border-slate-800/70 px-5 py-4 space-y-3">
                    {obj.errorSummary && (
                      <div className="text-xs text-rose-300 leading-relaxed">
                        {obj.errorSummary}
                      </div>
                    )}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2 pr-4 font-medium">Scene</th>
                            <th className="py-2 pr-4 font-medium">Location</th>
                            <th className="py-2 pr-4 font-medium">Character Present</th>
                            <th className="py-2 pr-4 font-medium">Status</th>
                            <th className="py-2 font-medium">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                          {obj.history.map((entry, idx) => (
                            <tr key={idx}>
                              <td className="py-2.5 pr-4 font-mono text-sky-400 whitespace-nowrap">
                                EP{String(entry.episodeNumber).padStart(2, '0')}-S
                                {String(entry.sceneNumber).padStart(2, '0')}
                              </td>
                              <td className="py-2.5 pr-4 text-slate-300 whitespace-nowrap">
                                {entry.location}
                              </td>
                              <td className="py-2.5 pr-4 text-slate-200 whitespace-nowrap">
                                {entry.owner}
                              </td>
                              <td
                                className={`py-2.5 pr-4 font-medium whitespace-nowrap ${
                                  entry.flagged ? 'text-rose-300' : 'text-slate-300'
                                }`}
                              >
                                {entry.condition}
                              </td>
                              <td className="py-2.5 text-slate-400">{entry.note}</td>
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
      )}
    </div>
  );
}
