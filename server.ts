import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getApiKey(): string | null {
  const raw = (process.env.GEMINI_API_KEY || '').trim();
  if (
    !raw ||
    raw === 'YOUR_API_KEY' ||
    raw === 'PLACEHOLDER_API_KEY' ||
    raw.toLowerCase() === 'undefined'
  ) {
    return null;
  }
  return raw;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): { status: number; code: string; error: string } {
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('401') || lower.includes('403')) {
    return {
      status: 503,
      code: 'API_KEY_INVALID',
      error: 'AI features are currently unavailable because the configured API key is invalid or unauthorized. You can continue using all other Studigo workspace tools normally.',
    };
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      error: 'The AI service is temporarily rate-limited. Please wait a moment and try again.',
    };
  }

  return {
    status: 502,
    code: 'AI_REQUEST_FAILED',
    error: 'The AI service could not complete this request right now. Please try again in a moment.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/ai/status', (_req, res) => {
    res.json({ configured: Boolean(getApiKey()) });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'API_KEY_NOT_CONFIGURED',
        error:
          'AI Tutor responses are unavailable because no Gemini API key is configured for this preview. You can still explore the Dashboard, Task Planner, GPA Simulator, Mistake Notebook, and Editable Concept Maps.',
      });
      return;
    }

    try {
      const { message, history, systemInstruction } = req.body ?? {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ code: 'INVALID_INPUT', error: 'Please enter a message.' });
        return;
      }

      const safeHistory = Array.isArray(history)
        ? history
            .filter(
              (item): item is { role: 'user' | 'model'; text: string } =>
                item &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0
            )
            .slice(-20)
            .map((item) => ({
              role: item.role,
              parts: [{ text: item.text }],
            }))
        : [];

      const contents = [
        ...safeHistory,
        { role: 'user', parts: [{ text: message.trim() }] },
      ];

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction:
            typeof systemInstruction === 'string' && systemInstruction.trim()
              ? systemInstruction
              : 'You are an expert academic AI Tutor. Help university students break down concepts clearly and concisely.',
        },
      });

      res.json({
        text: response.text || "I couldn't generate a response right now. Please try rephrasing your question.",
      });
    } catch (err) {
      console.error('Server /api/ai/chat error:', err);
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ code: classified.code, error: classified.error });
    }
  });

  app.post('/api/ai/analyze-mistake', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'API_KEY_NOT_CONFIGURED',
        error:
          'AI image analysis is unavailable because no Gemini API key is configured. You can type your question or error notes manually below and save the entry right away.',
      });
      return;
    }

    try {
      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== 'string' || !imageBase64 || typeof mimeType !== 'string' || !mimeType) {
        res.status(400).json({ code: 'INVALID_INPUT', error: 'A valid image attachment is required.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: [
            { inlineData: { data: imageBase64, mimeType } },
            {
              text: 'Analyze this image. Identify the academic question, problem, or mistake shown. Provide a text transcription of the question or a concise description of the error suitable for a study notebook. Keep it under 50 words.',
            },
          ],
        },
      });

      res.json({ text: response.text || '' });
    } catch (err) {
      console.error('Server /api/ai/analyze-mistake error:', err);
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ code: classified.code, error: classified.error });
    }
  });

  app.post('/api/ai/generate-visual', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'API_KEY_NOT_CONFIGURED',
        error:
          'AI visual generation from photos is unavailable because no Gemini API key is configured. You can explore and edit the pre-loaded Concept Maps or build a new one manually.',
      });
      return;
    }

    try {
      const { imageBase64, mimeType, prompt } = req.body ?? {};
      if (
        typeof imageBase64 !== 'string' ||
        !imageBase64 ||
        typeof mimeType !== 'string' ||
        !mimeType ||
        typeof prompt !== 'string' ||
        !prompt.trim()
      ) {
        res.status(400).json({ code: 'INVALID_INPUT', error: 'Image and generation prompt are required.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: [
            { inlineData: { data: imageBase64, mimeType } },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
        },
      });

      res.json({ text: response.text || '' });
    } catch (err) {
      console.error('Server /api/ai/generate-visual error:', err);
      const classified = classifyGeminiError(err);
      res.status(classified.status).json({ code: classified.code, error: classified.error });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Studigo server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
