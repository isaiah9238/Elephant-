/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlDeck } from './components/ControlDeck';
import { ExportModal } from './components/ExportModal';
import { GeometryStagesSection } from './components/GeometryStagesSection';
import { KaleidoscopeStage } from './components/KaleidoscopeStage';
import { LullabySection } from './components/LullabySection';
import { VariationsSection } from './components/VariationsSection';
import { MandalaPreset, OpticalState } from './types/mandala';
import {
  CURATED_PRESETS,
  DEFAULT_OPTICAL_STATE,
  LULLABY_SEQUENCE,
  bpmToBeatDurationMs,
  createCustomPreset,
  getChimeNoteById,
} from './utils/kaleidoscopeMath';
import { musicBoxAudio } from './utils/musicBoxAudio';

const CUSTOM_PRESETS_STORAGE_KEY = 'mandala_prism_saved_variations_v1';

function loadSavedCustomPresets(): MandalaPreset[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [optical, setOptical] = useState<OpticalState>(DEFAULT_OPTICAL_STATE);
  const [customPresets, setCustomPresets] = useState<MandalaPreset[]>(() =>
    loadSavedCustomPresets()
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    CURATED_PRESETS[0].id
  );

  // Music-box lullaby state
  const [isLullabyPlaying, setIsLullabyPlaying] = useState(false);
  const [bpm, setBpm] = useState(68);
  const [warmth, setWarmth] = useState(55);
  const [isMuted, setIsMuted] = useState(false);
  const [activeStanzaIndex, setActiveStanzaIndex] = useState(0);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stepIndexRef = useRef(0);
  const noteClearTimerRef = useRef<number | null>(null);

  const allPresets = [...CURATED_PRESETS, ...customPresets];

  const handleUpdateOptical = useCallback((patch: Partial<OpticalState>) => {
    setOptical((prev) => ({ ...prev, ...patch }));
  }, []);

  // Persist user-created variations to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUSTOM_PRESETS_STORAGE_KEY,
        JSON.stringify(customPresets)
      );
    } catch {
      // Ignore storage quota restrictions
    }
  }, [customPresets]);

  // Smooth prism rotation loop ONLY while user activates Spin Prism
  useEffect(() => {
    if (!optical.isRotating) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      setOptical((prev) => ({
        ...prev,
        rotationDeg: (prev.rotationDeg + prev.rotationSpeed * dtSec) % 360,
      }));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [optical.isRotating]);

  const triggerChimeNote = useCallback(
    (noteId: string) => {
      const note = getChimeNoteById(noteId);
      musicBoxAudio.playChime(note.frequencyHz, warmth);
      setActiveNoteId(note.id);
      if (noteClearTimerRef.current) {
        window.clearTimeout(noteClearTimerRef.current);
      }
      noteClearTimerRef.current = window.setTimeout(() => {
        setActiveNoteId((curr) => (curr === note.id ? null : curr));
      }, 650);
    },
    [warmth]
  );

  // Automatic cradle lullaby sequencer
  useEffect(() => {
    if (!isLullabyPlaying) return;
    let timeoutId = 0;

    const scheduleNext = () => {
      const step = LULLABY_SEQUENCE[stepIndexRef.current % LULLABY_SEQUENCE.length];
      setActiveStanzaIndex(step.stanzaIndex);
      triggerChimeNote(step.noteId);
      stepIndexRef.current = (stepIndexRef.current + 1) % LULLABY_SEQUENCE.length;

      const waitMs = bpmToBeatDurationMs(bpm) * step.durationBeats;
      timeoutId = window.setTimeout(scheduleNext, waitMs);
    };

    scheduleNext();
    return () => window.clearTimeout(timeoutId);
  }, [isLullabyPlaying, bpm, triggerChimeNote]);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    musicBoxAudio.setMuted(nextMuted);
  };

  const handleSelectPreset = (preset: MandalaPreset) => {
    setActivePresetId(preset.id);
    setOptical((prev) => ({
      ...prev,
      ...preset.state,
      rotationDeg: preset.state.rotationDeg ?? 0,
    }));
  };

  const handleSaveCustomPreset = (name: string) => {
    const created = createCustomPreset(name, optical, allPresets.length);
    setCustomPresets((prev) => [...prev, created]);
    setActivePresetId(created.id);
  };

  const handleDeleteCustomPreset = (id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
    if (activePresetId === id) {
      setActivePresetId(null);
    }
  };

  const activeNoteObj = activeNoteId ? getChimeNoteById(activeNoteId) : null;
  const activeNoteLabel = activeNoteObj
    ? `${activeNoteObj.label} (${activeNoteObj.swara})`
    : null;

  return (
    <div
      className="min-h-screen flex flex-col bg-[#070B14] text-slate-100"
      data-lullaby-playing={isLullabyPlaying ? 'true' : 'false'}
    >
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#070B14]/90 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-8 px-5 sm:px-8 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#studio"
            className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Mandala Prism
          </a>

          {/* Zone 2: 4 concise single-line text navigation links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <a
              href="#studio"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              Studio
            </a>
            <a
              href="#variations"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              Variations
            </a>
            <a
              href="#lullaby"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              Lullaby
            </a>
            <a
              href="#geometry"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              Geometry
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              Export Artwork
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-5 sm:px-8">
        {/* Hero Lead & Two-Zone Interactive Mandala Sandbox */}
        <section id="studio" aria-labelledby="hero-heading" className="pt-5 pb-12">
          <div className="max-w-3xl mb-5">
            <p className="text-xs font-medium text-sky-400 mb-1.5">
              Crystalline Elephant Mandala · Sacred Geometry &amp; Cradle Chimes
            </p>
            <h1
              id="hero-heading"
              className="font-display text-2xl sm:text-3xl lg:text-[2.25rem] font-semibold tracking-tight text-slate-50 text-balance leading-[1.16]"
            >
              Electric Cyan &amp; Warm Amber Crystalline Elephant Kaleidoscope
            </h1>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed max-w-2xl">
              Explore your custom elephant and lotus-crowned Bala Ganesha mandalas across live dihedral mirror tubes, scalable sacred-geometry vector facets, and a gentle pentatonic music-box lullaby.
            </p>
            <div className="flex md:hidden flex-wrap items-center gap-4 mt-3 pt-2.5 border-t border-slate-800/70 text-xs font-medium text-slate-300">
              <a href="#variations" className="hover:text-white underline-offset-4 hover:underline">
                Variations
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a href="#lullaby" className="hover:text-white underline-offset-4 hover:underline">
                Lullaby Chimes
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a href="#geometry" className="hover:text-white underline-offset-4 hover:underline">
                Mirror Math
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 flex flex-col">
              <KaleidoscopeStage
                optical={optical}
                activeNoteLabel={activeNoteLabel}
                onUpdateOptical={handleUpdateOptical}
                canvasRef={canvasRef}
              />
            </div>

            <div className="lg:col-span-4 flex flex-col">
              <ControlDeck
                optical={optical}
                onUpdateOptical={handleUpdateOptical}
                isLullabyPlaying={isLullabyPlaying}
                onToggleLullaby={() => setIsLullabyPlaying((p) => !p)}
                bpm={bpm}
                onChangeBpm={setBpm}
                warmth={warmth}
                onChangeWarmth={setWarmth}
                isMuted={isMuted}
                onToggleMute={handleToggleMute}
                activeStanzaIndex={activeStanzaIndex}
                activeNoteId={activeNoteId}
                onPluckChime={triggerChimeNote}
              />
            </div>
          </div>
        </section>

        {/* Curated & User-Saved Mandala Variations */}
        <VariationsSection
          presets={allPresets}
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
          onSaveCustomPreset={handleSaveCustomPreset}
          onDeleteCustomPreset={handleDeleteCustomPreset}
        />

        {/* Bala Ganesha Cradle Lullaby & Crystal Chimes */}
        <LullabySection
          isLullabyPlaying={isLullabyPlaying}
          onToggleLullaby={() => setIsLullabyPlaying((p) => !p)}
          activeStanzaIndex={activeStanzaIndex}
          activeNoteId={activeNoteId}
          onPluckChime={triggerChimeNote}
          bpm={bpm}
        />

        {/* Optical Kaleidoscope Mirror Stages */}
        <GeometryStagesSection
          currentFolds={optical.symmetryFolds}
          onApplyStage={handleUpdateOptical}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-800/80 py-8 mt-8">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <span>
            Mandala Prism · Crystalline Sacred Geometry &amp; Pentatonic Cradle Music Box
          </span>
          <div className="flex items-center gap-5">
            <a href="#studio" className="hover:text-slate-200 transition-colors">
              Back to Studio
            </a>
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="hover:text-slate-200 transition-colors"
            >
              Export SVG / PNG
            </button>
          </div>
        </div>
      </footer>

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        optical={optical}
        canvasRef={canvasRef}
      />
    </div>
  );
}
