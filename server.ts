import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  analyzeItemImageWithGemini,
  assessOwnershipVerificationWithGemini,
  evaluateMatchWithGemini,
  orchestrateAgentSummaryWithGemini,
} from './server/geminiService.ts';
import type { ItemReport } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// Sliding-window rate limiter for /api routes (60 req/min per IP)
const rateBucket = new Map<string, { count: number; resetAt: number }>();

function apiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const existing = rateBucket.get(ip);
  if (!existing || now > existing.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  if (existing.count >= 60) {
    res.status(429).json({
      error: 'Too many requests. Please wait a moment before retrying.',
    });
    return;
  }
  existing.count += 1;
  next();
}

app.use('/api', apiRateLimiter);

app.get('/api/health', (_req: Request, res: Response) => {
  const key = process.env.GEMINI_API_KEY;
  res.json({
    ok: true,
    geminiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
    timestamp: new Date().toISOString(),
  });
});

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const explicitStatus = (error as { statusCode?: number; status?: number })?.statusCode ??
    (error as { status?: number })?.status;

  if (explicitStatus === 400 || raw.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: raw.includes('API_KEY_INVALID')
        ? 'Gemini API key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.'
        : raw,
    };
  }
  if (explicitStatus === 403 || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Gemini API permission denied. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (explicitStatus === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API quota exceeded. Please try again shortly or upgrade your key in Settings > Secrets.',
    };
  }
  if (explicitStatus === 503) {
    return { status: 503, message: raw };
  }
  return { status: 500, message: raw || 'Unexpected server error while calling Gemini AI.' };
}

app.post('/api/ai/analyze-image', async (req: Request, res: Response) => {
  try {
    const { imageDataUrl, context } = req.body as {
      imageDataUrl?: string;
      context?: string;
    };
    if (typeof imageDataUrl !== 'string' || imageDataUrl.length < 30 || imageDataUrl.length > 7_000_000) {
      res.status(400).json({ error: 'Valid base64 image data URL (under 5MB) is required.' });
      return;
    }
    const metadata = await analyzeItemImageWithGemini(
      imageDataUrl,
      typeof context === 'string' ? context.slice(0, 500) : undefined
    );
    res.json({ metadata });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/match-items', async (req: Request, res: Response) => {
  try {
    const { lostItem, foundItem, lostImageDataUrl, foundImageDataUrl } = req.body as {
      lostItem?: ItemReport;
      foundItem?: ItemReport;
      lostImageDataUrl?: string;
      foundImageDataUrl?: string;
    };
    if (!lostItem || !foundItem || !lostItem.title || !foundItem.title) {
      res.status(400).json({ error: 'Both lostItem and foundItem reports are required.' });
      return;
    }
    const assessment = await evaluateMatchWithGemini(
      lostItem,
      foundItem,
      typeof lostImageDataUrl === 'string' ? lostImageDataUrl : undefined,
      typeof foundImageDataUrl === 'string' ? foundImageDataUrl : undefined
    );
    res.json({ assessment });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/verify-ownership', async (req: Request, res: Response) => {
  try {
    const { itemTitle, itemDescription, finderPrivateNotes, claimantAnswers } = req.body as {
      itemTitle?: string;
      itemDescription?: string;
      finderPrivateNotes?: string;
      claimantAnswers?: {
        hiddenMarkAnswer?: string;
        distinctiveFeatureAnswer?: string;
        proofOfPurchaseNote?: string;
        privateDetailAnswer?: string;
      };
    };
    if (!itemTitle || !claimantAnswers?.hiddenMarkAnswer) {
      res.status(400).json({ error: 'Item title and hidden mark answer are required for verification.' });
      return;
    }
    const assessment = await assessOwnershipVerificationWithGemini({
      itemTitle: itemTitle.slice(0, 140),
      itemDescription: (itemDescription || '').slice(0, 1000),
      finderPrivateNotes: (finderPrivateNotes || '').slice(0, 1000),
      claimantAnswers: {
        hiddenMarkAnswer: claimantAnswers.hiddenMarkAnswer.slice(0, 800),
        distinctiveFeatureAnswer: (claimantAnswers.distinctiveFeatureAnswer || '').slice(0, 800),
        proofOfPurchaseNote: (claimantAnswers.proofOfPurchaseNote || '').slice(0, 800),
        privateDetailAnswer: (claimantAnswers.privateDetailAnswer || '').slice(0, 800),
      },
    });
    res.json({ assessment });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/agent-orchestrate', async (req: Request, res: Response) => {
  try {
    const { trigger, itemTitle, matchScore, location } = req.body as {
      trigger?: 'lost_submitted' | 'found_submitted' | 'verification_submitted' | 'recovery_proposed';
      itemTitle?: string;
      matchScore?: number;
      location?: string;
    };
    if (!trigger || !itemTitle) {
      res.status(400).json({ error: 'Trigger and itemTitle are required.' });
      return;
    }
    const result = await orchestrateAgentSummaryWithGemini({
      trigger,
      itemTitle: itemTitle.slice(0, 140),
      matchScore: typeof matchScore === 'number' ? matchScore : undefined,
      location: typeof location === 'string' ? location.slice(0, 140) : undefined,
    });
    res.json(result);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FINDIT AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
