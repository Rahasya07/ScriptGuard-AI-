import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import type {
  AnalysisHistoryItem,
  AnalyticsSummary,
  CharacterProfile,
  Contradiction,
  ContradictionSeverity,
  Episode,
  IntentionalElementNote,
  PipelineStatus,
  RetrievedSceneResult,
  Scene,
  ScriptProjectSummary,
  TimelineEvent,
  TrackedObject,
  WorkspacePayload,
} from '../src/types/scriptguard.ts';
import {
  ANALYSIS_MODEL,
  embedTextsWithGemini,
  formatGeminiError,
  generateContinuityJson,
  isGeminiConfigured,
} from './gemini.ts';
import { createSampleEpisodes, SAMPLE_SERIES_TITLE } from './sampleData.ts';
import {
  buildTokenFreq,
  computeLocalEmbedding,
  cosineSimilarity,
  getQdrantCollectionName,
  getVectorBackendName,
  lexicalOverlapScore,
  queryQdrantIfConfigured,
  sceneToEmbeddingText,
  syncToQdrantIfConfigured,
  tokenize,
  type StoredVectorRecord,
} from './vectorStore.ts';

interface ScriptProjectRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  episodes: Episode[];
  vectors: StoredVectorRecord[];
  contradictions: Contradiction[];
  intentionalNotes: IntentionalElementNote[];
  latestReportMode: 'live' | 'demo' | 'none';
  latestSummary: string;
  history: AnalysisHistoryItem[];
  isSample?: boolean;
}

interface PersistedState {
  version: 2;
  activeProjectId: string | null;
  projects: ScriptProjectRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'scriptguard_store.json');

const AnalysisResponseSchema = z.object({
  summary: z.string(),
  consistencyScore: z.number().min(0).max(100),
  contradictions: z.array(
    z.object({
      category: z.enum([
        'Character',
        'Knowledge',
        'Object',
        'Timeline',
        'Dialogue',
        'Location',
        'Storyline',
      ]),
      severity: z.enum(['Critical', 'High', 'Medium', 'Low']),
      title: z.string(),
      episodeRefs: z.array(z.string()),
      sceneRefs: z.array(z.string()),
      relatedSceneIds: z.array(z.string()),
      charactersInvolved: z.array(z.string()),
      conflictingStatements: z.array(z.string()),
      explanation: z.string(),
      supportingEvidence: z.array(
        z.object({
          episodeNumber: z.number().int(),
          sceneNumber: z.number().int(),
          sceneHeading: z.string(),
          quote: z.string(),
        })
      ),
      suggestedCorrection: z.string(),
      confidenceScore: z.number().min(0).max(100),
    })
  ),
  intentionalNotes: z
    .array(
      z.object({
        type: z.enum(['Flashback', 'Character Development', 'Plot Twist', 'Red Herring']),
        sceneRef: z.string(),
        description: z.string(),
        whyNotError: z.string(),
      })
    )
    .default([]),
});

function createEmptyState(): PersistedState {
  return {
    version: 2,
    activeProjectId: null,
    projects: [],
  };
}

let state: PersistedState | null = null;

function ensureStoreLoaded(): PersistedState {
  if (state) return state;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed && parsed.version === 2 && Array.isArray(parsed.projects)) {
        state = {
          version: 2,
          activeProjectId:
            typeof parsed.activeProjectId === 'string' &&
            parsed.projects.some((p) => p.id === parsed.activeProjectId)
              ? parsed.activeProjectId
              : parsed.projects[0]?.id ?? null,
          projects: parsed.projects,
        };
        return state;
      }
    }
  } catch {
    // Initialize empty clean workspace if unreadable
  }
  state = createEmptyState();
  persistState(state);
  return state;
}

function persistState(next: PersistedState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Keep in-memory state working
  }
}

function getProjectOrThrow(store: PersistedState, projectId?: string | null): ScriptProjectRecord {
  const targetId = projectId || store.activeProjectId;
  const project = store.projects.find((p) => p.id === targetId);
  if (!project) {
    throw new Error('No script selected. Upload a script first.');
  }
  return project;
}

function getProjectScenes(project: ScriptProjectRecord): Scene[] {
  return project.episodes.flatMap((ep) => ep.scenes);
}

/** Build character profiles purely from the active project's actual scenes & findings. */
function buildDynamicCharacters(
  episodes: Episode[],
  contradictions: Contradiction[]
): CharacterProfile[] {
  const charMap = new Map<
    string,
    {
      episodeSet: Set<number>;
      sceneCount: number;
      dialogueCount: number;
      coAppears: Map<string, number>;
      appearances: CharacterProfile['appearances'];
    }
  >();

  for (const ep of episodes) {
    for (const scene of ep.scenes) {
      for (const name of scene.characters) {
        if (!charMap.has(name)) {
          charMap.set(name, {
            episodeSet: new Set(),
            sceneCount: 0,
            dialogueCount: 0,
            coAppears: new Map(),
            appearances: [],
          });
        }
        const entry = charMap.get(name)!;
        entry.episodeSet.add(ep.episodeNumber);
        entry.sceneCount += 1;
        const dCount = scene.dialogues.filter((d) => d.character === name).length;
        entry.dialogueCount += dCount;
        for (const other of scene.characters) {
          if (other !== name) {
            entry.coAppears.set(other, (entry.coAppears.get(other) || 0) + 1);
          }
        }
        entry.appearances.push({
          episodeNumber: ep.episodeNumber,
          sceneNumber: scene.sceneNumber,
          sceneHeading: scene.heading,
          dialogueCount: dCount,
          note: scene.summary,
        });
      }
    }
  }

  return Array.from(charMap.entries())
    .map(([name, stats]) => {
      const linked = contradictions.filter((c) =>
        c.charactersInvolved.some((ci) => ci.toLowerCase() === name.toLowerCase())
      );

      const relationships = Array.from(stats.coAppears.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([target, count]) => ({
          target,
          relation: `Shares ${count} scene${count === 1 ? '' : 's'}`,
        }));

      const knowledgeLog: CharacterProfile['knowledgeLog'] = linked.map((c) => ({
        fact: c.title,
        episodeNumber: c.supportingEvidence[0]?.episodeNumber ?? 1,
        sceneNumber: c.supportingEvidence[0]?.sceneNumber ?? 1,
        status: c.category === 'Knowledge' ? 'referenced_early' : 'disputed',
      }));

      return {
        name,
        role: stats.dialogueCount >= 5 ? 'Primary Character' : 'Recurring / Supporting',
        description: `Extracted from ${stats.sceneCount} scene${
          stats.sceneCount === 1 ? '' : 's'
        } across ${stats.episodeSet.size} episode${
          stats.episodeSet.size === 1 ? '' : 's'
        } (${stats.dialogueCount} dialogue lines).`,
        episodeNumbers: Array.from(stats.episodeSet).sort((a, b) => a - b),
        sceneCount: stats.sceneCount,
        dialogueCount: stats.dialogueCount,
        relationships,
        knowledgeLog,
        developmentArc:
          linked.length > 0
            ? `${linked.length} potential continuity flag${
                linked.length === 1 ? '' : 's'
              } recorded in the latest analysis report for this script.`
            : 'No contradictions flagged for this character in the current analysis.',
        contradictionIds: linked.map((c) => c.id),
        appearances: stats.appearances,
      };
    })
    .sort((a, b) => b.sceneCount - a.sceneCount);
}

/** Build timeline strictly from the active project's actual scenes & findings. */
function buildDynamicTimeline(
  episodes: Episode[],
  contradictions: Contradiction[]
): TimelineEvent[] {
  const flaggedSceneIds = new Set<string>();
  const conflictReasons = new Map<string, string>();

  for (const c of contradictions) {
    if (c.category === 'Timeline' || c.category === 'Location' || c.category === 'Knowledge') {
      for (const sid of c.relatedSceneIds) {
        flaggedSceneIds.add(sid);
        conflictReasons.set(sid, c.title);
      }
    }
  }

  const events: TimelineEvent[] = [];
  let order = 1;

  for (const ep of episodes) {
    for (const scene of ep.scenes) {
      const [datePart, timePart] = scene.timelineMarker.split('·').map((s) => s.trim());
      events.push({
        id: `tl-${ep.id}-${scene.id}`,
        chronologicalOrder: scene.isFlashback ? 0 : order++,
        dateLabel: datePart || scene.timelineMarker,
        timeLabel: timePart || scene.timeOfDay,
        episodeNumber: ep.episodeNumber,
        sceneNumber: scene.sceneNumber,
        sceneHeading: scene.heading,
        event: scene.summary,
        characters: scene.characters,
        isFlashback: scene.isFlashback,
        hasConflict: flaggedSceneIds.has(scene.id),
        conflictReason: conflictReasons.get(scene.id),
      });
    }
  }

  return events.sort((a, b) => {
    if (a.isFlashback && !b.isFlashback) return -1;
    if (!a.isFlashback && b.isFlashback) return 1;
    if (a.episodeNumber !== b.episodeNumber) return a.episodeNumber - b.episodeNumber;
    return a.sceneNumber - b.sceneNumber;
  });
}

/** Build tracked objects purely from the active project's actual scenes & findings. */
function buildDynamicObjects(
  episodes: Episode[],
  contradictions: Contradiction[]
): TrackedObject[] {
  const objectMap = new Map<string, TrackedObject>();

  for (const ep of episodes) {
    for (const scene of ep.scenes) {
      for (const objName of scene.objects) {
        const sceneRef = `EP${String(ep.episodeNumber).padStart(2, '0')}-S${String(
          scene.sceneNumber
        ).padStart(2, '0')}`;

        if (!objectMap.has(objName)) {
          const relatedError = contradictions.find(
            (c) =>
              c.category === 'Object' &&
              (c.title.toLowerCase().includes(objName.toLowerCase()) ||
                c.explanation.toLowerCase().includes(objName.toLowerCase()))
          );
          objectMap.set(objName, {
            name: objName,
            category: 'Detected Prop',
            firstSeen: sceneRef,
            lastSeen: sceneRef,
            currentOwner: scene.characters[0] || 'Unspecified',
            hasError: Boolean(relatedError),
            errorSummary: relatedError?.title,
            history: [],
          });
        }

        const item = objectMap.get(objName)!;
        item.lastSeen = sceneRef;
        item.currentOwner = scene.characters[0] || item.currentOwner;
        const sceneFlagged = contradictions.some(
          (c) => c.category === 'Object' && c.relatedSceneIds.includes(scene.id)
        );
        item.history.push({
          episodeNumber: ep.episodeNumber,
          sceneNumber: scene.sceneNumber,
          location: scene.location,
          owner: scene.characters[0] || 'Unspecified',
          condition: sceneFlagged ? 'Flagged in Audit' : 'Referenced',
          note: scene.summary,
          flagged: sceneFlagged,
        });
      }
    }
  }

  return Array.from(objectMap.values()).sort(
    (a, b) => Number(b.hasError) - Number(a.hasError) || b.history.length - a.history.length
  );
}

function buildEmptyAnalytics(): AnalyticsSummary {
  return {
    totalEpisodes: 0,
    indexedScenes: 0,
    detectedContradictions: 0,
    consistencyScore: null,
    hasAnalysis: false,
    criticalCount: 0,
    highCount: 0,
    mediumCount: 0,
    lowCount: 0,
    byCategory: [],
    bySeverity: [],
    byEpisode: [],
    byCharacter: [],
  };
}

export function computeAnalytics(project: ScriptProjectRecord): AnalyticsSummary {
  const scenes = getProjectScenes(project);
  const contradictions = project.contradictions;
  const hasAnalysis = project.history.length > 0 || project.latestReportMode !== 'none';

  const criticalCount = contradictions.filter((c) => c.severity === 'Critical').length;
  const highCount = contradictions.filter((c) => c.severity === 'High').length;
  const mediumCount = contradictions.filter((c) => c.severity === 'Medium').length;
  const lowCount = contradictions.filter((c) => c.severity === 'Low').length;

  const computedScore = !hasAnalysis
    ? null
    : project.history[0]?.consistencyScore ??
      Math.max(
        0,
        Math.min(100, 100 - (criticalCount * 15 + highCount * 10 + mediumCount * 5 + lowCount * 2))
      );

  const categoryMap = new Map<string, number>();
  for (const c of contradictions) {
    categoryMap.set(c.category, (categoryMap.get(c.category) || 0) + 1);
  }
  const byCategory = Array.from(categoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const severities: ContradictionSeverity[] = ['Critical', 'High', 'Medium', 'Low'];
  const bySeverity = hasAnalysis
    ? severities.map((severity) => ({
        severity,
        count: contradictions.filter((c) => c.severity === severity).length,
      }))
    : [];

  const byEpisode = project.episodes
    .slice()
    .sort((a, b) => a.episodeNumber - b.episodeNumber)
    .map((ep) => {
      const epTag = `EP${String(ep.episodeNumber).padStart(2, '0')}`;
      const count = contradictions.filter((c) => c.episodeRefs.includes(epTag)).length;
      return {
        episode: epTag,
        episodeNumber: ep.episodeNumber,
        contradictions: count,
        scenes: ep.sceneCount,
      };
    });

  const charCounts = new Map<string, { contradictions: number; scenes: number }>();
  for (const s of scenes) {
    for (const ch of s.characters) {
      const curr = charCounts.get(ch) || { contradictions: 0, scenes: 0 };
      curr.scenes += 1;
      charCounts.set(ch, curr);
    }
  }
  for (const c of contradictions) {
    for (const ch of c.charactersInvolved) {
      const curr = charCounts.get(ch) || { contradictions: 0, scenes: 0 };
      curr.contradictions += 1;
      charCounts.set(ch, curr);
    }
  }

  const byCharacter = Array.from(charCounts.entries())
    .map(([character, stats]) => ({
      character,
      contradictions: stats.contradictions,
      scenes: stats.scenes,
    }))
    .sort((a, b) => b.contradictions - a.contradictions || b.scenes - a.scenes)
    .slice(0, 8);

  return {
    totalEpisodes: project.episodes.length,
    indexedScenes: scenes.length,
    detectedContradictions: contradictions.length,
    consistencyScore: computedScore,
    hasAnalysis,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    byCategory,
    bySeverity,
    byEpisode,
    byCharacter,
  };
}

function summarizeProjects(store: PersistedState): ScriptProjectSummary[] {
  return store.projects
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((p) => {
      const analytics = computeAnalytics(p);
      return {
        id: p.id,
        name: p.name,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        episodeCount: p.episodes.length,
        sceneCount: getProjectScenes(p).length,
        contradictionCount: p.contradictions.length,
        consistencyScore: analytics.consistencyScore,
        latestReportMode: p.latestReportMode,
        isSample: p.isSample,
      };
    });
}

export function getPipelineStatus(project?: ScriptProjectRecord | null): PipelineStatus {
  const geminiReady = isGeminiConfigured();
  const sceneCount = project ? getProjectScenes(project).length : 0;
  const hasGeminiVectors = project
    ? project.vectors.some((v) => v.embeddingSource === 'gemini-embedding-2')
    : false;

  return {
    geminiConfigured: geminiReady,
    embeddingEngine: geminiReady && hasGeminiVectors ? 'gemini-embedding-2' : geminiReady ? 'gemini-embedding-2' : 'local-hybrid',
    vectorBackend: getVectorBackendName(),
    qdrantCollection: getQdrantCollectionName(),
    analysisModel: ANALYSIS_MODEL,
    indexedSceneCount: sceneCount,
    episodeCount: project ? project.episodes.length : 0,
  };
}

export function getWorkspacePayload(requestedProjectId?: string): WorkspacePayload {
  const store = ensureStoreLoaded();

  if (requestedProjectId && store.projects.some((p) => p.id === requestedProjectId)) {
    store.activeProjectId = requestedProjectId;
  }

  const active =
    store.projects.find((p) => p.id === store.activeProjectId) ?? store.projects[0] ?? null;

  if (active && store.activeProjectId !== active.id) {
    store.activeProjectId = active.id;
    persistState(store);
  }

  const projects = summarizeProjects(store);

  if (!active) {
    return {
      activeProjectId: null,
      seriesTitle: 'No Script Selected',
      projects: [],
      status: getPipelineStatus(null),
      episodes: [],
      contradictions: [],
      intentionalNotes: [],
      latestReportMode: 'none',
      latestSummary: 'Upload a script to begin continuity and narrative consistency analysis.',
      characters: [],
      timeline: [],
      objects: [],
      analytics: buildEmptyAnalytics(),
      history: [],
    };
  }

  return {
    activeProjectId: active.id,
    seriesTitle: active.name,
    projects,
    status: getPipelineStatus(active),
    episodes: active.episodes.slice().sort((a, b) => a.episodeNumber - b.episodeNumber),
    contradictions: active.contradictions,
    intentionalNotes: active.intentionalNotes,
    latestReportMode: active.latestReportMode,
    latestSummary: active.latestSummary,
    characters: buildDynamicCharacters(active.episodes, active.contradictions),
    timeline: buildDynamicTimeline(active.episodes, active.contradictions),
    objects: buildDynamicObjects(active.episodes, active.contradictions),
    analytics: computeAnalytics(active),
    history: active.history,
  };
}

export function selectActiveProject(projectId: string): WorkspacePayload {
  const store = ensureStoreLoaded();
  if (!store.projects.some((p) => p.id === projectId)) {
    throw new Error('Selected script was not found.');
  }
  store.activeProjectId = projectId;
  persistState(store);
  return getWorkspacePayload(projectId);
}

async function buildVectorsForEpisode(
  episode: Episode
): Promise<{
  records: StoredVectorRecord[];
  embeddingSource: 'gemini-embedding-2' | 'local-hybrid';
  qdrantSynced: boolean;
}> {
  const sceneTexts = episode.scenes.map(sceneToEmbeddingText);
  let vectors: number[][] | null = null;
  let embeddingSource: 'gemini-embedding-2' | 'local-hybrid' = 'local-hybrid';

  if (isGeminiConfigured() && sceneTexts.length > 0) {
    try {
      vectors = await embedTextsWithGemini(sceneTexts);
      embeddingSource = 'gemini-embedding-2';
    } catch {
      vectors = null;
    }
  }

  const records: StoredVectorRecord[] = episode.scenes.map((scene, idx) => {
    const vector = vectors?.[idx] ?? computeLocalEmbedding(sceneTexts[idx]);
    scene.embeddingSource = embeddingSource;
    return {
      sceneId: scene.id,
      episodeId: episode.id,
      episodeNumber: episode.episodeNumber,
      vector,
      embeddingSource,
      tokenFreq: buildTokenFreq(sceneTexts[idx]),
    };
  });

  const qdrantSynced = await syncToQdrantIfConfigured(episode.scenes, records);
  return { records, embeddingSource, qdrantSynced };
}

/**
 * Always stores the episode as its own isolated ScriptProject record so separate
 * uploaded scripts NEVER mix scenes, vectors, contradictions, or reports.
 */
export async function createProjectWithEpisode(
  projectName: string,
  episode: Episode,
  isSample = false
): Promise<{
  projectId: string;
  embeddingSource: 'gemini-embedding-2' | 'local-hybrid';
  qdrantSynced: boolean;
}> {
  const store = ensureStoreLoaded();
  const { records, embeddingSource, qdrantSynced } = await buildVectorsForEpisode(episode);
  const now = new Date().toISOString();
  const projectId = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const project: ScriptProjectRecord = {
    id: projectId,
    name: projectName.trim() || episode.title,
    createdAt: now,
    updatedAt: now,
    episodes: [episode],
    vectors: records,
    contradictions: [],
    intentionalNotes: [],
    latestReportMode: 'none',
    latestSummary: `Uploaded "${episode.title}" (${episode.sceneCount} scenes). Run live RAG analysis to generate accurate findings for this script only.`,
    history: [],
    isSample,
  };

  store.projects.unshift(project);
  store.activeProjectId = projectId;
  persistState(store);

  return { projectId, embeddingSource, qdrantSynced };
}

/**
 * Adds an additional episode ONLY to the explicitly chosen existing project.
 */
export async function addEpisodeToProject(
  projectId: string,
  episode: Episode
): Promise<{
  projectId: string;
  embeddingSource: 'gemini-embedding-2' | 'local-hybrid';
  qdrantSynced: boolean;
}> {
  const store = ensureStoreLoaded();
  const project = getProjectOrThrow(store, projectId);
  const { records, embeddingSource, qdrantSynced } = await buildVectorsForEpisode(episode);

  project.episodes.push(episode);
  project.vectors.push(...records);
  project.updatedAt = new Date().toISOString();
  store.activeProjectId = project.id;
  persistState(store);

  return { projectId: project.id, embeddingSource, qdrantSynced };
}

export function deleteEpisodeFromProject(projectId: string, episodeId: string): boolean {
  const store = ensureStoreLoaded();
  const project = store.projects.find((p) => p.id === projectId);
  if (!project) return false;
  const before = project.episodes.length;
  project.episodes = project.episodes.filter((ep) => ep.id !== episodeId);
  if (project.episodes.length === before) return false;
  project.vectors = project.vectors.filter((v) => v.episodeId !== episodeId);
  project.updatedAt = new Date().toISOString();

  // If no episodes remain in this script, remove its stale findings
  if (project.episodes.length === 0) {
    project.contradictions = [];
    project.intentionalNotes = [];
    project.history = [];
    project.latestReportMode = 'none';
    project.latestSummary = 'All episodes were removed from this script.';
  }
  persistState(store);
  return true;
}

export function deleteProject(projectId: string): boolean {
  const store = ensureStoreLoaded();
  const before = store.projects.length;
  store.projects = store.projects.filter((p) => p.id !== projectId);
  if (store.projects.length === before) return false;
  if (store.activeProjectId === projectId) {
    store.activeProjectId = store.projects[0]?.id ?? null;
  }
  persistState(store);
  return true;
}

export function clearProjectAnalysisResults(projectId: string): WorkspacePayload {
  const store = ensureStoreLoaded();
  const project = getProjectOrThrow(store, projectId);
  project.contradictions = [];
  project.intentionalNotes = [];
  project.history = [];
  project.latestReportMode = 'none';
  project.latestSummary = `Analysis results cleared. "${project.name}" remains stored with ${getProjectScenes(project).length} indexed scenes.`;
  project.updatedAt = new Date().toISOString();
  persistState(store);
  return getWorkspacePayload(project.id);
}

export function clearAllData(): WorkspacePayload {
  state = createEmptyState();
  persistState(state);
  return getWorkspacePayload();
}

export function loadSampleAsSeparateProject(): WorkspacePayload {
  const store = ensureStoreLoaded();
  const episodes = createSampleEpisodes();
  const vectors: StoredVectorRecord[] = [];
  for (const ep of episodes) {
    for (const scene of ep.scenes) {
      const text = sceneToEmbeddingText(scene);
      vectors.push({
        sceneId: scene.id,
        episodeId: ep.id,
        episodeNumber: ep.episodeNumber,
        vector: computeLocalEmbedding(text),
        embeddingSource: 'local-hybrid',
        tokenFreq: buildTokenFreq(text),
      });
    }
  }
  const now = new Date().toISOString();
  const projectId = `sample-${Date.now()}`;
  store.projects.unshift({
    id: projectId,
    name: `${SAMPLE_SERIES_TITLE} (Sample)`,
    createdAt: now,
    updatedAt: now,
    episodes,
    vectors,
    contradictions: [],
    intentionalNotes: [],
    latestReportMode: 'none',
    latestSummary:
      'Sample 3-episode series loaded separately from your uploaded scripts. Run Live RAG Analysis to detect contradictions from its actual text.',
    history: [],
    isSample: true,
  });
  store.activeProjectId = projectId;
  persistState(store);
  return getWorkspacePayload(projectId);
}

export async function retrieveRelevantScenes(
  query: string,
  topK = 12,
  episodeNumbers?: number[],
  projectId?: string
): Promise<RetrievedSceneResult[]> {
  const store = ensureStoreLoaded();
  const project = store.projects.find((p) => p.id === (projectId || store.activeProjectId));
  if (!project) return [];

  const allScenes = getProjectScenes(project);
  const sceneMap = new Map(allScenes.map((s) => [s.id, s]));

  const filteredScenes =
    episodeNumbers && episodeNumbers.length > 0
      ? allScenes.filter((s) => episodeNumbers.includes(s.episodeNumber))
      : allScenes;

  if (filteredScenes.length === 0) return [];

  const trimmedQuery = query.trim();
  const queryTokens = tokenize(trimmedQuery);

  let queryEmbeddingGemini: number[] | null = null;
  if (
    isGeminiConfigured() &&
    project.vectors.some((v) => v.embeddingSource === 'gemini-embedding-2')
  ) {
    try {
      const [vec] = await embedTextsWithGemini([trimmedQuery]);
      queryEmbeddingGemini = vec ?? null;
    } catch {
      queryEmbeddingGemini = null;
    }
  }

  // Strictly filter Qdrant hits to sceneIds belonging to THIS project only
  if (queryEmbeddingGemini) {
    const qdrantHits = await queryQdrantIfConfigured(queryEmbeddingGemini, topK, episodeNumbers);
    if (qdrantHits && qdrantHits.length > 0) {
      const scopedHits = qdrantHits.filter((hit) => sceneMap.has(hit.sceneId));
      if (scopedHits.length > 0) {
        return scopedHits.map((hit) => ({
          scene: sceneMap.get(hit.sceneId)!,
          score: Number(Math.max(0, Math.min(1, hit.score)).toFixed(3)),
          matchReason: 'Qdrant vector similarity',
        }));
      }
    }
  }

  const localQueryVec = computeLocalEmbedding(trimmedQuery);
  const vecMap = new Map(project.vectors.map((v) => [v.sceneId, v]));

  const scored = filteredScenes.map((scene) => {
    const rec = vecMap.get(scene.id);
    let sim = 0;
    let matchReason = 'Semantic & metadata match';

    if (rec && queryEmbeddingGemini && rec.embeddingSource === 'gemini-embedding-2') {
      sim = cosineSimilarity(queryEmbeddingGemini, rec.vector);
      matchReason = 'Gemini embedding cosine similarity';
    } else if (rec && rec.embeddingSource === 'local-hybrid') {
      sim = cosineSimilarity(localQueryVec, rec.vector);
      matchReason = 'Hybrid semantic similarity';
    }

    const lex = rec ? lexicalOverlapScore(queryTokens, rec.tokenFreq) : 0;
    const lowerQ = trimmedQuery.toLowerCase();
    const charMatch = scene.characters.some((c) => lowerQ.includes(c.toLowerCase().split(' ')[0]));
    const objMatch = scene.objects.some((o) => lowerQ.includes(o.toLowerCase()));
    const boost = (charMatch ? 0.15 : 0) + (objMatch ? 0.18 : 0);

    const combined = Math.max(0.05, Math.min(0.99, sim * 0.58 + lex * 0.42 + boost));
    if (charMatch || objMatch) {
      matchReason =
        charMatch && objMatch
          ? 'Character + Prop + Semantic'
          : charMatch
          ? 'Character + Semantic'
          : 'Prop + Semantic';
    }

    return { scene, score: Number(combined.toFixed(3)), matchReason };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.min(topK, filteredScenes.length));
}

export async function runLiveRagAnalysis(params: {
  projectId?: string;
  query: string;
  episodeNumbers?: number[];
  topK?: number;
}): Promise<{ report: AnalysisHistoryItem; projectId: string }> {
  if (!isGeminiConfigured()) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets to enable live script analysis.'
    );
  }

  const store = ensureStoreLoaded();
  const project = getProjectOrThrow(store, params.projectId);

  const scopeNumbers =
    params.episodeNumbers && params.episodeNumbers.length > 0
      ? params.episodeNumbers
      : project.episodes.map((e) => e.episodeNumber);

  const allScoped = getProjectScenes(project).filter((s) => scopeNumbers.includes(s.episodeNumber));
  if (allScoped.length === 0) {
    throw new Error('This script has no indexed scenes matching your selection.');
  }

  const topK = Math.min(params.topK ?? 24, Math.max(allScoped.length, 6));
  const retrieved = await retrieveRelevantScenes(params.query, topK, scopeNumbers, project.id);
  const contextScenes = allScoped.length <= 30 ? allScoped : retrieved.map((r) => r.scene);

  const formattedContext = contextScenes
    .sort((a, b) => a.episodeNumber - b.episodeNumber || a.sceneNumber - b.sceneNumber)
    .map(
      (s) =>
        `=== [${s.id}] Episode ${s.episodeNumber} ("${s.episodeTitle}"), Scene ${s.sceneNumber} ===
Heading: ${s.heading}
Timeline Marker: ${s.timelineMarker}${s.isFlashback ? ' [EXPLICIT FLASHBACK]' : ''}
Characters: ${s.characters.join(', ') || 'None detected'}
Objects/Props: ${s.objects.join(', ') || 'None detected'}
Text:
${s.rawText}`
    )
    .join('\n\n');

  const prompt = `Script / Project Name: "${project.name}"
User Continuity Query:
"${params.query}"

Episode Scope: ${scopeNumbers.map((n) => `EP${String(n).padStart(2, '0')}`).join(', ')}
Total Retrieved Scenes: ${contextScenes.length}

Retrieved Screenplay Scenes (Analyze ONLY this script):
${formattedContext}

Analyze these scenes thoroughly as a screenplay continuity supervisor.
Only report contradictions that are genuinely supported by the exact text above. If there are no contradictions, return an empty contradictions array and a high consistencyScore.
Output strictly valid JSON conforming to the schema. Do not invent facts, characters, or quotes.`;

  let rawJson: string;
  try {
    rawJson = await generateContinuityJson(prompt);
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJson);
  } catch {
    throw new Error('Gemini returned malformed JSON. Please retry the continuity query.');
  }

  const validated = AnalysisResponseSchema.safeParse(parsedRaw);
  if (!validated.success) {
    throw new Error('The AI response did not match the required structured report schema. Please retry.');
  }

  const now = new Date().toISOString();
  const contradictions: Contradiction[] = validated.data.contradictions.map((c, idx) => ({
    id: `SG-${String(idx + 1).padStart(3, '0')}`,
    ...c,
    confidenceScore: Math.round(c.confidenceScore),
    mode: 'live',
    detectedAt: now,
    queryUsed: params.query,
  }));

  const penalty = contradictions.reduce((sum, c) => {
    if (c.severity === 'Critical') return sum + 15;
    if (c.severity === 'High') return sum + 10;
    if (c.severity === 'Medium') return sum + 5;
    return sum + 2;
  }, 0);
  const calibratedScore = contradictions.length === 0 ? 100 : Math.max(0, Math.min(100, 100 - penalty));

  const historyItem: AnalysisHistoryItem = {
    id: `hist-${Date.now()}`,
    timestamp: now,
    query: params.query,
    episodeScope: scopeNumbers.map((n) => `EP${String(n).padStart(2, '0')}`),
    retrievedSceneCount: contextScenes.length,
    contradictionsFound: contradictions.length,
    consistencyScore: calibratedScore,
    mode: 'live',
    modelName: `Gemini (${ANALYSIS_MODEL})`,
    summary: validated.data.summary,
    contradictions,
    intentionalNotes: validated.data.intentionalNotes,
  };

  project.contradictions = contradictions;
  project.intentionalNotes = validated.data.intentionalNotes;
  project.latestReportMode = 'live';
  project.latestSummary = validated.data.summary;
  project.history.unshift(historyItem);
  project.history = project.history.slice(0, 25);
  project.updatedAt = now;
  store.activeProjectId = project.id;
  persistState(store);

  return { report: historyItem, projectId: project.id };
}
