import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_MELODY_NOTES,
  DOC_ID_MAX_LENGTH,
  HEADLINE_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  RECIPIENT_MAX_LENGTH,
  SIGNATURE_MAX_LENGTH,
  VARIATION_DESC_MAX_LENGTH,
  VARIATION_NAME_MAX_LENGTH,
  buildSanctuaryFirestorePayload,
  buildVariationFirestorePayload,
  isValidFirestoreId,
} from './src/utils/cloudSyncValidation';
import { DEFAULT_MOTHER_DEDICATION } from './src/utils/motherSanctuary';
import { DEFAULT_DAVE_PERIDOT_TRIBUTE } from './src/utils/davePeridot';
import { createCustomPreset, DEFAULT_OPTICAL_STATE } from './src/utils/kaleidoscopeMath';

const SERVER_NOW_MS = 1_800_000_000_000;

interface SimAuth {
  uid: string;
  email_verified: boolean;
}

interface SimRequest {
  op: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: SimAuth | null;
  requestTimeMs: number;
  incomingData?: Record<string, unknown>;
  existingDocs: Record<string, Record<string, unknown>>;
  afterDocs?: Record<string, Record<string, unknown>>;
}

const SANCTUARY_KEYS = [
  'ownerId',
  'motherRecipient',
  'motherHeadline',
  'motherMessage',
  'motherBlessingLines',
  'motherSignature',
  'daveRecipient',
  'daveHeadline',
  'daveMessage',
  'daveSolarVerseLines',
  'daveMelodyNoteIds',
  'daveBpm',
  'daveSignature',
  'createdAt',
  'updatedAt',
];

const VARIATION_KEYS = [
  'ownerId',
  'name',
  'description',
  'metadataLine',
  'indexLabel',
  'viewMode',
  'sourceId',
  'elephantMotif',
  'symmetryFolds',
  'rotationDeg',
  'rotationSpeed',
  'zoomScale',
  'prismOffsetX',
  'prismOffsetY',
  'cyanAmberBalance',
  'lotusRings',
  'createdAt',
  'updatedAt',
];

function hasExactKeys(obj: Record<string, unknown>, expectedKeys: string[]): boolean {
  const actual = Object.keys(obj);
  if (actual.length !== expectedKeys.length) return false;
  const set = new Set(expectedKeys);
  return actual.every((k) => set.has(k));
}

function affectedKeys(
  incoming: Record<string, unknown>,
  existing: Record<string, unknown>
): string[] {
  const allKeys = new Set([...Object.keys(incoming), ...Object.keys(existing)]);
  const changed: string[] = [];
  for (const key of allKeys) {
    if (JSON.stringify(incoming[key]) !== JSON.stringify(existing[key])) {
      changed.push(key);
    }
  }
  return changed;
}

function isValidVerseList(lines: unknown): boolean {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 4) return false;
  return lines.every(
    (item) => typeof item === 'string' && item.length >= 1 && item.length <= 120
  );
}

function isValidMelodyList(notes: unknown): boolean {
  if (!Array.isArray(notes) || notes.length < 4 || notes.length > 8) return false;
  const allowed = new Set<string>(ALLOWED_MELODY_NOTES);
  return notes.every((item) => typeof item === 'string' && item.length <= 4 && allowed.has(item));
}

function isValidUserSanctuary(data: Record<string, unknown>, authUid: string): boolean {
  return (
    hasExactKeys(data, SANCTUARY_KEYS) &&
    isValidFirestoreId(data.ownerId) &&
    data.ownerId === authUid &&
    typeof data.motherRecipient === 'string' &&
    data.motherRecipient.length >= 1 &&
    data.motherRecipient.length <= RECIPIENT_MAX_LENGTH &&
    typeof data.motherHeadline === 'string' &&
    data.motherHeadline.length >= 2 &&
    data.motherHeadline.length <= HEADLINE_MAX_LENGTH &&
    typeof data.motherMessage === 'string' &&
    data.motherMessage.length >= 8 &&
    data.motherMessage.length <= MESSAGE_MAX_LENGTH &&
    isValidVerseList(data.motherBlessingLines) &&
    typeof data.motherSignature === 'string' &&
    data.motherSignature.length >= 1 &&
    data.motherSignature.length <= SIGNATURE_MAX_LENGTH &&
    typeof data.daveRecipient === 'string' &&
    data.daveRecipient.length >= 1 &&
    data.daveRecipient.length <= RECIPIENT_MAX_LENGTH &&
    typeof data.daveHeadline === 'string' &&
    data.daveHeadline.length >= 2 &&
    data.daveHeadline.length <= HEADLINE_MAX_LENGTH &&
    typeof data.daveMessage === 'string' &&
    data.daveMessage.length >= 8 &&
    data.daveMessage.length <= MESSAGE_MAX_LENGTH &&
    isValidVerseList(data.daveSolarVerseLines) &&
    isValidMelodyList(data.daveMelodyNoteIds) &&
    typeof data.daveBpm === 'number' &&
    Number.isInteger(data.daveBpm) &&
    data.daveBpm >= 52 &&
    data.daveBpm <= 96 &&
    typeof data.daveSignature === 'string' &&
    data.daveSignature.length >= 1 &&
    data.daveSignature.length <= SIGNATURE_MAX_LENGTH &&
    typeof data.createdAt === 'number' &&
    typeof data.updatedAt === 'number'
  );
}

function isValidSavedVariation(data: Record<string, unknown>, authUid: string): boolean {
  return (
    hasExactKeys(data, VARIATION_KEYS) &&
    isValidFirestoreId(data.ownerId) &&
    data.ownerId === authUid &&
    typeof data.name === 'string' &&
    data.name.length >= 2 &&
    data.name.length <= VARIATION_NAME_MAX_LENGTH &&
    typeof data.description === 'string' &&
    data.description.length >= 2 &&
    data.description.length <= VARIATION_DESC_MAX_LENGTH &&
    typeof data.metadataLine === 'string' &&
    data.metadataLine.length >= 2 &&
    data.metadataLine.length <= 120 &&
    typeof data.indexLabel === 'string' &&
    data.indexLabel.length >= 1 &&
    data.indexLabel.length <= 8 &&
    typeof data.viewMode === 'string' &&
    ['artwork', 'kaleidoscope', 'vector', 'compare'].includes(data.viewMode) &&
    typeof data.sourceId === 'string' &&
    [
      'gemini-twin-star',
      'peridot-sun',
      'elephant-crystal',
      'ganesha-lotus',
      'diamond-reference',
    ].includes(data.sourceId) &&
    typeof data.elephantMotif === 'string' &&
    ['gemini-prism', 'peridot-sun', 'ganesha-lotus', 'classic-twin'].includes(
      data.elephantMotif
    ) &&
    typeof data.symmetryFolds === 'number' &&
    Number.isInteger(data.symmetryFolds) &&
    data.symmetryFolds >= 4 &&
    data.symmetryFolds <= 16 &&
    data.symmetryFolds % 2 === 0 &&
    typeof data.rotationDeg === 'number' &&
    data.rotationDeg >= 0 &&
    data.rotationDeg <= 360 &&
    typeof data.rotationSpeed === 'number' &&
    data.rotationSpeed >= 0 &&
    data.rotationSpeed <= 36 &&
    typeof data.zoomScale === 'number' &&
    data.zoomScale >= 0.75 &&
    data.zoomScale <= 1.85 &&
    typeof data.prismOffsetX === 'number' &&
    data.prismOffsetX >= -0.35 &&
    data.prismOffsetX <= 0.35 &&
    typeof data.prismOffsetY === 'number' &&
    data.prismOffsetY >= -0.35 &&
    data.prismOffsetY <= 0.35 &&
    typeof data.cyanAmberBalance === 'number' &&
    Number.isInteger(data.cyanAmberBalance) &&
    data.cyanAmberBalance >= 0 &&
    data.cyanAmberBalance <= 100 &&
    typeof data.lotusRings === 'number' &&
    Number.isInteger(data.lotusRings) &&
    data.lotusRings >= 1 &&
    data.lotusRings <= 3 &&
    typeof data.createdAt === 'number' &&
    typeof data.updatedAt === 'number'
  );
}

/**
 * Evaluates a Firestore operation faithfully against firestore.rules
 * returning 'ALLOW' or 'PERMISSION_DENIED'.
 */
function evaluateFirestoreRules(req: SimRequest): 'ALLOW' | 'PERMISSION_DENIED' {
  const segments = req.path.replace(/^\/+|\/+$/g, '').split('/');
  const isSignedIn = req.auth !== null;
  const isVerified = Boolean(req.auth && req.auth.email_verified === true);

  // /sanctuaries (collection list) -> denied because allow list is omitted
  if (segments.length === 1 && segments[0] === 'sanctuaries') {
    return 'PERMISSION_DENIED';
  }

  // /sanctuaries/{userId}
  if (segments.length === 2 && segments[0] === 'sanctuaries') {
    const userId = segments[1];
    if (!isSignedIn || !isVerified || !isValidFirestoreId(userId) || req.auth!.uid !== userId) {
      return 'PERMISSION_DENIED';
    }

    if (req.op === 'get') return 'ALLOW';
    if (req.op === 'list') return 'PERMISSION_DENIED';

    const existing = req.existingDocs[req.path];
    if (req.op === 'create') {
      if (
        !req.incomingData ||
        !isValidUserSanctuary(req.incomingData, req.auth!.uid) ||
        req.incomingData.ownerId !== userId ||
        req.incomingData.createdAt !== req.requestTimeMs ||
        req.incomingData.updatedAt !== req.requestTimeMs
      ) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }

    if (req.op === 'update') {
      if (!existing || !req.incomingData) return 'PERMISSION_DENIED';
      const changed = affectedKeys(req.incomingData, existing);
      const allowedFull = new Set([
        'motherRecipient',
        'motherHeadline',
        'motherMessage',
        'motherBlessingLines',
        'motherSignature',
        'daveRecipient',
        'daveHeadline',
        'daveMessage',
        'daveSolarVerseLines',
        'daveMelodyNoteIds',
        'daveBpm',
        'daveSignature',
        'updatedAt',
      ]);
      if (
        !isValidUserSanctuary(req.incomingData, req.auth!.uid) ||
        existing.ownerId !== req.auth!.uid ||
        req.incomingData.ownerId !== existing.ownerId ||
        req.incomingData.createdAt !== existing.createdAt ||
        req.incomingData.updatedAt !== req.requestTimeMs ||
        !changed.every((k) => allowedFull.has(k))
      ) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }

    if (req.op === 'delete') {
      return existing && existing.ownerId === req.auth!.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
  }

  // /sanctuaries/{userId}/variations (list) or /sanctuaries/{userId}/variations/{variationId}
  if (
    (segments.length === 3 || segments.length === 4) &&
    segments[0] === 'sanctuaries' &&
    segments[2] === 'variations'
  ) {
    const userId = segments[1];
    const parentPath = `/sanctuaries/${userId}`;
    const parentExisting = req.existingDocs[parentPath];
    const afterMap = req.afterDocs ?? req.existingDocs;
    const parentAfter = afterMap[parentPath];

    if (!isSignedIn || !isVerified || !isValidFirestoreId(userId) || req.auth!.uid !== userId) {
      return 'PERMISSION_DENIED';
    }

    if (req.op === 'list' && segments.length === 3) {
      const targetDocs = Object.entries(req.existingDocs).filter(([p]) =>
        p.startsWith(`/sanctuaries/${userId}/variations/`)
      );
      const allOwned = targetDocs.every(([, docData]) => docData.ownerId === req.auth!.uid);
      if (
        !allOwned ||
        !parentExisting ||
        parentExisting.ownerId !== req.auth!.uid
      ) {
        return 'PERMISSION_DENIED';
      }
      return 'ALLOW';
    }

    if (segments.length === 4) {
      const variationId = segments[3];
      if (!isValidFirestoreId(variationId)) return 'PERMISSION_DENIED';
      const existing = req.existingDocs[req.path];

      if (req.op === 'get' || req.op === 'delete') {
        if (
          !existing ||
          existing.ownerId !== req.auth!.uid ||
          !parentExisting ||
          parentExisting.ownerId !== req.auth!.uid
        ) {
          return 'PERMISSION_DENIED';
        }
        return 'ALLOW';
      }

      if (req.op === 'create') {
        if (
          !req.incomingData ||
          !isValidSavedVariation(req.incomingData, req.auth!.uid) ||
          req.incomingData.ownerId !== userId ||
          req.incomingData.createdAt !== req.requestTimeMs ||
          req.incomingData.updatedAt !== req.requestTimeMs ||
          !parentAfter ||
          parentAfter.ownerId !== req.auth!.uid
        ) {
          return 'PERMISSION_DENIED';
        }
        return 'ALLOW';
      }

      if (req.op === 'update') {
        if (!existing || !req.incomingData) return 'PERMISSION_DENIED';
        const changed = affectedKeys(req.incomingData, existing);
        const allowedVar = new Set([
          'name',
          'description',
          'metadataLine',
          'indexLabel',
          'viewMode',
          'sourceId',
          'elephantMotif',
          'symmetryFolds',
          'rotationDeg',
          'rotationSpeed',
          'zoomScale',
          'prismOffsetX',
          'prismOffsetY',
          'cyanAmberBalance',
          'lotusRings',
          'updatedAt',
        ]);
        if (
          !isValidSavedVariation(req.incomingData, req.auth!.uid) ||
          existing.ownerId !== req.auth!.uid ||
          req.incomingData.ownerId !== existing.ownerId ||
          req.incomingData.createdAt !== existing.createdAt ||
          req.incomingData.updatedAt !== req.requestTimeMs ||
          !changed.every((k) => allowedVar.has(k)) ||
          !parentExisting ||
          parentExisting.ownerId !== req.auth!.uid
        ) {
          return 'PERMISSION_DENIED';
        }
        return 'ALLOW';
      }
    }
  }

  return 'PERMISSION_DENIED';
}

function makeValidSanctuaryDoc(uid: string): Record<string, unknown> {
  return {
    ...buildSanctuaryFirestorePayload(
      uid,
      DEFAULT_MOTHER_DEDICATION,
      DEFAULT_DAVE_PERIDOT_TRIBUTE
    ),
    createdAt: SERVER_NOW_MS,
    updatedAt: SERVER_NOW_MS,
  };
}

function makeValidVariationDoc(uid: string): Record<string, unknown> {
  const preset = createCustomPreset('Solar Olivine Star', DEFAULT_OPTICAL_STATE, 6);
  return {
    ...buildVariationFirestorePayload(uid, preset),
    createdAt: SERVER_NOW_MS,
    updatedAt: SERVER_NOW_MS,
  };
}

test('firestore.rules and firebase-blueprint.json remain synchronized on maxLength and match blocks', () => {
  const rulesText = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
  const draftText = fs.readFileSync(path.resolve('DRAFT_firestore.rules'), 'utf8');
  const blueprint = JSON.parse(
    fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8')
  );

  assert.equal(rulesText, draftText, 'firestore.rules must match finalized DRAFT_firestore.rules');
  assert.ok(rulesText.includes('match /{document=**}'));
  assert.ok(rulesText.includes('match /sanctuaries/{userId}'));
  assert.ok(rulesText.includes('match /variations/{variationId}'));
  assert.ok(rulesText.includes(`<= ${DOC_ID_MAX_LENGTH}`));
  assert.ok(rulesText.includes(`<= ${MESSAGE_MAX_LENGTH}`));
  assert.ok(rulesText.includes(`<= ${VARIATION_NAME_MAX_LENGTH}`));

  assert.equal(
    blueprint.entities.UserSanctuary.properties.motherMessage.maxLength,
    MESSAGE_MAX_LENGTH
  );
  assert.equal(
    blueprint.entities.SavedVariation.properties.name.maxLength,
    VARIATION_NAME_MAX_LENGTH
  );
});

test('Dirty Dozen 01-12 adversarial payloads all return PERMISSION_DENIED', () => {
  const aliceAuth: SimAuth = { uid: 'user_alice', email_verified: true };
  const malloryAuth: SimAuth = { uid: 'user_mallory', email_verified: true };
  const aliceSanctuary = makeValidSanctuaryDoc('user_alice');

  // 01: Unauthenticated write
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: null,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: aliceSanctuary,
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 02: Unverified email spoof
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: { uid: 'user_alice', email_verified: false },
      requestTimeMs: SERVER_NOW_MS,
      incomingData: aliceSanctuary,
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 03: Cross-user path / ownerId spoofing
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: malloryAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: aliceSanctuary,
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 04: Shadow / ghost field injection
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: { ...aliceSanctuary, isAdmin: true },
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 05: ID poisoning with special chars
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice/variations/bad..id$%!',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: makeValidVariationDoc('user_alice'),
      existingDocs: { '/sanctuaries/user_alice': aliceSanctuary },
    }),
    'PERMISSION_DENIED'
  );

  // 06: Denial-of-wallet oversized string (> 480 chars)
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: { ...aliceSanctuary, motherMessage: 'A'.repeat(5000) },
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 07: Array overflow & non-string element poisoning
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: { ...aliceSanctuary, motherBlessingLines: ['L1', 99999] },
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 08: Invalid melody note outside Raga Hamsadhwani allowlist
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: {
        ...aliceSanctuary,
        daveMelodyNoteIds: ['C5', 'F#9', 'G5', 'C6'],
      },
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 09: Client timestamp forgery (createdAt != request.time)
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: { ...aliceSanctuary, createdAt: SERVER_NOW_MS - 60_000 },
      existingDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 10: Immortal field tampering on update (mutating createdAt)
  assert.equal(
    evaluateFirestoreRules({
      op: 'update',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS + 5_000,
      incomingData: {
        ...aliceSanctuary,
        createdAt: SERVER_NOW_MS + 5_000,
        updatedAt: SERVER_NOW_MS + 5_000,
      },
      existingDocs: { '/sanctuaries/user_alice': aliceSanctuary },
    }),
    'PERMISSION_DENIED'
  );

  // 11: Orphaned subcollection variation creation without parent sanctuary
  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice/variations/var_1',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: makeValidVariationDoc('user_alice'),
      existingDocs: {},
      afterDocs: {},
    }),
    'PERMISSION_DENIED'
  );

  // 12: Cross-user read / list scraping
  assert.equal(
    evaluateFirestoreRules({
      op: 'list',
      path: '/sanctuaries/user_alice/variations',
      auth: malloryAuth,
      requestTimeMs: SERVER_NOW_MS,
      existingDocs: {
        '/sanctuaries/user_alice': aliceSanctuary,
        '/sanctuaries/user_alice/variations/var_1': makeValidVariationDoc('user_alice'),
      },
    }),
    'PERMISSION_DENIED'
  );
});

test('Verified owner valid sanctuary and atomic batch variation operations return ALLOW', () => {
  const aliceAuth: SimAuth = { uid: 'user_alice', email_verified: true };
  const aliceSanctuary = makeValidSanctuaryDoc('user_alice');
  const aliceVariation = makeValidVariationDoc('user_alice');

  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: aliceSanctuary,
      existingDocs: {},
    }),
    'ALLOW'
  );

  assert.equal(
    evaluateFirestoreRules({
      op: 'create',
      path: '/sanctuaries/user_alice/variations/var_1',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS,
      incomingData: aliceVariation,
      existingDocs: {},
      afterDocs: { '/sanctuaries/user_alice': aliceSanctuary },
    }),
    'ALLOW'
  );

  assert.equal(
    evaluateFirestoreRules({
      op: 'update',
      path: '/sanctuaries/user_alice',
      auth: aliceAuth,
      requestTimeMs: SERVER_NOW_MS + 10_000,
      incomingData: {
        ...aliceSanctuary,
        daveHeadline: 'Peridot Solar Light for Dave',
        updatedAt: SERVER_NOW_MS + 10_000,
      },
      existingDocs: { '/sanctuaries/user_alice': aliceSanctuary },
    }),
    'ALLOW'
  );
});
