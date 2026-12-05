import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Next resolves extensionless TS imports; use the same model under Node's runner.
registerHooks({ resolve(specifier, context, next) {
  return next(specifier === '../data' && context.parentURL?.endsWith('/mobile/model.ts') ? '../data.ts' : specifier, context);
} });
const { issues, profiles } = await import('./model.ts');
const raj = profiles.find(person => person.id === 'raj');

test('mobile findings adapt resource references to the correct source facilities', () => {
  const expected = { dose: [0, 2, 3], allergy: [2], brand: [0, 1, 2], stale: [0], code: [2, 3], stopped: [0], name: [0, 1, 2, 3], interaction: [0, 1, 2] };
  assert.equal(issues.length, 8);
  for (const issue of issues) assert.deepEqual(issue.sources, expected[issue.id], issue.id);
});

test('mobile medication citations point to the facilities that actually report them', () => {
  const expected = { Amlodipine: [0, 2], Apixaban: [0, 1, 2], 'Vitamin D3 (cholecalciferol)': [0, 2], Acetaminophen: [0, 2], Meclizine: [0] };
  for (const medication of raj.medications) assert.deepEqual(medication.sources, expected[medication.label], medication.label);
  assert.ok(raj.sources[0].rows.some(row => row.value.startsWith('Meclizine 12.5 mg')));
  assert.ok(raj.sources[1].rows.some(row => row.value === 'Apixaban 5 mg twice daily'));
  assert.match(raj.sources[0].rows[0].value, /^Grace Sebastien/);
  assert.ok(raj.sources[0].rows.some(row => row.value.includes('Blood pressure 130/71')));
});

test('cited originals retain the schedules and discharge context shown in the medication list', () => {
  assert.ok(!raj.sources[2].rows.some(row => /meclizine/i.test(row.value)));
  assert.ok(raj.sources[2].rows.some(row => row.value === 'Apixaban 5 mg twice daily · discharge list'));
  assert.ok(raj.sources[2].rows.some(row => row.value.includes('PT fall prevention evaluation recommended')));
});
