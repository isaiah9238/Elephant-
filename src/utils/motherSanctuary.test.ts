import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MOTHER_DEDICATION,
  computeBreathPhase,
  computeSleepTimerGainMultiplier,
  formatCountdownMmSs,
  sanitizeMotherBlessingPayload,
  validateMotherDedication,
} from './motherSanctuary';

test('validateMotherDedication enforces recipient and minimum heartfelt message length', () => {
  assert.equal(
    validateMotherDedication({
      recipient: '',
      headline: 'Title',
      message: 'Thank you for everything.',
      signature: 'Love',
    }).valid,
    false
  );

  assert.equal(
    validateMotherDedication({
      recipient: 'For Mom',
      headline: 'Title',
      message: 'Short',
      signature: 'Love',
    }).valid,
    false
  );

  const ok = validateMotherDedication({
    recipient: '  For Mom  ',
    headline: '  Warm Evening Sanctuary  ',
    message: '  Thank you for your quiet kindness and steady light.  ',
    signature: '  Love, Isaiah  ',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.cleaned?.recipient, 'For Mom');
  assert.equal(ok.cleaned?.signature, 'Love, Isaiah');
});

test('sanitizeMotherBlessingPayload preserves recipient/signature and clamps warm optics', () => {
  const result = sanitizeMotherBlessingPayload(
    {
      headline: 'Golden Lantern Rest',
      message: 'May tonight wrap you in the same gentle warmth you give to everyone around you.',
      blessingLines: [
        'Soft amber petals fold in peace,',
        'Let every daytime worry cease,',
        'The stars keep watch above your rest,',
        'In quiet light your heart is blessed.',
      ],
      cyanAmberBalance: 92,
      symmetryFolds: 11,
      bpm: 48,
    },
    DEFAULT_MOTHER_DEDICATION
  );

  assert.equal(result.dedication.recipient, DEFAULT_MOTHER_DEDICATION.recipient);
  assert.equal(result.dedication.headline, 'Golden Lantern Rest');
  assert.equal(result.cyanAmberBalance, 85);
  assert.equal(result.symmetryFolds, 12);
  assert.equal(result.bpm, 54);
});

test('computeBreathPhase progresses cleanly through inhale, hold, and exhale over 10 seconds', () => {
  const inhale = computeBreathPhase(2000);
  assert.equal(inhale.phase, 'inhale');
  assert.equal(inhale.cueText, 'Breathe in gently');
  assert.ok(inhale.scaleFactor > 1.05);

  const hold = computeBreathPhase(4500);
  assert.equal(hold.phase, 'hold');
  assert.equal(hold.scaleFactor, 1.16);

  const exhale = computeBreathPhase(7750);
  assert.equal(exhale.phase, 'exhale');
  assert.equal(exhale.cueText, 'Release slowly');
  assert.ok(exhale.scaleFactor < 1.1);
});

test('computeSleepTimerGainMultiplier softly fades volume in the final 20 seconds', () => {
  assert.equal(computeSleepTimerGainMultiplier(null), 1);
  assert.equal(computeSleepTimerGainMultiplier(120), 1);
  assert.equal(computeSleepTimerGainMultiplier(10), 0.5);
  assert.equal(computeSleepTimerGainMultiplier(0), 0);
});

test('formatCountdownMmSs formats tabular countdown strings', () => {
  assert.equal(formatCountdownMmSs(900), '15:00');
  assert.equal(formatCountdownMmSs(65), '01:05');
  assert.equal(formatCountdownMmSs(0), '00:00');
});
