import { facilities, groupCitations, issues as sharedIssues, medications, people, recordSources, type ResourceId } from '../data';

const facilityIndices = (refs: readonly ResourceId[]) => groupCitations(recordSources.raj, refs).map(group => group.facility);
export const issues = sharedIssues.map(issue => ({ ...issue, sources: facilityIndices(issue.sources) }));
export type MemberId = 'maya' | 'raj' | 'leo';
export type Tab = 'home' | 'records' | 'ask' | 'care' | 'more';
export type Chat = { role: 'user' | 'assistant'; text: string; sources?: number[]; emergency?: boolean };
export type Entry = { label: string; value: string; note?: string; sources: number[]; warning?: boolean };
export type Source = { name: string; short: string; kind: string; count: number; date: string; clinician: string; rows: { label: string; value: string }[] };
export type Profile = { id: MemberId; name: string; full: string; age: number; dob: string; born?: string; residence?: string; role: string; initials: string; color: string; sources: Source[]; medications: Entry[]; conditions: Entry[]; labs: Entry[]; appointment: { day: string; month: string; date: string; title: string; time: string; place: string; clinician: string } };

const rajSources: Source[] = facilities.map((f, i) => ({ ...f, clinician: f.doctor, rows: [
  { label: 'Name', value: `${recordSources.raj[i].patientName || 'Grace Sebastien'} · November 2, 1926 · Salterra at Dunedin` },
  ...recordSources.raj[i].resources.map(resource => ({ label: resource.type.startsWith('Medication') ? 'Medication' : resource.type === 'AllergyIntolerance' ? 'Allergy' : resource.type, value: resource.value })),
  ...(i === 0 ? [{ label: 'Lab', value: 'HbA1c 7.1% · Dec 2, 2026' }, { label: 'Lab', value: 'Creatinine 1.12 mg/dL · Dec 2, 2026' }] : []),
] }));

const personalSources: Record<'maya' | 'leo', Source[]> = {
  maya: [
    { name: 'Oakwood Family Practice', short: 'Oakwood', kind: 'Primary care', count: 12, date: 'Dec 3, 2026', clinician: 'Dr. Sarah Chen', rows: [{ label: 'Visit', value: 'Annual wellness visit' }, { label: 'Supplement', value: 'Vitamin D, 1,000 IU daily' }, { label: 'Lab', value: 'HbA1c 5.4% · Dec 3, 2026' }] },
    { name: 'Harbor Women’s Health', short: 'Harbor', kind: 'Women’s health', count: 8, date: 'Nov 14, 2026', clinician: 'Dr. Emily Brooks', rows: [{ label: 'Visit', value: 'Routine preventive care' }, { label: 'Allergies', value: 'No known drug allergies reported' }] },
  ],
  leo: [
    { name: 'Meadowbrook Pediatrics', short: 'Meadowbrook', kind: 'Pediatrics', count: 14, date: 'Nov 18, 2026', clinician: 'Dr. Amelia Rivera', rows: [{ label: 'Visit', value: 'Pediatric follow-up' }, { label: 'Reminder', value: 'Influenza vaccine due — confirm with pediatrician' }, { label: 'Medications', value: 'No ongoing prescriptions in this demo' }] },
    { name: 'City Immunization Registry', short: 'Registry', kind: 'Immunizations', count: 6, date: 'Nov 18, 2026', clinician: 'Immunization registry', rows: [{ label: 'Record', value: 'Synthetic childhood immunization history' }, { label: 'Reminder', value: 'Discuss the next influenza vaccine at the well-child visit' }] },
  ],
};

export const profiles: Profile[] = people.map(p => ({
  ...p, id: p.id as MemberId,
  sources: p.id === 'raj' ? rajSources : personalSources[p.id as 'maya' | 'leo'],
  medications: p.id === 'raj' ? medications.map(m => ({ label: m.name, value: m.detail, note: m.note, sources: facilityIndices(m.sources), warning: /conflict|needed/i.test(m.status) })) : p.id === 'maya' ? [{ label: 'Vitamin D', value: '1,000 IU · daily', note: 'Supplement reported at wellness visit', sources: [0] }] : [],
  conditions: p.id === 'raj' ? [{ label: 'Type 2 diabetes', value: 'ICD-10 E11.9 / SNOMED 44054006', sources: [0, 2] }, { label: 'Atrial fibrillation', value: 'Cardiology record', sources: [1] }, { label: 'Penicillin allergy', value: 'Rash · confirmation needed', note: 'Warning retained despite conflicting hospital record', sources: [0, 2], warning: true }] : p.id === 'maya' ? [{ label: 'Preventive care', value: 'Routine wellness visit completed', sources: [0, 1] }] : [{ label: 'Influenza vaccine', value: 'Due · check with pediatrician', sources: [0, 1], warning: true }],
  labs: p.id === 'raj' ? [{ label: 'HbA1c', value: '7.1%', note: 'Dec 2, 2026 · synthetic lab result', sources: [0] }, { label: 'Creatinine', value: '1.12 mg/dL', note: 'Dec 2, 2026 · synthetic lab result', sources: [0] }] : p.id === 'maya' ? [{ label: 'HbA1c', value: '5.4%', note: 'Dec 3, 2026 · synthetic lab result', sources: [0] }] : [],
  appointment: p.id === 'raj' ? { day: '10', month: 'DEC', date: 'Thursday, December 10', title: 'Cardiology follow-up', time: '10:30 AM', place: 'Heart & Vascular Center', clinician: 'Dr. James Wilson' } : p.id === 'maya' ? { day: '14', month: 'DEC', date: 'Monday, December 14', title: 'Wellness follow-up', time: '9:00 AM', place: 'Oakwood Family Practice', clinician: 'Dr. Sarah Chen' } : { day: '12', month: 'DEC', date: 'Saturday, December 12', title: 'Well-child visit', time: '2:00 PM', place: 'Meadowbrook Pediatrics', clinician: 'Dr. Amelia Rivera' },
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
export const storageKey = 'continuum-mobile-v1';
export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function initialState(): DemoState {
  return {
    selected: 'raj', grant: { active: true, scope: 'full', expires: '2027-12-05' }, reviewed: [],
    notes: { maya: ['Make time for a walk after lunch.'], raj: ['Mom prefers morning appointments.', 'Bring the medication list to her next visit.'], leo: ['Bring his vaccine card to the well-child visit.'] },
    chats: { maya: [], raj: [], leo: [] }, syncs: {},
    activity: [{ member: 'raj', text: 'Grace approved full caregiver access for Simone (simulated).', time: 'Demo setup' }, { member: 'raj', text: 'Three synthetic record sources connected.', time: 'Demo setup' }],
  };
}

export function restoreState(raw: string | null): DemoState {
  const base = initialState();
  if (!raw) return base;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return base;
    if (['maya', 'raj', 'leo'].includes(data.selected)) base.selected = data.selected;
    if (data.grant && typeof data.grant.active === 'boolean' && ['full', 'limited'].includes(data.grant.scope) && /^\d{4}-\d{2}-\d{2}$/.test(data.grant.expires)) base.grant = data.grant;
    if (Array.isArray(data.reviewed)) base.reviewed = data.reviewed.filter((id: unknown) => issues.some(i => i.id === id));
    for (const id of ['maya', 'raj', 'leo'] as MemberId[]) {
      if (Array.isArray(data.notes?.[id])) base.notes[id] = data.notes[id].filter((n: unknown) => typeof n === 'string');
      if (Array.isArray(data.chats?.[id])) base.chats[id] = data.chats[id].filter((c: Chat) => c && ['user', 'assistant'].includes(c.role) && typeof c.text === 'string' && (!c.sources || (Array.isArray(c.sources) && c.sources.every(i => Number.isInteger(i) && i >= 0 && i < profiles.find(p => p.id === id)!.sources.length))));
      if (typeof data.syncs?.[id] === 'string') base.syncs[id] = data.syncs[id];
    }
    if (Array.isArray(data.activity)) base.activity = data.activity.filter((a: DemoState['activity'][number]) => a && ['maya', 'raj', 'leo'].includes(a.member) && typeof a.text === 'string' && typeof a.time === 'string').slice(0, 40);
  } catch { /* A missing or stale browser fixture resets to the synthetic demo. */ }
  return base;
}

export function answerQuestion(question: string, profile: Profile): Chat {
  const q = question.toLowerCase();
  if (/chest pain|can.?t breathe|cannot breathe|trouble breathing|stroke|face droop/.test(q)) return { role: 'assistant', text: 'Call 911 now for chest pain, trouble breathing, or signs of a stroke. Do not wait for a chat response. This demo cannot assess an emergency.', emergency: true };
  if (profile.id === 'raj' && /ibuprofen|apixaban|interact|blood thinner/.test(q)) return { role: 'assistant', text: 'There’s a combination worth checking with Mom’s care team. Her cardiology record lists apixaban, a blood thinner. Oakwood’s list includes ibuprofen, an NSAID. Taking them together may increase bleeding risk.\n\nAsk her doctor or pharmacist to review these medicines before she takes ibuprofen. Don’t stop or change prescribed medicine based on this demo.', sources: [1, 0] };
  if (profile.id === 'raj' && /metformin|dose|different|conflict/.test(q)) return { role: 'assistant', text: 'Mom’s records disagree: Oakwood lists metformin 500 mg twice daily; Riverside’s discharge lists 1,000 mg twice daily. Both values are kept—Star hasn’t chosen a dose.\n\nAsk her clinician to confirm the intended dose. Don’t change her medicines based on this demo.', sources: [0, 2] };
  if (/visit|prepare|appointment/.test(q)) return { role: 'assistant', text: profile.id === 'raj' ? 'For Mom’s cardiology follow-up, ask the care team to review apixaban alongside ibuprofen, confirm the metformin dose, and reconcile the penicillin allergy. Bring her current medication bottles or a written list.\n\nThese are questions to discuss, not treatment recommendations.' : profile.id === 'leo' ? 'For Malik’s well-child visit, bring his vaccine card and ask his pediatrician about the influenza vaccine flagged in his record. You can save your own questions in Care notes.' : 'For your next visit, bring your supplement list and any questions about the wellness results. Your synthetic record lists vitamin D and an HbA1c result of 5.4%.', sources: profile.id === 'raj' ? [0, 1, 2] : [0] };
  return { role: 'assistant', text: `I can help explain ${profile.name}’s synthetic records or prepare questions for the next visit. Try one of the suggested questions. I won’t invent an answer when the demo record doesn’t support it.` };
}
