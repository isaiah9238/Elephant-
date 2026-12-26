import React, { useState } from 'react';
import { Check, Copy, Pause, Play } from 'lucide-react';
import { CHIME_SCALE, LULLABY_STANZAS } from '../utils/kaleidoscopeMath';

interface LullabySectionProps {
  isLullabyPlaying: boolean;
  onToggleLullaby: () => void;
  activeStanzaIndex: number;
  activeNoteId: string | null;
  onPluckChime: (noteId: string) => void;
  bpm: number;
}

export const LullabySection: React.FC<LullabySectionProps> = ({
  isLullabyPlaying,
  onToggleLullaby,
  activeStanzaIndex,
  activeNoteId,
  onPluckChime,
  bpm,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyPoem = async () => {
    const fullText = LULLABY_STANZAS.map((s) => s.lines.join('\n')).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      id="lullaby"
      aria-labelledby="lullaby-heading"
      className="py-16 border-t border-slate-800/80"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-amber-300 mb-2">
            Bala Ganesha Cradle Song · Raga Hamsadhwani
          </p>
          <h2
            id="lullaby-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-slate-100 text-balance"
          >
            Little Keeper of the Light
          </h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            A gentle three-stanza cradle lullaby paired with an eight-tine pentatonic crystal celesta. Listen to the automatic melody or play your own sequence on the chime bars.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onToggleLullaby}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            {isLullabyPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Cradle Song ({bpm} BPM)</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play Cradle Song ({bpm} BPM)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyPoem}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-[#0C1322] text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                <span>Copied Verses</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Poem</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Three Stanzas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {LULLABY_STANZAS.map((stanza, index) => {
          const isHighlighted = isLullabyPlaying && activeStanzaIndex === index;
          return (
            <div
              key={stanza.id}
              className={`rounded-xl p-6 border transition-colors ${
                isHighlighted
                  ? 'bg-[#111B30] border-amber-400/50'
                  : 'bg-[#0C1322] border-slate-800/90'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                <span className="font-medium text-amber-300/90">{stanza.title}</span>
                {isHighlighted && (
                  <span className="font-mono text-amber-200">Now Singing</span>
                )}
              </div>
              <div className="font-display italic text-base text-slate-100 space-y-1.5 leading-relaxed">
                {stanza.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive 8-Bar Crystal Music Box Pad */}
      <div className="rounded-xl bg-[#0C1322] border border-slate-800/90 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              Interactive Crystal Chime Tines
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Auspicious pentatonic scale (C5 – E6) · Click any crystal bar to ring a harmonic bell
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            523.25 Hz – 1318.51 Hz
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {CHIME_SCALE.map((note) => {
            const active = activeNoteId === note.id;
            return (
              <button
                key={note.id}
                type="button"
                onClick={() => onPluckChime(note.id)}
                className={`flex flex-col items-center justify-between rounded-xl px-3 py-5 border transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  active
                    ? note.accent === 'cyan'
                      ? 'bg-sky-500/25 border-sky-300 text-white'
                      : 'bg-amber-500/25 border-amber-300 text-white'
                    : 'bg-[#070B14] border-slate-800 hover:border-slate-600 text-slate-200'
                }`}
              >
                <span
                  className={`text-xs font-mono tabular-nums ${
                    note.accent === 'cyan' ? 'text-sky-300' : 'text-amber-300'
                  }`}
                >
                  {note.label}
                </span>
                <span className="font-display text-xl font-semibold my-2">
                  {note.swara}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {Math.round(note.frequencyHz)} Hz
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
