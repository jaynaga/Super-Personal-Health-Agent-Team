import type { Source } from './care-api';

export const metrics = {
  sleep_duration: { label: 'Sleep', description: 'Sleep duration', unit: 'h', step: 2, digits: 1 },
  step_count: { label: 'Movement', description: 'Daily steps', unit: 'steps', step: 1000, digits: 0 },
  resting_heart_rate: { label: 'Resting heart rate', description: 'Resting heart rate', unit: 'bpm', step: 20, digits: 0 },
} as const;
export type Metric = keyof typeof metrics;
export type Reading = { source: Source; device: string; metric: Metric; day: string; value: number };
const dayMs = 86_400_000;

// Use the profile fixture timezone consistently, not the presenter's browser timezone.
export function sourceDay(source: Source) {
  if (!Number.isFinite(Date.parse(source.occurred_at))) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(source.occurred_at));
}
export function dayLabel(day: string) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(new Date(`${day}T12:00:00Z`));
}
export function windowDays(last: string, length: number) {
  const end = Date.parse(`${last}T12:00:00Z`);
  return Array.from({ length }, (_, index) => new Date(end - (length - 1 - index) * dayMs).toISOString().slice(0, 10));
}
export function wearableReadings(sources: Source[]): Reading[] {
  return sources.flatMap(source => {
    const { observation_type: kind, device_id: device, value, unit } = source.payload;
    if (source.source_type !== 'wearable' || source.event_type !== 'wearable_observation' || !device ||
        !kind || !Object.hasOwn(metrics, kind) || typeof value !== 'number' || !Number.isFinite(value) || value < 0) return [];
    const metric = kind as Metric, day = sourceDay(source);
    // Do not silently merge or convert measurements with incompatible units.
    if (!day || unit !== metrics[metric].unit) return [];
    return [{ source, device, metric, day, value }];
  }).sort((a, b) => Date.parse(a.source.occurred_at) - Date.parse(b.source.occurred_at));
}
export function dailyReadings(readings: Reading[], device: string, metric: Metric, days: string[]) {
  // Latest stored reading per day, never a fabricated average or a zero for a missing day.
  const selected = readings.filter(r => r.device === device && r.metric === metric && days.includes(r.day));
  return [...new Map(selected.map(reading => [reading.day, reading])).values()];
}
export function readingSegments(readings: Reading[]) {
  const segments: Reading[][] = [];
  for (const reading of readings) {
    const previous = segments.at(-1)?.at(-1);
    if (!previous || Date.parse(reading.day) - Date.parse(previous.day) > dayMs) segments.push([]);
    segments.at(-1)!.push(reading);
  }
  return segments;
}
export function contextAt(sources: Source[], day: string, type: 'ehr' | 'patient') {
  return sources.filter(source => source.source_type === type && sourceDay(source) && sourceDay(source) <= day)
    .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at))[0];
}
export function wearableAlerts(sources: Source[]) {
  return sources.filter(source => source.source_type === 'wearable' && source.event_type === 'wearable_observation' &&
    source.payload.device_id && ['fall_event', 'safe_zone_exit'].includes(source.payload.observation_type || '') &&
    source.payload.value === 1 && source.payload.unit === 'event' && sourceDay(source))
    .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at));
}
export function readingLabel(reading: Reading) {
  const metric = metrics[reading.metric];
  return `${reading.value.toLocaleString('en-US', { maximumFractionDigits: metric.digits })} ${metric.unit}`;
}
