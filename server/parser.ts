import { createRequire } from 'module';
import mammoth from 'mammoth';
import type { DialogueLine, Episode, Scene } from '../src/types/scriptguard.ts';

const require = createRequire(import.meta.url);

const HEADING_REGEX =
  /^(?:SCENE\s+\d+\s*[:.-]?\s*)?(INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.|INT\.|EXT\.)\s+(.+)$/i;

const CHARACTER_CUE_REGEX = /^([A-Z][A-Z0-9 .'-]{1,28})(?:\s*\(([^)]+)\))?$/;

const STOP_CUE_WORDS = new Set([
  'FADE IN',
  'FADE OUT',
  'CUT TO',
  'DISSOLVE TO',
  'SMASH CUT',
  'MATCH CUT',
  'CONTINUED',
  'MORE',
  'THE END',
  'END OF EPISODE',
  'ACT ONE',
  'ACT TWO',
  'ACT THREE',
  'TEASER',
  'COLD OPEN',
  'TAG',
  'FLASHBACK',
  'PRESENT DAY',
  'LATER',
  'MONTAGE',
  'BEGIN FLASHBACK',
  'END FLASHBACK',
  'TITLE CARD',
  'SUPER',
  'INTERCUT',
]);

const PROP_KEYWORDS = [
  'watch',
  'pocket watch',
  'keycard',
  'key',
  'ledger',
  'notebook',
  'envelope',
  'letter',
  'ring',
  'necklace',
  'cufflink',
  'gun',
  'pistol',
  'knife',
  'usb',
  'drive',
  'laptop',
  'phone',
  'camera',
  'photo',
  'photograph',
  'passport',
  'badge',
  'briefcase',
  'file',
  'folder',
  'dossier',
  'blueprint',
  'map',
  'compass',
  'bracelet',
  'locket',
  'ticket',
  'manifest',
  'journal',
  'recording',
  'tape',
  'vial',
  'pill bottle',
  'jacket',
  'coat',
  'scarf',
  'gloves',
  'glasses',
  'box',
];

const TIMELINE_PATTERNS = [
  /(?:MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY)(?:,?\s+(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JAN|FEB|MAR|APR|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+\d{1,2})?/i,
  /(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JAN|FEB|MAR|APR|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+\d{1,2}(?:,?\s+\d{4})?/i,
  /(?:DAY|NIGHT)\s+\d+/i,
  /(?:FLASHBACK\s*[-–:]?\s*(?:\d{4}|\w+\s+\d{4}|[^)\n]+))/i,
  /\b(20\d{2}|19\d{2})\b/,
  /\b(\d{1,2}:\d{2}\s*(?:AM|PM)?)\b/i,
  /(?:THREE|TWO|FOUR|FIVE|\d+)\s+(?:DAYS?|HOURS?|WEEKS?|MONTHS?|YEARS?)\s+(?:LATER|EARLIER|AGO)/i,
];

function cleanLine(text: string): string {
  return text.replace(/\r/g, '').trim();
}

export async function extractTextFromBuffer(
  buffer: Buffer,
  fileName: string
): Promise<{ text: string; format: Episode['format']; structuredScenes?: Partial<Scene>[] }> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith('.json')) {
    try {
      const raw = buffer.toString('utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return { text: JSON.stringify(parsed, null, 2), format: 'JSON', structuredScenes: parsed };
      }
      if (parsed && Array.isArray(parsed.scenes)) {
        return {
          text: JSON.stringify(parsed, null, 2),
          format: 'JSON',
          structuredScenes: parsed.scenes,
        };
      }
      if (parsed && typeof parsed.content === 'string') {
        return { text: parsed.content, format: 'JSON' };
      }
      return { text: JSON.stringify(parsed, null, 2), format: 'JSON' };
    } catch {
      throw new Error('Invalid JSON file. Check the syntax and try uploading again.');
    }
  }

  if (lower.endsWith('.docx')) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      return { text: result.value || '', format: 'DOCX' };
    } catch {
      throw new Error('Unable to read this DOCX file. Make sure it is a valid, unencrypted Word document.');
    }
  }

  if (lower.endsWith('.pdf')) {
    try {
      const pdfModule = require('pdf-parse');
      if (typeof pdfModule?.PDFParse === 'function') {
        const parser = new pdfModule.PDFParse({ data: new Uint8Array(buffer) });
        try {
          const data = await parser.getText();
          return { text: data?.text || '', format: 'PDF' };
        } finally {
          if (typeof parser.destroy === 'function') {
            await parser.destroy().catch(() => {});
          }
        }
      }
      if (typeof pdfModule === 'function') {
        const data = await pdfModule(buffer);
        return { text: data.text || '', format: 'PDF' };
      }
      if (typeof pdfModule?.default === 'function') {
        const data = await pdfModule.default(buffer);
        return { text: data.text || '', format: 'PDF' };
      }
      throw new Error('Unable to initialize PDF parser for the uploaded file.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      throw new Error(
        msg && !msg.includes('PDFParse')
          ? `PDF extraction failed: ${msg}`
          : 'Unable to extract text from this PDF. Check that it is not password-protected or corrupted.'
      );
    }
  }

  return { text: buffer.toString('utf-8'), format: 'TXT' };
}

function extractLocationAndTime(heading: string): { location: string; timeOfDay: string } {
  const withoutPrefix = heading
    .replace(/^SCENE\s+\d+\s*[:.-]?\s*/i, '')
    .replace(/^(?:INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.|INT\.|EXT\.)\s*/i, '');
  const parts = withoutPrefix.split(/\s+[-–—]\s+/);
  const location = (parts[0] || withoutPrefix).trim();
  const timeOfDay = (parts.slice(1).join(' - ') || 'UNSPECIFIED').trim();
  return { location, timeOfDay };
}

function extractTimelineMarker(text: string, fallbackHeading: string): {
  marker: string;
  isFlashback: boolean;
} {
  const combined = `${fallbackHeading}\n${text.slice(0, 400)}`;
  const isFlashback = /\bFLASHBACK\b|\bYEARS?\s+(?:EARLIER|AGO)\b/i.test(combined);
  for (const regex of TIMELINE_PATTERNS) {
    const match = combined.match(regex);
    if (match?.[0]) {
      return { marker: match[0].trim(), isFlashback };
    }
  }
  return { marker: isFlashback ? 'Flashback' : 'Unmarked Timeline', isFlashback };
}

function extractObjectsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const keyword of PROP_KEYWORDS) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}s?\\b`, 'i');
    if (regex.test(lower)) {
      const formatted = keyword
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      found.add(formatted);
    }
  }
  return Array.from(found).slice(0, 10);
}

function parseDialogueAndCharacters(bodyLines: string[]): {
  characters: string[];
  dialogues: DialogueLine[];
} {
  const characters = new Set<string>();
  const dialogues: DialogueLine[] = [];

  for (let i = 0; i < bodyLines.length; i++) {
    const line = bodyLines[i].trim();
    if (!line) continue;

    // Handle inline dialogue like "ELENA: I saw the manifest."
    const inlineMatch = line.match(/^([A-Z][A-Z .'-]{1,22}):\s+(.+)$/);
    if (inlineMatch && !STOP_CUE_WORDS.has(inlineMatch[1].trim())) {
      const speaker = normalizeName(inlineMatch[1]);
      characters.add(speaker);
      dialogues.push({ character: speaker, line: inlineMatch[2].trim() });
      continue;
    }

    // Handle screenplay block dialogue (speaker cue in ALL CAPS followed by dialogue lines)
    const cueMatch = line.match(CHARACTER_CUE_REGEX);
    if (cueMatch) {
      const rawName = cueMatch[1].trim();
      const parenthetical = cueMatch[2]?.trim();
      if (
        rawName.length >= 2 &&
        !STOP_CUE_WORDS.has(rawName) &&
        !HEADING_REGEX.test(line) &&
        !/\.$/.test(rawName)
      ) {
        const nextLine = bodyLines[i + 1]?.trim();
        if (nextLine && !CHARACTER_CUE_REGEX.test(nextLine) && !HEADING_REGEX.test(nextLine)) {
          const speaker = normalizeName(rawName);
          characters.add(speaker);
          const speechParts: string[] = [];
          let j = i + 1;
          while (j < bodyLines.length) {
            const candidate = bodyLines[j].trim();
            if (!candidate) break;
            if (candidate.startsWith('(') && candidate.endsWith(')')) {
              j++;
              continue;
            }
            if (HEADING_REGEX.test(candidate)) break;
            speechParts.push(candidate);
            j++;
          }
          if (speechParts.length > 0) {
            dialogues.push({
              character: speaker,
              line: speechParts.join(' '),
              parenthetical,
            });
            i = j - 1;
          }
        }
      }
    }
  }

  return { characters: Array.from(characters), dialogues };
}

function normalizeName(raw: string): string {
  return raw
    .replace(/\s*\([^)]*\)\s*/g, '')
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function buildSummary(rawText: string): string {
  const clean = rawText
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= 210) return clean;
  return `${clean.slice(0, 207).trim()}...`;
}

export function segmentScriptIntoScenes(params: {
  episodeId: string;
  episodeNumber: number;
  episodeTitle: string;
  text: string;
  structuredScenes?: Partial<Scene>[];
}): Scene[] {
  const { episodeId, episodeNumber, episodeTitle, text, structuredScenes } = params;

  if (structuredScenes && structuredScenes.length > 0) {
    return structuredScenes.map((raw, idx) => {
      const sceneNumber = typeof raw.sceneNumber === 'number' ? raw.sceneNumber : idx + 1;
      const heading = raw.heading || `INT. SCENE ${sceneNumber} - UNSPECIFIED`;
      const rawText =
        raw.rawText ||
        (Array.isArray(raw.dialogues)
          ? raw.dialogues.map((d) => `${d.character}: ${d.line}`).join('\n')
          : '');
      const { location, timeOfDay } = extractLocationAndTime(heading);
      const { marker, isFlashback } = extractTimelineMarker(rawText, heading);
      const parsed = parseDialogueAndCharacters(rawText.split('\n'));
      const chars = Array.isArray(raw.characters) && raw.characters.length > 0
        ? raw.characters
        : parsed.characters;
      const dialogues = Array.isArray(raw.dialogues) && raw.dialogues.length > 0
        ? raw.dialogues
        : parsed.dialogues;
      const objects = Array.isArray(raw.objects) && raw.objects.length > 0
        ? raw.objects
        : extractObjectsFromText(rawText);

      return {
        id: `EP${String(episodeNumber).padStart(2, '0')}-S${String(sceneNumber).padStart(2, '0')}`,
        episodeId,
        episodeNumber,
        episodeTitle,
        sceneNumber,
        heading,
        location: raw.location || location,
        timeOfDay: raw.timeOfDay || timeOfDay,
        timelineMarker: raw.timelineMarker || marker,
        isFlashback: Boolean(raw.isFlashback ?? isFlashback),
        characters: chars,
        dialogues,
        objects,
        summary: raw.summary || buildSummary(rawText),
        rawText,
        wordCount: rawText.split(/\s+/).filter(Boolean).length,
      };
    });
  }

  const lines = text.split('\n').map(cleanLine);
  const blocks: Array<{ heading: string; body: string[] }> = [];
  let current: { heading: string; body: string[] } | null = null;

  for (const line of lines) {
    if (!line) {
      if (current) current.body.push('');
      continue;
    }

    if (HEADING_REGEX.test(line)) {
      if (current && current.body.some((l) => l.trim().length > 0)) {
        blocks.push(current);
      }
      current = { heading: line.replace(/^SCENE\s+\d+\s*[:.-]?\s*/i, ''), body: [] };
      continue;
    }

    if (/^SCENE\s+\d+\b/i.test(line) && line.length < 100) {
      if (current && current.body.some((l) => l.trim().length > 0)) {
        blocks.push(current);
      }
      current = { heading: line, body: [] };
      continue;
    }

    if (!current) {
      current = { heading: `INT. ${episodeTitle.toUpperCase()} OPENING - DAY`, body: [] };
    }
    current.body.push(line);
  }

  if (current && current.body.some((l) => l.trim().length > 0)) {
    blocks.push(current);
  }

  // Fallback chunking if the document has no screenplay headings
  if (blocks.length === 1 && blocks[0].body.join(' ').length > 2600) {
    const joined = blocks[0].body.join('\n');
    const chunks = joined.match(/[\s\S]{1,1800}(?:\n|$)/g) || [joined];
    return chunks.map((chunk, idx) => {
      const sceneNumber = idx + 1;
      const { marker, isFlashback } = extractTimelineMarker(chunk, '');
      const { characters, dialogues } = parseDialogueAndCharacters(chunk.split('\n'));
      return {
        id: `EP${String(episodeNumber).padStart(2, '0')}-S${String(sceneNumber).padStart(2, '0')}`,
        episodeId,
        episodeNumber,
        episodeTitle,
        sceneNumber,
        heading: `SCENE ${sceneNumber} — ${episodeTitle}`,
        location: episodeTitle,
        timeOfDay: 'UNSPECIFIED',
        timelineMarker: marker,
        isFlashback,
        characters,
        dialogues,
        objects: extractObjectsFromText(chunk),
        summary: buildSummary(chunk),
        rawText: chunk.trim(),
        wordCount: chunk.split(/\s+/).filter(Boolean).length,
      };
    });
  }

  return blocks.map((block, idx) => {
    const sceneNumber = idx + 1;
    const rawText = block.body.join('\n').trim();
    const { location, timeOfDay } = extractLocationAndTime(block.heading);
    const { marker, isFlashback } = extractTimelineMarker(rawText, block.heading);
    const { characters, dialogues } = parseDialogueAndCharacters(block.body);
    return {
      id: `EP${String(episodeNumber).padStart(2, '0')}-S${String(sceneNumber).padStart(2, '0')}`,
      episodeId,
      episodeNumber,
      episodeTitle,
      sceneNumber,
      heading: block.heading,
      location,
      timeOfDay,
      timelineMarker: marker,
      isFlashback,
      characters,
      dialogues,
      objects: extractObjectsFromText(rawText),
      summary: buildSummary(rawText),
      rawText,
      wordCount: rawText.split(/\s+/).filter(Boolean).length,
    };
  });
}

export function buildEpisodeFromParsed(params: {
  episodeNumber: number;
  title: string;
  fileName: string;
  format: Episode['format'];
  text: string;
  structuredScenes?: Partial<Scene>[];
}): Episode {
  const id = `ep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const scenes = segmentScriptIntoScenes({
    episodeId: id,
    episodeNumber: params.episodeNumber,
    episodeTitle: params.title,
    text: params.text,
    structuredScenes: params.structuredScenes,
  });

  const charSet = new Set<string>();
  let totalWords = 0;
  for (const s of scenes) {
    s.characters.forEach((c) => charSet.add(c));
    totalWords += s.wordCount;
  }

  const synopsis =
    scenes[0]?.summary ||
    `Parsed ${scenes.length} scene${scenes.length === 1 ? '' : 's'} from ${params.fileName}.`;

  return {
    id,
    episodeNumber: params.episodeNumber,
    title: params.title,
    fileName: params.fileName,
    format: params.format,
    uploadedAt: new Date().toISOString(),
    status: 'indexed',
    sceneCount: scenes.length,
    characterCount: charSet.size,
    wordCount: totalWords,
    synopsis,
    scenes,
    isSample: false,
  };
}
