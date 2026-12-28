import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEADLINE_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  VARIATION_NAME_MAX_LENGTH,
  buildSanctuaryFirestorePayload,
  buildVariationFirestorePayload,
  isValidFirestoreId,
  parseSanctuaryFromFirestore,
  parseVariationFromFirestore,
  sanitizeVariationDocId,
} from './cloudSyncValidation';
import { DEFAULT_MOTHER_DEDICATION } from './motherSanctuary';
import { DEFAULT_DAVE_PERIDOT_TRIBUTE } from './davePeridot';
import { createCustomPreset, DEFAULT_OPTICAL_STATE } from './kaleidoscopeMath';

test('isValidFirestoreId enforces strict alphanumeric, underscore, and hyphen boundaries', () => {
  assert.equal(isValidFirestoreId('user_123-abc'), true);
  assert.equal(isValidFirestoreId(''), false);
  assert.equal(isValidFirestoreId('bad/path'), false);
  assert.equal(isValidFirestoreId('a'.repeat(129)), false);
});

test('buildSanctuaryFirestorePayload clamps string lengths and rounds BPM to integer bounds', () => {
  const payload = buildSanctuaryFirestorePayload(
    'uid_abc_99',
    {
      ...DEFAULT_MOTHER_DEDICATION,
      headline: 'H'.repeat(200),
      message: 'M'.repeat(900),
    },
    {
      ...DEFAULT_DAVE_PERIDOT_TRIBUTE,
      bpm: 81.6,
      melodyNoteIds: ['C5', 'INVALID', 'E5', 'G5', 'B5', 'C6'],
    }
  );

  assert.equal(payload.ownerId, 'uid_abc_99');
  assert.equal(payload.motherHeadline.length, HEADLINE_MAX_LENGTH);
  assert.equal(payload.motherMessage.length, MESSAGE_MAX_LENGTH);
  assert.equal(payload.daveBpm, 82);
  assert.equal(Number.isInteger(payload.daveBpm), true);
  assert.deepEqual(payload.daveMelodyNoteIds, ['C5', 'E5', 'G5', 'B5', 'C6']);

  const roundTrip = parseSanctuaryFromFirestore(
    payload as unknown as Record<string, unknown>
  );
  assert.equal(roundTrip.dave.bpm, 82);
  assert.equal(roundTrip.mother.headline.length, HEADLINE_MAX_LENGTH);
});

test('buildVariationFirestorePayload and parseVariationFromFirestore enforce schema constraints', () => {
  const basePreset = createCustomPreset(
    'Solar Olivine Crest',
    {
      ...DEFAULT_OPTICAL_STATE,
      symmetryFolds: 9,
      cyanAmberBalance: 46.4,
      lotusRings: 2.8,
    },
    7
  );
  const preset = {
    ...basePreset,
    name: 'V'.repeat(90),
  };

  const safeDocId = sanitizeVariationDocId('custom variation / #1!');
  assert.equal(isValidFirestoreId(safeDocId), true);

  const payload = buildVariationFirestorePayload('uid_abc_99', preset);
  assert.equal(payload.name.length, VARIATION_NAME_MAX_LENGTH);
  assert.equal(payload.symmetryFolds, 10);
  assert.equal(Number.isInteger(payload.cyanAmberBalance), true);
  assert.equal(payload.cyanAmberBalance, 46);
  assert.equal(payload.lotusRings, 3);

  const parsed = parseVariationFromFirestore(
    safeDocId,
    payload as unknown as Record<string, unknown>
  );
  assert.ok(parsed);
  assert.equal(parsed.id, safeDocId);
  assert.equal(parsed.isCustom, true);
  assert.equal(parsed.state.symmetryFolds, 10);
});

test('buildViewableCloudPreview builds complete 15-field sanctuary and 18-field variation previews', async () => {
  const {
    SANCTUARY_SCHEMA_FIELDS,
    VARIATION_SCHEMA_FIELDS,
    buildViewableCloudPreview,
  } = await import('./cloudSyncValidation');

  assert.equal(SANCTUARY_SCHEMA_FIELDS.length, 15);
  assert.equal(VARIATION_SCHEMA_FIELDS.length, 18);

  const samplePreset = createCustomPreset('Peridot Dawn', DEFAULT_OPTICAL_STATE, 6);

  const signedOutPreview = buildViewableCloudPreview({
    uid: null,
    mother: DEFAULT_MOTHER_DEDICATION,
    dave: DEFAULT_DAVE_PERIDOT_TRIBUTE,
    customPresets: [samplePreset],
  });
  assert.equal(signedOutPreview.isLiveUid, false);
  assert.equal(signedOutPreview.sanctuaryPath, 'sanctuaries/your-firebase-auth-uid');
  assert.equal(Object.keys(signedOutPreview.sanctuaryPreviewDoc).length, 15);
  assert.equal(signedOutPreview.variationsPreviewDocs.length, 1);
  assert.equal(Object.keys(signedOutPreview.variationsPreviewDocs[0].data).length, 18);

  const signedInPreview = buildViewableCloudPreview({
    uid: 'AuthUid_9238_Verified',
    mother: DEFAULT_MOTHER_DEDICATION,
    dave: DEFAULT_DAVE_PERIDOT_TRIBUTE,
    customPresets: [samplePreset],
    timestampLabel: '2026-12-28T14:30:00Z',
  });
  assert.equal(signedInPreview.isLiveUid, true);
  assert.equal(signedInPreview.sanctuaryPath, 'sanctuaries/AuthUid_9238_Verified');
  assert.equal(signedInPreview.sanctuaryPreviewDoc.ownerId, 'AuthUid_9238_Verified');
  assert.equal(signedInPreview.sanctuaryPreviewDoc.updatedAt, '2026-12-28T14:30:00Z');
});
