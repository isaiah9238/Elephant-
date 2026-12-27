import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DAVE_PERIDOT_TRIBUTE,
  sanitizeDavePeridotPayload,
  validateDavePeridotTribute,
} from './davePeridot';

test('validateDavePeridotTribute rejects missing recipient or short message and cleans valid input', () => {
  const emptyRecipient = validateDavePeridotTribute({
    recipient: '   ',
    headline: 'Gem of the Sun',
    message: 'Wishing you bright horizons and steady strength, Dave.',
    signature: 'Isaiah',
  });
  assert.equal(emptyRecipient.valid, false);

  const shortMessage = validateDavePeridotTribute({
    recipient: 'For Dave',
    headline: 'Peridot Sun',
    message: 'Short',
    signature: 'Isaiah',
  });
  assert.equal(shortMessage.valid, false);

  const valid = validateDavePeridotTribute({
    recipient: '  For Dave  ',
    headline: '  Gem of the Sun  ',
    message: '  Here is a solar peridot prism crafted for a true friend.  ',
    signature: '  Isaiah  ',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.cleaned?.recipient, 'For Dave');
  assert.equal(valid.cleaned?.headline, 'Gem of the Sun');
  assert.equal(valid.cleaned?.signature, 'Isaiah');
});

test('sanitizeDavePeridotPayload normalizes notes, BPM, and symmetry folds for Dave Peridot tribute', () => {
  const result = sanitizeDavePeridotPayload(
    {
      headline: '  Solar Olivine Horizon  ',
      message: 'Dave, your steady perspective shines like Zabargad peridot.',
      solarVerseLines: [
        'Green of olive, gold of noon,',
        'Solar crystal clear and bright,',
        'Carved in eightfold mirror symmetry,',
        'Holding warmth into the night.',
      ],
      melodyNoteIds: ['C5', 'BAD_NOTE', 'G5', 'B5', 'D6', 'E6'],
      bpm: 110,
      symmetryFolds: 9,
      cyanAmberBalance: 48,
    },
    DEFAULT_DAVE_PERIDOT_TRIBUTE
  );

  assert.equal(result.tribute.headline, 'Solar Olivine Horizon');
  assert.equal(result.tribute.recipient, 'For My Friend Dave');
  assert.equal(result.tribute.bpm, 92);
  assert.deepEqual(result.tribute.melodyNoteIds, ['C5', 'G5', 'B5', 'D6', 'E6']);
  assert.equal(result.symmetryFolds, 10);
  assert.equal(result.cyanAmberBalance, 48);
});

test('sanitizeDavePeridotPayload throws on empty upstream Gemini response', () => {
  assert.throws(() =>
    sanitizeDavePeridotPayload(
      { headline: '', message: '', solarVerseLines: [] },
      DEFAULT_DAVE_PERIDOT_TRIBUTE
    )
  );
});
