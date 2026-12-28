import {
  DavePeridotTribute,
  ElephantMotif,
  MandalaPreset,
  MotherDedication,
  SourcePlateId,
  ViewMode,
} from '../types/mandala';
import { DEFAULT_DAVE_PERIDOT_TRIBUTE } from './davePeridot';
import { normalizeEvenFolds } from './kaleidoscopeMath';
import { DEFAULT_MOTHER_DEDICATION } from './motherSanctuary';

/**
 * Exact constants synchronized verbatim with firebase-blueprint.json and firestore.rules
 */
export const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const DOC_ID_MAX_LENGTH = 128;

export const RECIPIENT_MAX_LENGTH = 48;
export const HEADLINE_MIN_LENGTH = 2;
export const HEADLINE_MAX_LENGTH = 64;
export const MESSAGE_MIN_LENGTH = 8;
export const MESSAGE_MAX_LENGTH = 480;
export const SIGNATURE_MAX_LENGTH = 48;
export const VERSE_LINE_MAX_LENGTH = 120;
export const VERSE_LIST_MAX_ITEMS = 4;

export const VARIATION_NAME_MIN_LENGTH = 2;
export const VARIATION_NAME_MAX_LENGTH = 42;
export const VARIATION_DESC_MIN_LENGTH = 2;
export const VARIATION_DESC_MAX_LENGTH = 360;
export const VARIATION_META_MIN_LENGTH = 2;
export const VARIATION_META_MAX_LENGTH = 120;
export const VARIATION_INDEX_MAX_LENGTH = 8;

export const ALLOWED_MELODY_NOTES = [
  'C5',
  'D5',
  'E5',
  'G5',
  'B5',
  'C6',
  'D6',
  'E6',
] as const;

export const ALLOWED_VIEW_MODES: readonly ViewMode[] = [
  'artwork',
  'kaleidoscope',
  'vector',
  'compare',
];

export const ALLOWED_SOURCE_IDS: readonly SourcePlateId[] = [
  'gemini-twin-star',
  'peridot-sun',
  'elephant-crystal',
  'ganesha-lotus',
  'diamond-reference',
];

export const ALLOWED_ELEPHANT_MOTIFS: readonly ElephantMotif[] = [
  'gemini-prism',
  'peridot-sun',
  'ganesha-lotus',
  'classic-twin',
];

export interface UserSanctuaryRecord {
  ownerId: string;
  motherRecipient: string;
  motherHeadline: string;
  motherMessage: string;
  motherBlessingLines: string[];
  motherSignature: string;
  daveRecipient: string;
  daveHeadline: string;
  daveMessage: string;
  daveSolarVerseLines: string[];
  daveMelodyNoteIds: string[];
  daveBpm: number;
  daveSignature: string;
}

export interface SavedVariationRecord {
  ownerId: string;
  name: string;
  description: string;
  metadataLine: string;
  indexLabel: string;
  viewMode: ViewMode;
  sourceId: SourcePlateId;
  elephantMotif: ElephantMotif;
  symmetryFolds: number;
  rotationDeg: number;
  rotationSpeed: number;
  zoomScale: number;
  prismOffsetX: number;
  prismOffsetY: number;
  cyanAmberBalance: number;
  lotusRings: number;
}

export function isValidFirestoreId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= DOC_ID_MAX_LENGTH &&
    VALID_DOC_ID_REGEX.test(id)
  );
}

function clampBoundedString(
  raw: string,
  minLen: number,
  maxLen: number,
  fallback: string
): string {
  const trimmed = raw.trim().slice(0, maxLen);
  if (trimmed.length < minLen) {
    return fallback.slice(0, maxLen);
  }
  return trimmed;
}

function sanitizeVerseLines(lines: string[], fallbackLines: string[]): string[] {
  const cleaned = lines
    .filter((line): line is string => typeof line === 'string')
    .map((line) => line.trim().slice(0, VERSE_LINE_MAX_LENGTH))
    .filter((line) => line.length >= 1)
    .slice(0, VERSE_LIST_MAX_ITEMS);
  return cleaned.length >= 1 ? cleaned : fallbackLines.slice(0, VERSE_LIST_MAX_ITEMS);
}

function sanitizeMelodyNotes(notes: string[], fallbackNotes: string[]): string[] {
  const allowedSet = new Set<string>(ALLOWED_MELODY_NOTES);
  const cleaned = notes
    .filter((note): note is string => typeof note === 'string' && allowedSet.has(note))
    .slice(0, 8);
  return cleaned.length >= 4 ? cleaned : fallbackNotes.slice(0, 8);
}

export function buildSanctuaryFirestorePayload(
  ownerId: string,
  mother: MotherDedication,
  dave: DavePeridotTribute
): UserSanctuaryRecord {
  const roundedBpm = Math.min(
    96,
    Math.max(52, Math.round(Number.isFinite(dave.bpm) ? dave.bpm : 76))
  );

  return {
    ownerId: ownerId.trim().slice(0, DOC_ID_MAX_LENGTH),
    motherRecipient: clampBoundedString(
      mother.recipient,
      1,
      RECIPIENT_MAX_LENGTH,
      DEFAULT_MOTHER_DEDICATION.recipient
    ),
    motherHeadline: clampBoundedString(
      mother.headline,
      HEADLINE_MIN_LENGTH,
      HEADLINE_MAX_LENGTH,
      DEFAULT_MOTHER_DEDICATION.headline
    ),
    motherMessage: clampBoundedString(
      mother.message,
      MESSAGE_MIN_LENGTH,
      MESSAGE_MAX_LENGTH,
      DEFAULT_MOTHER_DEDICATION.message
    ),
    motherBlessingLines: sanitizeVerseLines(
      mother.blessingLines,
      DEFAULT_MOTHER_DEDICATION.blessingLines
    ),
    motherSignature: clampBoundedString(
      mother.signature,
      1,
      SIGNATURE_MAX_LENGTH,
      DEFAULT_MOTHER_DEDICATION.signature
    ),
    daveRecipient: clampBoundedString(
      dave.recipient,
      1,
      RECIPIENT_MAX_LENGTH,
      DEFAULT_DAVE_PERIDOT_TRIBUTE.recipient
    ),
    daveHeadline: clampBoundedString(
      dave.headline,
      HEADLINE_MIN_LENGTH,
      HEADLINE_MAX_LENGTH,
      DEFAULT_DAVE_PERIDOT_TRIBUTE.headline
    ),
    daveMessage: clampBoundedString(
      dave.message,
      MESSAGE_MIN_LENGTH,
      MESSAGE_MAX_LENGTH,
      DEFAULT_DAVE_PERIDOT_TRIBUTE.message
    ),
    daveSolarVerseLines: sanitizeVerseLines(
      dave.solarVerseLines,
      DEFAULT_DAVE_PERIDOT_TRIBUTE.solarVerseLines
    ),
    daveMelodyNoteIds: sanitizeMelodyNotes(
      dave.melodyNoteIds,
      DEFAULT_DAVE_PERIDOT_TRIBUTE.melodyNoteIds
    ),
    daveBpm: roundedBpm,
    daveSignature: clampBoundedString(
      dave.signature,
      1,
      SIGNATURE_MAX_LENGTH,
      DEFAULT_DAVE_PERIDOT_TRIBUTE.signature
    ),
  };
}

export function parseSanctuaryFromFirestore(data: Record<string, unknown>): {
  mother: MotherDedication;
  dave: DavePeridotTribute;
} {
  const mother: MotherDedication = {
    recipient:
      typeof data.motherRecipient === 'string' && data.motherRecipient.trim()
        ? data.motherRecipient.trim().slice(0, RECIPIENT_MAX_LENGTH)
        : DEFAULT_MOTHER_DEDICATION.recipient,
    headline:
      typeof data.motherHeadline === 'string' && data.motherHeadline.trim().length >= 2
        ? data.motherHeadline.trim().slice(0, HEADLINE_MAX_LENGTH)
        : DEFAULT_MOTHER_DEDICATION.headline,
    message:
      typeof data.motherMessage === 'string' && data.motherMessage.trim().length >= 8
        ? data.motherMessage.trim().slice(0, MESSAGE_MAX_LENGTH)
        : DEFAULT_MOTHER_DEDICATION.message,
    blessingLines: Array.isArray(data.motherBlessingLines)
      ? sanitizeVerseLines(
          data.motherBlessingLines as string[],
          DEFAULT_MOTHER_DEDICATION.blessingLines
        )
      : DEFAULT_MOTHER_DEDICATION.blessingLines,
    signature:
      typeof data.motherSignature === 'string' && data.motherSignature.trim()
        ? data.motherSignature.trim().slice(0, SIGNATURE_MAX_LENGTH)
        : DEFAULT_MOTHER_DEDICATION.signature,
  };

  const dave: DavePeridotTribute = {
    recipient:
      typeof data.daveRecipient === 'string' && data.daveRecipient.trim()
        ? data.daveRecipient.trim().slice(0, RECIPIENT_MAX_LENGTH)
        : DEFAULT_DAVE_PERIDOT_TRIBUTE.recipient,
    headline:
      typeof data.daveHeadline === 'string' && data.daveHeadline.trim().length >= 2
        ? data.daveHeadline.trim().slice(0, HEADLINE_MAX_LENGTH)
        : DEFAULT_DAVE_PERIDOT_TRIBUTE.headline,
    message:
      typeof data.daveMessage === 'string' && data.daveMessage.trim().length >= 8
        ? data.daveMessage.trim().slice(0, MESSAGE_MAX_LENGTH)
        : DEFAULT_DAVE_PERIDOT_TRIBUTE.message,
    solarVerseLines: Array.isArray(data.daveSolarVerseLines)
      ? sanitizeVerseLines(
          data.daveSolarVerseLines as string[],
          DEFAULT_DAVE_PERIDOT_TRIBUTE.solarVerseLines
        )
      : DEFAULT_DAVE_PERIDOT_TRIBUTE.solarVerseLines,
    melodyNoteIds: Array.isArray(data.daveMelodyNoteIds)
      ? sanitizeMelodyNotes(
          data.daveMelodyNoteIds as string[],
          DEFAULT_DAVE_PERIDOT_TRIBUTE.melodyNoteIds
        )
      : DEFAULT_DAVE_PERIDOT_TRIBUTE.melodyNoteIds,
    bpm:
      typeof data.daveBpm === 'number' && Number.isFinite(data.daveBpm)
        ? Math.min(96, Math.max(52, Math.round(data.daveBpm)))
        : DEFAULT_DAVE_PERIDOT_TRIBUTE.bpm,
    signature:
      typeof data.daveSignature === 'string' && data.daveSignature.trim()
        ? data.daveSignature.trim().slice(0, SIGNATURE_MAX_LENGTH)
        : DEFAULT_DAVE_PERIDOT_TRIBUTE.signature,
  };

  return { mother, dave };
}

export function sanitizeVariationDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, DOC_ID_MAX_LENGTH);
  return cleaned.length >= 1 ? cleaned : `custom-${Date.now()}`;
}

export function buildVariationFirestorePayload(
  ownerId: string,
  preset: MandalaPreset
): SavedVariationRecord {
  const st = preset.state;
  const viewMode = ALLOWED_VIEW_MODES.includes(st.viewMode) ? st.viewMode : 'artwork';
  const sourceId = ALLOWED_SOURCE_IDS.includes(st.sourceId)
    ? st.sourceId
    : 'gemini-twin-star';
  const elephantMotif = ALLOWED_ELEPHANT_MOTIFS.includes(st.elephantMotif)
    ? st.elephantMotif
    : 'gemini-prism';

  return {
    ownerId: ownerId.trim().slice(0, DOC_ID_MAX_LENGTH),
    name: clampBoundedString(
      preset.name,
      VARIATION_NAME_MIN_LENGTH,
      VARIATION_NAME_MAX_LENGTH,
      'Custom Prism'
    ),
    description: clampBoundedString(
      preset.description,
      VARIATION_DESC_MIN_LENGTH,
      VARIATION_DESC_MAX_LENGTH,
      'Custom optical tuning saved in Mandala Prism.'
    ),
    metadataLine: clampBoundedString(
      preset.metadataLine,
      VARIATION_META_MIN_LENGTH,
      VARIATION_META_MAX_LENGTH,
      '8-Fold Dihedral · Custom Prism'
    ),
    indexLabel: clampBoundedString(
      preset.indexLabel,
      1,
      VARIATION_INDEX_MAX_LENGTH,
      '07'
    ),
    viewMode,
    sourceId,
    elephantMotif,
    symmetryFolds: normalizeEvenFolds(st.symmetryFolds),
    rotationDeg: Math.min(360, Math.max(0, Number(st.rotationDeg ?? 0))),
    rotationSpeed: Math.min(36, Math.max(0, Number(st.rotationSpeed ?? 10))),
    zoomScale: Math.min(1.85, Math.max(0.75, Number(st.zoomScale ?? 1.15))),
    prismOffsetX: Math.min(0.35, Math.max(-0.35, Number(st.prismOffsetX ?? 0))),
    prismOffsetY: Math.min(0.35, Math.max(-0.35, Number(st.prismOffsetY ?? 0))),
    cyanAmberBalance: Math.min(
      100,
      Math.max(0, Math.round(Number(st.cyanAmberBalance ?? 50)))
    ),
    lotusRings: Math.min(3, Math.max(1, Math.round(Number(st.lotusRings ?? 3)))),
  };
}

export function parseVariationFromFirestore(
  docId: string,
  data: Record<string, unknown>
): MandalaPreset | null {
  if (typeof data.name !== 'string' || data.name.trim().length < 2) {
    return null;
  }

  const viewMode = ALLOWED_VIEW_MODES.includes(data.viewMode as ViewMode)
    ? (data.viewMode as ViewMode)
    : 'artwork';
  const sourceId = ALLOWED_SOURCE_IDS.includes(data.sourceId as SourcePlateId)
    ? (data.sourceId as SourcePlateId)
    : 'gemini-twin-star';
  const elephantMotif = ALLOWED_ELEPHANT_MOTIFS.includes(
    data.elephantMotif as ElephantMotif
  )
    ? (data.elephantMotif as ElephantMotif)
    : 'gemini-prism';

  return {
    id: docId,
    indexLabel:
      typeof data.indexLabel === 'string' && data.indexLabel.trim()
        ? data.indexLabel.trim().slice(0, VARIATION_INDEX_MAX_LENGTH)
        : '07',
    name: data.name.trim().slice(0, VARIATION_NAME_MAX_LENGTH),
    description:
      typeof data.description === 'string' && data.description.trim()
        ? data.description.trim().slice(0, VARIATION_DESC_MAX_LENGTH)
        : 'Custom optical tuning saved in Mandala Prism.',
    metadataLine:
      typeof data.metadataLine === 'string' && data.metadataLine.trim()
        ? data.metadataLine.trim().slice(0, VARIATION_META_MAX_LENGTH)
        : '8-Fold Dihedral · Custom Prism',
    isCustom: true,
    state: {
      viewMode,
      sourceId,
      elephantMotif,
      symmetryFolds: normalizeEvenFolds(Number(data.symmetryFolds ?? 8)),
      rotationDeg: Math.min(360, Math.max(0, Number(data.rotationDeg ?? 0))),
      rotationSpeed: Math.min(36, Math.max(0, Number(data.rotationSpeed ?? 10))),
      zoomScale: Math.min(1.85, Math.max(0.75, Number(data.zoomScale ?? 1.15))),
      prismOffsetX: Math.min(0.35, Math.max(-0.35, Number(data.prismOffsetX ?? 0))),
      prismOffsetY: Math.min(0.35, Math.max(-0.35, Number(data.prismOffsetY ?? 0))),
      cyanAmberBalance: Math.min(
        100,
        Math.max(0, Math.round(Number(data.cyanAmberBalance ?? 50)))
      ),
      lotusRings: Math.min(3, Math.max(1, Math.round(Number(data.lotusRings ?? 3)))),
    },
  };
}

export interface SchemaFieldDescriptor {
  field: string;
  type: string;
  rule: string;
}

export const SANCTUARY_SCHEMA_FIELDS: readonly SchemaFieldDescriptor[] = [
  {
    field: 'ownerId',
    type: 'string',
    rule: `Immutable · 1–${DOC_ID_MAX_LENGTH} chars · matches Firebase Auth UID`,
  },
  {
    field: 'motherRecipient',
    type: 'string',
    rule: `1–${RECIPIENT_MAX_LENGTH} chars`,
  },
  {
    field: 'motherHeadline',
    type: 'string',
    rule: `${HEADLINE_MIN_LENGTH}–${HEADLINE_MAX_LENGTH} chars`,
  },
  {
    field: 'motherMessage',
    type: 'string',
    rule: `${MESSAGE_MIN_LENGTH}–${MESSAGE_MAX_LENGTH} chars`,
  },
  {
    field: 'motherBlessingLines',
    type: 'list<string>',
    rule: `1–${VERSE_LIST_MAX_ITEMS} lines · 1–${VERSE_LINE_MAX_LENGTH} chars each`,
  },
  {
    field: 'motherSignature',
    type: 'string',
    rule: `1–${SIGNATURE_MAX_LENGTH} chars`,
  },
  {
    field: 'daveRecipient',
    type: 'string',
    rule: `1–${RECIPIENT_MAX_LENGTH} chars`,
  },
  {
    field: 'daveHeadline',
    type: 'string',
    rule: `${HEADLINE_MIN_LENGTH}–${HEADLINE_MAX_LENGTH} chars`,
  },
  {
    field: 'daveMessage',
    type: 'string',
    rule: `${MESSAGE_MIN_LENGTH}–${MESSAGE_MAX_LENGTH} chars`,
  },
  {
    field: 'daveSolarVerseLines',
    type: 'list<string>',
    rule: `1–${VERSE_LIST_MAX_ITEMS} lines · 1–${VERSE_LINE_MAX_LENGTH} chars each`,
  },
  {
    field: 'daveMelodyNoteIds',
    type: 'list<string>',
    rule: `4–8 notes · [${ALLOWED_MELODY_NOTES.join(', ')}]`,
  },
  {
    field: 'daveBpm',
    type: 'int',
    rule: '52–96 BPM',
  },
  {
    field: 'daveSignature',
    type: 'string',
    rule: `1–${SIGNATURE_MAX_LENGTH} chars`,
  },
  {
    field: 'createdAt',
    type: 'timestamp',
    rule: 'Immutable · serverTimestamp() == request.time',
  },
  {
    field: 'updatedAt',
    type: 'timestamp',
    rule: 'serverTimestamp() == request.time on create & update',
  },
];

export const VARIATION_SCHEMA_FIELDS: readonly SchemaFieldDescriptor[] = [
  {
    field: 'ownerId',
    type: 'string',
    rule: `Immutable · matches parent sanctuary Firebase Auth UID`,
  },
  {
    field: 'name',
    type: 'string',
    rule: `${VARIATION_NAME_MIN_LENGTH}–${VARIATION_NAME_MAX_LENGTH} chars`,
  },
  {
    field: 'description',
    type: 'string',
    rule: `${VARIATION_DESC_MIN_LENGTH}–${VARIATION_DESC_MAX_LENGTH} chars`,
  },
  {
    field: 'metadataLine',
    type: 'string',
    rule: `${VARIATION_META_MIN_LENGTH}–${VARIATION_META_MAX_LENGTH} chars`,
  },
  {
    field: 'indexLabel',
    type: 'string',
    rule: `1–${VARIATION_INDEX_MAX_LENGTH} chars`,
  },
  {
    field: 'viewMode',
    type: 'string',
    rule: ALLOWED_VIEW_MODES.join(' | '),
  },
  {
    field: 'sourceId',
    type: 'string',
    rule: ALLOWED_SOURCE_IDS.join(' | '),
  },
  {
    field: 'elephantMotif',
    type: 'string',
    rule: ALLOWED_ELEPHANT_MOTIFS.join(' | '),
  },
  {
    field: 'symmetryFolds',
    type: 'int',
    rule: 'Even integer 4–16',
  },
  {
    field: 'rotationDeg',
    type: 'number',
    rule: '0–360°',
  },
  {
    field: 'rotationSpeed',
    type: 'number',
    rule: '0–36 °/s',
  },
  {
    field: 'zoomScale',
    type: 'number',
    rule: '0.75–1.85×',
  },
  {
    field: 'prismOffsetX',
    type: 'number',
    rule: '-0.35 to 0.35',
  },
  {
    field: 'prismOffsetY',
    type: 'number',
    rule: '-0.35 to 0.35',
  },
  {
    field: 'cyanAmberBalance',
    type: 'int',
    rule: '0–100%',
  },
  {
    field: 'lotusRings',
    type: 'int',
    rule: '1–3 rings',
  },
  {
    field: 'createdAt',
    type: 'timestamp',
    rule: 'Immutable · serverTimestamp() == request.time',
  },
  {
    field: 'updatedAt',
    type: 'timestamp',
    rule: 'serverTimestamp() == request.time',
  },
];

export interface ViewableCloudPreview {
  resolvedUid: string;
  isLiveUid: boolean;
  sanctuaryPath: string;
  variationsCollectionPath: string;
  sanctuaryPreviewDoc: UserSanctuaryRecord & {
    createdAt: string;
    updatedAt: string;
  };
  variationsPreviewDocs: Array<{
    docId: string;
    path: string;
    data: SavedVariationRecord & {
      createdAt: string;
      updatedAt: string;
    };
  }>;
}

export function buildViewableCloudPreview(params: {
  uid: string | null | undefined;
  mother: MotherDedication;
  dave: DavePeridotTribute;
  customPresets: MandalaPreset[];
  timestampLabel?: string;
}): ViewableCloudPreview {
  const isLiveUid = Boolean(params.uid && isValidFirestoreId(params.uid));
  const resolvedUid = isLiveUid ? params.uid! : 'your-firebase-auth-uid';
  const ts = params.timestampLabel ?? 'serverTimestamp()';

  const baseSanctuary = buildSanctuaryFirestorePayload(
    resolvedUid,
    params.mother,
    params.dave
  );

  const variationsPreviewDocs = params.customPresets.slice(0, 25).map((preset) => {
    const docId = sanitizeVariationDocId(preset.id);
    const payload = buildVariationFirestorePayload(resolvedUid, preset);
    return {
      docId,
      path: `sanctuaries/${resolvedUid}/variations/${docId}`,
      data: {
        ...payload,
        createdAt: ts,
        updatedAt: ts,
      },
    };
  });

  return {
    resolvedUid,
    isLiveUid,
    sanctuaryPath: `sanctuaries/${resolvedUid}`,
    variationsCollectionPath: `sanctuaries/${resolvedUid}/variations`,
    sanctuaryPreviewDoc: {
      ...baseSanctuary,
      createdAt: ts,
      updatedAt: ts,
    },
    variationsPreviewDocs,
  };
}
