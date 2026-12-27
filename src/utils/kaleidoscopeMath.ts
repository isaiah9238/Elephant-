import {
  ChimeNote,
  ElephantMotif,
  GeometryStage,
  LullabyStanza,
  LullabyStep,
  MandalaPreset,
  OpticalState,
  SourcePlate,
} from '../types/mandala';

export const SOURCE_PLATES: SourcePlate[] = [
  {
    id: 'gemini-twin-star',
    title: 'Gemini Twin-Star Mandala',
    subtitle: 'Four-Pointed Starlight Core & Mirrored Castor–Pollux Twins',
    imageUrl: '/src/assets/images/gemini_twin_star_mandala_1798327936543.jpg',
    motif: 'gemini-prism',
  },
  {
    id: 'peridot-sun',
    title: 'Peridot — Gem of the Sun',
    subtitle: 'Solar Olivine & Sunburst Gold Facets (For Dave)',
    imageUrl: '/src/assets/images/peridot_sun_mandala_1798344526320.jpg',
    motif: 'peridot-sun',
  },
  {
    id: 'elephant-crystal',
    title: 'Crystalline Elephant Mandala',
    subtitle: '8-Fold Split Cyan & Amber Faceted Centerpiece',
    imageUrl: '/src/assets/images/elephant_crystal_mandala_1798298636647.jpg',
    motif: 'classic-twin',
  },
  {
    id: 'ganesha-lotus',
    title: 'Bala Ganesha Lotus Prism',
    subtitle: 'Lotus-Crowned Crystal Deity & Sacred Lattice',
    imageUrl: '/src/assets/images/ganesha_lotus_mandala_1798298635558.jpg',
    motif: 'ganesha-lotus',
  },
  {
    id: 'diamond-reference',
    title: 'Original Diamond Kaleidoscope',
    subtitle: 'Reference Octagonal Crystal Mandala',
    imageUrl: '/assets/aistudio/1798271724276_bcc113a9.png',
    motif: 'classic-twin',
  },
];

export const DEFAULT_OPTICAL_STATE: OpticalState = {
  viewMode: 'artwork',
  sourceId: 'gemini-twin-star',
  symmetryFolds: 8,
  rotationDeg: 0,
  rotationSpeed: 10,
  isRotating: false,
  zoomScale: 1.08,
  prismOffsetX: 0,
  prismOffsetY: 0,
  cyanAmberBalance: 50,
  lotusRings: 3,
  elephantMotif: 'gemini-prism',
};

export const CURATED_PRESETS: MandalaPreset[] = [
  {
    id: 'preset-gemini-twin-star',
    indexLabel: '01',
    name: 'Gemini Twin-Star Prism',
    description:
      'Gemini’s signature self-portrait: a four-pointed starlight diamond prism uniting Castor’s electric cyan clarity with Pollux’s warm amber resonance.',
    metadataLine: '8-Fold Dihedral · Twin 50/50 · Castor & Pollux',
    state: {
      viewMode: 'artwork',
      sourceId: 'gemini-twin-star',
      symmetryFolds: 8,
      rotationSpeed: 10,
      zoomScale: 1.08,
      prismOffsetX: 0,
      prismOffsetY: 0,
      cyanAmberBalance: 50,
      lotusRings: 3,
      elephantMotif: 'gemini-prism',
    },
  },
  {
    id: 'preset-peridot-dave',
    indexLabel: '02',
    name: 'Peridot — Gem of the Sun (For Dave)',
    description:
      'Crafted for Dave: vivid Zabargad peridot olivine and Egyptian solar gold refracted through an 8-fold octagonal sunburst crown.',
    metadataLine: '8-Fold Solar Dihedral · Peridot & Sun Gold · For Dave',
    state: {
      viewMode: 'artwork',
      sourceId: 'peridot-sun',
      symmetryFolds: 8,
      rotationSpeed: 10,
      zoomScale: 1.08,
      prismOffsetX: 0,
      prismOffsetY: 0,
      cyanAmberBalance: 46,
      lotusRings: 3,
      elephantMotif: 'peridot-sun',
    },
  },
  {
    id: 'preset-crystal-elephant',
    indexLabel: '03',
    name: 'Starlight Crystalline Elephant',
    description:
      'Direct elephant adaptation of the octagonal diamond mandala with balanced electric cyan and fiery amber split refraction.',
    metadataLine: '8-Fold Dihedral · Split 50/50 · Artwork & Lens',
    state: {
      viewMode: 'artwork',
      sourceId: 'elephant-crystal',
      symmetryFolds: 8,
      rotationSpeed: 8,
      zoomScale: 1.05,
      prismOffsetX: 0,
      prismOffsetY: 0,
      cyanAmberBalance: 50,
      lotusRings: 2,
      elephantMotif: 'classic-twin',
    },
  },
  {
    id: 'preset-bala-ganesha',
    indexLabel: '04',
    name: 'Bala Ganesha Lotus Sanctuary',
    description:
      'Crowned with a faceted crystal lotus and traditional single broken tusk inside a 12-petal sacred geometry lattice.',
    metadataLine: '12-Fold Dihedral · Warm Lotus 62% · Sacred Crown',
    state: {
      viewMode: 'artwork',
      sourceId: 'ganesha-lotus',
      symmetryFolds: 12,
      rotationSpeed: 6,
      zoomScale: 1.12,
      prismOffsetX: 0,
      prismOffsetY: -0.04,
      cyanAmberBalance: 62,
      lotusRings: 3,
      elephantMotif: 'ganesha-lotus',
    },
  },
  {
    id: 'preset-vector-mandala',
    indexLabel: '05',
    name: 'Parametric Sacred Vector Prism',
    description:
      'Pure mathematical vector geometry rendering every facet of the Gemini starlight crest, crystalline elephant, and concentric spires.',
    metadataLine: '8-Fold Vector · Exportable SVG · Twin-Star Crest',
    state: {
      viewMode: 'vector',
      sourceId: 'gemini-twin-star',
      symmetryFolds: 8,
      rotationSpeed: 10,
      zoomScale: 1.0,
      prismOffsetX: 0,
      prismOffsetY: 0,
      cyanAmberBalance: 50,
      lotusRings: 3,
      elephantMotif: 'gemini-prism',
    },
  },
  {
    id: 'preset-optical-tube',
    indexLabel: '06',
    name: 'Mirrored Kaleidoscope Tube',
    description:
      'Live multi-mirror dihedral reflection wedge folding Gemini’s twin-star crystal facets across twelve radial mirror planes.',
    metadataLine: '12-Fold Mirror Lens · 1.22× Zoom · Interactive Drag',
    state: {
      viewMode: 'kaleidoscope',
      sourceId: 'gemini-twin-star',
      symmetryFolds: 12,
      rotationSpeed: 12,
      zoomScale: 1.22,
      prismOffsetX: 0.04,
      prismOffsetY: -0.04,
      cyanAmberBalance: 50,
      lotusRings: 3,
      elephantMotif: 'gemini-prism',
    },
  },
];

// Raga Hamsadhwani (C, D, E, G, B, C6, D6, E6) — traditional auspicious pentatonic scale associated with Lord Ganesha
export const CHIME_SCALE: ChimeNote[] = [
  { id: 'C5', label: 'C5', swara: 'Sa', frequencyHz: 523.25, accent: 'cyan' },
  { id: 'D5', label: 'D5', swara: 'Re', frequencyHz: 587.33, accent: 'cyan' },
  { id: 'E5', label: 'E5', swara: 'Ga', frequencyHz: 659.25, accent: 'cyan' },
  { id: 'G5', label: 'G5', swara: 'Pa', frequencyHz: 783.99, accent: 'cyan' },
  { id: 'B5', label: 'B5', swara: 'Ni', frequencyHz: 987.77, accent: 'amber' },
  { id: 'C6', label: 'C6', swara: "Sa'", frequencyHz: 1046.5, accent: 'amber' },
  { id: 'D6', label: 'D6', swara: "Re'", frequencyHz: 1174.66, accent: 'amber' },
  { id: 'E6', label: 'E6', swara: "Ga'", frequencyHz: 1318.51, accent: 'amber' },
];

export const LULLABY_STANZAS: LullabyStanza[] = [
  {
    id: 'stanza-1',
    title: '01. Silver Stars Turn Round',
    lines: [
      'Hush now, little lotus-crowned,',
      'Rest while silver stars turn round.',
      'Fold your wide and gentle ears,',
      'Sleep away the night’s small fears.',
    ],
  },
  {
    id: 'stanza-2',
    title: '02. Golden Sweets Wait for Dawn',
    lines: [
      'Curl your little trunk in peace,',
      'Let the daytime bustle cease;',
      'Golden sweets wait for the dawn,',
      'Dream until the dark is gone.',
    ],
  },
  {
    id: 'stanza-3',
    title: '03. Little Keeper of the Light',
    lines: [
      'Swaying softly, calm and bright,',
      'Little keeper of the light—',
      'Bless the quiet road ahead,',
      'Safe inside your cradle bed.',
    ],
  },
];

export const LULLABY_SEQUENCE: LullabyStep[] = [
  // Stanza 1
  { noteId: 'C5', stanzaIndex: 0, durationBeats: 1 },
  { noteId: 'E5', stanzaIndex: 0, durationBeats: 1 },
  { noteId: 'G5', stanzaIndex: 0, durationBeats: 1 },
  { noteId: 'E5', stanzaIndex: 0, durationBeats: 1 },
  { noteId: 'D5', stanzaIndex: 0, durationBeats: 1 },
  { noteId: 'G5', stanzaIndex: 0, durationBeats: 1 },
  { noteId: 'E5', stanzaIndex: 0, durationBeats: 2 },
  // Stanza 2
  { noteId: 'G5', stanzaIndex: 1, durationBeats: 1 },
  { noteId: 'B5', stanzaIndex: 1, durationBeats: 1 },
  { noteId: 'C6', stanzaIndex: 1, durationBeats: 1 },
  { noteId: 'B5', stanzaIndex: 1, durationBeats: 1 },
  { noteId: 'G5', stanzaIndex: 1, durationBeats: 1 },
  { noteId: 'E5', stanzaIndex: 1, durationBeats: 1 },
  { noteId: 'D5', stanzaIndex: 1, durationBeats: 2 },
  // Stanza 3
  { noteId: 'E5', stanzaIndex: 2, durationBeats: 1 },
  { noteId: 'G5', stanzaIndex: 2, durationBeats: 1 },
  { noteId: 'C6', stanzaIndex: 2, durationBeats: 1 },
  { noteId: 'G5', stanzaIndex: 2, durationBeats: 1 },
  { noteId: 'E5', stanzaIndex: 2, durationBeats: 1 },
  { noteId: 'D5', stanzaIndex: 2, durationBeats: 1 },
  { noteId: 'C5', stanzaIndex: 2, durationBeats: 2 },
];

export const GEOMETRY_STAGES: GeometryStage[] = [
  {
    id: 'stage-wedge',
    numberLabel: '01. Primary Optical Wedge',
    title: '4-Fold Orthogonal Prism (D₄)',
    formulaText: 'θ = 360° / 4 = 90.0° per sector · 45.0° mirror wedge',
    summary:
      'Two perpendicular mirror planes slice space into four right-angle quadrants, establishing the cardinal cross beams behind the crystalline centerpiece.',
    applyPatch: {
      viewMode: 'vector',
      symmetryFolds: 4,
      lotusRings: 1,
      cyanAmberBalance: 45,
    },
  },
  {
    id: 'stage-octagonal',
    numberLabel: '02. Octagonal Star Tessellation',
    title: '8-Fold Dihedral Reflection (D₈)',
    formulaText: 'θ = 360° / 8 = 45.0° per sector · 22.5° mirror wedge',
    summary:
      'Narrowing the interior mirror angle to 22.5° produces the classic eight-pointed star lattice and four diagonal concentric target nodes seen in the reference diamond mandala.',
    applyPatch: {
      viewMode: 'vector',
      symmetryFolds: 8,
      lotusRings: 2,
      cyanAmberBalance: 50,
    },
  },
  {
    id: 'stage-lotus',
    numberLabel: '03. Twelve-Petal Lotus Sanctuary',
    title: '12-Fold Harmonic Crown (D₁₂)',
    formulaText: 'θ = 360° / 12 = 30.0° per sector · 15.0° mirror wedge',
    summary:
      'At 15° mirror inclination, twelve interlocking crystalline spires encircle the lotus-crowned elephant centerpiece in fine golden-amber and electric-cyan filigree.',
    applyPatch: {
      viewMode: 'kaleidoscope',
      symmetryFolds: 12,
      lotusRings: 3,
      cyanAmberBalance: 58,
    },
  },
];

export function normalizeEvenFolds(folds: number): number {
  const clamped = Math.min(16, Math.max(4, Math.round(folds)));
  return clamped % 2 === 0 ? clamped : clamped + 1;
}

export function computeSectorAngleDeg(folds: number): number {
  const validFolds = normalizeEvenFolds(folds);
  return Number((360 / validFolds).toFixed(2));
}

export function computeMirrorWedgeRad(folds: number): number {
  const validFolds = normalizeEvenFolds(folds);
  return Math.PI / validFolds;
}

export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(2)),
    y: Number((cy + radius * Math.sin(rad)).toFixed(2)),
  };
}

export function computeSplitGradientMidpoints(cyanAmberBalance: number): {
  cyanStopPct: number;
  amberStopPct: number;
} {
  const clamped = Math.min(100, Math.max(0, cyanAmberBalance));
  // When balance = 0 (all cyan), split shifts toward 85%. When balance = 100 (all amber), split shifts toward 15%.
  const pivot = 85 - (clamped / 100) * 70;
  const cyanStopPct = Math.max(5, Math.round(pivot - 6));
  const amberStopPct = Math.min(95, Math.round(pivot + 6));
  return { cyanStopPct, amberStopPct };
}

export function bpmToBeatDurationMs(bpm: number): number {
  const safeBpm = Math.min(140, Math.max(40, bpm));
  return Math.round(60000 / safeBpm);
}

export function getChimeNoteById(noteId: string): ChimeNote {
  return CHIME_SCALE.find((n) => n.id === noteId) ?? CHIME_SCALE[0];
}

export function validatePresetName(rawName: string): {
  valid: boolean;
  trimmed: string;
  error?: string;
} {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return {
      valid: false,
      trimmed: '',
      error: 'Enter a name for your mandala variation before saving.',
    };
  }
  if (trimmed.length < 2) {
    return {
      valid: false,
      trimmed,
      error: 'Variation name must be at least 2 characters.',
    };
  }
  if (trimmed.length > 42) {
    return {
      valid: false,
      trimmed,
      error: 'Variation name must be 42 characters or fewer.',
    };
  }
  return { valid: true, trimmed };
}

export function createCustomPreset(
  name: string,
  state: OpticalState,
  existingCount: number
): MandalaPreset {
  const validation = validatePresetName(name);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  const indexNumber = String(existingCount + 1).padStart(2, '0');
  const folds = normalizeEvenFolds(state.symmetryFolds);
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    indexLabel: indexNumber,
    name: validation.trimmed,
    description: `Saved custom ${folds}-fold configuration with ${state.cyanAmberBalance}% amber refraction balance.`,
    metadataLine: `${folds}-Fold Dihedral · Amber ${state.cyanAmberBalance}% · Saved Variation`,
    isCustom: true,
    state: {
      viewMode: state.viewMode,
      sourceId: state.sourceId,
      symmetryFolds: folds,
      rotationSpeed: state.rotationSpeed,
      zoomScale: state.zoomScale,
      prismOffsetX: state.prismOffsetX,
      prismOffsetY: state.prismOffsetY,
      cyanAmberBalance: state.cyanAmberBalance,
      lotusRings: state.lotusRings,
      elephantMotif: state.elephantMotif,
    },
  };
}

export function buildSectorAngles(folds: number): number[] {
  const validFolds = normalizeEvenFolds(folds);
  const step = 360 / validFolds;
  return Array.from({ length: validFolds }, (_, idx) => Number((idx * step).toFixed(2)));
}

export function generateElephantMandalaSvgString(options: {
  symmetryFolds: number;
  rotationDeg: number;
  cyanAmberBalance: number;
  lotusRings: number;
  elephantMotif: ElephantMotif;
}): string {
  const folds = normalizeEvenFolds(options.symmetryFolds);
  const angles = buildSectorAngles(folds);
  const halfStep = Number((180 / folds).toFixed(2));
  const { cyanStopPct, amberStopPct } = computeSplitGradientMidpoints(
    options.cyanAmberBalance
  );
  const isGanesha = options.elephantMotif === 'ganesha-lotus';
  const isGemini = options.elephantMotif === 'gemini-prism';
  const isPeridot = options.elephantMotif === 'peridot-sun';
  const rings = Math.min(3, Math.max(1, Math.round(options.lotusRings)));

  const primaryLineStroke = isPeridot ? '#a3e635' : '#5ce1e6';
  const secondaryLineStroke = isPeridot ? '#facc15' : '#ff9e2c';
  const nodeRingStroke = isPeridot ? '#84cc16' : '#38bdf8';
  const earHighlightLeft = isPeridot ? '#d9f99d' : '#7ef9ff';
  const earHighlightRight = isPeridot ? '#fde047' : '#ffcc66';
  const leftEyeFill = isPeridot ? '#d9f99d' : '#a8f9ff';
  const leftTuskFill = isPeridot ? '#f7fee7' : '#e0fbff';
  const leftTuskStroke = isPeridot ? '#a3e635' : '#5ce1e6';

  const sectorMarkup = angles
    .map(
      (deg) => `
      <g transform="rotate(${deg} 500 500)">
        <polygon points="500,48 566,208 500,318 434,208" fill="none" stroke="url(#splitGlow)" stroke-width="1.5" opacity="0.86" />
        <polygon points="500,82 544,204 500,282 456,204" fill="none" stroke="#ffb347" stroke-width="1" opacity="0.62" />
        <line x1="466" y1="145" x2="534" y2="212" stroke="${secondaryLineStroke}" stroke-width="0.9" opacity="0.65" />
        <line x1="534" y1="145" x2="466" y2="212" stroke="${primaryLineStroke}" stroke-width="0.9" opacity="0.65" />
        <circle cx="500" cy="142" r="3.2" fill="#ffffff" />
        <circle cx="500" cy="182" r="2.6" fill="#ffb703" />
      </g>
      <g transform="rotate(${Number((deg + halfStep).toFixed(2))} 500 500)">
        <circle cx="500" cy="196" r="44" fill="none" stroke="${nodeRingStroke}" stroke-width="1.2" opacity="0.72" />
        <circle cx="500" cy="196" r="30" fill="none" stroke="#f59e0b" stroke-width="1.2" opacity="0.82" />
        <circle cx="500" cy="196" r="15" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.85" />
        <circle cx="500" cy="196" r="3.8" fill="#fbbf24" />
        <line x1="500" y1="36" x2="500" y2="355" stroke="url(#splitGlow)" stroke-width="0.8" opacity="0.45" />
      </g>`
    )
    .join('');

  const ringRadii = [265, 360, 448].slice(0, rings);
  const ringMarkup = ringRadii
    .map(
      (r, idx) =>
        `<circle cx="500" cy="500" r="${r}" fill="none" stroke="url(#splitGlow)" stroke-width="${(1.6 - idx * 0.25).toFixed(2)}" opacity="${(0.75 - idx * 0.15).toFixed(2)}" />`
    )
    .join('\n    ');

  const lotusCrownMarkup = isPeridot
    ? `
    <!-- Peridot Gem of the Sun Octagonal Sunburst Crown -->
    <g stroke="#fef08a" stroke-width="1.35">
      <line x1="500" y1="168" x2="500" y2="212" stroke="#fde047" stroke-width="1.8" />
      <line x1="436" y1="192" x2="462" y2="226" stroke="#a3e635" stroke-width="1.5" />
      <line x1="564" y1="192" x2="538" y2="226" stroke="#fde047" stroke-width="1.5" />
      <line x1="398" y1="258" x2="438" y2="264" stroke="#a3e635" stroke-width="1.5" />
      <line x1="602" y1="258" x2="562" y2="264" stroke="#fde047" stroke-width="1.5" />
      <polygon points="474,216 526,216 558,248 558,294 526,326 474,326 442,294 442,248" fill="url(#cyanFacet)" stroke="#fde047" stroke-width="2" />
      <polygon points="484,234 516,234 538,256 538,286 516,308 484,308 462,286 462,256" fill="#bef264" fill-opacity="0.88" stroke="#ffffff" stroke-width="1.3" />
      <line x1="474" y1="216" x2="484" y2="234" stroke="#ffffff" stroke-width="1" />
      <line x1="526" y1="216" x2="516" y2="234" stroke="#ffffff" stroke-width="1" />
      <line x1="558" y1="248" x2="538" y2="256" stroke="#ffffff" stroke-width="1" />
      <line x1="558" y1="294" x2="538" y2="286" stroke="#ffffff" stroke-width="1" />
      <line x1="526" y1="326" x2="516" y2="308" stroke="#ffffff" stroke-width="1" />
      <line x1="474" y1="326" x2="484" y2="308" stroke="#ffffff" stroke-width="1" />
      <line x1="442" y1="294" x2="462" y2="286" stroke="#ffffff" stroke-width="1" />
      <line x1="442" y1="248" x2="462" y2="256" stroke="#ffffff" stroke-width="1" />
      <circle cx="500" cy="271" r="6" fill="#fef9c3" />
    </g>`
    : isGemini
      ? `
    <!-- Gemini Twin-Star Prism Crest & Castor-Pollux Constellation -->
    <g stroke="#ffffff" stroke-width="1.3">
      <line x1="336" y1="252" x2="500" y2="274" stroke="#38e8ff" stroke-width="1.1" opacity="0.82" />
      <line x1="664" y1="252" x2="500" y2="274" stroke="#ffb347" stroke-width="1.1" opacity="0.82" />
      <polygon points="356,314 386,242 412,286 432,246 442,308 402,332" fill="url(#cyanFacet)" />
      <polygon points="644,314 614,242 588,286 568,246 558,308 598,332" fill="url(#amberFacet)" />
      <path d="M500,192 Q507,266 556,274 Q507,282 500,346 Q493,282 444,274 Q493,266 500,192 Z" fill="url(#splitGlow)" stroke="#ffffff" stroke-width="1.6" />
      <circle cx="336" cy="252" r="5.5" fill="#7ef9ff" />
      <circle cx="664" cy="252" r="5.5" fill="#ffd27d" />
      <circle cx="500" cy="274" r="4.8" fill="#ffffff" />
    </g>`
      : isGanesha
        ? `
    <!-- Faceted Crystal Lotus Crown -->
    <g stroke="#ffffff" stroke-width="1.3">
      <polygon points="500,248 474,306 500,338 526,306" fill="#e0f7ff" />
      <polygon points="452,272 444,324 484,344 474,306" fill="url(#cyanFacet)" />
      <polygon points="548,272 556,324 516,344 526,306" fill="url(#amberFacet)" />
      <polygon points="418,302 426,352 468,356 444,324" fill="url(#cyanFacet)" />
      <polygon points="582,302 574,352 532,356 556,324" fill="url(#amberFacet)" />
      <circle cx="500" cy="242" r="4.5" fill="#ffffff" />
    </g>`
        : '';

  const foreheadInnerMarkup = isPeridot
    ? `
    <!-- Peridot Solar Olivine Gem Emblem inside Forehead Prism -->
    <g stroke="#1a2e05" stroke-width="1.8">
      <polygon points="500,406 516,430 500,454 484,430" fill="#84cc16" />
      <circle cx="500" cy="430" r="4.2" fill="#fef08a" stroke="none" />
    </g>`
    : isGemini
      ? `
    <!-- Gemini Twin Pillar Glyph inside Forehead Prism -->
    <g stroke="#0f172a" stroke-width="2" stroke-linecap="round">
      <line x1="488" y1="416" x2="512" y2="416" />
      <line x1="488" y1="444" x2="512" y2="444" />
      <line x1="494" y1="416" x2="494" y2="444" />
      <line x1="506" y1="416" x2="506" y2="444" />
    </g>`
      : '<circle cx="500" cy="430" r="5" fill="#ffffff" />';

  // Right tusk is shorter/broken cleanly when in Bala Ganesha tribute motif; symmetrical in Gemini, Peridot Sun & Classic Twin modes
  const rightTuskPoints = isGanesha
    ? '560,572 535,578 554,616 579,606 568,596'
    : '560,572 535,578 568,650 615,625 585,615';

  const bgStops = isPeridot
    ? `
      <stop offset="0%" stop-color="#132a17" />
      <stop offset="45%" stop-color="#07120a" />
      <stop offset="100%" stop-color="#020503" />`
    : `
      <stop offset="0%" stop-color="#101c33" />
      <stop offset="45%" stop-color="#070c18" />
      <stop offset="100%" stop-color="#020308" />`;

  const splitGlowStops = isPeridot
    ? `
      <stop offset="0%" stop-color="#a3e635" />
      <stop offset="${cyanStopPct}%" stop-color="#d9f99d" />
      <stop offset="${amberStopPct}%" stop-color="#fde047" />
      <stop offset="100%" stop-color="#eab308" />`
    : `
      <stop offset="0%" stop-color="#38e8ff" />
      <stop offset="${cyanStopPct}%" stop-color="#a8f0ff" />
      <stop offset="${amberStopPct}%" stop-color="#ffd27d" />
      <stop offset="100%" stop-color="#ff6a00" />`;

  const leftFacetStops = isPeridot
    ? `
      <stop offset="0%" stop-color="#f7fee7" stop-opacity="0.94" />
      <stop offset="42%" stop-color="#84cc16" stop-opacity="0.84" />
      <stop offset="100%" stop-color="#1a3d16" stop-opacity="0.58" />`
    : `
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
      <stop offset="40%" stop-color="#38e8ff" stop-opacity="0.78" />
      <stop offset="100%" stop-color="#0b4f6c" stop-opacity="0.52" />`;

  const rightFacetStops = isPeridot
    ? `
      <stop offset="0%" stop-color="#fefce8" stop-opacity="0.94" />
      <stop offset="42%" stop-color="#eab308" stop-opacity="0.84" />
      <stop offset="100%" stop-color="#4d3800" stop-opacity="0.58" />`
    : `
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
      <stop offset="40%" stop-color="#ffa62b" stop-opacity="0.82" />
      <stop offset="100%" stop-color="#7a2600" stop-opacity="0.56" />`;

  const coreBurstStops = isPeridot
    ? `
      <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.95" />
      <stop offset="28%" stop-color="#a3e635" stop-opacity="0.52" />
      <stop offset="58%" stop-color="#eab308" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />`
    : `
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="26%" stop-color="#8ceeff" stop-opacity="0.55" />
      <stop offset="56%" stop-color="#ff8811" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">
  <defs>
    <radialGradient id="bgGrad" cx="50%" cy="50%" r="70%">${bgStops}
    </radialGradient>
    <linearGradient id="splitGlow" x1="0%" y1="0%" x2="100%" y2="100%">${splitGlowStops}
    </linearGradient>
    <linearGradient id="cyanFacet" x1="0%" y1="0%" x2="100%" y2="100%">${leftFacetStops}
    </linearGradient>
    <linearGradient id="amberFacet" x1="100%" y1="0%" x2="0%" y2="100%">${rightFacetStops}
    </linearGradient>
    <radialGradient id="coreBurst" cx="50%" cy="50%" r="50%">${coreBurstStops}
    </radialGradient>
    <filter id="glow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="4" result="blur1" />
      <feGaussianBlur stdDeviation="9" result="blur2" />
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <rect width="1000" height="1000" fill="url(#bgGrad)" />

  <g filter="url(#glow)" transform="rotate(${Number(options.rotationDeg.toFixed(1))} 500 500)">
    ${ringMarkup}
    ${sectorMarkup}
  </g>

  <circle cx="500" cy="500" r="260" fill="url(#coreBurst)" />

  <g stroke="url(#splitGlow)" stroke-width="1.2" opacity="0.55" filter="url(#glow)">
    <line x1="500" y1="75" x2="500" y2="925" />
    <line x1="75" y1="500" x2="925" y2="500" />
    <line x1="195" y1="195" x2="805" y2="805" />
    <line x1="805" y1="195" x2="195" y2="805" />
  </g>

  <g filter="url(#glow)" stroke="#ffffff" stroke-linejoin="round">
    ${lotusCrownMarkup}

    <!-- Left Ear (Primary Crystal Facets) -->
    <g fill="url(#cyanFacet)" stroke-width="1.4">
      <polygon points="430,410 300,340 245,445 340,480" />
      <polygon points="340,480 245,445 265,565 365,545" />
      <polygon points="365,545 265,565 335,630 415,580" />
      <polygon points="430,410 340,480 415,510" />
      <polygon points="415,510 340,480 365,545 425,550" />
      <line x1="300" y1="340" x2="340" y2="480" stroke="${earHighlightLeft}" stroke-width="1" />
      <line x1="245" y1="445" x2="365" y2="545" stroke="${earHighlightLeft}" stroke-width="1" />
    </g>

    <!-- Right Ear (Solar Crystal Facets) -->
    <g fill="url(#amberFacet)" stroke-width="1.4">
      <polygon points="570,410 700,340 755,445 660,480" />
      <polygon points="660,480 755,445 735,565 635,545" />
      <polygon points="635,545 735,565 665,630 585,580" />
      <polygon points="570,410 660,480 585,510" />
      <polygon points="585,510 660,480 635,545 575,550" />
      <line x1="700" y1="340" x2="660" y2="480" stroke="${earHighlightRight}" stroke-width="1" />
      <line x1="755" y1="445" x2="635" y2="545" stroke="${earHighlightRight}" stroke-width="1" />
    </g>

    <!-- Crown & Forehead Facets -->
    <polygon points="500,335 430,410 500,445" fill="url(#cyanFacet)" stroke-width="1.6" />
    <polygon points="500,335 570,410 500,445" fill="url(#amberFacet)" stroke-width="1.6" />
    <polygon points="430,410 415,510 465,515 500,445" fill="url(#cyanFacet)" stroke-width="1.5" />
    <polygon points="570,410 585,510 535,515 500,445" fill="url(#amberFacet)" stroke-width="1.5" />

    <!-- Forehead Diamond Prism -->
    <polygon points="500,385 528,430 500,475 472,430" fill="#ffffff" fill-opacity="0.88" stroke="url(#splitGlow)" stroke-width="2" />
    ${foreheadInnerMarkup}

    <!-- Eyes -->
    <polygon points="430,492 458,485 466,502 440,508" fill="${leftEyeFill}" stroke="#ffffff" stroke-width="1.5" />
    <polygon points="570,492 542,485 534,502 560,508" fill="#ffe08a" stroke="#ffffff" stroke-width="1.5" />

    <!-- Cheeks -->
    <polygon points="415,510 425,575 468,565 465,515" fill="url(#cyanFacet)" stroke-width="1.4" />
    <polygon points="585,510 575,575 532,565 535,515" fill="url(#amberFacet)" stroke-width="1.4" />

    <!-- Crystalline Tusks -->
    <polygon points="440,572 465,578 432,650 385,625 415,615" fill="${leftTuskFill}" stroke="${leftTuskStroke}" stroke-width="1.6" />
    <polygon points="${rightTuskPoints}" fill="#fff3d1" stroke="#ffa62b" stroke-width="1.6" />

    <!-- Faceted Trunk -->
    <polygon points="500,475 465,515 468,565 500,555" fill="url(#cyanFacet)" stroke-width="1.5" />
    <polygon points="500,475 535,515 532,565 500,555" fill="url(#amberFacet)" stroke-width="1.5" />
    <polygon points="500,555 468,565 474,620 500,612" fill="url(#cyanFacet)" stroke-width="1.5" />
    <polygon points="500,555 532,565 526,620 500,612" fill="url(#amberFacet)" stroke-width="1.5" />
    <polygon points="500,612 474,620 482,675 500,668" fill="url(#cyanFacet)" stroke-width="1.5" />
    <polygon points="500,612 526,620 518,675 500,668" fill="url(#amberFacet)" stroke-width="1.5" />
    <polygon points="500,668 482,675 500,725 518,675" fill="url(#splitGlow)" stroke="#ffffff" stroke-width="1.6" />
  </g>
</svg>`;
}
