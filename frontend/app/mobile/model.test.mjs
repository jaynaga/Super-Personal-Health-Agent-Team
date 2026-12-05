import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Next resolves extensionless TS imports; use the same model under Node's runner.
registerHooks({ resolve(specifier, context, next) {
  return next(['../data', '../chat'].includes(specifier) && context.parentURL?.endsWith('/mobile/model.ts') ? `${specifier}.ts` : specifier, context);
} });
const { issues, profiles, answerQuestion } = await import('./model.ts');
const raj = profiles.find(person => person.id === 'raj');

test('mobile distinguishes routine stroke questions from current emergencies', () => {
  for (const question of ['How can Dad prevent another stroke?', 'What about his past stroke?', 'He had a stroke last year.']) {
    assert.notEqual(answerQuestion(question, raj).emergency, true, question);
  }
  for (const question of ['Dad is having a stroke.', 'Dad is having another stroke like last year.', 'His face is drooping.', 'He is not breathing.']) {
    const answer = answerQuestion(question, raj);
    assert.equal(answer.emergency, true, question);
    assert.equal(answer.sources, undefined);
  }
});

test('mobile keeps dose-risk questions source backed while alerting on reported overdoses', () => {
  const answer = answerQuestion('Could the higher metformin dose cause an overdose?', raj);
  assert.notEqual(answer.emergency, true);
  assert.match(answer.text, /500 mg.*1,000 mg/);
  assert.deepEqual(answer.sources, [0, 2]);
  assert.equal(answerQuestion('He may be overdosing on metformin.', raj).emergency, true);
  assert.equal(answerQuestion('Dad took an extra metformin dose. Could this cause an overdose?', raj).emergency, true);
  assert.equal(answerQuestion('Dad has never taken this much metformin before. Could this cause an overdose?', raj).emergency, true);
  const denied = answerQuestion("Dad hasn't taken metformin. Could the higher dose cause an overdose?", raj);
  assert.notEqual(denied.emergency, true);
  assert.deepEqual(denied.sources, [0, 2]);
  const untakenAmount = answerQuestion("Dad hasn't taken this much metformin yet. Could the higher dose cause an overdose?", raj);
  assert.notEqual(untakenAmount.emergency, true);
  assert.deepEqual(untakenAmount.sources, [0, 2]);
  for (const statement of ['Dad has never taken this much metformin before, yet he feels fine.', "Dad hasn't taken this much metformin until now.", "Dad hasn't taken this much metformin (2.5 grams) before.", "Dad hasn't taken this much metformin (2.5 grams) before.No symptoms yet.", "Dad hasn't taken this much metformin (.5 grams) before.No symptoms yet."]) {
    assert.equal(answerQuestion(`${statement} Could this cause an overdose?`, raj).emergency, true, statement);
  }
});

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
  assert.match(raj.sources[0].rows[0].value, /^Raj Patel/);
  assert.ok(raj.sources[0].rows.some(row => row.value.includes('HbA1c 7.1%')));
});

test('cited originals retain the schedules and discharge context shown in the medication list', () => {
  assert.ok(raj.sources[0].rows.some(row => row.value === 'Lisinopril 10 mg daily · active'));
  assert.ok(raj.sources[2].rows.some(row => row.value === 'Lisinopril 10 mg daily · discontinued at discharge'));
  assert.ok(raj.sources[2].rows.some(row => row.value === 'Apixaban 5 mg twice daily · added after hospital stay'));
});
