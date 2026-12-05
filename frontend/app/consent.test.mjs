import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { permission, seedGrants, visibleTeenRecords } from './consent.ts';

const grace = { id: 'grace', age: 78 };
const teen = { id: 'anika', age: 16 };

test('proxy permissions distinguish active, expired, pending and revoked grants', () => {
  const grant = seedGrants.grace;
  assert.equal(permission('emily', grace, grant, grant.expiry), 'full');
  assert.equal(permission('emily', grace, grant, '2027-12-06'), 'expired');
  assert.equal(permission('emily', grace, { ...grant, status: 'pending' }), 'pending');
  assert.equal(permission('emily', grace, { ...grant, status: 'revoked' }), 'revoked');
  assert.equal(permission('grace', grace, { ...grant, status: 'revoked' }), 'self');
  assert.equal(permission('leo', grace, grant), 'none');
  assert.equal(permission('emily', teen), 'none');
});

test('teen proxy excludes all three sensitive categories, even if an old grant says full', () => {
  const access = permission('emily', teen, seedGrants.grace, '2026-12-05');
  assert.equal(access, 'limited');
  assert.deepEqual(visibleTeenRecords(access).map(row => row.category), ['general']);
  assert.deepEqual(visibleTeenRecords(permission('anika', teen)).map(row => row.category), [
    'general', 'reproductive', 'mental', 'substance',
  ]);
  assert.deepEqual(visibleTeenRecords(permission('leo', teen)), []);
});
