import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import type { WorkspacePayload } from '../types/scriptguard';
import { exportReportAsCsv, exportReportAsJson, exportReportAsPdf } from '../utils/exportReports';

interface AnalyticsViewProps {
  workspace: WorkspacePayload;
}

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#f43f5e',
  High: '#fb923c',
  Medium: '#fbbf24',
  Low: '#38bdf8',
};

const CATEGORY_COLORS = ['#8b5cf6', '#38bdf8', '#6366f1', '#a78bfa', '#0ea5e9', '#c084fc'];

const TOOLTIP_STYLE = {
  backgroundColor: '#0F1322',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '12px',
};

export function AnalyticsView({ workspace }: AnalyticsViewProps) {
  const { analytics, history } = workspace;
  const pieData = analytics.bySeverity.filter((item) => item.count > 0);
  const score = analytics.consistencyScore;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
            Analytics &amp; Report Exports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {workspace.activeProjectId
              ? `Isolated metrics for "${workspace.seriesTitle}".`
              : 'Upload a script and run analysis to populate charts.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!workspace.activeProjectId}
            onClick={() => exportReportAsPdf(workspace)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors whitespace-nowrap disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export PDF
          </button>
          <button
            type="button"
            disabled={!workspace.activeProjectId}
            onClick={() => exportReportAsCsv(workspace)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={!workspace.activeProjectId}
            onClick={() => exportReportAsJson(workspace)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Consistency Score Banner */}
      <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 grid md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 space-y-1">
          <div className="text-xs text-slate-400 font-medium">Overall Narrative Consistency</div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-5xl font-semibold tabular-nums text-slate-50">
              {score === null ? '—' : score}
            </span>
            {score !== null && <span className="font-mono text-lg text-slate-500">/ 100</span>}
          </div>
          <div className="text-xs text-slate-400">
            {score === null
              ? 'Not analyzed yet — run live RAG analysis'
              : score >= 85
              ? 'Strong continuity across this script'
              : score >= 65
              ? 'Moderate issues — targeted rewrites recommended'
              : 'Significant contradictions require review'}
          </div>
        </div>

        <div className="md:col-span-8 space-y-3">
          <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-sky-400 transition-all duration-500"
              style={{ width: score === null ? '0%' : `${Math.max(4, Math.min(100, score))}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs pt-1">
            <div>
              <div className="text-slate-400">Critical</div>
              <div className="font-mono text-lg font-semibold tabular-nums text-rose-300">
                {analytics.criticalCount}
              </div>
            </div>
            <div>
              <div className="text-slate-400">High</div>
              <div className="font-mono text-lg font-semibold tabular-nums text-orange-300">
                {analytics.highCount}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Medium</div>
              <div className="font-mono text-lg font-semibold tabular-nums text-amber-300">
                {analytics.mediumCount}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Low</div>
              <div className="font-mono text-lg font-semibold tabular-nums text-sky-300">
                {analytics.lowCount}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Contradictions by Category
          </h2>
          <div className="h-64 w-full">
            {analytics.byCategory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No category findings yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.byCategory}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={84}
                    stroke="#cbd5e1"
                    fontSize={12}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {analytics.byCategory.map((entry, idx) => (
                      <Cell key={entry.category} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Severity Distribution
          </h2>
          <div className="h-64 w-full">
            {pieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No severity findings yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="severity"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.severity}
                        fill={SEVERITY_COLORS[entry.severity] || '#8b5cf6'}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Episode-wise Contradictions &amp; Scenes
          </h2>
          <div className="h-64 w-full">
            {analytics.byEpisode.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Upload a script to inspect episode metrics.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byEpisode} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="episode" stroke="#cbd5e1" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="scenes" name="Indexed Scenes" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="contradictions"
                    name="Contradictions"
                    fill="#8b5cf6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Character-wise Inconsistencies
          </h2>
          <div className="h-64 w-full">
            {analytics.byCharacter.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No character data extracted yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.byCharacter}
                  margin={{ top: 8, right: 16, left: 0, bottom: 18 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="character"
                    stroke="#cbd5e1"
                    fontSize={11}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="contradictions"
                    name="Flagged Issues"
                    fill="#a855f7"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Analysis History */}
      <section className="rounded-xl border border-slate-800/80 bg-[#101423] p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Analysis History {workspace.activeProjectId ? `— ${workspace.seriesTitle}` : ''}
        </h2>
        {history.length === 0 ? (
          <p className="text-xs text-slate-400">No audits executed for this script yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4 font-medium">Time</th>
                  <th className="py-2 pr-4 font-medium">Query</th>
                  <th className="py-2 pr-4 font-medium">Scope</th>
                  <th className="py-2 pr-4 font-medium">Mode</th>
                  <th className="py-2 pr-4 font-medium text-right">Findings</th>
                  <th className="py-2 font-medium text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-mono text-slate-400 whitespace-nowrap">
                      {new Date(item.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 pr-4 text-slate-200 max-w-md truncate">{item.query}</td>
                    <td className="py-3 pr-4 font-mono text-sky-400 whitespace-nowrap">
                      {item.episodeScope.join(', ')}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-300">Live Gemini</td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-right text-slate-200">
                      {item.contradictionsFound}
                    </td>
                    <td className="py-3 font-mono tabular-nums text-right text-violet-300">
                      {item.consistencyScore}/100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
