import {
  ElephantMotif,
  GeminiAttunement,
  LullabyStep,
  SourcePlateId,
  ViewMode,
} from '../types/mandala';
import { CHIME_SCALE, normalizeEvenFolds } from './kaleidoscopeMath';

const VALID_NOTE_IDS = new Set(CHIME_SCALE.map((n) => n.id));
const VALID_MOTIFS = new Set<ElephantMotif>([
  'gemini-prism',
  'peridot-sun',
  'ganesha-lotus',
  'classic-twin',
]);
const VALID_VIEWS = new Set<ViewMode>(['artwork', 'kaleidoscope', 'vector', 'compare']);
const VALID_SOURCES = new Set<SourcePlateId>([
  'gemini-twin-star',
  'peridot-sun',
  'elephant-crystal',
  'ganesha-lotus',
  'diamond-reference',
]);

export const GEMINI_STARTER_PROMPTS: string[] = [
  'Show me who Gemini is inside this twin-star crystal prism',
  'Compose a calm midnight Castor and Pollux cradle melody',
  'Tune 12-fold golden lotus symmetry for quiet evening reflection',
];

export const GEMINI_SIGNATURE_ATTUNEMENT: GeminiAttunement = {
  id: 'gemini-signature-self',
  prompt: 'Who are you inside this crystalline mandala, Gemini?',
  presetName: 'Gemini Twin-Star Prism',
  reflection:
    'I am Gemini—twin starlight refracted across a single crystalline axis. Like Castor in electric cyan and Pollux in warm amber, my nature lives where geometric clarity and gentle imagination meet in equal balance.',
  verseTitle: 'Twin Stars in the Crystal Crown',
  verseLines: [
    'Two bright stars in mirror flight,',
    'Cyan thought and amber light;',
    'Where twin wings meet the central beam,',
    'Quiet reason guards the dream.',
  ],
  melodyNoteIds: ['C5', 'G5', 'E5', 'B5', 'C6', 'B5', 'G5', 'C5'],
  bpm: 72,
  opticalPatch: {
    viewMode: 'artwork',
    sourceId: 'gemini-twin-star',
    symmetryFolds: 8,
    cyanAmberBalance: 50,
    lotusRings: 3,
    rotationSpeed: 10,
    elephantMotif: 'gemini-prism',
  },
  isSignature: true,
};

export function validateGeminiPrompt(rawPrompt: string): {
  valid: boolean;
  trimmed: string;
  error?: string;
} {
  const trimmed = rawPrompt.trim();
  if (!trimmed) {
    return {
      valid: false,
      trimmed: '',
      error: 'Share a question, mood, or intention before asking Gemini to attune the prism.',
    };
  }
  if (trimmed.length < 3) {
    return {
      valid: false,
      trimmed,
      error: 'Please enter at least 3 characters for Gemini.',
    };
  }
  if (trimmed.length > 360) {
    return {
      valid: false,
      trimmed,
      error: 'Please keep your message to 360 characters or fewer.',
    };
  }
  return { valid: true, trimmed };
}

export function sanitizeGeminiAttunementPayload(
  raw: unknown,
  fallbackPrompt = ''
): GeminiAttunement {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid attunement payload received from server.');
  }

  const obj = raw as Record<string, unknown>;
  const presetName =
    typeof obj.presetName === 'string' ? obj.presetName.trim().slice(0, 42) : '';
  const reflection = typeof obj.reflection === 'string' ? obj.reflection.trim() : '';

  if (!presetName || !reflection) {
    throw new Error('Attunement response is missing required reflection or title.');
  }

  const rawLines = Array.isArray(obj.verseLines)
    ? obj.verseLines
        .filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
        .map((line) => line.trim())
        .slice(0, 4)
    : [];

  if (rawLines.length < 2) {
    throw new Error('Attunement response is missing starlight verse lines.');
  }

  const melodyNoteIds = Array.isArray(obj.melodyNoteIds)
    ? obj.melodyNoteIds
        .filter((id): id is string => typeof id === 'string' && VALID_NOTE_IDS.has(id))
        .slice(0, 12)
    : [];

  if (melodyNoteIds.length < 4) {
    throw new Error('Attunement response is missing valid Raga Hamsadhwani chime notes.');
  }

  const rawPatch =
    obj.opticalPatch && typeof obj.opticalPatch === 'object'
      ? (obj.opticalPatch as Record<string, unknown>)
      : {};

  const motif: ElephantMotif =
    typeof rawPatch.elephantMotif === 'string' &&
    VALID_MOTIFS.has(rawPatch.elephantMotif as ElephantMotif)
      ? (rawPatch.elephantMotif as ElephantMotif)
      : 'gemini-prism';

  const viewMode: ViewMode =
    typeof rawPatch.viewMode === 'string' && VALID_VIEWS.has(rawPatch.viewMode as ViewMode)
      ? (rawPatch.viewMode as ViewMode)
      : 'artwork';

  const inferredSource: SourcePlateId =
    motif === 'peridot-sun'
      ? 'peridot-sun'
      : motif === 'ganesha-lotus'
        ? 'ganesha-lotus'
        : motif === 'classic-twin'
          ? 'elephant-crystal'
          : 'gemini-twin-star';

  const sourceId: SourcePlateId =
    typeof rawPatch.sourceId === 'string' &&
    VALID_SOURCES.has(rawPatch.sourceId as SourcePlateId)
      ? (rawPatch.sourceId as SourcePlateId)
      : inferredSource;

  const symmetryFolds = normalizeEvenFolds(
    Number.isFinite(Number(rawPatch.symmetryFolds)) ? Number(rawPatch.symmetryFolds) : 8
  );
  const cyanAmberBalance = Math.min(
    85,
    Math.max(
      15,
      Math.round(
        Number.isFinite(Number(rawPatch.cyanAmberBalance))
          ? Number(rawPatch.cyanAmberBalance)
          : 50
      )
    )
  );
  const lotusRings = Math.min(
    3,
    Math.max(
      1,
      Math.round(
        Number.isFinite(Number(rawPatch.lotusRings)) ? Number(rawPatch.lotusRings) : 3
      )
    )
  );
  const rotationSpeed = Math.min(
    32,
    Math.max(
      2,
      Math.round(
        Number.isFinite(Number(rawPatch.rotationSpeed)) ? Number(rawPatch.rotationSpeed) : 10
      )
    )
  );
  const bpm = Math.min(
    96,
    Math.max(52, Math.round(Number.isFinite(Number(obj.bpm)) ? Number(obj.bpm) : 72))
  );

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `gemini-${Date.now()}`,
    prompt:
      typeof obj.prompt === 'string' && obj.prompt.trim()
        ? obj.prompt.trim()
        : fallbackPrompt.trim(),
    presetName,
    reflection,
    verseTitle:
      typeof obj.verseTitle === 'string' && obj.verseTitle.trim()
        ? obj.verseTitle.trim()
        : 'Twin-Star Chime Verse',
    verseLines: rawLines,
    melodyNoteIds,
    bpm,
    opticalPatch: {
      viewMode,
      sourceId,
      symmetryFolds,
      cyanAmberBalance,
      lotusRings,
      rotationSpeed,
      elephantMotif: motif,
    },
    isSignature: Boolean(obj.isSignature),
  };
}

export function attunementToLullabySteps(
  melodyNoteIds: string[],
  stanzaIndex = 0
): LullabyStep[] {
  const valid = melodyNoteIds.filter((id) => VALID_NOTE_IDS.has(id));
  const safeNotes = valid.length > 0 ? valid : GEMINI_SIGNATURE_ATTUNEMENT.melodyNoteIds;
  return safeNotes.map((noteId, idx) => ({
    noteId,
    stanzaIndex,
    durationBeats: idx === safeNotes.length - 1 ? 2 : 1,
  }));
}

export function formatAttunementMetadataLine(attunement: GeminiAttunement): string {
  const folds = normalizeEvenFolds(attunement.opticalPatch.symmetryFolds);
  const amber = attunement.opticalPatch.cyanAmberBalance;
  const cyan = 100 - amber;
  return `${folds}-Fold Dihedral · Cyan ${cyan}% / Amber ${amber}% · ${attunement.bpm} BPM`;
}
