import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerChat, extractCareNote, isEmergency } from './chat.ts';
import { recordSources } from './data.ts';

const people = [
 { id: 'grace', name: 'Grace', full: 'Grace Sebasten', role: 'Grandmother' },
 { id: 'leo', name: 'Leo', full: 'Leo Sebasten', role: 'Child' },
 { id: 'emily', name: 'Emily', full: 'Emily Sebasten', role: 'You' },
];
const askGrace = (question, notes = []) => answerChat(question, people[0], people, notes);

test('recognizes emergency descriptions and never attaches clinical citations or saves a note', () => {
 for (const text of ['He cant breathe', 'He can’t breathe', 'He is not breathing', 'Grandma is unresponsive', 'She has slurred speech', 'He has chest pressure', 'Severe bleeding', 'His face is drooping']) {
  assert.equal(isEmergency(text), true, text);
  const { answer, note } = askGrace(`Remember ${text}`);
  assert.equal(answer.emergency, true, text);
  assert.equal(answer.citations, undefined, text);
  assert.equal(note, undefined, text);
 }
 for (const text of ["Grandma's face droops", 'Her face drooped', 'Her face was drooping']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askGrace(text).answer.emergency, true, text);
 }
 for (const text of ['Grandma is having chest pains', 'He couldn’t breathe', 'She stopped breathing', 'She gasped for air', 'He bleeds heavily', 'Bleeding that wont stop', 'He overdosed']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askGrace(text).answer.emergency, true, text);
 }
});

test('saves durable statements but not questions', () => {
 for (const text of ['Grandma stopped taking ibuprofen yesterday.', 'Grandma has been dizzy since Monday.', 'Goal: walk every afternoon.']) {
  assert.equal(extractCareNote(text), text);
 }
 for (const text of ['What symptoms did Grandma report?', 'Did Grandma stop taking ibuprofen', 'Remember whether Grandma stopped taking ibuprofen?', 'Please tell me if Grandma stopped taking ibuprofen']) {
  assert.equal(extractCareNote(text), undefined);
 }
 assert.equal(extractCareNote('Remember Grandma prefers afternoon visits.'), 'Grandma prefers afternoon visits.');
});

test('distinguishes active stroke and unresponsiveness from prevention and routines', () => {
 for (const text of [
  'Grandma woke up at her usual time',
  'Grandma doesn’t wake up until noon',
  'What can help with preventing strokes?',
  'How can I prevent Grandma from having a stroke?',
  'Remember Grandma wants to ask his doctor about stroke prevention.',
  'Grandma had a stroke last year',
 ]) {
  assert.equal(isEmergency(text), false, text);
  assert.equal(askGrace(text).answer.emergency, undefined, text);
 }
 assert.equal(askGrace('Remember Grandma woke up at her usual time').note, 'Grandma woke up at her usual time');
 for (const text of ['Grandma won’t wake up', 'I can’t wake Grandma', 'Grandma is having a stroke', 'Grandma’s having a stroke', 'I think Grandma might be having a stroke', 'Grandma is showing signs of a stroke', 'Grandma has stroke symptoms', 'Stroke symptoms', 'What are the signs of a stroke?']) {
  assert.equal(isEmergency(text), true, text);
  assert.equal(askGrace(text).answer.emergency, true, text);
 }
});

test('treats stroke mentions as urgent unless they concern prevention, risk, or history', () => {
 for (const text of ['Grandma just had a stroke', 'Could this be a stroke?', 'She has a history of stroke, but this could be a stroke.', 'Grandma just had a stroke and we need advice on stroke prevention.']) {
  assert.equal(askGrace(text).answer.emergency, true, text);
 }
 for (const text of ['What is Grandma’s risk of having another stroke?', 'Remember Grandma has a history of strokes.', 'Last year’s stroke affected Grandma’s speech.', 'Grandma had a stroke two years ago.']) {
  assert.equal(askGrace(text).answer.emergency, undefined, text);
 }
});

test('recognizes failure to wake while excluding ordinary schedule descriptions', () => {
 for (const text of [
  "Grandma didn't wake up when I shook him",
  "He doesn't wake up when I shake him",
  'She won’t wake up',
  'I can’t wake him',
  'We couldn’t wake him after calling his name',
  'Grandma isn’t waking up',
  'He is not waking up',
  'Grandma is unresponsive',
 ]) {
  assert.equal(askGrace(text).answer.emergency, true, text);
 }
 for (const text of [
  "Grandma doesn't wake up until noon",
  "Grandma didn't wake up at his usual time today",
  "Grandma isn't waking up before his alarm anymore",
  'Grandma woke up when I shook him',
 ]) {
  assert.equal(askGrace(text).answer.emergency, undefined, text);
 }
});

test('does not save requests for information about medication changes', () => {
 for (const text of [
  'Explain why Grandma stopped taking ibuprofen',
  'Please, explain how Grandma stopped taking ibuprofen',
  'Show me what Grandma stopped taking',
  'Can you check whether Grandma stopped taking ibuprofen',
  'Remember: explain why Grandma stopped taking ibuprofen',
 ]) {
  assert.equal(extractCareNote(text), undefined, text);
  assert.equal(askGrace(text).note, undefined, text);
 }
});

test('grounds the blood thinner answer in the exact supporting rows', () => {
 const { answer } = askGrace('Is Grandma on a blood thinner?');
 assert.match(answer.text, /apixaban 5 mg twice daily/);
 assert.match(answer.text, /pharmacist/);
 assert.deepEqual(answer.citations.map(citation => citation.rows.map(row => recordSources.grace[citation.source].resources[row].id)), [
  ['1-2'], ['2-2', '2-3'], ['3-2'],
 ]);
});

test('retrieves only relevant care notes and refuses cross-profile queries', () => {
 const notes = ['Grandma prefers afternoon visits.', 'Grandma stopped taking ibuprofen yesterday.'];
 const { answer } = askGrace('What time does Grandma prefer for appointments?', notes);
 assert.match(answer.text, /afternoon visits/);
 assert.doesNotMatch(answer.text, /ibuprofen/);
 assert.equal(answer.citations, undefined);
 const wrongProfile = askGrace('What vaccines does Leo need?', notes);
 assert.match(wrongProfile.answer.text, /Switch to Leo/);
 assert.equal(wrongProfile.answer.citations, undefined);
 assert.match(askGrace('What vaccines are due?').answer.text, /couldn’t find/);
});

test('deduplicates citations by facility while retaining every supporting row', () => {
 const { answer } = askGrace('Summarize Grandma’s record for her next appointment.');
 assert.deepEqual(answer.citations, [{ source: 2, rows: [4, 5, 6] }, { source: 0, rows: [5, 4] }, { source: 3, rows: [2, 3, 4, 5] }, { source: 1, rows: [2] }]);
});

test('keeps notes about the active person when a caregiver is mentioned', () => {
 const statement = "Emily helps coordinate Grandma's care with her doctors.";
 assert.equal(askGrace(`Remember ${statement}`).note, statement);
 assert.equal(askGrace('Remember Grandma prefers when Emily comes to visits.').note, 'Grandma prefers when Emily comes to visits.');
 const anotherMember = askGrace('Remember Leo prefers afternoon appointments.');
 assert.equal(anotherMember.note, undefined);
 assert.match(anotherMember.answer.text, /Switch to Leo/);
});

test('uses household relationships to resolve the subject of requests and notes', () => {
 const askLeo = question => answerChat(question, people[1], people, []);
 for (const statement of ['Grandmother prefers afternoon visits', 'My grandma prefers afternoon visits', 'Remember Grandmother prefers afternoon visits']) {
  const { note, answer } = askLeo(statement);
  assert.equal(note, undefined, statement);
  assert.match(answer.text, /Switch to Grace/, statement);
 }
 assert.match(askGrace('Does my kid need a flu vaccine?').answer.text, /Switch to Leo/);
 assert.equal(askGrace('Grandmother prefers afternoon visits').note, 'Grandmother prefers afternoon visits');
 assert.equal(askGrace('Remember Emily helps coordinate Grandmother’s care.').note, 'Emily helps coordinate Grandmother’s care.');
});
