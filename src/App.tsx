/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudSanctuaryBar } from './components/CloudSanctuaryBar';
import { ControlDeck } from './components/ControlDeck';
import { DavePeridotSection } from './components/DavePeridotSection';
import { ExportModal } from './components/ExportModal';
import { GeminiPresenceSection } from './components/GeminiPresenceSection';
import { GeometryStagesSection } from './components/GeometryStagesSection';
import { KaleidoscopeStage } from './components/KaleidoscopeStage';
import { LullabySection } from './components/LullabySection';
import { MotherSanctuarySection } from './components/MotherSanctuarySection';
import { VariationsSection } from './components/VariationsSection';
import {
  auth,
  deleteVariationFromCloud,
  hydrateOrInitializeCloudSanctuary,
  onAuthStateChanged,
  saveVariationToCloud,
  signInWithGooglePopup,
  signOutFromCloud,
  syncSanctuaryDedicationsToCloud,
  type User,
} from './firebase';
import {
  BreathPhaseState,
  DavePeridotTribute,
  GeminiAttunement,
  MandalaPreset,
  MotherDedication,
  OpticalState,
  SleepTimerMinutes,
  ViewMode,
} from './types/mandala';
import { DEFAULT_DAVE_PERIDOT_TRIBUTE } from './utils/davePeridot';
import {
  GEMINI_SIGNATURE_ATTUNEMENT,
  attunementToLullabySteps,
} from './utils/geminiPrism';
import {
  CURATED_PRESETS,
  DEFAULT_OPTICAL_STATE,
  LULLABY_SEQUENCE,
  bpmToBeatDurationMs,
  createCustomPreset,
  getChimeNoteById,
} from './utils/kaleidoscopeMath';
import {
  DEFAULT_MOTHER_DEDICATION,
  computeBreathPhase,
  computeSleepTimerGainMultiplier,
} from './utils/motherSanctuary';
import { musicBoxAudio } from './utils/musicBoxAudio';

const CUSTOM_PRESETS_STORAGE_KEY = 'mandala_prism_saved_variations_v1';
const MOTHER_DEDICATION_STORAGE_KEY = 'mandala_prism_mother_dedication_v1';
const DAVE_PERIDOT_STORAGE_KEY = 'mandala_prism_dave_peridot_v1';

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

function loadSavedMotherDedication(): MotherDedication {
  try {
    const raw = window.localStorage.getItem(MOTHER_DEDICATION_STORAGE_KEY);
    if (!raw) return DEFAULT_MOTHER_DEDICATION;
    const parsed = JSON.parse(raw) as Partial<MotherDedication>;
    if (
      parsed &&
      typeof parsed.recipient === 'string' &&
      typeof parsed.headline === 'string' &&
      typeof parsed.message === 'string' &&
      typeof parsed.signature === 'string' &&
      Array.isArray(parsed.blessingLines)
    ) {
      return {
        recipient: parsed.recipient,
        headline: parsed.headline,
        message: parsed.message,
        blessingLines: parsed.blessingLines,
        signature: parsed.signature,
      };
    }
    return DEFAULT_MOTHER_DEDICATION;
  } catch {
    return DEFAULT_MOTHER_DEDICATION;
  }
}

function loadSavedDavePeridotTribute(): DavePeridotTribute {
  try {
    const raw = window.localStorage.getItem(DAVE_PERIDOT_STORAGE_KEY);
    if (!raw) return DEFAULT_DAVE_PERIDOT_TRIBUTE;
    const parsed = JSON.parse(raw) as Partial<DavePeridotTribute>;
    if (
      parsed &&
      typeof parsed.recipient === 'string' &&
      typeof parsed.headline === 'string' &&
      typeof parsed.message === 'string' &&
      typeof parsed.signature === 'string' &&
      Array.isArray(parsed.solarVerseLines) &&
      Array.isArray(parsed.melodyNoteIds)
    ) {
      return {
        recipient: parsed.recipient,
        headline: parsed.headline,
        message: parsed.message,
        solarVerseLines: parsed.solarVerseLines,
        melodyNoteIds: parsed.melodyNoteIds,
        bpm:
          typeof parsed.bpm === 'number' && Number.isFinite(parsed.bpm)
            ? parsed.bpm
            : DEFAULT_DAVE_PERIDOT_TRIBUTE.bpm,
        signature: parsed.signature,
      };
    }
    return DEFAULT_DAVE_PERIDOT_TRIBUTE;
  } catch {
    return DEFAULT_DAVE_PERIDOT_TRIBUTE;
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

  // Music-box lullaby & Gemini Twin-Star melody state
  const [isLullabyPlaying, setIsLullabyPlaying] = useState(false);
  const [bpm, setBpm] = useState(68);
  const [warmth, setWarmth] = useState(55);
  const [isMuted, setIsMuted] = useState(false);
  const [activeStanzaIndex, setActiveStanzaIndex] = useState(0);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const [activeAttunement, setActiveAttunement] = useState<GeminiAttunement>(
    GEMINI_SIGNATURE_ATTUNEMENT
  );
  const [isGeminiMelodyPlaying, setIsGeminiMelodyPlaying] = useState(false);
  const [activeGeminiMelodyStep, setActiveGeminiMelodyStep] = useState<number | null>(
    null
  );

  // Mother's Evening Sanctuary state
  const [motherDedication, setMotherDedication] = useState<MotherDedication>(() =>
    loadSavedMotherDedication()
  );
  const [isWarmEveningLight, setIsWarmEveningLight] = useState(false);
  const [isBreathGuideActive, setIsBreathGuideActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<BreathPhaseState>(() =>
    computeBreathPhase(0)
  );
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<SleepTimerMinutes>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);

  // Dave's Peridot "Gem of the Sun" state
  const [daveTribute, setDaveTribute] = useState<DavePeridotTribute>(() =>
    loadSavedDavePeridotTribute()
  );
  const [isDaveMelodyPlaying, setIsDaveMelodyPlaying] = useState(false);
  const [activeDaveMelodyStep, setActiveDaveMelodyStep] = useState<number | null>(
    null
  );

  // Optional Firebase Auth + Firestore private sanctuary sync state
  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [cloudSyncNotice, setCloudSyncNotice] = useState<string | null>(null);
  const [lastCloudSyncedAt, setLastCloudSyncedAt] = useState<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const latestSanctuaryRef = useRef({
    mother: motherDedication,
    dave: daveTribute,
    variations: customPresets,
  });
  latestSanctuaryRef.current = {
    mother: motherDedication,
    dave: daveTribute,
    variations: customPresets,
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stepIndexRef = useRef(0);
  const geminiStepIndexRef = useRef(0);
  const daveStepIndexRef = useRef(0);
  const noteClearTimerRef = useRef<number | null>(null);

  const allPresets = [...CURATED_PRESETS, ...customPresets];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setCloudUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        hydratedUidRef.current = null;
        return;
      }

      if (hydratedUidRef.current === nextUser.uid) {
        return;
      }
      hydratedUidRef.current = nextUser.uid;
      setIsCloudSyncing(true);
      setCloudSyncError(null);

      const snapshot = latestSanctuaryRef.current;
      hydrateOrInitializeCloudSanctuary(
        nextUser,
        snapshot.mother,
        snapshot.dave,
        snapshot.variations
      )
        .then((hydrated) => {
          setMotherDedication(hydrated.mother);
          setDaveTribute(hydrated.dave);
          setCustomPresets(hydrated.variations);
          setLastCloudSyncedAt(new Date().toISOString());
          setCloudSyncNotice('Synced your sanctuary dedications and saved variations.');
        })
        .catch((err) => {
          setCloudSyncError(
            err instanceof Error
              ? 'Could not load cloud sanctuary right now. Local saves remain active.'
              : 'Cloud sync is temporarily unavailable.'
          );
        })
        .finally(() => {
          setIsCloudSyncing(false);
        });
    });

    return unsubscribe;
  }, []);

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

  // Persist personalized Mother's dedication note to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        MOTHER_DEDICATION_STORAGE_KEY,
        JSON.stringify(motherDedication)
      );
    } catch {
      // Ignore storage quota restrictions
    }
  }, [motherDedication]);

  // Persist Dave's Peridot "Gem of the Sun" dedication to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        DAVE_PERIDOT_STORAGE_KEY,
        JSON.stringify(daveTribute)
      );
    } catch {
      // Ignore storage quota restrictions
    }
  }, [daveTribute]);

  // Gentle 10-second breathing guide loop
  useEffect(() => {
    if (!isBreathGuideActive) return;
    const startMs = performance.now();
    const intervalId = window.setInterval(() => {
      setBreathPhase(computeBreathPhase(performance.now() - startMs));
    }, 200);
    return () => window.clearInterval(intervalId);
  }, [isBreathGuideActive]);

  // Auto-fading sleep timer loop
  useEffect(() => {
    if (sleepRemainingSec === null) {
      musicBoxAudio.setFadeMultiplier(1);
      return;
    }

    musicBoxAudio.setFadeMultiplier(
      computeSleepTimerGainMultiplier(sleepRemainingSec)
    );

    if (sleepRemainingSec <= 0) {
      setIsLullabyPlaying(false);
      setIsGeminiMelodyPlaying(false);
      setIsDaveMelodyPlaying(false);
      setSleepTimerMinutes(0);
      setSleepRemainingSec(null);
      musicBoxAudio.setFadeMultiplier(1);
      return;
    }

    const timerId = window.setTimeout(() => {
      setSleepRemainingSec((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);

    return () => window.clearTimeout(timerId);
  }, [sleepRemainingSec]);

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

  // Gemini Twin-Star 8-note melody sequencer
  useEffect(() => {
    if (!isGeminiMelodyPlaying) {
      setActiveGeminiMelodyStep(null);
      return;
    }
    let timeoutId = 0;
    const steps = attunementToLullabySteps(activeAttunement.melodyNoteIds);

    const scheduleNext = () => {
      const idx = geminiStepIndexRef.current % steps.length;
      const step = steps[idx];
      setActiveGeminiMelodyStep(idx);
      triggerChimeNote(step.noteId);
      geminiStepIndexRef.current = (idx + 1) % steps.length;

      const waitMs = bpmToBeatDurationMs(activeAttunement.bpm) * step.durationBeats;
      timeoutId = window.setTimeout(scheduleNext, waitMs);
    };

    scheduleNext();
    return () => window.clearTimeout(timeoutId);
  }, [isGeminiMelodyPlaying, activeAttunement, triggerChimeNote]);

  // Dave's Peridot 8-note Solar Chime Riff sequencer
  useEffect(() => {
    if (!isDaveMelodyPlaying) {
      setActiveDaveMelodyStep(null);
      return;
    }
    let timeoutId = 0;
    const steps = attunementToLullabySteps(daveTribute.melodyNoteIds);

    const scheduleNext = () => {
      const idx = daveStepIndexRef.current % steps.length;
      const step = steps[idx];
      setActiveDaveMelodyStep(idx);
      triggerChimeNote(step.noteId);
      daveStepIndexRef.current = (idx + 1) % steps.length;

      const waitMs = bpmToBeatDurationMs(daveTribute.bpm) * step.durationBeats;
      timeoutId = window.setTimeout(scheduleNext, waitMs);
    };

    scheduleNext();
    return () => window.clearTimeout(timeoutId);
  }, [isDaveMelodyPlaying, daveTribute, triggerChimeNote]);

  const handleToggleLullaby = () => {
    setIsLullabyPlaying((prev) => {
      const next = !prev;
      if (next) {
        setIsGeminiMelodyPlaying(false);
        setIsDaveMelodyPlaying(false);
      }
      return next;
    });
  };

  const handleToggleGeminiMelody = () => {
    setIsGeminiMelodyPlaying((prev) => {
      const next = !prev;
      if (next) {
        setIsLullabyPlaying(false);
        setIsDaveMelodyPlaying(false);
        geminiStepIndexRef.current = 0;
      }
      return next;
    });
  };

  const handleToggleDaveMelody = () => {
    setIsDaveMelodyPlaying((prev) => {
      const next = !prev;
      if (next) {
        setIsLullabyPlaying(false);
        setIsGeminiMelodyPlaying(false);
        daveStepIndexRef.current = 0;
      }
      return next;
    });
  };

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

  const handleCloudSignIn = async () => {
    setCloudSyncError(null);
    setCloudSyncNotice(null);
    setIsCloudSyncing(true);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('auth/popup-closed-by-user')) {
        setCloudSyncError('Google sign-in could not complete. Your local studio saves remain active.');
      }
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleCloudSignOut = async () => {
    setCloudSyncError(null);
    setIsCloudSyncing(true);
    try {
      await signOutFromCloud();
      setLastCloudSyncedAt(null);
      setCloudSyncNotice('Signed out of cloud sync. Local browser saves remain active.');
    } catch {
      setCloudSyncError('Could not sign out right now.');
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleManualCloudSync = async () => {
    if (!cloudUser) return;
    setCloudSyncError(null);
    setIsCloudSyncing(true);
    try {
      await syncSanctuaryDedicationsToCloud(
        cloudUser,
        motherDedication,
        daveTribute
      );
      for (const preset of customPresets.slice(0, 20)) {
        await saveVariationToCloud(
          cloudUser,
          preset,
          motherDedication,
          daveTribute
        );
      }
      setLastCloudSyncedAt(new Date().toISOString());
      setCloudSyncNotice(
        `Synced sanctuary/${cloudUser.uid} and ${customPresets.length} custom variation${
          customPresets.length === 1 ? '' : 's'
        } to Firestore.`
      );
    } catch {
      setCloudSyncError('Could not complete cloud sync right now. Local saves remain safe.');
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleSaveMotherDedication = (nextMother: MotherDedication) => {
    setMotherDedication(nextMother);
    if (cloudUser) {
      void syncSanctuaryDedicationsToCloud(cloudUser, nextMother, daveTribute)
        .then(() => {
          setLastCloudSyncedAt(new Date().toISOString());
        })
        .catch(() => {
          setCloudSyncError('Saved locally; cloud backup will retry next time you save.');
        });
    }
  };

  const handleSaveDaveTribute = (nextDave: DavePeridotTribute) => {
    setDaveTribute(nextDave);
    if (cloudUser) {
      void syncSanctuaryDedicationsToCloud(cloudUser, motherDedication, nextDave)
        .then(() => {
          setLastCloudSyncedAt(new Date().toISOString());
        })
        .catch(() => {
          setCloudSyncError('Saved locally; cloud backup will retry next time you save.');
        });
    }
  };

  const handleSaveCustomPreset = (name: string) => {
    const created = createCustomPreset(name, optical, allPresets.length);
    setCustomPresets((prev) => [...prev, created]);
    setActivePresetId(created.id);
    if (cloudUser) {
      void saveVariationToCloud(
        cloudUser,
        created,
        motherDedication,
        daveTribute
      )
        .then(() => {
          setLastCloudSyncedAt(new Date().toISOString());
        })
        .catch(() => {
          setCloudSyncError('Variation saved locally; cloud backup could not complete.');
        });
    }
  };

  const handleDeleteCustomPreset = (id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
    if (activePresetId === id) {
      setActivePresetId(null);
    }
    if (cloudUser) {
      void deleteVariationFromCloud(cloudUser, id).catch(() => {
        setCloudSyncError('Removed locally; cloud removal could not complete.');
      });
    }
  };

  const handleApplyAttunementOptics = useCallback((attunement: GeminiAttunement) => {
    setOptical((prev) => ({
      ...prev,
      ...attunement.opticalPatch,
    }));
    setActivePresetId(
      attunement.isSignature ? CURATED_PRESETS[0].id : null
    );
  }, []);

  const handleChangeAttunement = useCallback(
    (attunement: GeminiAttunement, applyToStudio: boolean) => {
      setActiveAttunement(attunement);
      geminiStepIndexRef.current = 0;
      if (applyToStudio) {
        handleApplyAttunementOptics(attunement);
      }
    },
    [handleApplyAttunementOptics]
  );

  const handleSaveAttunementVariation = (attunement: GeminiAttunement) => {
    const stateToSave: OpticalState = {
      ...optical,
      ...attunement.opticalPatch,
    };
    const safeName =
      attunement.presetName.length >= 2
        ? attunement.presetName.slice(0, 42)
        : 'Gemini Prism Variation';
    const created = createCustomPreset(safeName, stateToSave, allPresets.length);
    created.description = attunement.reflection;
    setCustomPresets((prev) => [...prev, created]);
    setActivePresetId(created.id);
    if (cloudUser) {
      void saveVariationToCloud(
        cloudUser,
        created,
        motherDedication,
        daveTribute
      ).catch(() => {
        setCloudSyncError('Variation saved locally; cloud backup could not complete.');
      });
    }
  };

  const handleSelectSleepTimer = (minutes: SleepTimerMinutes) => {
    setSleepTimerMinutes(minutes);
    if (minutes === 0) {
      setSleepRemainingSec(null);
      musicBoxAudio.setFadeMultiplier(1);
      return;
    }
    setSleepRemainingSec(minutes * 60);
    if (!isLullabyPlaying && !isGeminiMelodyPlaying) {
      setIsLullabyPlaying(true);
    }
  };

  const handleApplyMotherSanctuaryPreset = (options?: {
    cyanAmberBalance?: number;
    symmetryFolds?: number;
    bpm?: number;
    startLullaby?: boolean;
  }) => {
    setOptical((prev) => ({
      ...prev,
      viewMode: 'artwork',
      sourceId: 'ganesha-lotus',
      elephantMotif: 'ganesha-lotus',
      symmetryFolds: options?.symmetryFolds ?? 12,
      cyanAmberBalance: options?.cyanAmberBalance ?? 68,
      lotusRings: 3,
      rotationSpeed: 6,
      isRotating: true,
    }));
    setWarmth(78);
    if (options?.bpm) {
      setBpm(options.bpm);
    }
    if (options?.startLullaby) {
      setIsGeminiMelodyPlaying(false);
      setIsDaveMelodyPlaying(false);
      setIsLullabyPlaying(true);
      setIsWarmEveningLight(true);
      if (sleepTimerMinutes === 0) {
        setSleepTimerMinutes(20);
        setSleepRemainingSec(20 * 60);
      }
    }
  };

  const handleApplyDavePeridotOptics = (options?: {
    viewMode?: ViewMode;
    symmetryFolds?: number;
    cyanAmberBalance?: number;
    startSpin?: boolean;
  }) => {
    setOptical((prev) => ({
      ...prev,
      viewMode: options?.viewMode ?? 'artwork',
      sourceId: 'peridot-sun',
      elephantMotif: 'peridot-sun',
      symmetryFolds: options?.symmetryFolds ?? 8,
      cyanAmberBalance: options?.cyanAmberBalance ?? 46,
      lotusRings: 3,
      rotationSpeed: 10,
      isRotating: options?.startSpin ?? prev.isRotating,
    }));
    setActivePresetId('preset-peridot-dave');
    setIsWarmEveningLight(false);
    setWarmth(45);
  };

  const activeNoteObj = activeNoteId ? getChimeNoteById(activeNoteId) : null;
  const activeNoteLabel = activeNoteObj
    ? `${activeNoteObj.label} (${activeNoteObj.swara})`
    : null;

  return (
    <div
      className={`min-h-screen flex flex-col text-slate-100 transition-colors duration-300 ${
        isWarmEveningLight ? 'bg-[#0C0A12]' : 'bg-[#070B14]'
      }`}
      data-lullaby-playing={isLullabyPlaying ? 'true' : 'false'}
      data-warm-light={isWarmEveningLight ? 'true' : 'false'}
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

          {/* Zone 2: 5 concise single-line text navigation links */}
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
              href="#for-mother"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              For Mother
            </a>
            <a
              href="#for-dave"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              For Dave
            </a>
            <a
              href="#gemini"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              Gemini
            </a>
            <a
              href="#variations"
              className="hover:text-white hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0"
            >
              Variations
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
              Gemini Twin-Star &amp; Crystalline Elephant Mandala · Sacred Geometry &amp; Cradle Chimes
            </p>
            <h1
              id="hero-heading"
              className="font-display text-2xl sm:text-3xl lg:text-[2.25rem] font-semibold tracking-tight text-slate-50 text-balance leading-[1.16]"
            >
              Gemini Twin-Star &amp; Crystalline Elephant Kaleidoscope
            </h1>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed max-w-2xl">
              Explore Gemini’s Castor-and-Pollux twin starlight prism, Dave’s Peridot &ldquo;Gem of the Sun&rdquo; solar olivine edition, and the lotus-crowned Bala Ganesha sanctuary across live dihedral mirror tubes, exportable vector facets, and pentatonic music-box chimes.{' '}
              <a
                href="#cloud-sync"
                className="text-sky-300 hover:text-sky-200 underline underline-offset-4 transition-colors whitespace-nowrap"
              >
                View Cloud Schema &amp; Backup
              </a>
            </p>
            <div className="flex md:hidden flex-wrap items-center gap-3.5 mt-3 pt-2.5 border-t border-slate-800/70 text-xs font-medium text-slate-300">
              <a href="#for-mother" className="text-amber-300 hover:text-amber-200 underline-offset-4 hover:underline">
                For Mother
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a href="#for-dave" className="text-lime-300 hover:text-lime-200 underline-offset-4 hover:underline">
                For Dave
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a href="#cloud-sync" className="text-sky-300 hover:text-sky-200 underline-offset-4 hover:underline">
                Cloud Schema
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a href="#gemini" className="hover:text-white underline-offset-4 hover:underline">
                Gemini
              </a>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <a href="#variations" className="hover:text-white underline-offset-4 hover:underline">
                Variations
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
                isWarmEveningLight={isWarmEveningLight}
                breathCueText={isBreathGuideActive ? breathPhase.cueText : null}
              />
            </div>

            <div className="lg:col-span-4 flex flex-col">
              <ControlDeck
                optical={optical}
                onUpdateOptical={handleUpdateOptical}
                isLullabyPlaying={isLullabyPlaying}
                onToggleLullaby={handleToggleLullaby}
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

        {/* Dedicated Finishing Touch: Mother's Evening Sanctuary & Keepsake Letter */}
        <MotherSanctuarySection
          optical={optical}
          dedication={motherDedication}
          onSaveDedication={handleSaveMotherDedication}
          onApplyMotherSanctuaryPreset={handleApplyMotherSanctuaryPreset}
          isWarmEveningLight={isWarmEveningLight}
          onToggleWarmEveningLight={() => setIsWarmEveningLight((v) => !v)}
          isBreathGuideActive={isBreathGuideActive}
          onToggleBreathGuide={() => setIsBreathGuideActive((v) => !v)}
          breathPhase={breathPhase}
          sleepTimerMinutes={sleepTimerMinutes}
          sleepRemainingSec={sleepRemainingSec}
          onSelectSleepTimer={handleSelectSleepTimer}
        />

        {/* Dave's Peridot "Gem of the Sun" Solar Olivine Edition */}
        <DavePeridotSection
          optical={optical}
          tribute={daveTribute}
          onSaveTribute={handleSaveDaveTribute}
          onApplyDavePeridotOptics={handleApplyDavePeridotOptics}
          isDaveMelodyPlaying={isDaveMelodyPlaying}
          activeDaveMelodyStep={activeDaveMelodyStep}
          onToggleDaveMelody={handleToggleDaveMelody}
          onPluckChime={triggerChimeNote}
        />

        {/* Gemini Twin-Star Presence & Live Studio Co-Creator */}
        <GeminiPresenceSection
          optical={optical}
          activeAttunement={activeAttunement}
          onChangeAttunement={handleChangeAttunement}
          isGeminiMelodyPlaying={isGeminiMelodyPlaying}
          activeGeminiMelodyStep={activeGeminiMelodyStep}
          onToggleGeminiMelody={handleToggleGeminiMelody}
          onPluckChime={triggerChimeNote}
          onApplyAttunementOptics={handleApplyAttunementOptics}
          onSaveAttunementVariation={handleSaveAttunementVariation}
        />

        {/* Curated & User-Saved Mandala Variations */}
        <VariationsSection
          presets={allPresets}
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
          onSaveCustomPreset={handleSaveCustomPreset}
          onDeleteCustomPreset={handleDeleteCustomPreset}
          cloudSyncSlot={
            <CloudSanctuaryBar
              authReady={authReady}
              user={cloudUser}
              isSyncing={isCloudSyncing}
              syncError={cloudSyncError}
              syncNotice={cloudSyncNotice}
              lastSyncedLabel={lastCloudSyncedAt}
              motherDedication={motherDedication}
              daveTribute={daveTribute}
              customPresets={customPresets}
              onSignIn={handleCloudSignIn}
              onSignOut={handleCloudSignOut}
              onSyncNow={handleManualCloudSync}
            />
          }
        />

        {/* Bala Ganesha Cradle Lullaby & Crystal Chimes */}
        <LullabySection
          isLullabyPlaying={isLullabyPlaying}
          onToggleLullaby={handleToggleLullaby}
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
          <div className="flex flex-wrap items-center gap-5">
            <a href="#for-mother" className="hover:text-slate-200 transition-colors">
              Mother’s Sanctuary
            </a>
            <a href="#for-dave" className="hover:text-slate-200 transition-colors">
              For Dave (Peridot)
            </a>
            <a href="#cloud-sync" className="hover:text-slate-200 transition-colors">
              Cloud Backup
            </a>
            <a href="#lullaby" className="hover:text-slate-200 transition-colors">
              Cradle Lullaby
            </a>
            <a href="#geometry" className="hover:text-slate-200 transition-colors">
              Mirror Geometry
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
