import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCareClient } from './care-api.ts';

test('calling requires an explicit voice transport, revision and existing backend consent routes', async () => {
  const calls = [];
  const api = createCareClient('/care-api', 'emily', async (url, options) => { calls.push({ url, ...options, body: options.body && JSON.parse(options.body) }); return Response.json({}); });
  const task = { id: 'task-1', revision: 'abc123', voice: { proposed_at: '2026-04-22T09:00:00-04:00' } };
  await api.prepare('grace', task.id, null);
  assert.deepEqual(calls[0].body, { mode: 'constraints' });
  assert.equal(calls.some(call => call.url.endsWith('/approve')), false);
  await api.transition('grace', task, 'approve');
  assert.equal(calls[1].body.transport, 'simulated');
  await api.transition('grace', task, 'approve', 'voice');
  assert.equal(calls[2].body.transport, 'voice');
  assert.equal(calls[2].body.expected_revision, task.revision);
  await api.voice('grace', task.id);
  assert.equal(calls[3].method, 'GET');
  assert.equal(calls[3].url, '/care-api/v1/profiles/grace/tasks/task-1/voice');
  await api.voiceDecision('grace', task, 'approve');
  assert.equal(calls[4].body.proposed_at, task.voice.proposed_at);
  assert.equal(calls[4].url, '/care-api/v1/profiles/grace/tasks/task-1/voice/approve');
  await api.voiceDecision('grace', task, 'decline');
  assert.equal(calls[5].body.proposed_at, undefined);
  assert.ok(calls.every(call => call.headers['X-Acting-User'] === 'emily'));
});

test('dense wearable pages cannot evict clinical context from the snapshot', async () => {
  const recent = { id: 'watch', occurred_at: '2026-04-13T08:00:00Z' };
  const clinical = { id: 'care-plan', occurred_at: '2026-04-03T08:00:00Z' };
  const api = createCareClient('', 'emily', async url => Response.json(url.includes('source_type=ehr') ? [clinical] : url.includes('/sources') ? [recent] : url.includes('/state') ? {} : []));
  const snapshot = await api.snapshot('grace', true);
  assert.deepEqual(snapshot.sources.map(source => source.id), ['watch', 'care-plan']);
});
