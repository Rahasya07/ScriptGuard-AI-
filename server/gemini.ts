import { GoogleGenAI } from '@google/genai';

export const ANALYSIS_MODEL = 'gemini-3.5-flash-lite';
export const EMBEDDING_MODEL = 'gemini-embedding-2';

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

export function getGeminiClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Open Settings > Secrets to attach a Gemini API key.'
    );
  }
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = key;
  }
  return cachedClient;
}

const CONTINUITY_SYSTEM_PROMPT = `You are a veteran television screenplay continuity supervisor and narrative script analyst working inside ScriptGuard AI.

Inspect the provided retrieved scenes and identify ALL GENUINE continuity contradictions with precision:
1. Check character knowledge (knowing secrets before discovering them), timeline conflicts (wrong dates/days/sequence), physical object states/ownership/transfers (broken then intact, unexplained handoffs), dialogue contradictions, location/alibi conflicts, and storyline errors.
2. Distinguish genuine errors from intentional storytelling devices:
   - Explicitly labeled FLASHBACKS or dream sequences are NOT timeline contradictions.
   - Earned character development after new evidence is NOT a personality contradiction.
   - Deliberate lies acknowledged later in the script belong in intentionalNotes.
3. Never invent script content, dialogue quotes, characters, or scene numbers. Quote verbatim excerpts from the provided scenes.
4. Provide exact episodeRefs (e.g., "EP01"), sceneRefs (e.g., "EP01-S04"), and relatedSceneIds from the provided scenes.
5. Suggest realistic corrections preserving the original storyline.
6. Calculate consistencyScore on an integer 0–100 scale: start at 100 and subtract 15 per Critical, 10 per High, 5 per Medium, 2 per Low contradiction (minimum 0).
7. Return valid JSON strictly matching the schema.`;

export const ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Concise executive summary of continuity health across the analyzed scenes.',
    },
    consistencyScore: {
      type: 'number',
      description: 'Overall narrative consistency score from 0 to 100.',
    },
    contradictions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: ['Character', 'Knowledge', 'Object', 'Timeline', 'Dialogue', 'Location', 'Storyline'],
          },
          severity: {
            type: 'string',
            enum: ['Critical', 'High', 'Medium', 'Low'],
          },
          title: {
            type: 'string',
            description: 'Short, descriptive headline for the continuity error.',
          },
          episodeRefs: {
            type: 'array',
            items: { type: 'string' },
          },
          sceneRefs: {
            type: 'array',
            items: { type: 'string' },
          },
          relatedSceneIds: {
            type: 'array',
            items: { type: 'string' },
          },
          charactersInvolved: {
            type: 'array',
            items: { type: 'string' },
          },
          conflictingStatements: {
            type: 'array',
            items: { type: 'string' },
          },
          explanation: {
            type: 'string',
          },
          supportingEvidence: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                episodeNumber: { type: 'integer' },
                sceneNumber: { type: 'integer' },
                sceneHeading: { type: 'string' },
                quote: { type: 'string' },
              },
              required: ['episodeNumber', 'sceneNumber', 'sceneHeading', 'quote'],
            },
          },
          suggestedCorrection: {
            type: 'string',
          },
          confidenceScore: {
            type: 'number',
            description: 'Confidence percentage from 0 to 100.',
          },
        },
        required: [
          'category',
          'severity',
          'title',
          'episodeRefs',
          'sceneRefs',
          'relatedSceneIds',
          'charactersInvolved',
          'conflictingStatements',
          'explanation',
          'supportingEvidence',
          'suggestedCorrection',
          'confidenceScore',
        ],
      },
    },
    intentionalNotes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['Flashback', 'Character Development', 'Plot Twist', 'Red Herring'],
          },
          sceneRef: { type: 'string' },
          description: { type: 'string' },
          whyNotError: { type: 'string' },
        },
        required: ['type', 'sceneRef', 'description', 'whyNotError'],
      },
    },
  },
  required: ['summary', 'consistencyScore', 'contradictions', 'intentionalNotes'],
};

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable = msg.includes('429') || msg.includes('503') || msg.includes('ECONNRESET');
      if (!retryable || attempt === maxAttempts - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

export async function generateContinuityJson(prompt: string): Promise<string> {
  const ai = getGeminiClient();
  const interaction = await withRetry(() =>
    Promise.race([
      ai.interactions.create({
        model: ANALYSIS_MODEL,
        system_instruction: CONTINUITY_SYSTEM_PROMPT,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_JSON_SCHEMA,
        },
        generation_config: {
          thinking_level: 'minimal',
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Analysis timed out after 45 seconds. Try selecting fewer episodes or a narrower query.')), 45000)
      ),
    ])
  );

  const output = interaction.output_text?.trim();
  if (!output) {
    throw new Error('Gemini returned an empty response for this continuity analysis query.');
  }
  return output;
}

export async function embedTextsWithGemini(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  const ai = getGeminiClient();

  const vectors: number[][] = [];
  const batchSize = 16;
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize).map((t) => t.slice(0, 6000));
    const result = await withRetry(() =>
      Promise.race([
        ai.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: batch,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Embedding request timed out.')), 8000)
        ),
      ])
    );

    const embeddings = result.embeddings ?? [];
    if (embeddings.length !== batch.length) {
      throw new Error('Embedding response count did not match input chunk count.');
    }
    for (const emb of embeddings) {
      if (!emb.values || emb.values.length === 0) {
        throw new Error('Gemini returned an empty embedding vector.');
      }
      vectors.push(Array.from(emb.values));
    }
  }
  return vectors;
}

export function formatGeminiError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('API_KEY_INVALID') || message.includes('400')) {
    return 'The configured Gemini API key was rejected. Please verify it in Settings > Secrets.';
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return 'Permission denied by the Gemini API. Please check the API key permissions in Settings > Secrets.';
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return 'Gemini API quota limit reached. Please wait a moment or check your billing-enabled key in Settings > Secrets.';
  }
  return message;
}
