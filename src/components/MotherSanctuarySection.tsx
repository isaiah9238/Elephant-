import React, { useState } from 'react';
import {
  Check,
  Download,
  Heart,
  Moon,
  PenLine,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  BreathPhaseState,
  MotherDedication,
  OpticalState,
  SleepTimerMinutes,
} from '../types/mandala';
import { generateElephantMandalaSvgString, normalizeEvenFolds } from '../utils/kaleidoscopeMath';
import {
  DEFAULT_MOTHER_DEDICATION,
  MOTHER_BLESSING_PROMPTS,
  formatCountdownMmSs,
  sanitizeMotherBlessingPayload,
  validateMotherDedication,
} from '../utils/motherSanctuary';

interface MotherSanctuarySectionProps {
  optical: OpticalState;
  dedication: MotherDedication;
  onSaveDedication: (next: MotherDedication) => void;
  onApplyMotherSanctuaryPreset: (options?: {
    cyanAmberBalance?: number;
    symmetryFolds?: number;
    bpm?: number;
    startLullaby?: boolean;
  }) => void;
  isWarmEveningLight: boolean;
  onToggleWarmEveningLight: () => void;
  isBreathGuideActive: boolean;
  onToggleBreathGuide: () => void;
  breathPhase: BreathPhaseState;
  sleepTimerMinutes: SleepTimerMinutes;
  sleepRemainingSec: number | null;
  onSelectSleepTimer: (minutes: SleepTimerMinutes) => void;
}

const SLEEP_OPTIONS: { minutes: SleepTimerMinutes; label: string }[] = [
  { minutes: 0, label: 'Timer Off' },
  { minutes: 10, label: '10 Min' },
  { minutes: 20, label: '20 Min' },
  { minutes: 30, label: '30 Min' },
];

function wrapCanvasParagraph(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let y = startY;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

export const MotherSanctuarySection: React.FC<MotherSanctuarySectionProps> = ({
  optical,
  dedication,
  onSaveDedication,
  onApplyMotherSanctuaryPreset,
  isWarmEveningLight,
  onToggleWarmEveningLight,
  isBreathGuideActive,
  onToggleBreathGuide,
  breathPhase,
  sleepTimerMinutes,
  sleepRemainingSec,
  onSelectSleepTimer,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftRecipient, setDraftRecipient] = useState(dedication.recipient);
  const [draftHeadline, setDraftHeadline] = useState(dedication.headline);
  const [draftMessage, setDraftMessage] = useState(dedication.message);
  const [draftSignature, setDraftSignature] = useState(dedication.signature);
  const [editError, setEditError] = useState<string | null>(null);

  const [blessingPrompt, setBlessingPrompt] = useState('');
  const [isComposingBlessing, setIsComposingBlessing] = useState(false);
  const [blessingError, setBlessingError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleOpenEditor = () => {
    setDraftRecipient(dedication.recipient);
    setDraftHeadline(dedication.headline);
    setDraftMessage(dedication.message);
    setDraftSignature(dedication.signature);
    setEditError(null);
    setIsEditing(true);
  };

  const handleSaveManualNote = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateMotherDedication({
      recipient: draftRecipient,
      headline: draftHeadline,
      message: draftMessage,
      signature: draftSignature,
    });

    if (!result.valid || !result.cleaned) {
      setEditError(result.error ?? 'Please complete the dedication fields.');
      return;
    }

    onSaveDedication({
      ...dedication,
      ...result.cleaned,
    });
    setEditError(null);
    setIsEditing(false);
    setStatusMessage('Sealed your personal dedication note.');
  };

  const handleComposeWithGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = blessingPrompt.trim();
    if (trimmed.length < 3) {
      setBlessingError('Share a short memory, appreciation, or wish for her first.');
      return;
    }

    setBlessingError(null);
    setStatusMessage(null);
    setIsComposingBlessing(true);

    try {
      const response = await fetch('/api/gemini/mother-blessing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          recipient: dedication.recipient,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setBlessingError(
          typeof payload?.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : `Could not compose blessing (HTTP ${response.status}).`
        );
        return;
      }

      const sanitized = sanitizeMotherBlessingPayload(payload?.blessing, dedication);
      onSaveDedication(sanitized.dedication);
      onApplyMotherSanctuaryPreset({
        cyanAmberBalance: sanitized.cyanAmberBalance,
        symmetryFolds: sanitized.symmetryFolds,
        bpm: sanitized.bpm,
        startLullaby: false,
      });
      setBlessingPrompt('');
      setIsEditing(false);
      setStatusMessage(
        `Gemini composed "${sanitized.dedication.headline}" and tuned the prism to warm amber harmony.`
      );
    } catch (err) {
      setBlessingError(
        err instanceof Error
          ? err.message
          : 'Could not reach Gemini right now. Please try again.'
      );
    } finally {
      setIsComposingBlessing(false);
    }
  };

  const handleDownloadKeepsakeCard = () => {
    const folds = normalizeEvenFolds(optical.symmetryFolds);
    const svgMarkup = generateElephantMandalaSvgString({
      symmetryFolds: folds,
      rotationDeg: optical.rotationDeg,
      cyanAmberBalance: optical.cyanAmberBalance,
      lotusRings: optical.lotusRings,
      elephantMotif: optical.elephantMotif,
    });

    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1400;
      canvas.height = 900;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        // Warm obsidian & candlelight stationery backdrop
        const bg = ctx.createLinearGradient(0, 0, 1400, 900);
        bg.addColorStop(0, '#090F1D');
        bg.addColorStop(0.6, '#0E1628');
        bg.addColorStop(1, '#1A1520');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1400, 900);

        // Outer hairline gold stationery border
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
        ctx.lineWidth = 2;
        ctx.strokeRect(36, 36, 1328, 828);

        ctx.strokeStyle = 'rgba(125, 211, 252, 0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(48, 48, 1304, 804);

        // Left: Framed Mandala Artwork
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(88, 160, 560, 560, 20);
        ctx.clip();
        ctx.drawImage(img, 88, 160, 560, 560);
        ctx.restore();

        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(88, 160, 560, 560, 20);
        ctx.stroke();

        // Right: Keepsake Letter Typography
        const textX = 710;
        const maxTextW = 590;

        ctx.fillStyle = '#FCD34D';
        ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(dedication.recipient, textX, 195);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '600 36px "Fraunces", Georgia, serif';
        let cursorY = wrapCanvasParagraph(
          ctx,
          dedication.headline,
          textX,
          248,
          maxTextW,
          46
        );

        cursorY += 16;
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
        cursorY = wrapCanvasParagraph(
          ctx,
          dedication.message,
          textX,
          cursorY,
          maxTextW,
          33
        );

        // Subtle gold divider
        cursorY += 20;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(textX, cursorY);
        ctx.lineTo(textX + 240, cursorY);
        ctx.stroke();

        // 4-Line Blessing Stanza
        cursorY += 42;
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'italic 21px "Fraunces", Georgia, serif';
        dedication.blessingLines.forEach((line) => {
          ctx.fillText(line, textX, cursorY);
          cursorY += 32;
        });

        // Signature
        cursorY += 24;
        ctx.fillStyle = '#F1F5F9';
        ctx.font = '600 20px "Fraunces", Georgia, serif';
        ctx.fillText(`— ${dedication.signature}`, textX, Math.min(735, cursorY));

        // Quiet footer caption
        ctx.fillStyle = '#64748B';
        ctx.font = '400 14px "IBM Plex Mono", monospace';
        ctx.fillText(
          `Mandala Prism Keepsake · Dihedral D${folds} Sanctuary`,
          88,
          762
        );

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = 'for-mother-mandala-keepsake.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setStatusMessage('Downloaded keepsake card "for-mother-mandala-keepsake.png".');
      }

      URL.revokeObjectURL(url);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      setStatusMessage('Could not render keepsake image right now.');
    };

    img.src = url;
  };

  const handleResetDefaultNote = () => {
    onSaveDedication(DEFAULT_MOTHER_DEDICATION);
    setIsEditing(false);
    setStatusMessage('Restored the original Mother’s Sanctuary dedication.');
  };

  return (
    <section
      id="for-mother"
      aria-labelledby="mother-sanctuary-heading"
      className="py-16 border-t border-slate-800/80"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-amber-300 mb-2">
            Dedicated to Mother · Evening Rest Sanctuary &amp; Keepsake Letter
          </p>
          <h2
            id="mother-sanctuary-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-slate-100 text-balance"
          >
            A Quiet Sanctuary for Her Rest
          </h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Crafted for the quiet hour when a mother finally sits down for herself—pairing a personal keepsake dedication card with warm low-glare evening light, a gentle ten-second breathing cadence, and a self-fading lullaby sleep timer.
          </p>
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              onApplyMotherSanctuaryPreset({
                cyanAmberBalance: 68,
                symmetryFolds: 12,
                bpm: 60,
                startLullaby: true,
              });
              setStatusMessage(
                'Activated Warm Lotus Evening Sanctuary (12-petal golden balance & 60 BPM cradle chimes).'
              );
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <Heart className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Begin Mother’s Evening Calm</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left / Primary Column (7 cols): Personal Keepsake Dedication Letter */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-amber-400/25 p-6 sm:p-8">
          {!isEditing ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
                <span className="text-xs font-medium text-amber-300">
                  {dedication.recipient}
                </span>
                <span className="text-xs text-slate-400">
                  Keepsake Dedication · Saved Locally
                </span>
              </div>

              <div className="py-6">
                <h3 className="font-display text-2xl font-semibold text-slate-50 text-balance mb-3">
                  {dedication.headline}
                </h3>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed mb-6">
                  {dedication.message}
                </p>

                <div className="pt-5 border-t border-slate-800/70">
                  <div className="font-display italic text-base text-amber-100/95 space-y-1 leading-relaxed">
                    {dedication.blessingLines.map((line, idx) => (
                      <p key={`${idx}-${line}`}>{line}</p>
                    ))}
                  </div>
                  <p className="mt-5 font-display text-sm font-semibold text-slate-200">
                    — {dedication.signature}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveManualNote} noValidate className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                <h3 className="font-display text-lg font-semibold text-slate-100">
                  Personalize Her Keepsake Note
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="dedication-recipient"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Addressed to
                  </label>
                  <input
                    id="dedication-recipient"
                    type="text"
                    value={draftRecipient}
                    onChange={(e) => setDraftRecipient(e.target.value)}
                    placeholder="For Mom"
                    className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-amber-300"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dedication-signature"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Signed from
                  </label>
                  <input
                    id="dedication-signature"
                    type="text"
                    value={draftSignature}
                    onChange={(e) => setDraftSignature(e.target.value)}
                    placeholder="With all my love"
                    className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-amber-300"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="dedication-headline"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Dedication title
                </label>
                <input
                  id="dedication-headline"
                  type="text"
                  value={draftHeadline}
                  onChange={(e) => setDraftHeadline(e.target.value)}
                  placeholder="A Quiet Place Made Just for You"
                  className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-amber-300"
                />
              </div>

              <div>
                <label
                  htmlFor="dedication-message"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Heartfelt note
                </label>
                <textarea
                  id="dedication-message"
                  rows={4}
                  value={draftMessage}
                  onChange={(e) => {
                    setDraftMessage(e.target.value);
                    if (editError) setEditError(null);
                  }}
                  className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-amber-300 resize-none"
                />
              </div>

              {editError && (
                <p role="alert" className="text-xs text-amber-300">
                  {editError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save &amp; Seal Note</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetDefaultNote}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-[#070B14] text-slate-300 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Restore Default Tribute
                </button>
              </div>
            </form>
          )}

          {/* Action Row + Help Finding the Words via Gemini */}
          <div className="pt-5 border-t border-slate-800/80 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {!isEditing && (
                <button
                  type="button"
                  onClick={handleOpenEditor}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <PenLine className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                  <span>Personalize Dedication</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadKeepsakeCard}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Keepsake Card (.png)</span>
              </button>
            </div>

            {/* Gemini Helper for Putting Love Into Words */}
            <form
              onSubmit={handleComposeWithGemini}
              noValidate
              className="pt-4 border-t border-slate-800/70 space-y-2.5"
            >
              <label
                htmlFor="mother-blessing-prompt"
                className="block text-xs font-medium text-slate-300"
              >
                Need help finding the right words for her? Share a small detail with Gemini
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="mother-blessing-prompt"
                  type="text"
                  value={blessingPrompt}
                  disabled={isComposingBlessing}
                  onChange={(e) => {
                    setBlessingPrompt(e.target.value);
                    if (blessingError) setBlessingError(null);
                  }}
                  placeholder="e.g. Her love of quiet mornings, tea, and always comforting us"
                  className="flex-1 rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isComposingBlessing}
                  aria-busy={isComposingBlessing}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {isComposingBlessing ? 'Composing…' : 'Compose Blessing'}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MOTHER_BLESSING_PROMPTS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isComposingBlessing}
                    onClick={() => {
                      setBlessingPrompt(suggestion);
                      if (blessingError) setBlessingError(null);
                    }}
                    className="text-left px-2.5 py-1 rounded-md bg-[#070B14] border border-slate-800 hover:border-slate-600 text-[11px] text-slate-400 hover:text-slate-200 transition-colors truncate max-w-full"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              {blessingError && (
                <p role="alert" className="text-xs text-rose-300">
                  {blessingError}
                </p>
              )}

              {statusMessage && (
                <p role="status" className="text-xs text-amber-200">
                  {statusMessage}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Right Column (5 cols): Practical Maternal Care — Breathing Halo, Sleep Timer & Warm Light */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-slate-800/90 p-6 sm:p-7 gap-6">
          {/* 1. Guided Evening Breathing Halo */}
          <div>
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                Calm Ten-Second Breath Guide
              </h3>
              <span className="text-xs font-mono tabular-nums text-amber-300 whitespace-nowrap shrink-0">
                {isBreathGuideActive
                  ? `${breathPhase.cueText} · ${breathPhase.secondsLeftInPhase}s`
                  : '4s In · 6s Out'}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              A slow lotus-halo cadence to release shoulder tension without watching a clock.
            </p>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-3.5">
                <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 64 64"
                    aria-hidden="true"
                    style={{
                      transform: isBreathGuideActive
                        ? `scale(${breathPhase.scaleFactor})`
                        : 'scale(1)',
                    }}
                    className="w-11 h-11 transition-transform duration-200 motion-reduce:transform-none"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="24"
                      fill="rgba(251, 191, 36, 0.14)"
                      stroke="#FBBF24"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="13"
                      fill="rgba(56, 189, 248, 0.18)"
                      stroke="#7DD3FC"
                      strokeWidth="1.2"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-100">
                    {isBreathGuideActive ? breathPhase.cueText : 'Gentle Lotus Pacing'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {isBreathGuideActive
                      ? 'Synced quietly with the mandala stage'
                      : 'Paused until she is ready'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleBreathGuide}
                aria-pressed={isBreathGuideActive}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                  isBreathGuideActive
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'bg-[#0C1322] text-slate-200 border border-slate-700 hover:border-slate-500'
                }`}
              >
                <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isBreathGuideActive ? 'Stop Guide' : 'Start Breath'}</span>
              </button>
            </div>
          </div>

          {/* 2. Self-Fading Lullaby Sleep Timer */}
          <div className="pt-5 border-t border-slate-800/80">
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                Auto-Fade Lullaby Sleep Timer
              </h3>
              <span className="text-xs font-mono tabular-nums text-sky-300 whitespace-nowrap shrink-0">
                {sleepRemainingSec !== null
                  ? `Fades in ${formatCountdownMmSs(sleepRemainingSec)}`
                  : 'Manual'}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-3.5">
              Plays the cradle celesta softly and fades the chimes down to silence in the final twenty seconds so nothing wakes her.
            </p>

            <div
              role="group"
              aria-label="Lullaby sleep timer duration"
              className="grid grid-cols-4 gap-2"
            >
              {SLEEP_OPTIONS.map((opt) => {
                const active = sleepTimerMinutes === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectSleepTimer(opt.minutes)}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      active
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                        : 'bg-[#070B14] text-slate-300 border border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Low-Glare Warm Evening Candlelight Veil */}
          <div className="pt-5 border-t border-slate-800/80 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                Warm Candlelight Screen Comfort
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                Softens bright blue highlights into warm amber light for tired eyes at night.
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleWarmEveningLight}
              aria-pressed={isWarmEveningLight}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 ${
                isWarmEveningLight
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  : 'bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isWarmEveningLight ? 'Warm Light On' : 'Warm Light'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
