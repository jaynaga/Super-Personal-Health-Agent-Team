export type Person = { id: string; name: string; full: string; age: number; role: string; initials: string; color: string; dob: string; born?: string; residence?: string; sources: number; last: string; status: string };
export const people: Person[] = [
 { id:'maya', name:'Maya', full:'Maya Sebastien', age:45, role:'You', initials:'MS', color:'peach', dob:'March 12, 1981', sources:2, last:'Updated 2 hours ago', status:'Headache plan on track' },
 { id:'grace', name:'Grace', full:'Grace Sebastien', age:80, role:'Grandmother', initials:'GS', color:'sage', dob:'November 2, 1946', born:'St. Thomas, U.S. Virgin Islands', residence:'Salterra at Dunedin', sources:4, last:'Updated 18 minutes ago', status:'2 open care gaps' },
 { id:'leo', name:'Leo', full:'Leo Sebastien', age:8, role:'Child', initials:'LS', color:'lavender', dob:'May 9, 2018', sources:2, last:'Updated yesterday', status:'Flu vaccine not documented' },
];
export type Facility = { name:string; short:string; network:string; kind:string; count:number; date:string; doctor:string; color:string };
export const facilities: Facility[] = [
 { name:'Salterra at Dunedin', short:'Salterra', network:'Facility exchange', kind:'Care facility', count:67, date:'Dec 5, 2026', doctor:'Resident care team', color:'sage' },
 { name:'Heart & Vascular Center', short:'Heart & Vascular', network:'TEFCA · IAS', kind:'Cardiology', count:6, date:'Dec 5, 2026', doctor:'Cardiology team', color:'peach' },
 { name:'Riverside General Hospital', short:'Riverside', network:'TEFCA · IAS', kind:'Hospital & urgent care', count:12, date:'Dec 5, 2026', doctor:'Emergency & observation team', color:'lavender' },
 { name:'Oakwood Family Practice', short:'Oakwood', network:'TEFCA · IAS', kind:'Primary care', count:7, date:'Dec 5, 2026', doctor:'Primary care team', color:'sage' },
];
export const personalFacilities: Record<'maya'|'leo', Facility[]> = {
 maya:[
  { ...facilities[3], count:42 },
  { name:'Wearable & MyFitnessPal', short:'Connected apps', network:'Simulated integrations', kind:'Consumer data', count:722, date:'Dec 5, 2026', doctor:'Patient-generated data', color:'peach' },
 ],
 leo:[
  { name:'Willow Pediatrics', short:'Willow', network:'Guardian-authorized connection', kind:'Pediatrics', count:36, date:'Dec 5, 2026', doctor:'Pediatric care team', color:'lavender' },
  { ...facilities[2], count:3 },
 ],
};
export type ResourceId = `${number}-${number}`;
type SourceResource = { id:ResourceId; type:string; value:string };
type RecordSource = { patientId:ResourceId; patientName?:string; resources:SourceResource[] };

export const recordSources: Record<string, RecordSource[]> = {
 grace:[
  { patientId:'1-0', patientName:'Grace Sebastien', resources:[
   { id:'1-1', type:'MedicationStatement', value:'Amlodipine 5 mg once daily' },
   { id:'1-2', type:'MedicationStatement', value:'Apixaban 5 mg twice daily' },
   { id:'1-3', type:'MedicationStatement', value:'Cholecalciferol (vitamin D3) 1,000 unit once daily' },
   { id:'1-4', type:'MedicationStatement', value:'Acetaminophen 500 mg as needed for pain' },
   { id:'1-5', type:'MedicationStatement', value:'Meclizine 12.5 mg as needed for dizziness · carried over from Massac Nursing Home' },
   { id:'1-6', type:'DocumentReference', value:'Post fall safety review · Oct 20, 2026' },
   { id:'1-7', type:'DocumentReference', value:'Transition of care summary: Massac Nursing Home to Salterra at Dunedin · Jun 14, 2025' },
   { id:'1-8', type:'Condition', value:'Alzheimer’s disease · SNOMED 26929004 · recorded Sep 2024 · not an incapacity determination' },
  ] },
  { patientId:'2-0', resources:[
   { id:'2-1', type:'Condition', value:'Atrial fibrillation · SNOMED 49436004' },
   { id:'2-2', type:'MedicationStatement', value:'Apixaban 5 mg twice daily' },
   { id:'2-3', type:'DocumentReference', value:'Cardiology note: anticoagulation review after fall · Nov 4, 2026' },
  ] },
  { patientId:'3-0', resources:[
   { id:'3-1', type:'MedicationStatement', value:'Amlodipine 5 mg once daily · discharge list' },
   { id:'3-2', type:'MedicationStatement', value:'Apixaban 5 mg twice daily · discharge list' },
   { id:'3-3', type:'MedicationStatement', value:'Cholecalciferol (vitamin D3) 1,000 unit once daily · discharge list' },
   { id:'3-4', type:'MedicationStatement', value:'Acetaminophen 500 mg as needed for pain · discharge list' },
   { id:'3-5', type:'Condition', value:'Accidental fall · SNOMED 217082002 · Oct 14, 2026' },
   { id:'3-6', type:'Condition', value:'Contusion of left hip · Oct 14, 2026' },
   { id:'3-7', type:'DocumentReference', value:'Discharge summary: observation stay after fall · Oct 16, 2026 · PT fall prevention evaluation recommended' },
   { id:'3-8', type:'DocumentReference', value:'Left hip radiograph report · Oct 15, 2026' },
  ] },
  { patientId:'4-0', resources:[
   { id:'4-1', type:'Condition', value:'Essential hypertension · SNOMED 59621000' },
   { id:'4-2', type:'Condition', value:'Osteoarthritis of knee · SNOMED 239873007' },
   { id:'4-3', type:'Encounter', value:'Post discharge follow up · Oct 22, 2026 · reason: accidental fall' },
   { id:'4-4', type:'Task', value:'Prescriber review of meclizine discrepancy · in progress' },
   { id:'4-5', type:'Task', value:'Physical therapy fall prevention evaluation · not arranged · overdue since Nov 16, 2026' },
   { id:'4-6', type:'CarePlan', value:'Post fall transition of care plan · active' },
  ] },
 ],
 maya:[
  { patientId:'1-0', resources:[
   { id:'1-1', type:'MedicationStatement', value:'Sumatriptan 50 mg as needed for migraine' },
   { id:'1-2', type:'Condition', value:'Migraine without aura · SNOMED 56097005 · since Apr 2021' },
   { id:'1-3', type:'CarePlan', value:'Headache self management plan (sleep and hydration) · May 12, 2026' },
   { id:'1-4', type:'Encounter', value:'Telehealth check in: headache plan · Nov 10, 2026' },
   { id:'1-5', type:'Observation', value:'Blood pressure 114/78 mmHg · Sep 15, 2026' },
   { id:'1-6', type:'Task', value:'Schedule 2027 annual preventive visit · due Feb 15, 2027' },
  ] },
  { patientId:'2-0', resources:[
   { id:'2-1', type:'Observation', value:'Wearable · average sleep 7.1 h in Nov 2026 (6.5 h in Jan)' },
   { id:'2-2', type:'Observation', value:'MyFitnessPal · average water 2,270.7 mL in Nov 2026 (1,658.2 mL in Jan)' },
   { id:'2-3', type:'Observation', value:'Headache diary · 3 headache days in Nov 2026 (6 in Jan)' },
  ] },
 ],
 leo:[
  { patientId:'1-0', resources:[
   { id:'1-1', type:'Immunization', value:'No 2026–27 seasonal influenza vaccine documented' },
   { id:'1-2', type:'Encounter', value:'Well child visit (age 8) · Nov 17, 2026' },
   { id:'1-3', type:'Observation', value:'Growth · 51.5 in · 59.5 lb · BMI 15.8 · Nov 17, 2026' },
   { id:'1-4', type:'Immunization', value:'Influenza, seasonal (trivalent) · Nov 18, 2025' },
   { id:'1-5', type:'Task', value:'School immunization certificate · requested Nov 25, 2026' },
  ] },
  { patientId:'2-0', resources:[
   { id:'2-1', type:'Condition', value:'Sprain of wrist · Mar 21, 2026' },
   { id:'2-2', type:'Encounter', value:'Urgent care visit: right wrist injury · Mar 21, 2026' },
   { id:'2-3', type:'MedicationStatement', value:'Ibuprofen oral suspension as needed · Mar 21–28, 2026 · completed' },
  ] },
 ],
};

export function groupCitations(sources: RecordSource[], ids: readonly ResourceId[]) {
 return sources.flatMap((source, facility) => {
  const resources = [source.patientId, ...source.resources.map(r=>r.id)].filter(id=>ids.includes(id));
  return resources.length ? [{facility,resources}] : [];
 });
}

export const issues = [
 { id:'dose', title:'Meclizine is on one list but not the other', type:'Needs your review', detail:'Salterra’s medication list includes meclizine 12.5 mg as needed for dizziness. Riverside’s Oct 16 discharge list does not. Star flagged the difference and changed nothing; prescriber review at Oakwood is in progress.', sources:['1-5','3-7','4-4'], label:'Medication discrepancy', action:'Mark discussed with prescriber' },
 { id:'allergy', title:'Physical therapy evaluation not arranged', type:'Open care gap', detail:'Riverside’s discharge summary recommends a fall prevention PT evaluation. It hasn’t been arranged (overdue since Nov 16). A call is proposed and waits for Maya’s explicit approval.', sources:['3-7','4-5'], label:'Care gap', action:'Add to follow-up list' },
 { id:'brand', title:'Apixaban appears in three sources', type:'Duplicate found', detail:'Salterra, Heart & Vascular and Riverside each list apixaban 5 mg twice daily.', groupedDetail:'Shown once with all three original entries retained.', sources:['1-2','2-2','3-2'], label:'Same medication', action:'Accept grouping' },
 { id:'stale', title:'Meclizine was carried over from Massac', type:'Review suggested', detail:'Salterra’s entry notes meclizine came over with the June 2025 transition from Massac Nursing Home. It is flagged for review, not removed.', sources:['1-5','1-7'], label:'Carried-over medication', action:'Mark for clinician review' },
 { id:'code', title:'One fall, documented twice', type:'Duplicate found', detail:'Riverside recorded the Oct 14 accidental fall (SNOMED 217082002); Oakwood’s Oct 22 follow-up lists the same fall as the visit reason.', groupedDetail:'Shown as one event with both source entries.', sources:['3-5','4-3'], label:'Same event', action:'Accept grouping' },
 { id:'stopped', title:'A diagnosis is not a capacity decision', type:'Context', detail:'Alzheimer’s disease was recorded in Sep 2024. It is not an incapacity determination and is never used to limit Grace’s choices; she signed her own delegation to Maya.', sources:['1-8'], label:'Consent context', action:'Acknowledge' },
 { id:'name', title:'Four facilities matched to Grace', type:'Identity matched', detail:'Salterra, Heart & Vascular, Riverside and Oakwood records share the legal name Grace Sebastien and DOB Nov 2, 1946. Simulated match confidence: 99%.', sources:['1-0','2-0','3-0','4-0'], label:'Demographic match', action:'Confirm name match' },
 { id:'interaction', title:'Blood thinner after a fall', type:'Medication safety', detail:'Grace takes apixaban and had a fall with a left hip contusion on Oct 14. Heart & Vascular reviewed her anticoagulation on Nov 4. Bring bleeding-risk questions to her care team; Star changes nothing.', sources:['1-2','3-6','2-3'], label:'Safety review', action:'Add to doctor discussion' },
] as const;
export type ReviewDecision = 'accepted' | 'kept-separate';
export type ReviewDecisions = Partial<Record<string, ReviewDecision | 'reviewed'>>;

type SavedReconciliation = {
 decisions?:ReviewDecisions;
 builtMembers?:string[];
 reviewed?:unknown;
 built?:boolean;
};

export function restoreReconciliation(saved:SavedReconciliation) {
 const legacyReviewed = Array.isArray(saved.reviewed) ? saved.reviewed : [];
 const decisions = saved.decisions ?? Object.fromEntries(
  issues.filter(issue=>legacyReviewed.includes(issue.id)).map(issue=>[issue.id,'reviewed' as const]),
 );
 const builtMembers = saved.builtMembers ?? (saved.built===true ? ['grace'] : []);
 return {decisions,builtMembers};
}

type RecordRow = { name:string; detail:string; status:string; sources:readonly ResourceId[]; note?:string };
type GroupedRow = RecordRow & { grouping?: { issue:'brand'|'code'; separate:readonly RecordRow[] } };

export function expandRecordRows(rows: readonly GroupedRow[], decisions: ReviewDecisions) {
 return rows.flatMap(({grouping,...row})=>grouping&&decisions[grouping.issue]==='kept-separate'?grouping.separate:[row]);
}

export const medications: readonly GroupedRow[] = [
 { name:'Amlodipine', detail:'5 mg · once daily', note:'Facility list and discharge list agree', sources:['1-1','3-1'], status:'Active' },
 { name:'Apixaban', detail:'5 mg · twice daily', note:'Listed by Salterra, Heart & Vascular and Riverside', sources:['1-2','2-2','3-2'], status:'Reconciled', grouping:{ issue:'brand', separate:[
  { name:'Apixaban', detail:'5 mg · twice daily', note:'Salterra medication list.', sources:['1-2'], status:'Source entry' },
  { name:'Apixaban', detail:'5 mg · twice daily', note:'Heart & Vascular cardiology record.', sources:['2-2'], status:'Source entry' },
  { name:'Apixaban', detail:'5 mg · twice daily', note:'Riverside discharge list.', sources:['3-2'], status:'Source entry' },
 ] } },
 { name:'Vitamin D3 (cholecalciferol)', detail:'1,000 unit · once daily', note:'Facility list and discharge list agree', sources:['1-3','3-3'], status:'Active' },
 { name:'Acetaminophen', detail:'500 mg · as needed for pain', note:'Facility list and discharge list agree', sources:['1-4','3-4'], status:'Active' },
 { name:'Meclizine', detail:'12.5 mg · as needed for dizziness', note:'On Salterra’s list, not on Riverside’s discharge list', sources:['1-5'], status:'Review needed' },
];

export const conditions: readonly GroupedRow[] = [
 { name:'Accidental fall', detail:'Oct 14, 2026 · SNOMED 217082002', status:'Recent', sources:['3-5','4-3'], grouping:{ issue:'code', separate:[
  { name:'Accidental fall', detail:'Riverside emergency department', status:'Source entry', sources:['3-5'] },
  { name:'Accidental fall', detail:'Oakwood post discharge visit reason', status:'Source entry', sources:['4-3'] },
 ] } },
 { name:'Contusion of left hip', detail:'After the Oct 14 fall', status:'Recent', sources:['3-6'] },
 { name:'Atrial fibrillation', detail:'SNOMED 49436004 · cardiology record', status:'Active', sources:['2-1'] },
 { name:'Essential hypertension', detail:'SNOMED 59621000', status:'Active', sources:['4-1'] },
 { name:'Osteoarthritis of knee', detail:'SNOMED 239873007', status:'Active', sources:['4-2'] },
 { name:'Alzheimer’s disease', detail:'SNOMED 26929004 · recorded Sep 2024 · not an incapacity determination', status:'Active', sources:['1-8'] },
];
