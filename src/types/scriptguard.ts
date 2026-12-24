export type ContradictionSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export type ContradictionCategory =
  | 'Character'
  | 'Knowledge'
  | 'Object'
  | 'Timeline'
  | 'Dialogue'
  | 'Location'
  | 'Storyline';

export type AnalysisMode = 'live' | 'demo';

export interface DialogueLine {
  character: string;
  line: string;
  parenthetical?: string;
}

export interface Scene {
  id: string;
  episodeId: string;
  episodeNumber: number;
  episodeTitle: string;
  sceneNumber: number;
  heading: string;
  location: string;
  timeOfDay: string;
  timelineMarker: string;
  isFlashback: boolean;
  characters: string[];
  dialogues: DialogueLine[];
  objects: string[];
  summary: string;
  rawText: string;
  wordCount: number;
  embeddingSource?: 'gemini-embedding-2' | 'local-hybrid';
}

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  fileName: string;
  format: 'TXT' | 'PDF' | 'DOCX' | 'JSON' | 'SAMPLE';
  uploadedAt: string;
  status: 'indexed' | 'processing' | 'error';
  sceneCount: number;
  characterCount: number;
  wordCount: number;
  synopsis: string;
  scenes: Scene[];
  isSample?: boolean;
}

export interface SupportingEvidence {
  episodeNumber: number;
  sceneNumber: number;
  sceneHeading: string;
  quote: string;
}

export interface Contradiction {
  id: string;
  category: ContradictionCategory;
  severity: ContradictionSeverity;
  title: string;
  episodeRefs: string[];
  sceneRefs: string[];
  relatedSceneIds: string[];
  charactersInvolved: string[];
  conflictingStatements: string[];
  explanation: string;
  supportingEvidence: SupportingEvidence[];
  suggestedCorrection: string;
  confidenceScore: number; // 0-100
  mode: AnalysisMode;
  detectedAt: string;
  queryUsed?: string;
}

export interface IntentionalElementNote {
  type: 'Flashback' | 'Character Development' | 'Plot Twist' | 'Red Herring';
  sceneRef: string;
  description: string;
  whyNotError: string;
}

export interface AnalysisHistoryItem {
  id: string;
  timestamp: string;
  query: string;
  episodeScope: string[];
  retrievedSceneCount: number;
  contradictionsFound: number;
  consistencyScore: number;
  mode: AnalysisMode;
  modelName: string;
  summary: string;
  contradictions: Contradiction[];
  intentionalNotes?: IntentionalElementNote[];
}

export interface CharacterKnowledgeItem {
  fact: string;
  episodeNumber: number;
  sceneNumber: number;
  status: 'learned' | 'referenced_early' | 'disputed';
}

export interface CharacterAppearance {
  episodeNumber: number;
  sceneNumber: number;
  sceneHeading: string;
  dialogueCount: number;
  note: string;
}

export interface CharacterProfile {
  name: string;
  role: string;
  description: string;
  episodeNumbers: number[];
  sceneCount: number;
  dialogueCount: number;
  relationships: Array<{ target: string; relation: string }>;
  knowledgeLog: CharacterKnowledgeItem[];
  developmentArc: string;
  contradictionIds: string[];
  appearances: CharacterAppearance[];
}

export interface TimelineEvent {
  id: string;
  chronologicalOrder: number;
  dateLabel: string;
  timeLabel: string;
  episodeNumber: number;
  sceneNumber: number;
  sceneHeading: string;
  event: string;
  characters: string[];
  isFlashback: boolean;
  hasConflict: boolean;
  conflictReason?: string;
}

export interface ObjectStateEntry {
  episodeNumber: number;
  sceneNumber: number;
  location: string;
  owner: string;
  condition: string;
  note: string;
  flagged: boolean;
}

export interface TrackedObject {
  name: string;
  category: string;
  firstSeen: string;
  lastSeen: string;
  currentOwner: string;
  hasError: boolean;
  errorSummary?: string;
  history: ObjectStateEntry[];
}

export interface RetrievedSceneResult {
  scene: Scene;
  score: number;
  matchReason: string;
}

export interface PipelineStatus {
  geminiConfigured: boolean;
  embeddingEngine: 'gemini-embedding-2' | 'local-hybrid';
  vectorBackend: 'qdrant' | 'local-cosine';
  qdrantCollection: string;
  analysisModel: string;
  indexedSceneCount: number;
  episodeCount: number;
}

export interface AnalyticsSummary {
  totalEpisodes: number;
  indexedScenes: number;
  detectedContradictions: number;
  consistencyScore: number | null;
  hasAnalysis: boolean;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  byCategory: Array<{ category: string; count: number }>;
  bySeverity: Array<{ severity: ContradictionSeverity; count: number }>;
  byEpisode: Array<{ episode: string; episodeNumber: number; contradictions: number; scenes: number }>;
  byCharacter: Array<{ character: string; contradictions: number; scenes: number }>;
}

export interface ScriptProjectSummary {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  episodeCount: number;
  sceneCount: number;
  contradictionCount: number;
  consistencyScore: number | null;
  latestReportMode: AnalysisMode | 'none';
  isSample?: boolean;
}

export interface WorkspacePayload {
  activeProjectId: string | null;
  seriesTitle: string;
  projects: ScriptProjectSummary[];
  status: PipelineStatus;
  episodes: Episode[];
  contradictions: Contradiction[];
  intentionalNotes: IntentionalElementNote[];
  latestReportMode: AnalysisMode | 'none';
  latestSummary: string;
  characters: CharacterProfile[];
  timeline: TimelineEvent[];
  objects: TrackedObject[];
  analytics: AnalyticsSummary;
  history: AnalysisHistoryItem[];
}
