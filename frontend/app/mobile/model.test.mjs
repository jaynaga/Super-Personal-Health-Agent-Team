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
  const expected = { dose: [0, 2], allergy: [0, 2], brand: [0, 1], stale: [0], code: [0, 2], stopped: [0, 2], name: [0, 1, 2], interaction: [0, 1] };
  assert.equal(issues.length, 8);
  for (const issue of issues) assert.deepEqual(issue.sources, expected[issue.id], issue.id);
});

test('mobile medication citations point to the facilities that actually report them', () => {
  const expected = { Apixaban: [1, 2], Atorvastatin: [0, 1], Metformin: [0, 2], Ibuprofen: [0], Lisinopril: [0, 2] };
  for (const medication of raj.medications) assert.deepEqual(medication.sources, expected[medication.label], medication.label);
  assert.ok(raj.sources[0].rows.some(row => row.value === 'Lipitor 20 mg daily'));
  assert.ok(raj.sources[1].rows.some(row => row.value === 'Atorvastatin 20 mg daily'));
  assert.match(raj.sources[0].rows[0].value, /^Grace Sebastien/);
  assert.ok(raj.sources[0].rows.some(row => row.value.includes('HbA1c 7.1%')));
});

test('cited originals retain the schedules and discharge context shown in the medication list', () => {
  assert.ok(raj.sources[0].rows.some(row => row.value === 'Lisinopril 10 mg daily · active'));
  assert.ok(raj.sources[2].rows.some(row => row.value === 'Lisinopril 10 mg daily · discontinued at discharge'));
  assert.ok(raj.sources[2].rows.some(row => row.value === 'Apixaban 5 mg twice daily · added after hospital stay'));
});
