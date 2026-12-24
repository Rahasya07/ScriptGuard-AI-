import crypto from 'crypto';
import type { Scene } from '../src/types/scriptguard.ts';

export interface StoredVectorRecord {
  sceneId: string;
  episodeId: string;
  episodeNumber: number;
  vector: number[];
  embeddingSource: 'gemini-embedding-2' | 'local-hybrid';
  tokenFreq: Record<string, number>;
}

const LOCAL_VECTOR_DIM = 192;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was',
  'one', 'our', 'out', 'has', 'had', 'his', 'how', 'man', 'new', 'now', 'old',
  'see', 'two', 'who', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use',
  'with', 'that', 'this', 'from', 'have', 'they', 'been', 'were', 'what', 'when',
  'into', 'over', 'back', 'just', 'like', 'then', 'them', 'well', 'only', 'also',
  'about', 'after', 'could', 'would', 'their', 'there', 'where', 'which', 'while',
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function buildTokenFreq(text: string): Record<string, number> {
  const freq: Record<string, number> = {};
  for (const token of tokenize(text)) {
    freq[token] = (freq[token] || 0) + 1;
  }
  return freq;
}

/**
 * Deterministic local hashed semantic vector (used only when Gemini embeddings
 * are unavailable or offline, clearly labeled as 'local-hybrid' in the UI).
 */
export function computeLocalEmbedding(text: string): number[] {
  const vec = new Array<number>(LOCAL_VECTOR_DIM).fill(0);
  const tokens = tokenize(text);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const hash = crypto.createHash('sha256').update(token).digest();
    const idx = hash.readUInt16BE(0) % LOCAL_VECTOR_DIM;
    const sign = hash[2] % 2 === 0 ? 1 : -1;
    vec[idx] += sign * 1.0;

    if (i < tokens.length - 1) {
      const biHash = crypto.createHash('sha256').update(`${token}_${tokens[i + 1]}`).digest();
      const biIdx = biHash.readUInt16BE(0) % LOCAL_VECTOR_DIM;
      const biSign = biHash[2] % 2 === 0 ? 1 : -1;
      vec[biIdx] += biSign * 0.55;
    }
  }
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm > 0) {
    for (let i = 0; i < vec.length; i++) vec[i] /= norm;
  }
  return vec;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function lexicalOverlapScore(queryTokens: string[], sceneFreq: Record<string, number>): number {
  if (!queryTokens.length) return 0;
  let hits = 0;
  for (const qt of queryTokens) {
    if (sceneFreq[qt]) hits += Math.min(2, sceneFreq[qt]);
  }
  return hits / (queryTokens.length * 1.4);
}

export function sceneToEmbeddingText(scene: Scene): string {
  return [
    `Episode ${scene.episodeNumber}: ${scene.episodeTitle}`,
    `Scene ${scene.sceneNumber}: ${scene.heading}`,
    `Location: ${scene.location} | Time: ${scene.timeOfDay} | Timeline: ${scene.timelineMarker}${scene.isFlashback ? ' (Flashback)' : ''}`,
    `Characters: ${scene.characters.join(', ')}`,
    `Objects: ${scene.objects.join(', ')}`,
    `Summary: ${scene.summary}`,
    `Script:\n${scene.rawText}`,
  ].join('\n');
}

function getQdrantConfig(): { url: string; collection: string; apiKey?: string } | null {
  const rawUrl = process.env.QDRANT_URL?.trim();
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return {
      url: rawUrl.replace(/\/$/, ''),
      collection: process.env.QDRANT_COLLECTION?.trim() || 'scriptguard_scenes',
      apiKey: process.env.QDRANT_API_KEY?.trim() || undefined,
    };
  } catch {
    return null;
  }
}

export function getVectorBackendName(): 'qdrant' | 'local-cosine' {
  return getQdrantConfig() ? 'qdrant' : 'local-cosine';
}

export function getQdrantCollectionName(): string {
  return getQdrantConfig()?.collection || 'scriptguard_scenes';
}

function sceneIdToQdrantUuid(sceneId: string): string {
  const hash = crypto.createHash('md5').update(sceneId).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
}

export async function syncToQdrantIfConfigured(
  scenes: Scene[],
  records: StoredVectorRecord[]
): Promise<boolean> {
  const cfg = getQdrantConfig();
  if (!cfg || !records.length) return false;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) headers['api-key'] = cfg.apiKey;

  const dim = records[0].vector.length;

  try {
    // Ensure collection exists
    await fetch(`${cfg.url}/collections/${encodeURIComponent(cfg.collection)}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        vectors: { size: dim, distance: 'Cosine' },
      }),
    });

    const sceneMap = new Map(scenes.map((s) => [s.id, s]));
    const points = records.map((rec) => {
      const scene = sceneMap.get(rec.sceneId);
      return {
        id: sceneIdToQdrantUuid(rec.sceneId),
        vector: rec.vector,
        payload: {
          sceneId: rec.sceneId,
          episodeId: rec.episodeId,
          episodeNumber: rec.episodeNumber,
          heading: scene?.heading || '',
          location: scene?.location || '',
          characters: scene?.characters || [],
          objects: scene?.objects || [],
          timelineMarker: scene?.timelineMarker || '',
        },
      };
    });

    const res = await fetch(
      `${cfg.url}/collections/${encodeURIComponent(cfg.collection)}/points?wait=true`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify({ points }),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function queryQdrantIfConfigured(
  queryVector: number[],
  topK: number,
  episodeNumbers?: number[]
): Promise<Array<{ sceneId: string; score: number }> | null> {
  const cfg = getQdrantConfig();
  if (!cfg) return null;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) headers['api-key'] = cfg.apiKey;

  const body: Record<string, unknown> = {
    vector: queryVector,
    limit: topK,
    with_payload: true,
  };

  if (episodeNumbers && episodeNumbers.length > 0) {
    body.filter = {
      must: [
        {
          key: 'episodeNumber',
          match: { any: episodeNumbers },
        },
      ],
    };
  }

  try {
    const res = await fetch(
      `${cfg.url}/collections/${encodeURIComponent(cfg.collection)}/points/search`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      result?: Array<{ score: number; payload?: { sceneId?: string } }>;
    };
    if (!Array.isArray(data.result)) return null;
    return data.result
      .filter((r) => typeof r.payload?.sceneId === 'string')
      .map((r) => ({ sceneId: r.payload!.sceneId!, score: r.score }));
  } catch {
    return null;
  }
}
