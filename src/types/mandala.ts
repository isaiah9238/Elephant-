export type ViewMode = 'artwork' | 'kaleidoscope' | 'vector' | 'compare';

export type SourcePlateId =
  | 'gemini-twin-star'
  | 'peridot-sun'
  | 'elephant-crystal'
  | 'ganesha-lotus'
  | 'diamond-reference';

export type ElephantMotif =
  | 'gemini-prism'
  | 'peridot-sun'
  | 'ganesha-lotus'
  | 'classic-twin';

export interface SourcePlate {
  id: SourcePlateId;
  title: string;
  subtitle: string;
  imageUrl: string;
  motif: ElephantMotif;
}

export interface OpticalState {
  viewMode: ViewMode;
  sourceId: SourcePlateId;
  symmetryFolds: number; // 4 to 16 (even dihedral folds)
  rotationDeg: number; // 0 to 360
  rotationSpeed: number; // degrees per second, 0 to 36
  isRotating: boolean;
  zoomScale: number; // 0.75 to 1.85
  prismOffsetX: number; // -0.35 to 0.35 normalized
  prismOffsetY: number; // -0.35 to 0.35 normalized
  cyanAmberBalance: number; // 0 (pure cyan) to 100 (pure amber), 50 = balanced split
  lotusRings: number; // 1 to 3 concentric sacred rings
  elephantMotif: ElephantMotif;
}

export interface MandalaPreset {
  id: string;
  indexLabel: string;
  name: string;
  description: string;
  metadataLine: string;
  isCustom?: boolean;
  state: Omit<OpticalState, 'isRotating' | 'rotationDeg'> & {
    rotationDeg?: number;
  };
}

export interface ChimeNote {
  id: string;
  label: string;
  swara: string;
  frequencyHz: number;
  accent: 'cyan' | 'amber';
}

export interface LullabyStep {
  noteId: string;
  stanzaIndex: number;
  durationBeats: number;
}

export interface LullabyStanza {
  id: string;
  title: string;
  lines: string[];
}

export interface GeometryStage {
  id: string;
  numberLabel: string;
  title: string;
  formulaText: string;
  summary: string;
  applyPatch: Partial<OpticalState>;
}

export interface GeminiOpticalPatch {
  viewMode: ViewMode;
  sourceId: SourcePlateId;
  symmetryFolds: number;
  cyanAmberBalance: number;
  lotusRings: number;
  rotationSpeed: number;
  elephantMotif: ElephantMotif;
}

export interface GeminiAttunement {
  id: string;
  prompt: string;
  presetName: string;
  reflection: string;
  verseTitle: string;
  verseLines: string[];
  melodyNoteIds: string[];
  bpm: number;
  opticalPatch: GeminiOpticalPatch;
  isSignature?: boolean;
}

export type SleepTimerMinutes = 0 | 10 | 20 | 30;

export interface MotherDedication {
  recipient: string;
  headline: string;
  message: string;
  blessingLines: string[];
  signature: string;
}

export interface BreathPhaseState {
  phase: 'inhale' | 'hold' | 'exhale';
  cueText: string;
  scaleFactor: number; // 1.0 to 1.18 smooth halo expansion
  secondsLeftInPhase: number;
}

export interface DavePeridotTribute {
  recipient: string;
  headline: string;
  message: string;
  solarVerseLines: string[];
  melodyNoteIds: string[];
  bpm: number;
  signature: string;
}
