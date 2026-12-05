export type Person = { id: string; name: string; full: string; age: number; role: string; initials: string; color: string; dob: string; born?: string; residence?: string; sources: number; last: string; status: string };
export const people: Person[] = [
 { id:'maya', name:'Simone', full:'Simone Hodge', age:55, role:'You', initials:'SH', color:'peach', dob:'March 12, 1971', sources:2, last:'Updated 2 hours ago', status:'All looking good' },
 { id:'raj', name:'Grace', full:'Grace Sebastien', age:100, role:'Mother', initials:'GS', color:'sage', dob:'November 2, 1926', born:'St. Thomas, USVI', residence:'Massac Nursing Home at Salterra at Dunedin', sources:3, last:'Updated 18 minutes ago', status:'2 items to review' },
 { id:'leo', name:'Malik', full:'Malik Hodge', age:12, role:'Son', initials:'MH', color:'lavender', dob:'May 9, 2014', sources:2, last:'Updated yesterday', status:'1 vaccine due' },
];
export const husband: Person = { id:'desmond', name:'Desmond', full:'Desmond Hodge', age:57, role:'Husband', initials:'DH', color:'sage', dob:'August 21, 1969', sources:0, last:'Shared access', status:'Limited access' };
export const facilities = [
 { name:'Oakwood Family Practice', short:'Oakwood', network:'eHealth Exchange', kind:'Primary care', count:24, date:'Dec 5, 2026', doctor:'Dr. Sarah Chen', color:'sage' },
 { name:'Heart & Vascular Center', short:'Heart & Vascular', network:'Epic Nexus', kind:'Cardiology', count:18, date:'Dec 5, 2026', doctor:'Dr. James Wilson', color:'peach' },
 { name:'Riverside General Hospital', short:'Riverside', network:'CommonWell', kind:'Hospital', count:36, date:'Dec 5, 2026', doctor:'Discharge team', color:'lavender' },
];
export type ResourceId = `${number}-${number}`;
type SourceResource = { id:ResourceId; type:string; value:string };
type RecordSource = { patientId:ResourceId; patientName?:string; resources:SourceResource[] };

export const recordSources: Record<string, RecordSource[]> = {
 raj:[
  { patientId:'1-0', patientName:'Grace Sebastien', resources:[
   { id:'1-1', type:'MedicationStatement', value:'Metformin 500 mg twice daily' },
   { id:'1-2', type:'MedicationStatement', value:'Lipitor 20 mg daily' },
   { id:'1-3', type:'MedicationStatement', value:'Ibuprofen 200 mg as needed' },
   { id:'1-4', type:'MedicationStatement', value:'Lisinopril 10 mg daily · active' },
   { id:'1-5', type:'AllergyIntolerance', value:'Penicillin — rash' },
   { id:'1-6', type:'Condition', value:'Acute bronchitis · active (Dec 2023)' },
   { id:'1-7', type:'Condition', value:'Type 2 diabetes · ICD-10 E11.9' },
  ] },
  { patientId:'2-0', resources:[
   { id:'2-1', type:'MedicationRequest', value:'Apixaban 5 mg twice daily' },
   { id:'2-2', type:'MedicationRequest', value:'Atorvastatin 20 mg daily' },
   { id:'2-3', type:'Condition', value:'Atrial fibrillation · active' },
  ] },
  { patientId:'3-0', resources:[
   { id:'3-1', type:'MedicationRequest', value:'Metformin 1,000 mg twice daily' },
   { id:'3-2', type:'MedicationRequest', value:'Apixaban 5 mg twice daily · added after hospital stay' },
   { id:'3-3', type:'MedicationStatement', value:'Lisinopril 10 mg daily · discontinued at discharge' },
   { id:'3-4', type:'AllergyIntolerance', value:'No known allergies' },
   { id:'3-5', type:'Condition', value:'Type 2 diabetes · SNOMED 44054006' },
  ] },
 ],
 maya:[
  { patientId:'1-0', resources:[
   { id:'1-1', type:'MedicationStatement', value:'Vitamin D 1,000 IU daily' },
   { id:'1-2', type:'Encounter', value:'Annual wellness visit' },
   { id:'1-3', type:'AllergyIntolerance', value:'No known allergies' },
  ] },
  { patientId:'2-0', resources:[
   { id:'2-1', type:'MedicationStatement', value:'Vitamin D 1,000 IU daily' },
   { id:'2-2', type:'Encounter', value:'Annual wellness visit' },
   { id:'2-3', type:'AllergyIntolerance', value:'No known allergies' },
  ] },
 ],
 leo:[
  { patientId:'1-0', resources:[
   { id:'1-1', type:'Immunization', value:'Influenza vaccine · due' },
   { id:'1-2', type:'Appointment', value:'Well-child visit · December 12, 2026' },
   { id:'1-3', type:'AllergyIntolerance', value:'No known allergies' },
  ] },
  { patientId:'2-0', resources:[
   { id:'2-1', type:'Immunization', value:'Influenza vaccine · due' },
   { id:'2-2', type:'Appointment', value:'Well-child visit · December 12, 2026' },
   { id:'2-3', type:'AllergyIntolerance', value:'No known allergies' },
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
 { id:'dose', title:'Two different metformin doses', type:'Needs your review', detail:'Oakwood lists 500 mg twice daily; Riverside’s discharge lists 1,000 mg twice daily. The doses have not been combined.', sources:['1-1','3-1'], label:'Dose conflict', action:'Mark discussed with doctor' },
 { id:'allergy', title:'Penicillin allergy needs confirmation', type:'Needs your review', detail:'Oakwood reports a penicillin allergy (rash). Riverside lists “no known allergies.” The penicillin warning is retained until a clinician confirms.', sources:['1-5','3-4'], label:'Allergy conflict', action:'Keep allergy warning' },
 { id:'brand', title:'Lipitor and atorvastatin are the same medication', type:'Duplicate found', detail:'Lipitor 20 mg and atorvastatin 20 mg share the same ingredient and strength.', groupedDetail:'Grouped as atorvastatin with both original records retained.', sources:['1-2','2-2'], label:'Brand / generic', action:'Accept grouping' },
 { id:'stale', title:'An older condition may no longer be active', type:'Review suggested', detail:'Acute bronchitis is still marked active in an Oakwood encounter from December 2023. It is flagged as possibly stale, not removed.', sources:['1-6'], label:'Stale condition', action:'Mark for clinician review' },
 { id:'code', title:'One diagnosis, two coding systems', type:'Duplicate found', detail:'Type 2 diabetes appears as ICD-10 E11.9 at Oakwood and SNOMED 44054006 at Riverside.', groupedDetail:'Shown as one condition with both source codes.', sources:['1-7','3-5'], label:'Code mapping', action:'Accept grouping' },
 { id:'stopped', title:'Lisinopril has conflicting medication status', type:'Review suggested', detail:'Riverside discharge says lisinopril was discontinued; Oakwood still lists it as active. Status remains uncertain. Do not change medications based on this mockup.', sources:['1-4','3-3'], label:'Discontinued medication', action:'Mark for clinician review' },
 { id:'name', title:'Grace and Grace matched to the same person', type:'Identity matched', detail:'The preferred name “Grace” and legal name “Grace Sebastien” have the same verified date of birth and address. Simulated match confidence: 99%.', sources:['1-0','2-0','3-0'], label:'Demographic match', action:'Confirm name match' },
 { id:'interaction', title:'Apixaban + ibuprofen need a closer look', type:'Medication safety', detail:'Heart & Vascular lists apixaban. Oakwood lists ibuprofen. This combination may increase bleeding risk. Ask Grace’s clinician or pharmacist to review both medicines.', sources:['2-1','1-3'], label:'Potential interaction', action:'Add to doctor discussion' },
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
 const builtMembers = saved.builtMembers ?? (saved.built===true ? ['raj'] : []);
 return {decisions,builtMembers};
}

type RecordRow = { name:string; detail:string; status:string; sources:readonly ResourceId[]; note?:string };
type GroupedRow = RecordRow & { grouping?: { issue:'brand'|'code'; separate:readonly RecordRow[] } };

export function expandRecordRows(rows: readonly GroupedRow[], decisions: ReviewDecisions) {
 return rows.flatMap(({grouping,...row})=>grouping&&decisions[grouping.issue]==='kept-separate'?grouping.separate:[row]);
}

export const medications: readonly GroupedRow[] = [
 { name:'Apixaban', detail:'5 mg · twice daily', note:'Added after hospital stay', sources:['2-1','3-2'], status:'Active' },
 { name:'Atorvastatin', detail:'20 mg · daily', note:'Also recorded as Lipitor', sources:['1-2','2-2'], status:'Reconciled', grouping:{ issue:'brand', separate:[
  { name:'Lipitor', detail:'20 mg · daily', note:'Same medication as atorvastatin; not a second prescription.', sources:['1-2'], status:'Source entry' },
  { name:'Atorvastatin', detail:'20 mg · daily', note:'Same medication as Lipitor; not a second prescription.', sources:['2-2'], status:'Source entry' },
 ] } },
 { name:'Metformin', detail:'500 mg / 1,000 mg · twice daily', note:'Confirm dose with care team', sources:['1-1','3-1'], status:'Dose conflict' },
 { name:'Ibuprofen', detail:'200 mg · as needed', note:'Review with apixaban', sources:['1-3'], status:'Review needed' },
 { name:'Lisinopril', detail:'10 mg · daily', note:'Discontinued at discharge; active at PCP', sources:['1-4','3-3'], status:'Status conflict' },
];

export const conditions: readonly GroupedRow[] = [
 { name:'Type 2 diabetes', detail:'ICD-10 E11.9 · SNOMED 44054006', status:'Active', sources:['1-7','3-5'], grouping:{ issue:'code', separate:[
  { name:'Type 2 diabetes', detail:'ICD-10 E11.9', status:'Source entry', sources:['1-7'] },
  { name:'Type 2 diabetes', detail:'SNOMED 44054006', status:'Source entry', sources:['3-5'] },
 ] } },
 { name:'Atrial fibrillation', detail:'Cardiology record', status:'Active', sources:['2-3'] },
 { name:'Acute bronchitis', detail:'Documented December 2023', status:'Possibly stale', sources:['1-6'] },
];
