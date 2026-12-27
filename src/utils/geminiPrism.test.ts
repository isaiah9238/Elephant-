import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEMINI_SIGNATURE_ATTUNEMENT,
  attunementToLullabySteps,
  formatAttunementMetadataLine,
  sanitizeGeminiAttunementPayload,
  validateGeminiPrompt,
} from './geminiPrism';

test('validateGeminiPrompt enforces non-empty minimum and maximum length rules', () => {
  assert.equal(validateGeminiPrompt('   ').valid, false);
  assert.equal(validateGeminiPrompt('Hi').valid, false);

  const ok = validateGeminiPrompt('  Show me Castor and Pollux twin starlight  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.trimmed, 'Show me Castor and Pollux twin starlight');

  const tooLong = validateGeminiPrompt('x'.repeat(365));
  assert.equal(tooLong.valid, false);
});

test('sanitizeGeminiAttunementPayload normalizes odd folds, bounds values, and filters notes', () => {
  const sanitized = sanitizeGeminiAttunementPayload(
    {
      presetName: '  Castor & Pollux Dawn  ',
      reflection: 'I shaped eleven mirror planes into twelvefold twin balance.',
      verseTitle: 'Starlight Bridge',
      verseLines: ['First star wakes', 'Second star sings', 'Cyan meets gold', 'Peace in the prism'],
      melodyNoteIds: ['C5', 'INVALID', 'G5', 'B5', 'C6', 'E5'],
      bpm: 120,
      opticalPatch: {
        viewMode: 'vector',
        symmetryFolds: 11,
        cyanAmberBalance: 98,
        lotusRings: 5,
        rotationSpeed: 14,
        elephantMotif: 'gemini-prism',
      },
    },
    'Show twin dawn'
  );

  assert.equal(sanitized.presetName, 'Castor & Pollux Dawn');
  assert.equal(sanitized.prompt, 'Show twin dawn');
  assert.equal(sanitized.bpm, 96);
  assert.deepEqual(sanitized.melodyNoteIds, ['C5', 'G5', 'B5', 'C6', 'E5']);
  assert.equal(sanitized.opticalPatch.symmetryFolds, 12);
  assert.equal(sanitized.opticalPatch.cyanAmberBalance, 85);
  assert.equal(sanitized.opticalPatch.lotusRings, 3);
  assert.equal(sanitized.opticalPatch.sourceId, 'gemini-twin-star');
});

test('sanitizeGeminiAttunementPayload rejects incomplete upstream payloads rather than fabricating text', () => {
  assert.throws(() =>
    sanitizeGeminiAttunementPayload({
      presetName: '',
      reflection: '',
      verseLines: [],
      melodyNoteIds: [],
    })
  );
});

test('attunementToLullabySteps holds final melody note for 2 beats', () => {
  const steps = attunementToLullabySteps(['C5', 'E5', 'G5', 'C6']);
  assert.equal(steps.length, 4);
  assert.equal(steps[0].durationBeats, 1);
  assert.equal(steps[3].durationBeats, 2);
  assert.equal(steps[3].noteId, 'C6');
});

test('formatAttunementMetadataLine formats clean unboxed metadata', () => {
  const line = formatAttunementMetadataLine(GEMINI_SIGNATURE_ATTUNEMENT);
  assert.equal(line, '8-Fold Dihedral · Cyan 50% / Amber 50% · 72 BPM');
});
