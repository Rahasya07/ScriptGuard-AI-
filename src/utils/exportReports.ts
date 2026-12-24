import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { WorkspacePayload } from '../types/scriptguard';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReportAsJson(workspace: WorkspacePayload): void {
  const payload = {
    generatedAt: new Date().toISOString(),
    product: 'ScriptGuard AI',
    seriesTitle: workspace.seriesTitle,
    reportMode: workspace.latestReportMode,
    summary: workspace.latestSummary,
    analytics: workspace.analytics,
    episodes: workspace.episodes.map((ep) => ({
      episodeNumber: ep.episodeNumber,
      title: ep.title,
      format: ep.format,
      sceneCount: ep.sceneCount,
      characterCount: ep.characterCount,
      wordCount: ep.wordCount,
    })),
    contradictions: workspace.contradictions,
    intentionalNotes: workspace.intentionalNotes,
    history: workspace.history.map((h) => ({
      id: h.id,
      timestamp: h.timestamp,
      query: h.query,
      mode: h.mode,
      modelName: h.modelName,
      contradictionsFound: h.contradictionsFound,
      consistencyScore: h.consistencyScore,
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, 'scriptguard-continuity-report.json');
}

export function exportReportAsCsv(workspace: WorkspacePayload): void {
  const headers = [
    'ID',
    'Category',
    'Severity',
    'Title',
    'Episodes',
    'Scenes',
    'Characters',
    'Confidence (%)',
    'Mode',
    'Explanation',
    'Suggested Correction',
  ];

  const rows = workspace.contradictions.map((c) => [
    c.id,
    c.category,
    c.severity,
    c.title,
    c.episodeRefs.join(' | '),
    c.sceneRefs.join(' | '),
    c.charactersInvolved.join(' | '),
    c.confidenceScore,
    c.mode === 'live' ? 'Live AI' : 'Demonstration',
    c.explanation,
    c.suggestedCorrection,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, 'scriptguard-contradictions.csv');
}

export function exportReportAsPdf(workspace: WorkspacePayload): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(15, 19, 34);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('ScriptGuard AI', 40, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(196, 181, 253);
  doc.text('Script Continuity & Narrative Consistency Analysis Report', 40, 56);
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(9);
  doc.text(
    `Series: ${workspace.seriesTitle}  |  Generated: ${new Date().toLocaleDateString()}  |  Mode: ${
      workspace.latestReportMode === 'live'
        ? 'Live RAG Analysis'
        : workspace.latestReportMode === 'demo'
        ? 'Demonstration Snapshot'
        : 'Not Analyzed Yet'
    }`,
    40,
    72
  );

  // Executive KPIs
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Executive Summary', 40, 118);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(workspace.latestSummary, pageWidth - 80);
  doc.text(summaryLines, 40, 134);

  const kpiY = 134 + summaryLines.length * 13 + 12;
  autoTable(doc, {
    startY: kpiY,
    head: [['Episodes', 'Indexed Scenes', 'Contradictions', 'Consistency Score', 'Critical / High']],
    body: [
      [
        String(workspace.analytics.totalEpisodes),
        String(workspace.analytics.indexedScenes),
        String(workspace.analytics.detectedContradictions),
        workspace.analytics.consistencyScore === null
          ? 'Not Analyzed'
          : `${workspace.analytics.consistencyScore}/100`,
        `${workspace.analytics.criticalCount} / ${workspace.analytics.highCount}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [88, 28, 135], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 10, halign: 'center' },
    margin: { left: 40, right: 40 },
  });

  const afterKpiY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? kpiY + 60;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Detected Contradictions', 40, afterKpiY + 26);

  if (workspace.contradictions.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text('No contradictions recorded in the current analysis report.', 40, afterKpiY + 46);
  } else {
    autoTable(doc, {
      startY: afterKpiY + 36,
      head: [['ID', 'Severity', 'Category', 'Scenes', 'Finding & Suggested Correction']],
      body: workspace.contradictions.map((c) => [
        c.id,
        c.severity,
        c.category,
        c.sceneRefs.join(', '),
        `${c.title}\n\nExplanation: ${c.explanation}\nFix: ${c.suggestedCorrection}`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 58, 138], textColor: [255, 255, 255], fontSize: 8.5 },
      bodyStyles: { fontSize: 8, cellPadding: 6, valign: 'top' },
      columnStyles: {
        0: { cellWidth: 46 },
        1: { cellWidth: 52 },
        2: { cellWidth: 62 },
        3: { cellWidth: 74 },
        4: { cellWidth: 'auto' },
      },
      margin: { left: 40, right: 40 },
    });
  }

  if (workspace.intentionalNotes.length > 0) {
    const nextY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 400;
    if (nextY < 680) {
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Cleared Intentional Devices (Not Errors)', 40, nextY + 24);
      autoTable(doc, {
        startY: nextY + 32,
        head: [['Type', 'Scene Ref', 'Rationale']],
        body: workspace.intentionalNotes.map((n) => [n.type, n.sceneRef, `${n.description} — ${n.whyNotError}`]),
        theme: 'plain',
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 8.5 },
        bodyStyles: { fontSize: 8, cellPadding: 5 },
        margin: { left: 40, right: 40 },
      });
    }
  }

  doc.save('scriptguard-continuity-report.pdf');
}
