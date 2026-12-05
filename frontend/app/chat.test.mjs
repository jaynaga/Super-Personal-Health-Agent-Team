import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerChat, extractCareNote, isEmergency } from './chat.ts';
import { recordSources } from './data.ts';

const people = [
 { id: 'raj', name: 'Grace', full: 'Grace Sebastien', role: 'Mother' },
 { id: 'leo', name: 'Malik', full: 'Malik Hodge', role: 'Son' },
 { id: 'maya', name: 'Simone', full: 'Simone Hodge', role: 'You' },
];
const askRaj = (question, notes = []) => answerChat(question, people[0], people, notes);

test('recognizes emergency descriptions and never attaches clinical citations or saves a note', () => {
 for (const text of ['He cant breathe', 'He can’t breathe', 'He is not breathing', 'Mom is unresponsive', 'She has slurred speech', 'He has chest pressure', 'Severe bleeding', 'His face is drooping']) {
  assert.equal(isEmergency(text), true, text);
  const { answer, note } = askRaj(`Remember ${text}`);
  assert.equal(answer.emergency, true, text);
  assert.equal(answer.citations, undefined, text);
  assert.equal(note, undefined, text);
 }
 for (const text of ["Mom's face droops", 'Her face drooped', 'Her face was drooping']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
 for (const text of ['Mom is having chest pains', 'He couldn’t breathe', 'She stopped breathing', 'She gasped for air', 'He bleeds heavily', 'Bleeding that wont stop', 'He overdosed']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
});

test('saves durable statements but not questions', () => {
 for (const text of ['Mom stopped taking ibuprofen yesterday.', 'Mom has been dizzy since Monday.', 'Goal: walk every afternoon.']) {
  assert.equal(extractCareNote(text), text);
 }
 for (const text of ['What symptoms did Mom report?', 'Did Mom stop taking ibuprofen', 'Remember whether Mom stopped taking ibuprofen?', 'Please tell me if Mom stopped taking ibuprofen']) {
  assert.equal(extractCareNote(text), undefined);
 }
 assert.equal(extractCareNote('Remember Mom prefers afternoon visits.'), 'Mom prefers afternoon visits.');
});

test('distinguishes active stroke and unresponsiveness from prevention and routines', () => {
 for (const text of [
  'Mom woke up at her usual time',
  'Mom doesn’t wake up until noon',
  'What can help with preventing strokes?',
  'How can I prevent Mom from having a stroke?',
  'Remember Mom wants to ask his doctor about stroke prevention.',
  'Mom had a stroke last year',
 ]) {
  assert.equal(isEmergency(text), false, text);
  assert.equal(askRaj(text).answer.emergency, undefined, text);
 }
 assert.equal(askRaj('Remember Mom woke up at her usual time').note, 'Mom woke up at her usual time');
 for (const text of ['Mom won’t wake up', 'I can’t wake Mom', 'Mom is having a stroke', 'Mom’s having a stroke', 'I think Mom might be having a stroke', 'Mom is showing signs of a stroke', 'Mom has stroke symptoms', 'Stroke symptoms', 'What are the signs of a stroke?']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
});

test('treats stroke mentions as urgent unless they concern prevention, risk, or history', () => {
 for (const text of ['Mom just had a stroke', 'Could this be a stroke?', 'She has a history of stroke, but this could be a stroke.', 'Mom just had a stroke and we need advice on stroke prevention.']) {
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
 for (const text of ['What is Mom’s risk of having another stroke?', 'Remember Mom has a history of strokes.', 'Last year’s stroke affected Mom’s speech.', 'Mom had a stroke two years ago.']) {
  assert.equal(askRaj(text).answer.emergency, undefined, text);
 }
});

test('recognizes failure to wake while excluding ordinary schedule descriptions', () => {
 for (const text of [
  "Mom didn't wake up when I shook him",
  "He doesn't wake up when I shake him",
  'She won’t wake up',
  'I can’t wake him',
  'We couldn’t wake him after calling his name',
  'Mom isn’t waking up',
  'He is not waking up',
  'Mom is unresponsive',
 ]) {
  assert.equal(askRaj(text).answer.emergency, true, text);
 }
 for (const text of [
  "Mom doesn't wake up until noon",
  "Mom didn't wake up at his usual time today",
  "Mom isn't waking up before his alarm anymore",
  'Mom woke up when I shook him',
 ]) {
  assert.equal(askRaj(text).answer.emergency, undefined, text);
 }
});

test('does not save requests for information about medication changes', () => {
 for (const text of [
  'Explain why Mom stopped taking ibuprofen',
  'Please, explain how Mom stopped taking ibuprofen',
  'Show me what Mom stopped taking',
  'Can you check whether Mom stopped taking ibuprofen',
  'Remember: explain why Mom stopped taking ibuprofen',
 ]) {
  assert.equal(extractCareNote(text), undefined, text);
  assert.equal(askRaj(text).note, undefined, text);
 }
});

test('grounds the interaction answer in the exact supporting rows', () => {
 const { answer } = askRaj('Is Mom taking anything that interacts with his new blood thinner?');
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
 const notes = ['Mom prefers afternoon visits.', 'Mom stopped taking ibuprofen yesterday.'];
 const { answer } = askRaj('What time does Mom prefer for appointments?', notes);
 assert.match(answer.text, /afternoon visits/);
 assert.doesNotMatch(answer.text, /ibuprofen/);
 assert.equal(answer.citations, undefined);
 const wrongProfile = askRaj('What vaccines does Malik need?', notes);
 assert.match(wrongProfile.answer.text, /Switch to Malik/);
 assert.equal(wrongProfile.answer.citations, undefined);
 assert.match(askRaj('What vaccines are due?').answer.text, /couldn’t find/);
});

test('deduplicates citations by facility while retaining every supporting row', () => {
 const { answer } = askRaj('Summarize Mom’s record for her next appointment.');
 assert.deepEqual(answer.citations, [{ source: 0, rows: [0, 4] }, { source: 2, rows: [0, 3] }]);
});

test('keeps notes about the active person when a caregiver is mentioned', () => {
 const statement = "Simone helps coordinate Mom's care with her doctors.";
 assert.equal(askRaj(`Remember ${statement}`).note, statement);
 assert.equal(askRaj('Remember Mom prefers when Simone comes to visits.').note, 'Mom prefers when Simone comes to visits.');
 const anotherMember = askRaj('Remember Malik prefers afternoon appointments.');
 assert.equal(anotherMember.note, undefined);
 assert.match(anotherMember.answer.text, /Switch to Malik/);
});

test('uses household relationships to resolve the subject of requests and notes', () => {
 const askLeo = question => answerChat(question, people[1], people, []);
 for (const statement of ['Mother prefers afternoon visits', 'My mom prefers afternoon visits', 'Remember Mother prefers afternoon visits']) {
  const { note, answer } = askLeo(statement);
  assert.equal(note, undefined, statement);
  assert.match(answer.text, /Switch to Grace/, statement);
 }
 assert.match(askRaj('Does my son need a flu vaccine?').answer.text, /Switch to Malik/);
 assert.equal(askRaj('Mother prefers afternoon visits').note, 'Mother prefers afternoon visits');
 assert.equal(askRaj('Remember Simone helps coordinate Mother’s care.').note, 'Simone helps coordinate Mother’s care.');
});
