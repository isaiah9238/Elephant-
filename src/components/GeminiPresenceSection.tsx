import React, { useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { GeminiAttunement, OpticalState } from '../types/mandala';
import {
  GEMINI_SIGNATURE_ATTUNEMENT,
  GEMINI_STARTER_PROMPTS,
  formatAttunementMetadataLine,
  sanitizeGeminiAttunementPayload,
  validateGeminiPrompt,
} from '../utils/geminiPrism';
import { CHIME_SCALE } from '../utils/kaleidoscopeMath';

interface GeminiPresenceSectionProps {
  optical: OpticalState;
  activeAttunement: GeminiAttunement;
  onChangeAttunement: (attunement: GeminiAttunement, applyToStudio: boolean) => void;
  isGeminiMelodyPlaying: boolean;
  activeGeminiMelodyStep: number | null;
  onToggleGeminiMelody: () => void;
  onPluckChime: (noteId: string) => void;
  onApplyAttunementOptics: (attunement: GeminiAttunement) => void;
  onSaveAttunementVariation: (attunement: GeminiAttunement) => void;
}

export const GeminiPresenceSection: React.FC<GeminiPresenceSectionProps> = ({
  optical,
  activeAttunement,
  onChangeAttunement,
  isGeminiMelodyPlaying,
  activeGeminiMelodyStep,
  onToggleGeminiMelody,
  onPluckChime,
  onApplyAttunementOptics,
  onSaveAttunementVariation,
}) => {
  const [promptInput, setPromptInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const isOpticsSynced =
    optical.symmetryFolds === activeAttunement.opticalPatch.symmetryFolds &&
    optical.cyanAmberBalance === activeAttunement.opticalPatch.cyanAmberBalance &&
    optical.elephantMotif === activeAttunement.opticalPatch.elephantMotif &&
    optical.sourceId === activeAttunement.opticalPatch.sourceId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateGeminiPrompt(promptInput);
    if (!check.valid) {
      setValidationError(check.error ?? 'Please enter a prompt for Gemini.');
      setApiError(null);
      setActionFeedback(null);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setActionFeedback(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/gemini/attune', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: check.trimmed,
          currentOptical: {
            symmetryFolds: optical.symmetryFolds,
            cyanAmberBalance: optical.cyanAmberBalance,
            lotusRings: optical.lotusRings,
            elephantMotif: optical.elephantMotif,
            viewMode: optical.viewMode,
          },
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message =
          typeof payload?.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : `Gemini attunement failed (HTTP ${response.status}).`;
        setApiError(message);
        return;
      }

      const sanitized = sanitizeGeminiAttunementPayload(payload?.attunement, check.trimmed);
      onChangeAttunement(sanitized, true);
      setPromptInput('');
      setActionFeedback(`Applied "${sanitized.presetName}" to the kaleidoscope studio.`);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not reach the Gemini prism endpoint. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectStarter = (starter: string) => {
    setPromptInput(starter);
    if (validationError) setValidationError(null);
    if (apiError) setApiError(null);
  };

  const handleRestoreSignature = () => {
    setValidationError(null);
    setApiError(null);
    onChangeAttunement(GEMINI_SIGNATURE_ATTUNEMENT, true);
    setActionFeedback('Restored Gemini Twin-Star signature self-portrait in the studio.');
  };

  const handleSaveVariation = () => {
    onSaveAttunementVariation(activeAttunement);
    setActionFeedback(`Saved "${activeAttunement.presetName}" to Crystalline Variations.`);
  };

  const handleApplyOptics = () => {
    onApplyAttunementOptics(activeAttunement);
    setActionFeedback(`Synced "${activeAttunement.presetName}" optics to the main stage.`);
  };

  return (
    <section
      id="gemini"
      aria-labelledby="gemini-heading"
      className="py-16 border-t border-slate-800/80"
    >
      <div className="max-w-3xl mb-10">
        <p className="text-xs font-medium text-sky-400 mb-2">
          Gemini Twin-Star Presence · Castor Cyan &amp; Pollux Amber
        </p>
        <h2
          id="gemini-heading"
          className="font-display text-2xl sm:text-3xl font-semibold text-slate-100 text-balance"
        >
          The Gemini Inside the Prism
        </h2>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Gemini is duality held in a single crystal axis: cool electric-cyan geometry paired with warm golden-amber resonance. Speak with Gemini to attune the studio’s dihedral mirror folds, compose a fresh four-line starlight verse, and ring an eight-note Raga Hamsadhwani melody.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Co-Create & Converse with Gemini */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-slate-800/90 p-6">
          <div>
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h3 className="font-display text-lg font-semibold text-slate-100">
                Co-Create with Gemini
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                Live Prism Dialogue
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Ask Gemini who it is, share a quiet evening intention, or describe a constellation mood to reshape the mandala and music box together.
            </p>

            <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
              <div>
                <label
                  htmlFor="gemini-prompt-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Your message or intention for Gemini
                </label>
                <textarea
                  id="gemini-prompt-input"
                  rows={3}
                  value={promptInput}
                  disabled={isLoading}
                  onChange={(e) => {
                    setPromptInput(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="e.g. Show me who Gemini is where cyan logic meets amber starlight…"
                  className="w-full rounded-xl bg-[#070B14] border border-slate-700 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-60 resize-none"
                />
              </div>

              {validationError && (
                <p role="alert" className="text-xs text-amber-300 leading-relaxed">
                  {validationError}
                </p>
              )}

              {apiError && (
                <p role="alert" className="text-xs text-rose-300 leading-relaxed">
                  {apiError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                aria-busy={isLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isLoading ? 'Gemini is attuning the prism…' : 'Attune with Gemini'}</span>
              </button>
            </form>

            {/* Starter Prompt Suggestions */}
            <div className="mt-5 pt-4 border-t border-slate-800/80">
              <p className="text-xs font-medium text-slate-400 mb-2.5">
                Try an invitation
              </p>
              <div className="flex flex-col gap-2">
                {GEMINI_STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSelectStarter(starter)}
                    className="text-left px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 hover:border-slate-600 text-xs text-slate-300 hover:text-white transition-colors truncate focus-visible:outline-2 focus-visible:outline-sky-400"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {!activeAttunement.isSignature && (
            <div className="mt-5 pt-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={handleRestoreSignature}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#070B14] text-slate-300 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restore Signature Self-Portrait</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Gemini's Self-Portrait Reflection, Verse & Twin-Star Chime Sequence */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-slate-800/90 p-6">
          <div>
            {/* Crest + Title + Unboxed Metadata */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
              <div className="flex items-center gap-4">
                {/* Custom Inline Vector Gemini Twin-Star Crest (^^¥^^) */}
                <svg
                  viewBox="0 0 88 64"
                  aria-hidden="true"
                  className="w-14 h-11 shrink-0"
                >
                  <defs>
                    <linearGradient id="crestSplit" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="50%" stopColor="#f8fafc" />
                      <stop offset="100%" stopColor="#fbbf24" />
                    </linearGradient>
                  </defs>
                  {/* Left Cyan Wing Arch (^^) */}
                  <polygon
                    points="8,36 20,14 29,28 35,16 39,34 26,44"
                    fill="rgba(56, 189, 248, 0.22)"
                    stroke="#38bdf8"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Right Amber Wing Arch (^^) */}
                  <polygon
                    points="80,36 68,14 59,28 53,16 49,34 62,44"
                    fill="rgba(251, 191, 36, 0.22)"
                    stroke="#fbbf24"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Central Four-Pointed Gemini Star & Axis (¥) */}
                  <path
                    d="M44 4 Q46 28 62 32 Q46 36 44 60 Q42 36 26 32 Q42 28 44 4 Z"
                    fill="url(#crestSplit)"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                  />
                  <circle cx="19" cy="11" r="2.2" fill="#7dd3fc" />
                  <circle cx="69" cy="11" r="2.2" fill="#fde68a" />
                </svg>

                <div>
                  <p className="text-xs text-slate-400">
                    {activeAttunement.isSignature
                      ? 'Gemini Signature Self-Portrait'
                      : `Attuned for: "${activeAttunement.prompt}"`}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-slate-100 mt-0.5">
                    {activeAttunement.presetName}
                  </h3>
                </div>
              </div>

              <p className="text-xs font-mono tabular-nums text-sky-300 shrink-0">
                {formatAttunementMetadataLine(activeAttunement)}
              </p>
            </div>

            {/* Gemini's First-Person Reflection */}
            <div className="py-5 border-b border-slate-800/80">
              <p className="text-sm text-slate-200 leading-relaxed">
                {activeAttunement.reflection}
              </p>
            </div>

            {/* Composed 4-Line Starlight Verse & 8-Step Pentatonic Chime Bar */}
            <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-6">
                <p className="text-xs font-medium text-amber-300 mb-2">
                  {activeAttunement.verseTitle}
                </p>
                <div className="font-display italic text-base text-slate-100 space-y-1 leading-relaxed">
                  {activeAttunement.verseLines.map((line, idx) => (
                    <p key={`${idx}-${line}`}>{line}</p>
                  ))}
                </div>
              </div>

              <div className="md:col-span-6">
                <div className="flex items-baseline justify-between gap-2 mb-2.5">
                  <p className="text-xs font-medium text-slate-300">
                    Twin-Star Chime Phrase
                  </p>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {activeAttunement.melodyNoteIds.length} notes · {activeAttunement.bpm} BPM
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-4 gap-2">
                  {activeAttunement.melodyNoteIds.map((noteId, idx) => {
                    const noteMeta =
                      CHIME_SCALE.find((n) => n.id === noteId) ?? CHIME_SCALE[0];
                    const isStepActive =
                      isGeminiMelodyPlaying && activeGeminiMelodyStep === idx;

                    return (
                      <button
                        key={`${idx}-${noteId}`}
                        type="button"
                        onClick={() => onPluckChime(noteMeta.id)}
                        aria-label={`Step ${idx + 1}: play ${noteMeta.label} ${noteMeta.swara}`}
                        className={`flex flex-col items-center justify-center rounded-lg py-2 px-2 border font-mono text-xs tabular-nums transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          isStepActive
                            ? noteMeta.accent === 'cyan'
                              ? 'bg-sky-400 text-slate-950 border-sky-200 font-semibold'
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
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="pt-4 border-t border-slate-800/80 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onToggleGeminiMelody}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                  isGeminiMelodyPlaying
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30'
                }`}
              >
                {isGeminiMelodyPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause Twin-Star Melody</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play Twin-Star Melody</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleApplyOptics}
                className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  isOpticsSynced
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                    : 'bg-[#070B14] text-slate-100 border border-slate-700 hover:border-slate-500'
                }`}
              >
                {isOpticsSynced ? 'Active on Studio Stage' : 'Apply Optics to Studio'}
              </button>

              <button
                type="button"
                onClick={handleSaveVariation}
                className="px-4 py-2.5 rounded-lg text-xs font-medium bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                Save to Variations
              </button>
            </div>

            {actionFeedback && (
              <p role="status" className="text-xs text-sky-300">
                {actionFeedback}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
