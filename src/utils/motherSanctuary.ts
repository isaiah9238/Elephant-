import { BreathPhaseState, MotherDedication } from '../types/mandala';

export const DEFAULT_MOTHER_DEDICATION: MotherDedication = {
  recipient: 'For Mom',
  headline: 'A Quiet Place Made Just for You',
  message:
    'You spend so much of your life holding everyone else in warmth and steady care. Whenever the house grows quiet, may this small sanctuary of warm amber light and gentle cradle chimes give a peaceful moment back to you.',
  blessingLines: [
    'May the evening rest upon your shoulders,',
    'Soft as golden lantern light at dusk;',
    'Every kindness you have quietly planted',
    'Blooms around you now in peaceful hush.',
  ],
  signature: 'With all my love',
};

export const MOTHER_BLESSING_PROMPTS: string[] = [
  'Thank her for her steady warmth, patience, and quiet strength',
  'Wish her deep, restful peace at the end of a long day',
  'Celebrate her kindness and the comfort of home she creates',
];

export function validateMotherDedication(input: {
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
      error: 'Please include who this dedication is addressed to (for example, "For Mom").',
    };
  }
  if (!message || message.length < 8) {
    return {
      valid: false,
      error: 'Please write a heartfelt note of at least 8 characters before sealing the card.',
    };
  }
  if (message.length > 480) {
    return {
      valid: false,
      error: 'Please keep the dedication note under 480 characters so it fits cleanly on the keepsake card.',
    };
  }

  return {
    valid: true,
    cleaned: {
      recipient: recipient.slice(0, 48),
      headline: (headline || 'A Quiet Place Made Just for You').slice(0, 64),
      message,
      signature: (signature || 'With love').slice(0, 56),
    },
  };
}

export function sanitizeMotherBlessingPayload(
  raw: unknown,
  currentDedication: MotherDedication
): {
  dedication: MotherDedication;
  cyanAmberBalance: number;
  symmetryFolds: number;
  bpm: number;
} {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid blessing response received from Gemini.');
  }
  const obj = raw as Record<string, unknown>;
  const headline = typeof obj.headline === 'string' ? obj.headline.trim() : '';
  const message = typeof obj.message === 'string' ? obj.message.trim() : '';
  const rawLines = Array.isArray(obj.blessingLines)
    ? obj.blessingLines
        .filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
        .map((l) => l.trim())
        .slice(0, 4)
    : [];

  if (!headline || !message || rawLines.length < 2) {
    throw new Error('Gemini returned an incomplete dedication blessing.');
  }

  const rawFolds = Number.isFinite(Number(obj.symmetryFolds))
    ? Math.min(16, Math.max(4, Math.round(Number(obj.symmetryFolds))))
    : 12;
  const symmetryFolds = rawFolds % 2 === 0 ? rawFolds : rawFolds + 1;

  const cyanAmberBalance = Number.isFinite(Number(obj.cyanAmberBalance))
    ? Math.min(85, Math.max(45, Math.round(Number(obj.cyanAmberBalance))))
    : 68;

  const bpm = Number.isFinite(Number(obj.bpm))
    ? Math.min(80, Math.max(54, Math.round(Number(obj.bpm))))
    : 62;

  return {
    dedication: {
      recipient: currentDedication.recipient || 'For Mom',
      headline: headline.slice(0, 64),
      message: message.slice(0, 480),
      blessingLines: rawLines,
      signature: currentDedication.signature || 'With all my love',
    },
    cyanAmberBalance,
    symmetryFolds,
    bpm,
  };
}

/**
 * 10-second gentle nervous-system breathing cycle:
 * - 0..4000ms (4s): Inhale gently (scale 1.00 -> 1.16)
 * - 4000..5500ms (1.5s): Rest softly (scale 1.16)
 * - 5500..10000ms (4.5s): Release slowly (scale 1.16 -> 1.00)
 */
export function computeBreathPhase(elapsedMs: number): BreathPhaseState {
  const cycleMs = 10000;
  const pos = ((elapsedMs % cycleMs) + cycleMs) % cycleMs;

  if (pos < 4000) {
    const progress = pos / 4000;
    return {
      phase: 'inhale',
      cueText: 'Breathe in gently',
      scaleFactor: Number((1 + 0.16 * progress).toFixed(3)),
      secondsLeftInPhase: Math.max(1, Math.ceil((4000 - pos) / 1000)),
    };
  }

  if (pos < 5500) {
    return {
      phase: 'hold',
      cueText: 'Rest softly',
      scaleFactor: 1.16,
      secondsLeftInPhase: Math.max(1, Math.ceil((5500 - pos) / 1000)),
    };
  }

  const exhaleProgress = (pos - 5500) / 4500;
  return {
    phase: 'exhale',
    cueText: 'Release slowly',
    scaleFactor: Number((1.16 - 0.16 * exhaleProgress).toFixed(3)),
    secondsLeftInPhase: Math.max(1, Math.ceil((10000 - pos) / 1000)),
  };
}

export function computeSleepTimerGainMultiplier(remainingSec: number | null): number {
  if (remainingSec === null || remainingSec > 20) return 1;
  if (remainingSec <= 0) return 0;
  return Number(Math.max(0.05, remainingSec / 20).toFixed(3));
}

export function formatCountdownMmSs(remainingSec: number): string {
  const clamped = Math.max(0, Math.floor(remainingSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
