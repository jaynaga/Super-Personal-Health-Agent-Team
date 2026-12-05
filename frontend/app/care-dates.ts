// Keep chart days and original-source timestamps on the same care-service clock,
// regardless of the caregiver browser's own time zone.
export function careStamp(value?: string) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', { timeZone: 'America/New_York', timeZoneName: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
