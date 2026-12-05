import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { permission, seedGrants, visibleTeenRecords } from './consent.ts';

const raj = { id: 'raj', age: 78 };
const teen = { id: 'anika', age: 16 };

test('proxy permissions distinguish active, expired, pending and revoked grants', () => {
  const grant = seedGrants.raj;
  assert.equal(permission('maya', raj, grant, grant.expiry), 'full');
  assert.equal(permission('maya', raj, grant, '2027-12-06'), 'expired');
  assert.equal(permission('maya', raj, { ...grant, status: 'pending' }), 'pending');
  assert.equal(permission('maya', raj, { ...grant, status: 'revoked' }), 'revoked');
  assert.equal(permission('raj', raj, { ...grant, status: 'revoked' }), 'self');
  assert.equal(permission('leo', raj, grant), 'none');
  assert.equal(permission('maya', teen), 'none');
  assert.equal(permission('desmond', raj), 'limited');
  assert.equal(permission('desmond', { id: 'leo', age: 12 }), 'limited');
  assert.equal(permission('desmond', { id: 'maya', age: 55 }), 'none');
});

test('teen proxy excludes all three sensitive categories, even if an old grant says full', () => {
  const access = permission('maya', teen, seedGrants.raj, '2026-12-05');
  assert.equal(access, 'limited');
  assert.deepEqual(visibleTeenRecords(access).map(row => row.category), ['general']);
  assert.deepEqual(visibleTeenRecords(permission('anika', teen)).map(row => row.category), [
    'general', 'reproductive', 'mental', 'substance',
  ]);
  assert.deepEqual(visibleTeenRecords(permission('leo', teen)), []);
});
