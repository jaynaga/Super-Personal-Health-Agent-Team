import assert from 'node:assert/strict';
import { test } from 'node:test';
import { savedMessageActor, canRetrySavedMessage } from './care-messages.ts';

const people = [{ id: 'maya', display_name: 'Maya Patel' }, { id: 'raj', display_name: 'Raj Patel' }];
const failed = { role: 'user', source_id: 's1', processing_status: 'failed', result: null };
const mayRetry = (actor, sourceName) => canRetrySavedMessage(failed, actor, 'raj', [{ id: 's1', source_name: sourceName }], people);

test('a caregiver cannot replay a patient-authored failed report as their own', () => {
  const sources = [{ id: 's1', source_name: 'Patient conversation' }];
  assert.equal(savedMessageActor(failed, 'raj', sources, people), 'raj');
  assert.equal(mayRetry('maya', 'Patient conversation'), false);
  assert.equal(mayRetry('raj', 'Patient conversation'), true);
});

test('failed caregiver messages retain their original sender across identity changes', () => {
  assert.equal(mayRetry('maya', 'Caregiver conversation (Maya Patel)'), true);
  assert.equal(mayRetry('raj', 'Caregiver conversation (Maya Patel)'), false);
});

test('missing provenance never attributes a saved message to its current viewer', () => {
  assert.equal(savedMessageActor(failed, 'raj', [], people), undefined);
  assert.equal(canRetrySavedMessage(failed, 'maya', 'raj', [], people), false);
  assert.equal(canRetrySavedMessage(undefined, 'maya', 'raj', [], people), false);
});

test('processed and assistant messages are not offered for replay', () => {
  const processed = { ...failed, processing_status: 'processed', result: { acting_user: 'maya' } };
  assert.equal(savedMessageActor(processed, 'raj', [], people), 'maya');
  assert.equal(canRetrySavedMessage(processed, 'maya', 'raj', [], people), false);
  assert.equal(canRetrySavedMessage({ ...failed, role: 'assistant' }, 'raj', 'raj', [{ id: 's1', source_name: 'Patient conversation' }], people), false);
});
