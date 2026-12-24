import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { buildEpisodeFromParsed, extractTextFromBuffer } from './server/parser.ts';
import {
  addEpisodeToProject,
  clearAllData,
  clearProjectAnalysisResults,
  createProjectWithEpisode,
  deleteEpisodeFromProject,
  deleteProject,
  getPipelineStatus,
  getWorkspacePayload,
  loadSampleAsSeparateProject,
  retrieveRelevantScenes,
  runLiveRagAnalysis,
  selectActiveProject,
} from './server/ragPipeline.ts';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_EXTENSIONS = new Set(['.txt', '.pdf', '.docx', '.json', '.fountain']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error(`Unsupported file format "${ext || 'unknown'}". Upload TXT, PDF, DOCX, or JSON.`));
      return;
    }
    cb(null, true);
  },
});

const AnalyzeBodySchema = z.object({
  projectId: z.string().min(1).max(120).optional(),
  query: z.string().min(3).max(1200),
  episodeNumbers: z.array(z.number().int().positive()).optional(),
  topK: z.number().int().min(3).max(30).optional(),
});

const PasteScriptSchema = z.object({
  title: z.string().min(1).max(140),
  episodeNumber: z.number().int().positive().max(999).default(1),
  content: z.string().min(20).max(250000),
  targetMode: z.enum(['new', 'existing']).default('new'),
  projectId: z.string().max(120).optional(),
});

const SelectProjectSchema = z.object({
  projectId: z.string().min(1).max(120),
});

const UploadJsonSchema = z.object({
  fileName: z.string().min(1).max(240),
  title: z.string().max(140).optional(),
  targetMode: z.enum(['new', 'existing']).default('new'),
  projectId: z.string().max(120).optional(),
  episodeNumber: z.number().int().positive().max(999).optional(),
  contentText: z.string().optional(),
  contentBase64: z.string().optional(),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: getPipelineStatus(null) });
  });

  app.get('/api/workspace', (req, res) => {
    try {
      const projectId =
        typeof req.query.projectId === 'string' && req.query.projectId.trim()
          ? req.query.projectId.trim()
          : undefined;
      res.json(getWorkspacePayload(projectId));
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load workspace.' });
    }
  });

  app.post('/api/projects/select', (req, res) => {
    try {
      const parsed = SelectProjectSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid script selection.' });
        return;
      }
      const workspace = selectActiveProject(parsed.data.projectId);
      res.json({ workspace });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Script not found.' });
    }
  });

  app.post('/api/projects/load-sample', (_req, res) => {
    try {
      const workspace = loadSampleAsSeparateProject();
      res.status(201).json({ workspace });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load sample.' });
    }
  });

  app.delete('/api/projects/:projectId', (req, res) => {
    const projectId = req.params.projectId;
    if (!projectId || projectId.length > 120) {
      res.status(400).json({ error: 'Invalid script ID.' });
      return;
    }
    const deleted = deleteProject(projectId);
    if (!deleted) {
      res.status(404).json({ error: 'Script not found.' });
      return;
    }
    res.json({ workspace: getWorkspacePayload() });
  });

  app.post('/api/projects/:projectId/clear-results', (req, res) => {
    try {
      const projectId = req.params.projectId;
      if (!projectId || projectId.length > 120) {
        res.status(400).json({ error: 'Invalid script ID.' });
        return;
      }
      const workspace = clearProjectAnalysisResults(projectId);
      res.json({ workspace });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Script not found.' });
    }
  });

  app.post('/api/data/clear-all', (_req, res) => {
    try {
      const workspace = clearAllData();
      res.json({ workspace });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to clear data.' });
    }
  });

  app.post('/api/episodes/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a script file to upload.' });
        return;
      }

      const targetMode = req.body?.targetMode === 'existing' ? 'existing' : 'new';
      const targetProjectId =
        typeof req.body?.projectId === 'string' && req.body.projectId.trim()
          ? req.body.projectId.trim()
          : undefined;

      const safeFileName = path.basename(req.file.originalname || 'script.txt');
      const fallbackTitle = safeFileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const title =
        typeof req.body?.title === 'string' && req.body.title.trim().length > 0
          ? req.body.title.trim().slice(0, 140)
          : fallbackTitle || 'Uploaded Script';

      let episodeNumber = 1;
      if (targetMode === 'existing' && targetProjectId) {
        const current = getWorkspacePayload(targetProjectId);
        const nextDefault =
          current.episodes.length > 0
            ? Math.max(...current.episodes.map((e) => e.episodeNumber)) + 1
            : 1;
        const rawEpNum = Number(req.body?.episodeNumber);
        episodeNumber =
          Number.isInteger(rawEpNum) && rawEpNum > 0 && rawEpNum < 1000 ? rawEpNum : nextDefault;
      } else {
        const rawEpNum = Number(req.body?.episodeNumber);
        episodeNumber = Number.isInteger(rawEpNum) && rawEpNum > 0 && rawEpNum < 1000 ? rawEpNum : 1;
      }

      const extracted = await extractTextFromBuffer(req.file.buffer, safeFileName);
      if (
        !extracted.text.trim() &&
        (!extracted.structuredScenes || extracted.structuredScenes.length === 0)
      ) {
        res.status(400).json({
          error:
            'No readable text could be extracted from this file. Check that the document is not scanned or empty.',
        });
        return;
      }

      const episode = buildEpisodeFromParsed({
        episodeNumber,
        title,
        fileName: safeFileName,
        format: extracted.format,
        text: extracted.text,
        structuredScenes: extracted.structuredScenes,
      });

      const indexResult =
        targetMode === 'existing' && targetProjectId
          ? await addEpisodeToProject(targetProjectId, episode)
          : await createProjectWithEpisode(title, episode, false);

      res.status(201).json({
        episode,
        projectId: indexResult.projectId,
        indexing: indexResult,
        workspace: getWorkspacePayload(indexResult.projectId),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to parse and index uploaded script.',
      });
    }
  });

  app.post('/api/episodes/upload-json', async (req, res) => {
    try {
      const parsed = UploadJsonSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid upload request payload.' });
        return;
      }

      const safeFileName = path.basename(parsed.data.fileName || 'script.txt');
      const ext = path.extname(safeFileName).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        res.status(400).json({
          error: `Unsupported file format "${ext || 'unknown'}". Upload TXT, PDF, DOCX, or JSON.`,
        });
        return;
      }

      let buffer: Buffer;
      if (typeof parsed.data.contentText === 'string' && parsed.data.contentText.length > 0) {
        buffer = Buffer.from(parsed.data.contentText, 'utf-8');
      } else if (typeof parsed.data.contentBase64 === 'string' && parsed.data.contentBase64.length > 0) {
        buffer = Buffer.from(parsed.data.contentBase64, 'base64');
      } else {
        res.status(400).json({ error: 'Uploaded file appears to be empty.' });
        return;
      }

      if (buffer.length > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'File exceeds the 10 MB upload limit.' });
        return;
      }

      const fallbackTitle = safeFileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const title =
        parsed.data.title && parsed.data.title.trim().length > 0
          ? parsed.data.title.trim().slice(0, 140)
          : fallbackTitle || 'Uploaded Script';

      const targetMode = parsed.data.targetMode === 'existing' ? 'existing' : 'new';
      const targetProjectId = parsed.data.projectId?.trim() || undefined;

      let episodeNumber = parsed.data.episodeNumber ?? 1;
      if (targetMode === 'existing' && targetProjectId) {
        const current = getWorkspacePayload(targetProjectId);
        const nextDefault =
          current.episodes.length > 0
            ? Math.max(...current.episodes.map((e) => e.episodeNumber)) + 1
            : 1;
        episodeNumber = parsed.data.episodeNumber ?? nextDefault;
      }

      const extracted = await extractTextFromBuffer(buffer, safeFileName);
      if (
        !extracted.text.trim() &&
        (!extracted.structuredScenes || extracted.structuredScenes.length === 0)
      ) {
        res.status(400).json({
          error:
            'No readable text could be extracted from this file. Check that the document is not scanned or empty.',
        });
        return;
      }

      const episode = buildEpisodeFromParsed({
        episodeNumber,
        title,
        fileName: safeFileName,
        format: extracted.format,
        text: extracted.text,
        structuredScenes: extracted.structuredScenes,
      });

      const indexResult =
        targetMode === 'existing' && targetProjectId
          ? await addEpisodeToProject(targetProjectId, episode)
          : await createProjectWithEpisode(title, episode, false);

      res.status(201).json({
        episode,
        projectId: indexResult.projectId,
        indexing: indexResult,
        workspace: getWorkspacePayload(indexResult.projectId),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to parse and index uploaded script.',
      });
    }
  });

  app.post('/api/episodes/paste', async (req, res) => {
    try {
      const parsed = PasteScriptSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Provide a valid title, episode number, and script text (min 20 characters).',
        });
        return;
      }

      const episode = buildEpisodeFromParsed({
        episodeNumber: parsed.data.episodeNumber,
        title: parsed.data.title.trim(),
        fileName: `script_ep${parsed.data.episodeNumber}.txt`,
        format: 'TXT',
        text: parsed.data.content,
      });

      const indexResult =
        parsed.data.targetMode === 'existing' && parsed.data.projectId
          ? await addEpisodeToProject(parsed.data.projectId, episode)
          : await createProjectWithEpisode(parsed.data.title.trim(), episode, false);

      res.status(201).json({
        episode,
        projectId: indexResult.projectId,
        indexing: indexResult,
        workspace: getWorkspacePayload(indexResult.projectId),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to process pasted script.',
      });
    }
  });

  app.delete('/api/episodes/:id', (req, res) => {
    const id = req.params.id;
    const projectId =
      typeof req.query.projectId === 'string' && req.query.projectId.trim()
        ? req.query.projectId.trim()
        : getWorkspacePayload().activeProjectId;

    if (!id || !projectId) {
      res.status(400).json({ error: 'Invalid script or episode ID.' });
      return;
    }

    const removed = deleteEpisodeFromProject(projectId, id);
    if (!removed) {
      res.status(404).json({ error: 'Episode not found in this script.' });
      return;
    }
    res.json({ workspace: getWorkspacePayload(projectId) });
  });

  app.get('/api/search', async (req, res) => {
    try {
      const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const projectId =
        typeof req.query.projectId === 'string' && req.query.projectId.trim()
          ? req.query.projectId.trim()
          : undefined;
      if (!query) {
        res.json({ results: [] });
        return;
      }
      const rawTopK = Number(req.query.topK);
      const topK = Number.isInteger(rawTopK) && rawTopK > 0 && rawTopK <= 24 ? rawTopK : 6;
      const results = await retrieveRelevantScenes(query, topK, undefined, projectId);
      res.json({ results });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Semantic search failed.' });
    }
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const parsed = AnalyzeBodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Enter an analysis query of at least 3 characters.' });
        return;
      }

      const { report, projectId } = await runLiveRagAnalysis({
        projectId: parsed.data.projectId,
        query: parsed.data.query,
        episodeNumbers: parsed.data.episodeNumbers,
        topK: parsed.data.topK,
      });

      res.json({ report, workspace: getWorkspacePayload(projectId) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis failed.';
      const status = message.includes('GEMINI_API_KEY')
        ? 503
        : message.includes('No script selected')
        ? 400
        : 500;
      res.status(status).json({ error: message });
    }
  });

  // Handle multer and unexpected errors gracefully
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({
        error: err.code === 'LIMIT_FILE_SIZE' ? 'File exceeds the 10 MB upload limit.' : err.message,
      });
      return;
    }
    if (err instanceof Error) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Unexpected server error.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScriptGuard AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
