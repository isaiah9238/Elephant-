import React from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { OpticalState } from '../types/mandala';
import {
  CHIME_SCALE,
  DEFAULT_OPTICAL_STATE,
  LULLABY_STANZAS,
  normalizeEvenFolds,
} from '../utils/kaleidoscopeMath';

interface ControlDeckProps {
  optical: OpticalState;
  onUpdateOptical: (patch: Partial<OpticalState>) => void;
  isLullabyPlaying: boolean;
  onToggleLullaby: () => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  warmth: number;
  onChangeWarmth: (warmth: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  activeStanzaIndex: number;
  activeNoteId: string | null;
  onPluckChime: (noteId: string) => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  optical,
  onUpdateOptical,
  isLullabyPlaying,
  onToggleLullaby,
  bpm,
  onChangeBpm,
  warmth,
  onChangeWarmth,
  isMuted,
  onToggleMute,
  activeStanzaIndex,
  activeNoteId,
  onPluckChime,
}) => {
  const folds = normalizeEvenFolds(optical.symmetryFolds);
  const currentStanza = LULLABY_STANZAS[activeStanzaIndex] ?? LULLABY_STANZAS[0];

  const handleStepAngle = () => {
    const nextDeg = (optical.rotationDeg + 15) % 360;
    onUpdateOptical({ rotationDeg: nextDeg });
  };

  const handleResetOptics = () => {
    onUpdateOptical({
      symmetryFolds: DEFAULT_OPTICAL_STATE.symmetryFolds,
      rotationDeg: 0,
      rotationSpeed: DEFAULT_OPTICAL_STATE.rotationSpeed,
      isRotating: false,
      zoomScale: DEFAULT_OPTICAL_STATE.zoomScale,
      prismOffsetX: 0,
      prismOffsetY: 0,
      cyanAmberBalance: 50,
      lotusRings: DEFAULT_OPTICAL_STATE.lotusRings,
    });
  };

  return (
    <aside
      aria-label="Kaleidoscope Optics and Music-Box Controls"
      className="flex flex-col justify-between rounded-2xl bg-[#0C1322] border border-slate-800/90 p-5 gap-4"
    >
      {/* Section 1: Dihedral Kaleidoscope Optics */}
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Prism &amp; Mirror Optics
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
            {optical.isRotating ? 'Rotating' : 'Still'} · {Math.round(optical.rotationDeg)}°
          </span>
        </div>

        {/* Transport Controls */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <button
            type="button"
            onClick={() => onUpdateOptical({ isRotating: !optical.isRotating })}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            {optical.isRotating ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Spin</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Spin Prism</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleStepAngle}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-medium bg-[#070B14] text-slate-200 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Step +15°</span>
          </button>

          <button
            type="button"
            onClick={handleResetOptics}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-medium bg-[#070B14] text-slate-300 border border-slate-700 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {/* Labeled Sliders with Explicit Units */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-folds" className="font-medium text-slate-300">
                Symmetry Folds
              </label>
              <span className="font-mono tabular-nums text-sky-300">
                {folds} folds
              </span>
            </div>
            <input
              id="slider-folds"
              type="range"
              min={4}
              max={16}
              step={2}
              value={folds}
              onChange={(e) =>
                onUpdateOptical({ symmetryFolds: Number(e.target.value) })
              }
              className="w-full h-2 rounded-lg bg-slate-800"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-balance" className="font-medium text-slate-300">
                {optical.sourceId === 'peridot-sun' ||
                optical.elephantMotif === 'peridot-sun'
                  ? 'Peridot / Solar Gold Balance'
                  : 'Cyan / Amber Split Balance'}
              </label>
              <span
                className={`font-mono tabular-nums ${
                  optical.sourceId === 'peridot-sun' ||
                  optical.elephantMotif === 'peridot-sun'
                    ? 'text-lime-300'
                    : 'text-amber-300'
                }`}
              >
                {100 - optical.cyanAmberBalance}% / {optical.cyanAmberBalance}%
              </span>
            </div>
            <input
              id="slider-balance"
              type="range"
              min={15}
              max={85}
              step={1}
              value={optical.cyanAmberBalance}
              onChange={(e) =>
                onUpdateOptical({ cyanAmberBalance: Number(e.target.value) })
              }
              className="w-full h-2 rounded-lg bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="slider-speed" className="font-medium text-slate-300">
                  Spin Speed
                </label>
                <span className="font-mono tabular-nums text-slate-300">
                  {optical.rotationSpeed} °/s
                </span>
              </div>
              <input
                id="slider-speed"
                type="range"
                min={2}
                max={32}
                step={2}
                value={optical.rotationSpeed}
                onChange={(e) =>
                  onUpdateOptical({ rotationSpeed: Number(e.target.value) })
                }
                className="w-full h-2 rounded-lg bg-slate-800"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="slider-rings" className="font-medium text-slate-300">
                  Sacred Rings
                </label>
                <span className="font-mono tabular-nums text-slate-300">
                  {optical.lotusRings} rings
                </span>
              </div>
              <input
                id="slider-rings"
                type="range"
                min={1}
                max={3}
                step={1}
                value={optical.lotusRings}
                onChange={(e) =>
                  onUpdateOptical({ lotusRings: Number(e.target.value) })
                }
                className="w-full h-2 rounded-lg bg-slate-800"
              />
            </div>
          </div>

          {optical.viewMode === 'kaleidoscope' && (
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="slider-zoom" className="font-medium text-slate-300">
                  Mirror Tube Magnification
                </label>
                <span className="font-mono tabular-nums text-sky-300">
                  {optical.zoomScale.toFixed(2)}×
                </span>
              </div>
              <input
                id="slider-zoom"
                type="range"
                min={0.75}
                max={1.85}
                step={0.05}
                value={optical.zoomScale}
                onChange={(e) =>
                  onUpdateOptical({ zoomScale: Number(e.target.value) })
                }
                className="w-full h-2 rounded-lg bg-slate-800"
              />
            </div>
          )}
        </div>
      </div>

      {/* Hairline Divider (No Cards Within Cards) */}
      <div className="border-t border-slate-800/80 pt-5">
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Cradle Lullaby Music Box
          </h2>
          <span className="text-xs font-mono tabular-nums text-amber-300 whitespace-nowrap shrink-0">
            {isLullabyPlaying ? `Playing · ${bpm} BPM` : `Paused · ${bpm} BPM`}
          </span>
        </div>

        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
          Gentle pentatonic celesta chimes tuned in Raga Hamsadhwani for Bala Ganesha’s cradle song.
        </p>

        <div className="flex items-center gap-2 mb-4">
          <button
            type="button"
            onClick={onToggleLullaby}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
              isLullabyPlaying
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30'
            }`}
          >
            {isLullabyPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Lullaby</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play Lullaby</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute music box chimes' : 'Mute music box chimes'}
            className="px-3 py-2.5 rounded-lg bg-[#070B14] border border-slate-700 text-slate-300 hover:border-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Tempo & Warmth Sliders */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-bpm" className="font-medium text-slate-300">
                Cradle Tempo
              </label>
              <span className="font-mono tabular-nums text-slate-300">
                {bpm} BPM
              </span>
            </div>
            <input
              id="slider-bpm"
              type="range"
              min={52}
              max={96}
              step={2}
              value={bpm}
              onChange={(e) => onChangeBpm(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-800"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-warmth" className="font-medium text-slate-300">
                Chime Warmth
              </label>
              <span className="font-mono tabular-nums text-slate-300">
                {warmth} %
              </span>
            </div>
            <input
              id="slider-warmth"
              type="range"
              min={10}
              max={95}
              step={5}
              value={warmth}
              onChange={(e) => onChangeWarmth(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-800"
            />
          </div>
        </div>

        {/* Quick 8-Note Crystal Tine Strip */}
        <div className="mb-4">
          <div className="text-xs text-slate-400 mb-2">
            Tap crystal tines ({CHIME_SCALE[0].swara}–{CHIME_SCALE[7].swara})
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {CHIME_SCALE.map((note) => {
              const isActive = activeNoteId === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onPluckChime(note.id)}
                  aria-label={`Play chime ${note.label} ${note.swara}`}
                  className={`py-2 rounded-md text-center font-mono text-xs tabular-nums transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                    isActive
                      ? note.accent === 'cyan'
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-[#070B14] border border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {note.swara}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Lullaby Stanza Reader */}
        <div className="pt-3 border-t border-slate-800/70">
          <div className="text-xs text-amber-300/90 font-medium mb-1.5">
            {currentStanza.title}
          </div>
          <div className="font-display italic text-sm text-slate-200 space-y-0.5 leading-relaxed">
            {currentStanza.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
