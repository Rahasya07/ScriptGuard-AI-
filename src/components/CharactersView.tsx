import { useState } from 'react';
import type { WorkspacePayload } from '../types/scriptguard';

interface CharactersViewProps {
  workspace: WorkspacePayload;
}

const KNOWLEDGE_LABEL: Record<string, { text: string; color: string }> = {
  learned: { text: 'Learned', color: 'text-emerald-400' },
  referenced_early: { text: 'Referenced before discovery', color: 'text-rose-400' },
  disputed: { text: 'Contradicted / Disputed', color: 'text-amber-400' },
};

export function CharactersView({ workspace }: CharactersViewProps) {
  const [selectedName, setSelectedName] = useState<string>(
    workspace.characters[0]?.name ?? ''
  );

  const active =
    workspace.characters.find((c) => c.name === selectedName) ?? workspace.characters[0];

  if (!active) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#101423] p-10 text-center text-sm text-slate-400">
        No characters indexed yet. Upload scripts to generate character dossiers.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
          Character Consistency Tracking
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Monitor appearances, relationships, knowledge state, and development arcs across every
          indexed episode.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Roster List */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800/80 bg-[#101423] divide-y divide-slate-800/70 overflow-hidden">
          {workspace.characters.map((ch) => {
            const isSelected = ch.name === active.name;
            return (
              <button
                key={ch.name}
                type="button"
                onClick={() => setSelectedName(ch.name)}
                className={`w-full px-5 py-4 text-left transition-colors focus-visible:outline-none ${
                  isSelected
                    ? 'bg-violet-500/15 text-slate-50'
                    : 'hover:bg-slate-800/30 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-medium text-sm">{ch.name}</span>
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {ch.contradictionIds.length} flags
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                  <span>{ch.role}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{ch.sceneCount} scenes</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Character Dossier */}
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-50">
                  {active.name}
                </h2>
                <div className="mt-0.5 text-xs text-sky-400">
                  {active.role} · Episodes{' '}
                  {active.episodeNumbers.map((n) => `EP${String(n).padStart(2, '0')}`).join(', ')}
                </div>
              </div>
              <div className="font-mono text-xs tabular-nums text-slate-300">
                {active.sceneCount} scenes · {active.dialogueCount} lines ·{' '}
                {active.contradictionIds.length} contradictions
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{active.description}</p>

            <div className="pt-3 border-t border-slate-800/70 space-y-1">
              <h3 className="text-xs font-medium text-slate-400">Character Development Arc</h3>
              <p className="text-xs text-slate-200 leading-relaxed">{active.developmentArc}</p>
            </div>

            {active.relationships.length > 0 && (
              <div className="pt-3 border-t border-slate-800/70 space-y-2">
                <h3 className="text-xs font-medium text-slate-400">Key Relationships</h3>
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {active.relationships.map((rel) => (
                    <div
                      key={rel.target}
                      className="flex items-center justify-between py-1.5 border-b border-slate-800/50"
                    >
                      <span className="text-slate-200 font-medium">{rel.target}</span>
                      <span className="text-slate-400">{rel.relation}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Knowledge State Tracker */}
          {active.knowledgeLog.length > 0 && (
            <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-slate-100">
                Knowledge Timeline
              </h3>
              <div className="divide-y divide-slate-800/60">
                {active.knowledgeLog.map((entry, idx) => {
                  const statusMeta = KNOWLEDGE_LABEL[entry.status] || {
                    text: entry.status,
                    color: 'text-slate-400',
                  };
                  return (
                    <div
                      key={idx}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono text-sky-400 mr-2">
                          EP{String(entry.episodeNumber).padStart(2, '0')}-S
                          {String(entry.sceneNumber).padStart(2, '0')}
                        </span>
                        <span className="text-slate-200">{entry.fact}</span>
                      </div>
                      <span className={`font-medium whitespace-nowrap ${statusMeta.color}`}>
                        {statusMeta.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Scene Appearance History */}
          <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Episode Appearance History
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-4 font-medium">Scene</th>
                    <th className="py-2 pr-4 font-medium">Heading</th>
                    <th className="py-2 pr-4 font-medium text-right">Lines</th>
                    <th className="py-2 font-medium">Beat Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {active.appearances.map((app, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 pr-4 font-mono text-violet-300 whitespace-nowrap">
                        EP{String(app.episodeNumber).padStart(2, '0')}-S
                        {String(app.sceneNumber).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-200 whitespace-nowrap">
                        {app.sceneHeading}
                      </td>
                      <td className="py-2.5 pr-4 font-mono tabular-nums text-right text-slate-300">
                        {app.dialogueCount}
                      </td>
                      <td className="py-2.5 text-slate-400">{app.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
