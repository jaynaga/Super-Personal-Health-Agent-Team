import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerChat, extractCareNote, isEmergency } from './chat.ts';
import { recordSources } from './data.ts';

const people = [
 { id: 'raj', name: 'Raj', full: 'Rajesh Patel', role: 'Father' },
 { id: 'leo', name: 'Leo', full: 'Leo Patel', role: 'Son' },
 { id: 'maya', name: 'Maya', full: 'Maya Patel', role: 'You' },
];
const askRaj = (question, notes = []) => answerChat(question, people[0], people, notes);

test('recognizes emergency descriptions and never attaches clinical citations or saves a note', () => {
 for (const text of ['He cant breathe', 'He can’t breathe', 'He is not breathing', 'Dad is unresponsive', 'She has slurred speech', 'He has chest pressure', 'Severe bleeding', 'His face is drooping']) {
  assert.equal(isEmergency(text), true, text);
  const { answer, note } = askRaj(`Remember ${text}`);
  assert.equal(answer.emergency, true, text);
  assert.equal(answer.citations, undefined, text);
  assert.equal(note, undefined, text);
 }
 for (const text of ["Dad's face droops", 'His face drooped', 'His face was drooping']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
 for (const text of ['Dad is having chest pains', 'He couldn’t breathe', 'She stopped breathing', 'She gasped for air', 'He bleeds heavily', 'Bleeding that wont stop', 'He overdosed']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
});

test('saves durable statements but not questions', () => {
 for (const text of ['Dad stopped taking ibuprofen yesterday.', 'Dad has been dizzy since Monday.', 'Goal: walk every afternoon.']) {
  assert.equal(extractCareNote(text), text);
 }
 for (const text of ['What symptoms did Dad report?', 'Did Dad stop taking ibuprofen', 'Remember whether Dad stopped taking ibuprofen?', 'Please tell me if Dad stopped taking ibuprofen']) {
  assert.equal(extractCareNote(text), undefined);
 }
 assert.equal(extractCareNote('Remember Dad prefers afternoon visits.'), 'Dad prefers afternoon visits.');
});

test('distinguishes active stroke and unresponsiveness from prevention and routines', () => {
 for (const text of [
  'Dad woke up at his usual time',
  'Dad doesn’t wake up until noon',
  'What can help with preventing strokes?',
  'How can I prevent Dad from having a stroke?',
  'Remember Dad wants to ask his doctor about stroke prevention.',
  'Dad had a stroke last year',
 ]) {
  assert.equal(isEmergency(text), false, text);
  assert.equal(askRaj(text).answer.emergency, undefined, text);
 }
 assert.equal(askRaj('Remember Dad woke up at his usual time').note, 'Dad woke up at his usual time');
 for (const text of ['Dad won’t wake up', 'I can’t wake Dad', 'Dad is having a stroke', 'Dad’s having a stroke', 'I think Dad might be having a stroke', 'Dad is showing signs of a stroke', 'Dad has stroke symptoms', 'Stroke symptoms', 'What are the signs of a stroke?']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
});

test('treats stroke mentions as urgent unless they concern prevention, risk, or history', () => {
 for (const text of ['Dad just had a stroke', 'Could this be a stroke?', 'He has a history of stroke, but this could be a stroke.', 'Dad just had a stroke and we need advice on stroke prevention.']) {
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
 for (const text of ['What is Dad’s risk of having another stroke?', 'Remember Dad has a history of strokes.', 'Last year’s stroke affected Dad’s speech.', 'Dad had a stroke two years ago.']) {
  assert.equal(askRaj(text).answer.emergency, undefined, text);
 }
});

test('recognizes failure to wake while excluding ordinary schedule descriptions', () => {
 for (const text of [
  "Dad didn't wake up when I shook him",
  "He doesn't wake up when I shake him",
  'She won’t wake up',
  'I can’t wake him',
  'We couldn’t wake him after calling his name',
  'Dad isn’t waking up',
  'He is not waking up',
  'Dad is unresponsive',
 ]) {
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
 for (const text of [
  "Dad doesn't wake up until noon",
  "Dad didn't wake up at his usual time today",
  "Dad isn't waking up before his alarm anymore",
  'Dad woke up when I shook him',
 ]) {
  assert.equal(askRaj(text).answer.emergency, undefined, text);
 }
});

test('current stroke reports take precedence over comparisons to a previous stroke', () => {
 for (const text of ['Dad is having another stroke like last year', "Dad's having a stroke like his previous stroke", 'Could this be another stroke like last year?', 'Dad just had another stroke like last year']) {
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
 assert.notEqual(askRaj('Dad had a stroke last year').answer.emergency, true);
});

test('hypothetical dose-risk questions retain records without hiding actual overdoses', () => {
 for (const text of ['Could the higher metformin dose cause an overdose?', 'Can this metformin dosage lead to an overdose?', 'Would metformin result in an overdose?', "Dad hasn't taken metformin. Could the higher dose cause an overdose?", 'Dad has not yet taken metformin. Could the higher dose cause an overdose?', 'Dad has never taken metformin. Could the higher dose cause an overdose?', "Dad hasn't swallowed metformin. Could the higher dose cause an overdose?", 'Metformin has not been taken. Could the higher dose cause an overdose?']) {
  const { answer } = askRaj(text);
  assert.notEqual(answer.emergency, true, text);
  assert.match(answer.text, /500 mg.*1,000 mg/, text);
  assert.equal(answer.citations.length, 2, text);
 }
 for (const text of ['He overdosed', 'He may be overdosing', 'He took an overdose of metformin', 'Could this metformin dose cause an overdose? He is unresponsive.', 'He took extra metformin which could cause an overdose', 'Dad took an extra metformin dose. Could this cause an overdose?', 'Could this cause an overdose? He swallowed extra metformin.', "Dad hasn't taken metformin, but he took extra ibuprofen. Could this cause an overdose?"]) {
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
});

test('comparisons with previous intake do not deny a possible current overdose', () => {
 for (const statement of ['Dad has never taken this much metformin before.', "Dad hasn't swallowed so many metformin tablets before.", 'Dad has never ingested that much metformin before.', 'Dad has never taken as much metformin before.']) {
  const { answer } = askRaj(`${statement} Could this cause an overdose?`);
  assert.equal(answer.emergency, true, statement);
  assert.equal(answer.citations, undefined, statement);
 }
});

test('an untaken amount remains hypothetical rather than a reported overdose', () => {
 for (const statement of ["Dad hasn't taken this much metformin yet.", 'Dad has not taken that many metformin tablets.', 'Dad has not yet taken this much metformin.', 'Dad has never taken this much metformin yet.', "Dad hasn't taken this much metformin (2.5 grams) yet."]) {
  const { answer } = askRaj(`${statement} Could the higher dose cause an overdose?`);
  assert.notEqual(answer.emergency, true, statement);
  assert.match(answer.text, /500 mg.*1,000 mg/, statement);
  assert.equal(answer.citations.length, 2, statement);
 }
});

test('overdose intake context preserves temporal cutoffs and decimal amounts', () => {
 for (const statement of ['Dad has never taken this much metformin before, yet he feels fine.', "Dad hasn't taken this much metformin until now.", 'Dad has not taken this much metformin until just now.', "Dad hasn't taken this much metformin (2.5 grams) before.", "Dad hasn't taken this much metformin (2.5 grams) before.No symptoms yet.", "Dad hasn't taken this much metformin (.5 grams) before.No symptoms yet."]) {
  const { answer } = askRaj(`${statement} Could this cause an overdose?`);
  assert.equal(answer.emergency, true, statement);
  assert.equal(answer.citations, undefined, statement);
 }
});

test('does not save requests for information about medication changes', () => {
 for (const text of [
  'Explain why Dad stopped taking ibuprofen',
  'Please, explain how Dad stopped taking ibuprofen',
  'Show me what Dad stopped taking',
  'Can you check whether Dad stopped taking ibuprofen',
  'Remember: explain why Dad stopped taking ibuprofen',
 ]) {
  assert.equal(extractCareNote(text), undefined, text);
  assert.equal(askRaj(text).note, undefined, text);
 }
});

test('grounds the interaction answer in the exact supporting rows', () => {
 const { answer } = askRaj('Is Dad taking anything that interacts with his new blood thinner?');
 assert.match(answer.text, /increase bleeding risk/);
 assert.match(answer.text, /doctor or pharmacist/);
 assert.equal(answer.citations.length, 2);
 assert.deepEqual(answer.citations.map(citation => citation.rows.map(row => {
  const { id, type, value } = recordSources.raj[citation.source].resources[row];
  return [id, `${type}: ${value}`];
 })), [
  [['2-1', 'MedicationRequest: Apixaban 5 mg twice daily']],
  [['1-3', 'MedicationStatement: Ibuprofen 200 mg as needed']],
 ]);
});

test('retrieves only relevant care notes and refuses cross-profile queries', () => {
 const notes = ['Dad prefers afternoon visits.', 'Dad stopped taking ibuprofen yesterday.'];
 const { answer } = askRaj('What time does Dad prefer for appointments?', notes);
 assert.match(answer.text, /afternoon visits/);
 assert.doesNotMatch(answer.text, /ibuprofen/);
 assert.equal(answer.citations, undefined);
 const wrongProfile = askRaj('What vaccines does Leo need?', notes);
 assert.match(wrongProfile.answer.text, /Switch to Leo/);
 assert.equal(wrongProfile.answer.citations, undefined);
 assert.match(askRaj('What vaccines are due?').answer.text, /couldn’t find/);
});

test('deduplicates citations by facility while retaining every supporting row', () => {
 const { answer } = askRaj('Summarize Dad’s record for his next appointment.');
 assert.deepEqual(answer.citations, [{ source: 0, rows: [0, 4] }, { source: 2, rows: [0, 3] }]);
});

test('keeps notes about the active person when a caregiver is mentioned', () => {
 const statement = "Maya helps coordinate Dad's care with his doctors.";
 assert.equal(askRaj(`Remember ${statement}`).note, statement);
 assert.equal(askRaj('Remember Dad prefers when Maya comes to visits.').note, 'Dad prefers when Maya comes to visits.');
 const anotherMember = askRaj('Remember Leo prefers afternoon appointments.');
 assert.equal(anotherMember.note, undefined);
 assert.match(anotherMember.answer.text, /Switch to Leo/);
});

test('uses household relationships to resolve the subject of requests and notes', () => {
 const askLeo = question => answerChat(question, people[1], people, []);
 for (const statement of ['Father prefers afternoon visits', 'My dad prefers afternoon visits', 'Remember Father prefers afternoon visits']) {
  const { note, answer } = askLeo(statement);
  assert.equal(note, undefined, statement);
  assert.match(answer.text, /Switch to Raj/, statement);
 }
 assert.match(askRaj('Does my son need a flu vaccine?').answer.text, /Switch to Leo/);
 assert.equal(askRaj('Father prefers afternoon visits').note, 'Father prefers afternoon visits');
 assert.equal(askRaj('Remember Maya helps coordinate Father’s care.').note, 'Maya helps coordinate Father’s care.');
});
