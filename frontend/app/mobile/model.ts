import { conditions, facilities, groupCitations, issues as sharedIssues, medications, people, personalFacilities, recordSources, type ResourceId } from '../data';

const facilityIndices = (refs: readonly ResourceId[]) => groupCitations(recordSources.grace, refs).map(group => group.facility);
export const issues = sharedIssues.map(issue => ({ ...issue, sources: facilityIndices(issue.sources) }));
export type MemberId = 'emily' | 'grace' | 'leo';
export type Tab = 'home' | 'records' | 'ask' | 'care' | 'more';
export type Chat = { role: 'user' | 'assistant'; text: string; sources?: number[]; emergency?: boolean };
export type Entry = { label: string; value: string; note?: string; sources: number[]; warning?: boolean };
export type Source = { name: string; short: string; kind: string; count: number; date: string; clinician: string; rows: { label: string; value: string }[] };
export type Profile = { id: MemberId; name: string; full: string; age: number; dob: string; born?: string; residence?: string; role: string; initials: string; color: string; sources: Source[]; medications: Entry[]; conditions: Entry[]; labs: Entry[]; appointment: { day: string; month: string; date: string; title: string; time: string; place: string; clinician: string } };

const rowLabel = (type: string) => type.startsWith('Medication') ? 'Medication' : type === 'DocumentReference' ? 'Document' : type;
const graceSources: Source[] = facilities.map((f, i) => ({ ...f, clinician: f.doctor, rows: [
  { label: 'Name', value: `${recordSources.grace[i].patientName || 'Grace Sebasten'} · November 2, 1946` },
  ...recordSources.grace[i].resources.map(resource => ({ label: rowLabel(resource.type), value: resource.value })),
  ...(i === 0 ? [{ label: 'Vital', value: 'Blood pressure 130/71 mmHg · Nov 8, 2026' }, { label: 'Vital', value: 'Heart rate 71/min · Nov 8, 2026' }] : []),
] }));

const personalSources: Record<'emily' | 'leo', Source[]> = {
  emily: personalFacilities.emily.map((f, i) => ({ ...f, clinician: f.doctor, rows: recordSources.emily[i].resources.map(r => ({ label: rowLabel(r.type), value: r.value })) })),
  leo: personalFacilities.leo.map((f, i) => ({ ...f, clinician: f.doctor, rows: recordSources.leo[i].resources.map(r => ({ label: rowLabel(r.type), value: r.value })) })),
};

export const profiles: Profile[] = people.map(p => ({
  ...p, id: p.id as MemberId,
  sources: p.id === 'grace' ? graceSources : personalSources[p.id as 'emily' | 'leo'],
  medications: p.id === 'grace' ? medications.map(m => ({ label: m.name, value: m.detail, note: m.note, sources: facilityIndices(m.sources), warning: /conflict|needed/i.test(m.status) })) : p.id === 'emily' ? [{ label: 'Sumatriptan', value: '50 mg · as needed', note: 'For migraine · Oakwood Family Practice', sources: [0] }] : [],
  conditions: p.id === 'grace' ? conditions.map(c => ({ label: c.name, value: c.detail, sources: facilityIndices(c.sources) })) : p.id === 'emily' ? [{ label: 'Migraine without aura', value: 'Since April 2021', note: 'Sleep and hydration plan since May 12, 2026', sources: [0, 1] }] : [{ label: 'Influenza vaccine 2026–27', value: 'Not documented · ask Willow Pediatrics', sources: [0], warning: true }, { label: 'Sprain of wrist', value: 'Mar 21, 2026 · rechecked Apr 2', sources: [1] }],
  labs: p.id === 'grace' ? [{ label: 'Blood pressure', value: '130/71 mmHg', note: 'Nov 8, 2026 · Salterra wellness check', sources: [0] }, { label: 'Heart rate', value: '71/min', note: 'Nov 8, 2026 · Salterra wellness check', sources: [0] }] : p.id === 'emily' ? [{ label: 'Average sleep', value: '7.1 h', note: 'November 2026 · up from 6.5 h in January', sources: [1] }, { label: 'Average water', value: '2,270.7 mL', note: 'November 2026 · goal 2.3 L', sources: [1] }, { label: 'Blood pressure', value: '114/78 mmHg', note: 'Sep 15, 2026 · Oakwood', sources: [0] }] : [{ label: 'Height', value: '51.5 in', note: 'Nov 17, 2026', sources: [0] }, { label: 'Weight', value: '59.5 lb', note: 'BMI 15.8 · Nov 17, 2026', sources: [0] }],
  appointment: p.id === 'grace' ? { day: '15', month: 'DEC', date: 'Tuesday, December 15', title: 'Quarterly care conference', time: 'Time to confirm', place: 'Salterra at Dunedin', clinician: 'Resident care team' } : p.id === 'emily' ? { day: '10', month: 'DEC', date: 'Thursday, December 10', title: 'Records access consent renewal', time: 'Ends Dec 10', place: 'TEFCA individual access', clinician: 'Your decision' } : { day: '11', month: 'DEC', date: 'Friday, December 11', title: 'School immunization certificate due', time: 'Requested Nov 25', place: 'Willow Pediatrics', clinician: 'Pediatric care team' },
}));

export type DemoState = {
  selected: MemberId;
  grant: { active: boolean; scope: 'full' | 'limited'; expires: string };
  reviewed: string[];
  notes: Record<MemberId, string[]>;
  chats: Record<MemberId, Chat[]>;
  syncs: Partial<Record<MemberId, string>>;
  activity: { member: MemberId; text: string; time: string }[];
};
// Keep the original namespace so the rename preserves saved demo state.
export const storageKey = 'continuum-mobile-v5';
export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function initialState(): DemoState {
  return {
    selected: 'grace', grant: { active: true, scope: 'full', expires: '2027-01-20' }, reviewed: [],
    notes: { emily: ['Goal: 2.3 L of water a day and 7+ hours of sleep on weeknights.'], grace: ['Grace invited Emily to the December 15 care conference at Salterra.', 'Weekly care summaries go to Emily only, per Grace’s consent.'], leo: ['Ask Willow Pediatrics whether the 2026–27 flu vaccine is due.'] },
    chats: { emily: [], grace: [], leo: [] }, syncs: {},
    activity: [{ member: 'grace', text: 'Grace signed her own scoped delegation to Emily, Jan 20, 2026 to Jan 20, 2027 (simulated).', time: 'Demo setup' }, { member: 'grace', text: 'Four synthetic record sources connected.', time: 'Demo setup' }],
  };
}

export function restoreState(raw: string | null): DemoState {
  const base = initialState();
  if (!raw) return base;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return base;
    if (['emily', 'grace', 'leo'].includes(data.selected)) base.selected = data.selected;
    if (data.grant && typeof data.grant.active === 'boolean' && ['full', 'limited'].includes(data.grant.scope) && /^\d{4}-\d{2}-\d{2}$/.test(data.grant.expires)) base.grant = data.grant;
    if (Array.isArray(data.reviewed)) base.reviewed = data.reviewed.filter((id: unknown) => issues.some(i => i.id === id));
    for (const id of ['emily', 'grace', 'leo'] as MemberId[]) {
      if (Array.isArray(data.notes?.[id])) base.notes[id] = data.notes[id].filter((n: unknown) => typeof n === 'string');
      if (Array.isArray(data.chats?.[id])) base.chats[id] = data.chats[id].filter((c: Chat) => c && ['user', 'assistant'].includes(c.role) && typeof c.text === 'string' && (!c.sources || (Array.isArray(c.sources) && c.sources.every(i => Number.isInteger(i) && i >= 0 && i < profiles.find(p => p.id === id)!.sources.length))));
      if (typeof data.syncs?.[id] === 'string') base.syncs[id] = data.syncs[id];
    }
    if (Array.isArray(data.activity)) base.activity = data.activity.filter((a: DemoState['activity'][number]) => a && ['emily', 'grace', 'leo'].includes(a.member) && typeof a.text === 'string' && typeof a.time === 'string').slice(0, 40);
  } catch { /* A missing or stale browser fixture resets to the synthetic demo. */ }
  return base;
}

export function answerQuestion(question: string, profile: Profile): Chat {
  const q = question.toLowerCase();
  if (/chest pain|can.?t breathe|cannot breathe|trouble breathing|stroke|face droop/.test(q)) return { role: 'assistant', text: 'Call 911 now for chest pain, trouble breathing, or signs of a stroke. Do not wait for a chat response. This demo cannot assess an emergency.', emergency: true };
  if (profile.id === 'grace' && /fall|fell|hip|hospital|discharge|outstanding|happened/.test(q)) return { role: 'assistant', text: 'Mom fell on October 14, was seen in Riverside’s emergency department with a left hip contusion, and returned to Salterra on October 16 after an observation stay. Safety, primary care and cardiology follow-ups are done.\n\nStill outstanding: prescriber review of the meclizine discrepancy, and the PT fall prevention evaluation.', sources: [2, 0, 3, 1] };
  if (profile.id === 'grace' && /meclizine|discrepan|reconcil|flag|conflict/.test(q)) return { role: 'assistant', text: 'Salterra’s list includes meclizine 12.5 mg as needed for dizziness, carried over from Massac Nursing Home. Riverside’s discharge list doesn’t. Star flagged it and changed nothing; prescriber review at Oakwood is in progress.\n\nDon’t change medicines based on this demo.', sources: [0, 2, 3] };
  if (profile.id === 'grace' && /apixaban|blood thinner|anticoag|interact|ibuprofen/.test(q)) return { role: 'assistant', text: 'Mom takes apixaban 5 mg twice daily, a blood thinner listed by Salterra, Heart & Vascular and Riverside. Heart & Vascular reviewed her anticoagulation after the fall on November 4.\n\nAsk her care team or pharmacist about bleeding risk. Don’t stop or change prescribed medicine based on this demo.', sources: [0, 1, 2] };
  if (profile.id === 'leo' && /shot|vaccin|immuniz|flu|up to date/.test(q)) return { role: 'assistant', text: 'Leo has a flu vaccine documented each fall through November 18, 2025, but none yet for 2026–27. Ask Willow Pediatrics whether it is due. The school immunization certificate was requested on November 25.', sources: [0] };
  if (profile.id === 'leo' && /grow|height|weight/.test(q)) return { role: 'assistant', text: 'At his November 17 well-child visit, Leo measured 51.5 in and 59.5 lb (BMI 15.8). Growth percentiles aren’t calculated in this demo.', sources: [0] };
  if (profile.id === 'emily' && /sleep|hydrat|water|headache|migraine|since may/.test(q)) return { role: 'assistant', text: 'Since your May 12 follow-up, average sleep rose from 6.5 h (January) to 7.1 h (November), water from 1,658 mL to 2,271 mL, and headache days fell from 6 to 3. Headache days were more likely after short-sleep and low-water days. This is a pattern in your data, not a diagnosis.', sources: [1, 0] };
  if (/visit|prepare|appointment|conference/.test(q)) return { role: 'assistant', text: profile.id === 'grace' ? 'For Mom’s December 15 care conference at Salterra, ask about the meclizine review, when the PT fall prevention evaluation will be arranged, and any changes after the November 4 cardiology review. Bring the Riverside discharge medication list.\n\nThese are questions to discuss, not treatment recommendations.' : profile.id === 'leo' ? 'Ask Willow Pediatrics whether the 2026–27 flu vaccine is due, and confirm the school immunization certificate requested on November 25.' : 'Your 2027 annual visit at Oakwood isn’t scheduled yet (due by February 15). Ask whether the May sleep and hydration plan still fits (3 headache days in November versus 6 in January), how often to use sumatriptan, and whether Oakwood should keep getting your trend summary.', sources: profile.id === 'grace' ? [0, 2, 3] : profile.id === 'emily' ? [0, 1] : [0] };
  return { role: 'assistant', text: `I can help explain ${profile.name}’s synthetic records or prepare questions for the next visit. Try one of the suggested questions. I won’t invent an answer when the demo record doesn’t support it.` };
}
