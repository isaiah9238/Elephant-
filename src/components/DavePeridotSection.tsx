import React, { useState } from 'react';
import {
  Check,
  Download,
  Pause,
  PenLine,
  Play,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  DavePeridotTribute,
  OpticalState,
  ViewMode,
} from '../types/mandala';
import {
  DAVE_PERIDOT_PROMPTS,
  DEFAULT_DAVE_PERIDOT_TRIBUTE,
  PERIDOT_GEM_FACTS,
  sanitizeDavePeridotPayload,
  validateDavePeridotTribute,
} from '../utils/davePeridot';
import {
  CHIME_SCALE,
  generateElephantMandalaSvgString,
  normalizeEvenFolds,
} from '../utils/kaleidoscopeMath';

interface DavePeridotSectionProps {
  optical: OpticalState;
  tribute: DavePeridotTribute;
  onSaveTribute: (next: DavePeridotTribute) => void;
  onApplyDavePeridotOptics: (options?: {
    viewMode?: ViewMode;
    symmetryFolds?: number;
    cyanAmberBalance?: number;
    startSpin?: boolean;
  }) => void;
  isDaveMelodyPlaying: boolean;
  activeDaveMelodyStep: number | null;
  onToggleDaveMelody: () => void;
  onPluckChime: (noteId: string) => void;
}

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

export const DavePeridotSection: React.FC<DavePeridotSectionProps> = ({
  optical,
  tribute,
  onSaveTribute,
  onApplyDavePeridotOptics,
  isDaveMelodyPlaying,
  activeDaveMelodyStep,
  onToggleDaveMelody,
  onPluckChime,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftRecipient, setDraftRecipient] = useState(tribute.recipient);
  const [draftHeadline, setDraftHeadline] = useState(tribute.headline);
  const [draftMessage, setDraftMessage] = useState(tribute.message);
  const [draftSignature, setDraftSignature] = useState(tribute.signature);
  const [editError, setEditError] = useState<string | null>(null);

  const [geminiPrompt, setGeminiPrompt] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const [composeError, setComposeError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isPeridotActiveOnStage =
    optical.sourceId === 'peridot-sun' || optical.elephantMotif === 'peridot-sun';

  const handleOpenEditor = () => {
    setDraftRecipient(tribute.recipient);
    setDraftHeadline(tribute.headline);
    setDraftMessage(tribute.message);
    setDraftSignature(tribute.signature);
    setEditError(null);
    setIsEditing(true);
  };

  const handleSaveManualTribute = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateDavePeridotTribute({
      recipient: draftRecipient,
      headline: draftHeadline,
      message: draftMessage,
      signature: draftSignature,
    });

    if (!result.valid || !result.cleaned) {
      setEditError(result.error ?? 'Please complete all dedication fields for Dave.');
      return;
    }

    onSaveTribute({
      ...tribute,
      ...result.cleaned,
    });
    setEditError(null);
    setIsEditing(false);
    setStatusMessage('Saved your Peridot "Gem of the Sun" dedication for Dave.');
  };

  const handleRestoreDefault = () => {
    onSaveTribute(DEFAULT_DAVE_PERIDOT_TRIBUTE);
    setIsEditing(false);
    setEditError(null);
    setStatusMessage('Restored the default Peridot "Gem of the Sun" tribute for Dave.');
  };

  const handleComposeWithGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = geminiPrompt.trim();
    if (trimmed.length < 3) {
      setComposeError('Share a short detail, appreciation, or wish for Dave first.');
      return;
    }

    setComposeError(null);
    setStatusMessage(null);
    setIsComposing(true);

    try {
      const response = await fetch('/api/gemini/dave-peridot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          recipient: tribute.recipient,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setComposeError(
          typeof payload?.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : `Could not compose Peridot tribute (HTTP ${response.status}).`
        );
        return;
      }

      const sanitized = sanitizeDavePeridotPayload(payload?.peridotTribute, tribute);
      onSaveTribute(sanitized.tribute);
      onApplyDavePeridotOptics({
        viewMode: 'artwork',
        symmetryFolds: sanitized.symmetryFolds,
        cyanAmberBalance: sanitized.cyanAmberBalance,
        startSpin: false,
      });
      setGeminiPrompt('');
      setIsEditing(false);
      setStatusMessage(
        `Gemini crafted "${sanitized.tribute.headline}" and tuned the studio to Peridot solar harmony.`
      );
    } catch (err) {
      setComposeError(
        err instanceof Error
          ? err.message
          : 'Could not reach Gemini right now. Please try again.'
      );
    } finally {
      setIsComposing(false);
    }
  };

  const handleDownloadDaveCard = () => {
    const folds = normalizeEvenFolds(optical.symmetryFolds);
    const svgMarkup = generateElephantMandalaSvgString({
      symmetryFolds: folds,
      rotationDeg: optical.rotationDeg,
      cyanAmberBalance: isPeridotActiveOnStage ? optical.cyanAmberBalance : 46,
      lotusRings: optical.lotusRings,
      elephantMotif: 'peridot-sun',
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
        // Deep Zabargad forest-obsidian & warm solar-gold stationery backdrop
        const bg = ctx.createLinearGradient(0, 0, 1400, 900);
        bg.addColorStop(0, '#07120A');
        bg.addColorStop(0.55, '#0C1E12');
        bg.addColorStop(1, '#191C0E');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1400, 900);

        // Outer hairline peridot & solar gold double border
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(36, 36, 1328, 828);

        ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.lineWidth = 1;
        ctx.strokeRect(48, 48, 1304, 804);

        // Left: Framed Peridot Gem of the Sun Mandala
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(88, 160, 560, 560, 20);
        ctx.clip();
        ctx.drawImage(img, 88, 160, 560, 560);
        ctx.restore();

        ctx.strokeStyle = 'rgba(163, 230, 53, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(88, 160, 560, 560, 20);
        ctx.stroke();

        // Right: Dave's Peridot Tribute Typography
        const textX = 710;
        const maxTextW = 590;

        ctx.fillStyle = '#BEF264';
        ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(tribute.recipient, textX, 195);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '600 36px "Fraunces", Georgia, serif';
        let cursorY = wrapCanvasParagraph(
          ctx,
          tribute.headline,
          textX,
          248,
          maxTextW,
          46
        );

        cursorY += 16;
        ctx.fillStyle = '#D1FAE5';
        ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
        cursorY = wrapCanvasParagraph(
          ctx,
          tribute.message,
          textX,
          cursorY,
          maxTextW,
          33
        );

        // Subtle solar-peridot divider
        cursorY += 20;
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(textX, cursorY);
        ctx.lineTo(textX + 240, cursorY);
        ctx.stroke();

        // 4-Line Solar Olivine Stanza
        cursorY += 42;
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'italic 21px "Fraunces", Georgia, serif';
        tribute.solarVerseLines.forEach((line) => {
          ctx.fillText(line, textX, cursorY);
          cursorY += 32;
        });

        // Signature
        cursorY += 24;
        ctx.fillStyle = '#F1F5F9';
        ctx.font = '600 20px "Fraunces", Georgia, serif';
        ctx.fillText(`— ${tribute.signature}`, textX, Math.min(735, cursorY));

        // Quiet gemological footer caption
        ctx.fillStyle = '#86EFAC';
        ctx.font = '400 14px "IBM Plex Mono", monospace';
        ctx.fillText(
          `Peridot "Gem of the Sun" · Olivine (Mg,Fe)2SiO4 · Dihedral D${folds}`,
          88,
          762
        );

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = 'for-dave-peridot-sun-mandala.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setStatusMessage('Downloaded keepsake card "for-dave-peridot-sun-mandala.png".');
      }

      URL.revokeObjectURL(url);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      setStatusMessage('Could not render Dave’s Peridot card right now.');
    };

    img.src = url;
  };

  return (
    <section
      id="for-dave"
      aria-labelledby="dave-peridot-heading"
      className="py-16 border-t border-slate-800/80"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-lime-300 mb-2">
            Dedicated to Dave · Peridot &ldquo;Gem of the Sun&rdquo; Edition
          </p>
          <h2
            id="dave-peridot-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-slate-100 text-balance"
          >
            Peridot Solar Prism for Dave
          </h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Revered since ancient Zabargad as the &ldquo;Gem of the Sun,&rdquo; peridot is one of nature’s rare gemstones formed in deep mantle fire and stardust—holding bright golden-green daylight inside its crystal facets even after nightfall.
          </p>
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              onApplyDavePeridotOptics({
                viewMode: 'artwork',
                symmetryFolds: 8,
                cyanAmberBalance: 46,
                startSpin: true,
              });
              setStatusMessage(
                'Loaded Dave’s 8-Fold Peridot "Gem of the Sun" Mandala onto the studio stage.'
              );
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-lime-400 text-slate-950 hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300"
          >
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isPeridotActiveOnStage
                ? 'Active: Dave’s Peridot Sun'
                : 'Load Dave’s Peridot Sun Prism'}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left / Primary Column (7 cols): Dave's Personalizable Peridot Dedication & Card */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-lime-400/25 p-6 sm:p-8">
          {!isEditing ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
                <span className="text-xs font-medium text-lime-300">
                  {tribute.recipient}
                </span>
                <span className="text-xs text-slate-400">
                  {PERIDOT_GEM_FACTS}
                </span>
              </div>

              <div className="py-6">
                <h3 className="font-display text-2xl font-semibold text-slate-50 text-balance mb-3">
                  {tribute.headline}
                </h3>
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed mb-6">
                  {tribute.message}
                </p>

                <div className="pt-5 border-t border-slate-800/70">
                  <div className="font-display italic text-base text-lime-100/95 space-y-1 leading-relaxed">
                    {tribute.solarVerseLines.map((line, idx) => (
                      <p key={`${idx}-${line}`}>{line}</p>
                    ))}
                  </div>
                  <p className="mt-5 font-display text-sm font-semibold text-slate-200">
                    — {tribute.signature}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveManualTribute} noValidate className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                <h3 className="font-display text-lg font-semibold text-slate-100">
                  Personalize Dave’s Peridot Note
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
                    htmlFor="dave-recipient"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Addressed to
                  </label>
                  <input
                    id="dave-recipient"
                    type="text"
                    value={draftRecipient}
                    onChange={(e) => setDraftRecipient(e.target.value)}
                    placeholder="For My Friend Dave"
                    className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-lime-300"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dave-signature"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Signed from
                  </label>
                  <input
                    id="dave-signature"
                    type="text"
                    value={draftSignature}
                    onChange={(e) => setDraftSignature(e.target.value)}
                    placeholder="Your friend"
                    className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-lime-300"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="dave-headline"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Edition title
                </label>
                <input
                  id="dave-headline"
                  type="text"
                  value={draftHeadline}
                  onChange={(e) => setDraftHeadline(e.target.value)}
                  placeholder="Peridot — The Ancient Gem of the Sun"
                  className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-lime-300"
                />
              </div>

              <div>
                <label
                  htmlFor="dave-message"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Note for Dave
                </label>
                <textarea
                  id="dave-message"
                  rows={4}
                  value={draftMessage}
                  onChange={(e) => {
                    setDraftMessage(e.target.value);
                    if (editError) setEditError(null);
                  }}
                  className="w-full rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-lime-300 resize-none"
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
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-lime-400 text-slate-950 hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Note for Dave</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestoreDefault}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-[#070B14] text-slate-300 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  Restore Default Tribute
                </button>
              </div>
            </form>
          )}

          {/* Action Row + Gemini Solar Tribute Composer */}
          <div className="pt-5 border-t border-slate-800/80 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {!isEditing && (
                <button
                  type="button"
                  onClick={handleOpenEditor}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-lime-300"
                >
                  <PenLine className="w-3.5 h-3.5 text-lime-300" aria-hidden="true" />
                  <span>Personalize Dave’s Note</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadDaveCard}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-lime-500/20 text-lime-200 border border-lime-400/40 hover:bg-lime-500/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-lime-400"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Dave’s Peridot Card (.png)</span>
              </button>
            </div>

            <form
              onSubmit={handleComposeWithGemini}
              noValidate
              className="pt-4 border-t border-slate-800/70 space-y-2.5"
            >
              <label
                htmlFor="dave-peridot-prompt"
                className="block text-xs font-medium text-slate-300"
              >
                Craft a custom Peridot &ldquo;Gem of the Sun&rdquo; note &amp; solar chime riff for Dave with Gemini
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="dave-peridot-prompt"
                  type="text"
                  value={geminiPrompt}
                  disabled={isComposing}
                  onChange={(e) => {
                    setGeminiPrompt(e.target.value);
                    if (composeError) setComposeError(null);
                  }}
                  placeholder="e.g. Thank Dave for always bringing clear perspective and good humor"
                  className="flex-1 rounded-lg bg-[#070B14] border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-lime-300 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isComposing}
                  aria-busy={isComposing}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-lime-500/20 text-lime-200 border border-lime-400/40 hover:bg-lime-500/30 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-lime-300"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isComposing ? 'Composing…' : 'Compose for Dave'}</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DAVE_PERIDOT_PROMPTS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isComposing}
                    onClick={() => {
                      setGeminiPrompt(suggestion);
                      if (composeError) setComposeError(null);
                    }}
                    className="text-left px-2.5 py-1 rounded-md bg-[#070B14] border border-slate-800 hover:border-slate-600 text-[11px] text-slate-400 hover:text-slate-200 transition-colors truncate max-w-full"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              {composeError && (
                <p role="alert" className="text-xs text-rose-300">
                  {composeError}
                </p>
              )}

              {statusMessage && (
                <p role="status" className="text-xs text-lime-200">
                  {statusMessage}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Right Column (5 cols): Gem of the Sun Crystal Lore, Solar Chime Riff & Quick Optical Views */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-slate-800/90 p-6 sm:p-7 gap-6">
          {/* 1. Octagonal Peridot Sunburst Emblem & Gemological Lore */}
          <div>
            <div className="flex items-center gap-4 mb-3">
              <svg
                viewBox="0 0 72 72"
                aria-hidden="true"
                className="w-14 h-14 shrink-0"
              >
                <defs>
                  <linearGradient id="peridotGemGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ecfccb" />
                    <stop offset="45%" stopColor="#84cc16" />
                    <stop offset="100%" stopColor="#365314" />
                  </linearGradient>
                </defs>
                {/* 8 Solar Sunburst Rays */}
                <g stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" opacity="0.85">
                  <line x1="36" y1="3" x2="36" y2="11" />
                  <line x1="36" y1="61" x2="36" y2="69" />
                  <line x1="3" y1="36" x2="11" y2="36" />
                  <line x1="61" y1="36" x2="69" y2="36" />
                  <line x1="13" y1="13" x2="19" y2="19" />
                  <line x1="53" y1="53" x2="59" y2="59" />
                  <line x1="59" y1="13" x2="53" y2="19" />
                  <line x1="19" y1="53" x2="13" y2="59" />
                </g>
                {/* Emerald-Cut Octagonal Peridot Table & Crown Facets */}
                <polygon
                  points="25,14 47,14 58,25 58,47 47,58 25,58 14,47 14,25"
                  fill="url(#peridotGemGrad)"
                  stroke="#fde047"
                  strokeWidth="1.8"
                />
                <polygon
                  points="29,22 43,22 50,29 50,43 43,50 29,50 22,43 22,29"
                  fill="rgba(217, 249, 157, 0.32)"
                  stroke="#f7fee7"
                  strokeWidth="1.2"
                />
                <line x1="25" y1="14" x2="29" y2="22" stroke="#f7fee7" strokeWidth="1" />
                <line x1="47" y1="14" x2="43" y2="22" stroke="#f7fee7" strokeWidth="1" />
                <line x1="58" y1="25" x2="50" y2="29" stroke="#f7fee7" strokeWidth="1" />
                <line x1="58" y1="47" x2="50" y2="43" stroke="#f7fee7" strokeWidth="1" />
                <line x1="47" y1="58" x2="43" y2="50" stroke="#f7fee7" strokeWidth="1" />
                <line x1="25" y1="58" x2="29" y2="50" stroke="#f7fee7" strokeWidth="1" />
                <line x1="14" y1="47" x2="22" y2="43" stroke="#f7fee7" strokeWidth="1" />
                <line x1="14" y1="25" x2="22" y2="29" stroke="#f7fee7" strokeWidth="1" />
                <circle cx="36" cy="36" r="3.2" fill="#fef9c3" />
              </svg>

              <div>
                <p className="text-xs font-medium text-lime-300">
                  Zabargad Olivine · Solar Birefringence
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-100 mt-0.5">
                  Why Peridot Is the &ldquo;Gem of the Sun&rdquo;
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Unlike gems that darken indoors, peridot possesses strong double refraction—splitting every beam of light into twin golden-green rays so its facets stay bright even by evening lamplight. Ancient lapidaries believed it carried captured sunlight for travelers and steadfast friends.
            </p>
          </div>

          {/* 2. Dave's Uplifting 8-Note Solar Chime Riff */}
          <div className="pt-5 border-t border-slate-800/80">
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                Solar Chime Riff
              </h3>
              <span className="text-xs font-mono tabular-nums text-lime-300 whitespace-nowrap shrink-0">
                {isDaveMelodyPlaying
                  ? `Playing · ${tribute.bpm} BPM`
                  : `${tribute.melodyNoteIds.length} Notes · ${tribute.bpm} BPM`}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-3.5">
              An ascending daylight Raga Hamsadhwani crystal phrase tuned to bright solar energy.
            </p>

            <div className="grid grid-cols-4 gap-2 mb-3.5">
              {tribute.melodyNoteIds.map((noteId, idx) => {
                const noteMeta =
                  CHIME_SCALE.find((n) => n.id === noteId) ?? CHIME_SCALE[0];
                const isStepActive =
                  isDaveMelodyPlaying && activeDaveMelodyStep === idx;

                return (
                  <button
                    key={`${idx}-${noteId}`}
                    type="button"
                    onClick={() => onPluckChime(noteMeta.id)}
                    aria-label={`Dave solar note ${idx + 1}: play ${noteMeta.label} ${noteMeta.swara}`}
                    className={`flex flex-col items-center justify-center rounded-lg py-2 px-2 border font-mono text-xs tabular-nums transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-lime-300 ${
                      isStepActive
                        ? idx % 2 === 0
                          ? 'bg-lime-400 text-slate-950 border-lime-200 font-semibold'
                          : 'bg-amber-400 text-slate-950 border-amber-200 font-semibold'
                        : 'bg-[#070B14] border-slate-800 hover:border-slate-600 text-slate-200'
                    }`}
                  >
                    <span className="text-[11px] opacity-80">{noteMeta.label}</span>
                    <span className="font-semibold">{noteMeta.swara}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleDaveMelody}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-lime-300 ${
                isDaveMelodyPlaying
                  ? 'bg-lime-400 text-slate-950 hover:bg-lime-300'
                  : 'bg-lime-500/20 text-lime-200 border border-lime-400/40 hover:bg-lime-500/30'
              }`}
            >
              {isDaveMelodyPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause Solar Chime Riff</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play Dave’s Solar Chime Riff</span>
                </>
              )}
            </button>
          </div>

          {/* 3. Direct Peridot Studio Lens Presets */}
          <div className="pt-5 border-t border-slate-800/80">
            <h3 className="font-display text-base font-semibold text-slate-100 mb-1">
              Explore Peridot Optics on Stage
            </h3>
            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
              Switch the main kaleidoscope stage between Dave’s faceted Peridot mandala, 12-mirror birefringence tube, and octagonal vector crest.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onApplyDavePeridotOptics({
                    viewMode: 'artwork',
                    symmetryFolds: 8,
                    cyanAmberBalance: 46,
                  });
                  setStatusMessage('Switched stage to 8-Fold Zabargad Peridot Mandala.');
                }}
                className="py-2 px-2.5 rounded-lg text-xs font-semibold bg-[#070B14] text-slate-200 border border-slate-800 hover:border-lime-400/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-lime-300"
              >
                8-Fold Sun Gem
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyDavePeridotOptics({
                    viewMode: 'kaleidoscope',
                    symmetryFolds: 12,
                    cyanAmberBalance: 44,
                  });
                  setStatusMessage('Switched stage to 12-Fold Peridot Mirror Tube.');
                }}
                className="py-2 px-2.5 rounded-lg text-xs font-semibold bg-[#070B14] text-slate-200 border border-slate-800 hover:border-lime-400/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-lime-300"
              >
                12-Fold Tube
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyDavePeridotOptics({
                    viewMode: 'vector',
                    symmetryFolds: 8,
                    cyanAmberBalance: 46,
                  });
                  setStatusMessage('Switched stage to Peridot Sunburst Sacred Vector.');
                }}
                className="py-2 px-2.5 rounded-lg text-xs font-semibold bg-[#070B14] text-slate-200 border border-slate-800 hover:border-lime-400/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-lime-300"
              >
                Sunburst Vector
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
