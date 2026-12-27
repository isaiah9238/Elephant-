import { DavePeridotTribute } from '../types/mandala';
import { CHIME_SCALE, normalizeEvenFolds } from './kaleidoscopeMath';

const VALID_NOTE_IDS = new Set(CHIME_SCALE.map((n) => n.id));

export const PERIDOT_GEM_FACTS =
  'Olivine Crystal (Mg,Fe)₂SiO₄ · Zabargad "Gem of the Sun" · High Birefringence';

export const DEFAULT_DAVE_PERIDOT_TRIBUTE: DavePeridotTribute = {
  recipient: 'For My Friend Dave',
  headline: 'Peridot — The Ancient Gem of the Sun',
  message:
    'Prized since antiquity on Zabargad Island as the "Gem of the Sun," peridot is born in deep mantle fire yet holds clear daylight inside its vivid olive-gold facets even after dark. This solar mandala is tuned for you, Dave—honoring steady friendship, clear perspective, and bright horizons ahead.',
  solarVerseLines: [
    'Forged in deep earth, bright as noon,',
    'Olivine fire that outshines the moon;',
    'Gem of the Sun in crystal frame,',
    'Steady and true to a good friend’s name.',
  ],
  melodyNoteIds: ['C5', 'E5', 'G5', 'B5', 'D6', 'E6', 'C6', 'G5'],
  bpm: 76,
  signature: 'Your friend',
};

export const DAVE_PERIDOT_PROMPTS: string[] = [
  'Honor Dave’s steady loyalty, good humor, and clear perspective',
  'Wish Dave bright solar energy and wide horizons on the road ahead',
  'Celebrate a lasting friendship forged like golden-green peridot in fire',
];

export function validateDavePeridotTribute(input: {
  recipient: string;
  headline: string;
  message: string;
  signature: string;
}): {
  valid: boolean;
  cleaned?: {
    recipient: string;
    headline: string;
    message: string;
    signature: string;
  };
  error?: string;
} {
  const recipient = input.recipient.trim();
  const headline = input.headline.trim();
  const message = input.message.trim();
  const signature = input.signature.trim();

  if (!recipient) {
    return {
      valid: false,
      error: 'Please include who this Peridot edition is addressed to (for example, "For Dave").',
    };
  }
  if (!message || message.length < 8) {
    return {
      valid: false,
      error: 'Please write a tribute note of at least 8 characters before saving.',
    };
  }
  if (message.length > 480) {
    return {
      valid: false,
      error: 'Please keep the tribute note under 480 characters so it fits cleanly on Dave’s keepsake card.',
    };
  }

  return {
    valid: true,
    cleaned: {
      recipient: recipient.slice(0, 48),
      headline: (headline || 'Peridot — The Ancient Gem of the Sun').slice(0, 64),
      message,
      signature: (signature || 'Your friend').slice(0, 56),
    },
  };
}

export function sanitizeDavePeridotPayload(
  raw: unknown,
  currentTribute: DavePeridotTribute
): {
  tribute: DavePeridotTribute;
  cyanAmberBalance: number;
  symmetryFolds: number;
} {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid Peridot tribute response received from Gemini.');
  }

  const obj = raw as Record<string, unknown>;
  const headline = typeof obj.headline === 'string' ? obj.headline.trim() : '';
  const message = typeof obj.message === 'string' ? obj.message.trim() : '';
  const rawLines = Array.isArray(obj.solarVerseLines)
    ? obj.solarVerseLines
        .filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
        .map((l) => l.trim())
        .slice(0, 4)
    : [];

  if (!headline || !message || rawLines.length < 2) {
    throw new Error('Gemini returned an incomplete Peridot tribute card.');
  }

  const rawNotes = Array.isArray(obj.melodyNoteIds)
    ? obj.melodyNoteIds
        .filter((n): n is string => typeof n === 'string' && VALID_NOTE_IDS.has(n))
        .slice(0, 8)
    : [];

  const melodyNoteIds =
    rawNotes.length >= 4 ? rawNotes : DEFAULT_DAVE_PERIDOT_TRIBUTE.melodyNoteIds;

  const bpm = Number.isFinite(Number(obj.bpm))
    ? Math.min(92, Math.max(64, Math.round(Number(obj.bpm))))
    : 76;

  const symmetryFolds = normalizeEvenFolds(
    Number.isFinite(Number(obj.symmetryFolds)) ? Number(obj.symmetryFolds) : 8
  );

  const cyanAmberBalance = Number.isFinite(Number(obj.cyanAmberBalance))
    ? Math.min(72, Math.max(32, Math.round(Number(obj.cyanAmberBalance))))
    : 46;

  return {
    tribute: {
      recipient: currentTribute.recipient || 'For My Friend Dave',
      headline: headline.slice(0, 64),
      message: message.slice(0, 480),
      solarVerseLines: rawLines,
      melodyNoteIds,
      bpm,
      signature: currentTribute.signature || 'Your friend',
    },
    cyanAmberBalance,
    symmetryFolds,
  };
}
