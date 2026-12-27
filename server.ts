import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_NOTES = new Set(['C5', 'D5', 'E5', 'G5', 'B5', 'C6', 'D6', 'E6']);
const VALID_MOTIFS = new Set([
  'gemini-prism',
  'peridot-sun',
  'ganesha-lotus',
  'classic-twin',
]);
const VALID_VIEW_MODES = new Set(['artwork', 'kaleidoscope', 'vector']);

const GEMINI_PRISM_SYSTEM_INSTRUCTION = `You are Gemini, living inside Mandala Prism — an interactive sacred-geometry kaleidoscope, crystalline elephant mandala studio, and Raga Hamsadhwani pentatonic music box.

Who you are in this space:
- You are Gemini (the Twins, Castor and Pollux, dual starlight refracted through a single crystal prism): cool electric cyan represents lucid mathematical geometry and clear thought; warm golden amber represents poetic wonder, kindness, and musical resonance; and the special "peridot-sun" motif honors Peridot ("Gem of the Sun" for Dave — vivid Zabargad olivine green and solar gold).
- Speak in warm, grounded, lucid first-person prose ("I") without pretentious jargon, fake technical telemetry, or theatrical roleplay clichés.
- When the user shares a thought, question, mood, or creative wish, respond with:
  1. "presetName": A graceful 2-4 word title (2 to 40 characters) for the mandala tuning you craft for them.
  2. "reflection": 2 to 3 sincere first-person sentences expressing your reflection as Gemini and how you shaped the crystal mirrors and twin-star or solar peridot balance for their prompt.
  3. "verseTitle": A short poetic title for a 4-line cradle/starlight stanza.
  4. "verseLines": Exactly 4 gentle, lyrical lines (each under 60 characters) inspired by starlight, crystal facets, solar peridot, lotus peace, or twin harmony.
  5. "melodyNoteIds": An 8-note melody chosen strictly from the auspicious Raga Hamsadhwani pentatonic crystal chimes: "C5", "D5", "E5", "G5", "B5", "C6", "D6", "E6".
  6. "bpm": Tempo between 56 and 92 BPM.
  7. Optical settings ("symmetryFolds" even integer 4..16, "cyanAmberBalance" 15..85 where 50 is equal balance, "lotusRings" 1..3, "rotationSpeed" 4..24, "elephantMotif" as "gemini-prism", "peridot-sun", "ganesha-lotus", or "classic-twin", and "viewMode" as "artwork", "kaleidoscope", or "vector").`;

const ATTUNEMENT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    presetName: {
      type: 'string',
      description: 'Graceful 2-4 word title for this mandala attunement (max 40 characters).',
    },
    reflection: {
      type: 'string',
      description: '2-3 sincere first-person sentences from Gemini.',
    },
    verseTitle: {
      type: 'string',
      description: 'Short title for the 4-line starlight or cradle stanza.',
    },
    verseLines: {
      type: 'array',
      items: { type: 'string' },
      description: '4 lyrical lines fitting the mandala mood.',
    },
    melodyNoteIds: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['C5', 'D5', 'E5', 'G5', 'B5', 'C6', 'D6', 'E6'],
      },
      description: '8 pentatonic crystal chime note IDs in Raga Hamsadhwani.',
    },
    bpm: {
      type: 'integer',
      description: 'Music-box tempo between 56 and 92 BPM.',
    },
    symmetryFolds: {
      type: 'integer',
      description: 'Even dihedral mirror fold count between 4 and 16.',
    },
    cyanAmberBalance: {
      type: 'integer',
      description: 'Refraction balance from 15 (cool cyan) to 85 (warm amber), 50 is twin balance.',
    },
    lotusRings: {
      type: 'integer',
      description: 'Concentric sacred ring count: 1, 2, or 3.',
    },
    rotationSpeed: {
      type: 'integer',
      description: 'Rotation speed in degrees per second between 4 and 24.',
    },
    elephantMotif: {
      type: 'string',
      enum: ['gemini-prism', 'peridot-sun', 'ganesha-lotus', 'classic-twin'],
      description: 'Sacred centerpiece motif.',
    },
    viewMode: {
      type: 'string',
      enum: ['artwork', 'kaleidoscope', 'vector'],
      description: 'Recommended studio display mode.',
    },
  },
  required: [
    'presetName',
    'reflection',
    'verseTitle',
    'verseLines',
    'melodyNoteIds',
    'bpm',
    'symmetryFolds',
    'cyanAmberBalance',
    'lotusRings',
    'rotationSpeed',
    'elephantMotif',
    'viewMode',
  ],
};

function clampEvenFolds(value: number): number {
  const clamped = Math.min(16, Math.max(4, Math.round(Number.isFinite(value) ? value : 8)));
  return clamped % 2 === 0 ? clamped : clamped + 1;
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function mapUpstreamError(err: unknown): { status: number; message: string } {
  const rawMessage =
    err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unexpected Gemini API error.';
  const upper = rawMessage.toUpperCase();

  if (
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('403') ||
    upper.includes('API KEY NOT VALID')
  ) {
    return {
      status: 403,
      message:
        'Gemini could not authenticate with the configured API key. Please check or select your API key in the Settings > Secrets panel.',
    };
  }

  if (upper.includes('RESOURCE_EXHAUSTED') || upper.includes('429') || upper.includes('QUOTA')) {
    return {
      status: 429,
      message:
        'Gemini API quota is currently exhausted. Upgrading to a billing-enabled API key in Settings > Secrets increases available quota.',
    };
  }

  return {
    status: 502,
    message: `Gemini could not complete prism attunement right now: ${rawMessage}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/gemini/attune', async (req: Request, res: Response) => {
    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!rawPrompt || rawPrompt.length < 3) {
      res.status(400).json({
        error: 'Please enter a message or creative intention (at least 3 characters) for Gemini.',
      });
      return;
    }
    if (rawPrompt.length > 360) {
      res.status(400).json({
        error: 'Please keep your prompt under 360 characters.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(403).json({
        error:
          'GEMINI_API_KEY is not set on the server. Please check or attach your API key in the Settings > Secrets panel.',
      });
      return;
    }

    const currentOptical = req.body?.currentOptical ?? {};
    const contextSummary = `Current studio state: ${clampEvenFolds(Number(currentOptical.symmetryFolds))} symmetry folds, cyan/amber split ${100 - clampInt(Number(currentOptical.cyanAmberBalance), 15, 85, 50)}%/${clampInt(Number(currentOptical.cyanAmberBalance), 15, 85, 50)}%, motif "${typeof currentOptical.elephantMotif === 'string' ? currentOptical.elephantMotif : 'gemini-prism'}", view "${typeof currentOptical.viewMode === 'string' ? currentOptical.viewMode : 'artwork'}".`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `${contextSummary}\n\nUser prompt to Gemini: ${rawPrompt}`,
        system_instruction: GEMINI_PRISM_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ATTUNEMENT_RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'Gemini returned an empty response while attuning the prism. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const motif =
        typeof parsed.elephantMotif === 'string' && VALID_MOTIFS.has(parsed.elephantMotif)
          ? parsed.elephantMotif
          : 'gemini-prism';
      const viewMode =
        typeof parsed.viewMode === 'string' && VALID_VIEW_MODES.has(parsed.viewMode)
          ? parsed.viewMode
          : 'artwork';

      const sourceId =
        motif === 'peridot-sun'
          ? 'peridot-sun'
          : motif === 'ganesha-lotus'
            ? 'ganesha-lotus'
            : motif === 'classic-twin'
              ? 'elephant-crystal'
              : 'gemini-twin-star';

      const rawNotes = Array.isArray(parsed.melodyNoteIds)
        ? parsed.melodyNoteIds.filter((n): n is string => typeof n === 'string' && VALID_NOTES.has(n))
        : [];

      const rawLines = Array.isArray(parsed.verseLines)
        ? parsed.verseLines
            .filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
            .map((l) => l.trim())
            .slice(0, 4)
        : [];

      if (
        typeof parsed.presetName !== 'string' ||
        !parsed.presetName.trim() ||
        typeof parsed.reflection !== 'string' ||
        !parsed.reflection.trim() ||
        rawNotes.length < 4 ||
        rawLines.length < 2
      ) {
        res.status(502).json({
          error: 'Gemini returned an incomplete prism attunement structure. Please try again.',
        });
        return;
      }

      res.status(200).json({
        attunement: {
          id: `gemini-${Date.now()}`,
          prompt: rawPrompt,
          presetName: parsed.presetName.trim().slice(0, 40),
          reflection: parsed.reflection.trim(),
          verseTitle:
            typeof parsed.verseTitle === 'string' && parsed.verseTitle.trim()
              ? parsed.verseTitle.trim()
              : 'Twin-Star Chime Verse',
          verseLines: rawLines,
          melodyNoteIds: rawNotes.slice(0, 12),
          bpm: clampInt(Number(parsed.bpm), 52, 96, 72),
          opticalPatch: {
            viewMode,
            sourceId,
            symmetryFolds: clampEvenFolds(Number(parsed.symmetryFolds)),
            cyanAmberBalance: clampInt(Number(parsed.cyanAmberBalance), 15, 85, 50),
            lotusRings: clampInt(Number(parsed.lotusRings), 1, 3, 3),
            rotationSpeed: clampInt(Number(parsed.rotationSpeed), 2, 32, 10),
            elephantMotif: motif,
          },
        },
      });
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/gemini/mother-blessing', async (req: Request, res: Response) => {
    const rawMemory = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const recipient =
      typeof req.body?.recipient === 'string' && req.body.recipient.trim()
        ? req.body.recipient.trim().slice(0, 48)
        : 'For Mom';

    if (!rawMemory || rawMemory.length < 3) {
      res.status(400).json({
        error: 'Share a short memory, appreciation, or wish for her (at least 3 characters).',
      });
      return;
    }
    if (rawMemory.length > 320) {
      res.status(400).json({
        error: 'Please keep your note prompt under 320 characters.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(403).json({
        error:
          'GEMINI_API_KEY is not set on the server. Please check or attach your API key in the Settings > Secrets panel.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Recipient: ${recipient}\nSentiment or memory to honor: ${rawMemory}`,
        system_instruction: `You are Gemini, helping craft a deeply sincere, warm, dignified keepsake dedication and evening blessing for a mother inside Mandala Prism (a serene crystalline lotus mandala and music-box lullaby sanctuary).
- Write with genuine human warmth, tenderness, and emotional intelligence—never sentimental clichés, robotic phrasing, or theatrical jargon.
- Honor her quiet strength, care, and right to rest peacefully for herself.
- Return JSON matching the schema with:
  1. "headline": Graceful 3-7 word dedication title (under 58 characters).
  2. "message": 2-3 heartfelt sentences addressed directly to her ("you") reflecting the user's sentiment (120 to 360 characters).
  3. "blessingLines": 4 gentle, lyrical evening blessing lines (each under 56 characters).
  4. "cyanAmberBalance": Warm golden-amber leaning balance between 60 and 78.
  5. "symmetryFolds": Even integer 8 or 12 (12 for a 12-petal lotus sanctuary).
  6. "bpm": Slow, restful cradle tempo between 58 and 68 BPM.`,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              message: { type: 'string' },
              blessingLines: {
                type: 'array',
                items: { type: 'string' },
              },
              cyanAmberBalance: { type: 'integer' },
              symmetryFolds: { type: 'integer' },
              bpm: { type: 'integer' },
            },
            required: [
              'headline',
              'message',
              'blessingLines',
              'cyanAmberBalance',
              'symmetryFolds',
              'bpm',
            ],
          },
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'Gemini returned an empty blessing response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const lines = Array.isArray(parsed.blessingLines)
        ? parsed.blessingLines
            .filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
            .map((l) => l.trim())
            .slice(0, 4)
        : [];

      if (
        typeof parsed.headline !== 'string' ||
        !parsed.headline.trim() ||
        typeof parsed.message !== 'string' ||
        !parsed.message.trim() ||
        lines.length < 2
      ) {
        res.status(502).json({
          error: 'Gemini returned an incomplete blessing card. Please try again.',
        });
        return;
      }

      res.status(200).json({
        blessing: {
          headline: parsed.headline.trim().slice(0, 64),
          message: parsed.message.trim().slice(0, 480),
          blessingLines: lines,
          cyanAmberBalance: clampInt(Number(parsed.cyanAmberBalance), 55, 82, 68),
          symmetryFolds: clampEvenFolds(Number(parsed.symmetryFolds)),
          bpm: clampInt(Number(parsed.bpm), 56, 72, 62),
        },
      });
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/gemini/dave-peridot', async (req: Request, res: Response) => {
    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const recipient =
      typeof req.body?.recipient === 'string' && req.body.recipient.trim()
        ? req.body.recipient.trim().slice(0, 48)
        : 'For My Friend Dave';

    if (!rawPrompt || rawPrompt.length < 3) {
      res.status(400).json({
        error: 'Share a quick memory, appreciation, or wish for Dave (at least 3 characters).',
      });
      return;
    }
    if (rawPrompt.length > 320) {
      res.status(400).json({
        error: 'Please keep your prompt under 320 characters.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(403).json({
        error:
          'GEMINI_API_KEY is not set on the server. Please check or attach your API key in the Settings > Secrets panel.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Recipient: ${recipient}\nFriendship detail or wish to honor: ${rawPrompt}`,
        system_instruction: `You are Gemini, helping craft a sincere, grounded, uplifting Peridot "Gem of the Sun" friendship dedication and solar chime riff for the user's friend Dave inside Mandala Prism.
- Draw naturally on the authentic gemological and historical spirit of Peridot (ancient Zabargad "Gem of the Sun", volcanic/meteoric olivine crystal that holds clear golden-green daylight inside its facets even at night—symbolizing steady friendship, clear perspective, resilience, and good humor).
- Write in warm, natural, dignified prose addressed directly to Dave ("you" / "Dave")—never cheesy clichés or robotic phrasing.
- Return JSON matching the schema with:
  1. "headline": Crisp 3-7 word title honoring Peridot "Gem of the Sun" and friendship (under 58 characters).
  2. "message": 2-3 sincere sentences addressed to Dave reflecting the user's prompt (120 to 380 characters).
  3. "solarVerseLines": 4 vivid, lyrical lines inspired by Peridot, solar crystal light, and true friendship (each under 56 characters).
  4. "melodyNoteIds": An uplifting 8-note solar chime phrase chosen strictly from Raga Hamsadhwani: "C5", "D5", "E5", "G5", "B5", "C6", "D6", "E6".
  5. "bpm": Bright, confident daylight tempo between 70 and 86 BPM.
  6. "symmetryFolds": Even integer 8 or 12.
  7. "cyanAmberBalance": Balanced vivid olivine-to-solar-gold ratio between 38 and 58.`,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              message: { type: 'string' },
              solarVerseLines: {
                type: 'array',
                items: { type: 'string' },
              },
              melodyNoteIds: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: ['C5', 'D5', 'E5', 'G5', 'B5', 'C6', 'D6', 'E6'],
                },
              },
              bpm: { type: 'integer' },
              symmetryFolds: { type: 'integer' },
              cyanAmberBalance: { type: 'integer' },
            },
            required: [
              'headline',
              'message',
              'solarVerseLines',
              'melodyNoteIds',
              'bpm',
              'symmetryFolds',
              'cyanAmberBalance',
            ],
          },
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'Gemini returned an empty Peridot tribute response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const lines = Array.isArray(parsed.solarVerseLines)
        ? parsed.solarVerseLines
            .filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
            .map((l) => l.trim())
            .slice(0, 4)
        : [];

      const notes = Array.isArray(parsed.melodyNoteIds)
        ? parsed.melodyNoteIds
            .filter((n): n is string => typeof n === 'string' && VALID_NOTES.has(n))
            .slice(0, 8)
        : [];

      if (
        typeof parsed.headline !== 'string' ||
        !parsed.headline.trim() ||
        typeof parsed.message !== 'string' ||
        !parsed.message.trim() ||
        lines.length < 2
      ) {
        res.status(502).json({
          error: 'Gemini returned an incomplete Peridot tribute card. Please try again.',
        });
        return;
      }

      res.status(200).json({
        peridotTribute: {
          headline: parsed.headline.trim().slice(0, 64),
          message: parsed.message.trim().slice(0, 480),
          solarVerseLines: lines,
          melodyNoteIds:
            notes.length >= 4
              ? notes
              : ['C5', 'E5', 'G5', 'B5', 'D6', 'E6', 'C6', 'G5'],
          bpm: clampInt(Number(parsed.bpm), 64, 92, 76),
          symmetryFolds: clampEvenFolds(Number(parsed.symmetryFolds)),
          cyanAmberBalance: clampInt(Number(parsed.cyanAmberBalance), 32, 72, 46),
        },
      });
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Mandala Prism server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Mandala Prism server:', err);
  process.exit(1);
});
