import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contextAt, dailyReadings, readingSegments, sourceDay, wearableAlerts, wearableReadings, windowDays } from './care-wearables.ts';

const source = (id, occurred_at, overrides = {}) => ({ id, source_type: 'wearable', event_type: 'wearable_observation', source_name: 'Demo watch', occurred_at, payload: { text: 'Synthetic reading', device_id: 'watch-a', observation_type: 'sleep_duration', value: 6.5, unit: 'h' }, ...overrides });
const payload = (value, overrides = {}) => ({ text: 'Synthetic reading', device_id: 'watch-a', observation_type: 'sleep_duration', value, unit: 'h', ...overrides });

test('only measured wearable data with compatible units enters the chart, preserving zero', () => {
  const readings = wearableReadings([
    source('valid', '2026-04-12T07:00:00-04:00'),
    source('zero', '2026-04-13T07:00:00-04:00', { payload: payload(0) }),
    ...[null, undefined, '6.5', NaN, Infinity, -2].map((value, i) => source(`bad-${i}`, '2026-04-13T07:00:00-04:00', { payload: payload(value) })),
    source('wrong-unit', '2026-04-13T07:00:00-04:00', { payload: payload(60, { unit: 'minutes' }) }),
    source('wrong-kind', '2026-04-13T07:00:00-04:00', { source_type: 'ehr' }),
    source('missing-device', '2026-04-13T07:00:00-04:00', { payload: payload(6.5, { device_id: null }) }),
    source('invalid-date', 'invalid'),
  ]);
  assert.deepEqual(readings.map(reading => reading.source.id), ['valid', 'zero']);
  assert.equal(readings[1].value, 0);
});

test('daily chart points keep device identity, latest-reading provenance and missing-day gaps', () => {
  const readings = wearableReadings([
    source('earlier', '2026-04-11T07:00:00-04:00'),
    source('latest', '2026-04-11T08:00:00-04:00', { payload: payload(7) }),
    source('other-watch', '2026-04-12T08:00:00-04:00', { payload: payload(8, { device_id: 'watch-b' }) }),
    source('after-gap', '2026-04-13T08:00:00-04:00'),
  ]);
  const days = windowDays('2026-04-13', 7);
  assert.equal(days[0], '2026-04-07');
  const daily = dailyReadings(readings, 'watch-a', 'sleep_duration', days);
  assert.deepEqual(daily.map(reading => reading.source.id), ['latest', 'after-gap']);
  assert.deepEqual(readingSegments(daily).map(segment => segment.length), [1, 1]);
  assert.equal(dailyReadings(readings, 'watch-b', 'sleep_duration', days)[0].source.id, 'other-watch');
});

test('context uses actual dates in Eastern time, never a future clinical record', () => {
  const midnight = source('midnight', '2026-04-14T01:00:00Z');
  assert.equal(sourceDay(midnight), '2026-04-13');
  const records = [source('future', '2026-04-14T10:00:00-04:00', { source_type: 'ehr' }), source('plan', '2026-04-03T10:00:00-04:00', { source_type: 'ehr' })];
  assert.equal(contextAt(records, '2026-04-13', 'ehr').id, 'plan');
  assert.equal(contextAt(records, '2026-04-01', 'ehr'), undefined);
});

test('safety examples are source-backed positive device events, not numeric trend values', () => {
  const alert = source('fall', '2026-04-13T14:20:00-04:00', { payload: payload(1, { observation_type: 'fall_event', unit: 'event' }) });
  const notAnAlert = { ...alert, id: 'no-event', payload: { ...alert.payload, value: 0 } };
  assert.deepEqual(wearableAlerts([alert, notAnAlert]).map(item => item.id), ['fall']);
  assert.deepEqual(wearableReadings([alert]), []);
});
