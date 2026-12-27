import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OPTICAL_STATE,
  bpmToBeatDurationMs,
  buildSectorAngles,
  computeMirrorWedgeRad,
  computeSectorAngleDeg,
  computeSplitGradientMidpoints,
  createCustomPreset,
  generateElephantMandalaSvgString,
  normalizeEvenFolds,
  polarToCartesian,
  validatePresetName,
} from './kaleidoscopeMath';

test('normalizeEvenFolds clamps and enforces even dihedral symmetry folds', () => {
  assert.equal(normalizeEvenFolds(2), 4);
  assert.equal(normalizeEvenFolds(7), 8);
  assert.equal(normalizeEvenFolds(8), 8);
  assert.equal(normalizeEvenFolds(20), 16);
});

test('computeSectorAngleDeg and computeMirrorWedgeRad return exact dihedral geometry', () => {
  assert.equal(computeSectorAngleDeg(8), 45);
  assert.equal(computeSectorAngleDeg(12), 30);
  assert.ok(Math.abs(computeMirrorWedgeRad(8) - Math.PI / 8) < 1e-6);
});

test('buildSectorAngles produces evenly spaced radial degrees', () => {
  const angles = buildSectorAngles(8);
  assert.equal(angles.length, 8);
  assert.deepEqual(angles, [0, 45, 90, 135, 180, 225, 270, 315]);
});

test('polarToCartesian maps 0 degrees to top vertical and 90 degrees to right horizontal', () => {
  const top = polarToCartesian(500, 500, 100, 0);
  assert.deepEqual(top, { x: 500, y: 400 });

  const right = polarToCartesian(500, 500, 100, 90);
  assert.deepEqual(right, { x: 600, y: 500 });
});

test('computeSplitGradientMidpoints shifts gradient balance cleanly across 0..100', () => {
  const balanced = computeSplitGradientMidpoints(50);
  assert.equal(balanced.cyanStopPct, 44);
  assert.equal(balanced.amberStopPct, 56);

  const amberHeavy = computeSplitGradientMidpoints(100);
  assert.ok(amberHeavy.cyanStopPct < balanced.cyanStopPct);
});

test('validatePresetName rejects empty or overly short strings and accepts valid titles', () => {
  assert.equal(validatePresetName('   ').valid, false);
  assert.equal(validatePresetName('A').valid, false);
  const valid = validatePresetName('  Golden Lotus Crown  ');
  assert.equal(valid.valid, true);
  assert.equal(valid.trimmed, 'Golden Lotus Crown');
});

test('createCustomPreset serializes optical state and throws on empty name', () => {
  assert.throws(() => createCustomPreset('', DEFAULT_OPTICAL_STATE, 4));
  const preset = createCustomPreset('Starlight Trunk', DEFAULT_OPTICAL_STATE, 4);
  assert.equal(preset.indexLabel, '05');
  assert.equal(preset.name, 'Starlight Trunk');
  assert.equal(preset.isCustom, true);
  assert.equal(preset.state.symmetryFolds, 8);
});

test('bpmToBeatDurationMs converts BPM safely', () => {
  assert.equal(bpmToBeatDurationMs(60), 1000);
  assert.equal(bpmToBeatDurationMs(120), 500);
});

test('generateElephantMandalaSvgString includes lotus crown and broken tusk in ganesha-lotus mode', () => {
  const ganeshaSvg = generateElephantMandalaSvgString({
    symmetryFolds: 8,
    rotationDeg: 15,
    cyanAmberBalance: 50,
    lotusRings: 2,
    elephantMotif: 'ganesha-lotus',
  });
  assert.ok(ganeshaSvg.includes('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(ganeshaSvg.includes('Faceted Crystal Lotus Crown'));
  assert.ok(ganeshaSvg.includes('560,572 535,578 554,616 579,606 568,596'));

  const classicSvg = generateElephantMandalaSvgString({
    symmetryFolds: 8,
    rotationDeg: 0,
    cyanAmberBalance: 50,
    lotusRings: 2,
    elephantMotif: 'classic-twin',
  });
  assert.ok(!classicSvg.includes('Faceted Crystal Lotus Crown'));
  assert.ok(classicSvg.includes('560,572 535,578 568,650 615,625 585,615'));

  const geminiSvg = generateElephantMandalaSvgString({
    symmetryFolds: 12,
    rotationDeg: 0,
    cyanAmberBalance: 50,
    lotusRings: 3,
    elephantMotif: 'gemini-prism',
  });
  assert.ok(geminiSvg.includes('Gemini Twin-Star Prism Crest'));
  assert.ok(geminiSvg.includes('Gemini Twin Pillar Glyph'));

  const peridotSvg = generateElephantMandalaSvgString({
    symmetryFolds: 8,
    rotationDeg: 0,
    cyanAmberBalance: 46,
    lotusRings: 3,
    elephantMotif: 'peridot-sun',
  });
  assert.ok(peridotSvg.includes('Peridot Gem of the Sun Octagonal Sunburst Crown'));
  assert.ok(peridotSvg.includes('#84cc16'));
});
