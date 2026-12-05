import test from 'node:test';
import assert from 'node:assert/strict';
import { careStamp } from './care-dates.ts';

test('source timestamps agree with Eastern chart days across the UTC date boundary', () => {
  assert.equal(careStamp('2026-04-14T00:00:00Z'), 'Apr 13, 8:00 PM EDT');
  assert.equal(careStamp('2026-04-13T20:00:00-04:00'), 'Apr 13, 8:00 PM EDT');
  assert.equal(careStamp('2026-12-14T00:00:00Z'), 'Dec 13, 7:00 PM EST');
});
