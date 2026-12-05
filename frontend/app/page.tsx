'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Activity, ArrowDownToLine, ArrowLeft, ArrowRight, Bell, BookOpen, CalendarDays, Check, CheckCheck, ChevronDown, ChevronRight, CircleCheck, CircleHelp, Clock3, Copy, FileCheck2, FileHeart, FileText, Fingerprint, Heart, Hospital, House, Info, Link2, Loader2, LockKeyhole, Menu, MessageCircle, MoreHorizontal, Network, Pill, Plus, Search, Send, Settings, ShieldCheck, Smartphone, Sparkles, Stethoscope, Syringe, Trash2, TriangleAlert, Upload, UserRound, UsersRound, X } from 'lucide-react';
import { conditions, expandRecordRows, facilities, groupCitations, issues, medications, recordSources, restoreReconciliation, people as seedPeople, husband, type Person, type ResourceId, type ReviewDecision, type ReviewDecisions } from './data';
import { calendarDate, permission, seedGrants, visibleTeenRecords, type Audit, type Grant } from './consent';
import ProxyFlow from './proxy-flow';
import type { ChatMessage } from './chat';
import HealthChat from './health-chat';
import LiveCare from './live-care';
import { api, backendHealth, modelLabel, profilePath, type Health, type Task } from './api';

type View = 'household' | 'record' | 'chat' | 'sources' | 'access';
type Modal = 'add' | 'request' | 'proxy' | 'settings' | 'search' | 'appointment' | 'notes' | 'accounts' | null;
type SourceSelection = { facility:number; resources?:readonly ResourceId[] };
type VerifiedIdentity = { id:string; name:string; dob:string; address:string };
type Discovery = 'options' | 'searching' | 'network' | 'manual';
type PullStage = 'authorized' | 'matching' | 'matched' | 'pulling' | 'done' | 'failed';
type AccessRequest = { sentOn:string; dueOn:string };
const demoRequest: AccessRequest = { sentOn:'December 5, 2026', dueOn:'January 4, 2027' };
const demoIdentity=(person:Person): VerifiedIdentity=>({id:person.id,name:person.full,dob:person.dob,address:person.residence?`${person.residence}, Dunedin, FL`:'142 Maple Lane, Boston, MA 02118'});
const demoTeen: Person = { id:'anika', name:'Kiara', full:'Kiara Hodge', age:16, role:'Child', initials:'KH', color:'lavender', dob:'Not provided', sources:0, last:'Not connected', status:'Teen privacy enabled' };
const displayName = (person:Person) => person.id==='raj' ? 'Grace Sebastien' : person.full;
const accessLabels = { self:'Personal access', full:'Full access', limited:'Limited access', none:'Not authorized', pending:'Pending review', expired:'Access expired', revoked:'Access revoked' };
const appointments = [
 {who:'raj',day:'08',weekday:'TUE',title:'Cardiology follow-up',time:'10:30 AM',name:'Grace Sebastien',color:'sage',doctor:'Dr. James Wilson',where:'Heart & Vascular Center',note:'Bring the updated medication list. Ask about apixaban, ibuprofen, and the metformin dose.'},
 {who:'leo',day:'12',weekday:'SAT',title:'Annual wellness visit',time:'9:00 AM',name:'Malik Hodge',color:'lavender',doctor:'Dr. Emily Davis',where:'Willow Pediatrics',note:'Discuss the annual flu vaccine and bring prior vaccination records.'},
 {who:'maya',day:'16',weekday:'WED',title:'Routine check-in',time:'2:15 PM',name:'Simone Hodge',color:'peach',doctor:'Dr. Sarah Chen',where:'Oakwood Family Practice',note:'Bring your questions and an updated list of supplements.'},
];
const viewNames: Record<View,string> = { household:'My household', record:'Health records', chat:'Health chat', sources:'Connected sources', access:'Access & consent' };
const nav = [{id:'household',icon:House},{id:'record',icon:FileHeart},{id:'chat',icon:MessageCircle},{id:'sources',icon:Network},{id:'access',icon:ShieldCheck}] as const;

function Mark({small=false}:{small?:boolean}) { return <svg className={small?'mark small':'mark'} viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 4 L24.7 14.5 L36 15.6 L27.5 23.2 L30 34.5 L20 28.6 L10 34.5 L12.5 23.2 L4 15.6 L15.3 14.5 Z" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg> }
function Avatar({person,size='md'}:{person:Person;size?:string}) { return <span className={`avatar ${person.color} ${size}`} aria-label={person.full}><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M9 80c1-20 13-29 31-29s30 9 31 29" fill={person.id==='raj'?'#647d66':person.id==='leo'?'#8d89b5':'#b8785b'}/><path d="M33 48h14v14c-4 5-10 5-14 0" fill="#dba987"/><ellipse cx="40" cy="34" rx="17" ry="21" fill={person.id==='raj'?'#d6a981':'#e8b494'}/>{person.id==='maya'?<><path d="M23 39c-7-29 10-34 20-31 17 1 20 19 13 33l-4-16c-14 1-15-9-15-9-2 8-6 12-14 13" fill="#44392f"/><path d="M24 32c-6 18-4 26 3 31l4-11" fill="#44392f"/></>:person.id==='raj'?<><path d="M23 29c-4-18 9-23 18-22 12-1 20 10 16 23l-6-12-13-2-9 6" fill="#c7c6bb"/><path d="M25 34h12v7H25zm18 0h12v7H43zm-6 2h6" stroke="#4d5149" strokeWidth="2" fill="none"/><path d="M35 46c4-3 7-3 11 0" stroke="#e5dfd0" strokeWidth="3"/></>:<path d="M23 31c-7-24 19-29 28-18 10 2 10 16 4 19l-5-12-7 4-9-5-5 12" fill="#514137"/>}<circle cx="33" cy="35" r="1.2" fill="#4b3f35"/><circle cx="47" cy="35" r="1.2" fill="#4b3f35"/><path d="M36 44c3 2 5 2 8 0" stroke="#956c57" strokeWidth="1.4" strokeLinecap="round"/></svg></span> }
function Button({children,onClick,variant='',className='',disabled=false,type='button'}:{children:ReactNode;onClick?:()=>void;variant?:string;className?:string;disabled?:boolean;type?:'button'|'submit'}) { return <button type={type} disabled={disabled} onClick={onClick} className={`button ${variant} ${className}`}>{children}</button> }
function Badge({children,tone='green'}:{children:ReactNode;tone?:string}) { return <span className={`badge ${tone}`}>{children}</span> }
function Botanical() { return <svg className="botanical" viewBox="0 0 330 220" fill="none" aria-hidden="true"><circle cx="198" cy="109" r="91" fill="var(--hero-circle)"/><path d="M199 217c-2-70-5-118 12-171m-13 137c-38-9-72-33-91-68m92 31c29-4 61-26 77-57m-74 30c-24-11-42-30-48-57" stroke="var(--botanic-line)" strokeWidth="2"/><path d="M207 77c-17-29-8-57 19-70 11 30 4 56-19 70Z" fill="var(--botanic-dark)"/><path d="M202 123c3-32 27-49 57-43-5 28-23 44-57 43Z" fill="var(--botanic-medium)"/><path d="M196 164c-39 4-62-18-65-47 34-2 57 11 65 47Z" fill="var(--botanic-dark)"/><path d="M268 106c-7-30 9-55 38-60 5 29-7 49-38 60Z" fill="var(--botanic-light)"/><path d="M161 78c-35-1-52-23-47-53 32 4 50 23 47 53Z" fill="var(--botanic-light)"/><path d="M120 133c-35-1-53-24-48-54 32 4 50 24 48 54Z" fill="var(--botanic-medium)"/><circle cx="71" cy="48" r="4" fill="var(--botanic-medium)"/><path d="M284 155v12m-6-6h12M114 182v10m-5-5h10" stroke="var(--botanic-medium)" strokeWidth="1.5"/></svg> }

export default function Home() {
 const [view,setView] = useState<View>('household');
 const [people,setPeople] = useState<Person[]>(seedPeople);
 const [account,setAccount] = useState('maya');
 const owner=account==='maya';
 const partner=account===husband.id;
 const viewer=[...people,husband].find(p=>p.id===account)??people[0];
 const [selected,setSelected] = useState('raj');
 const person=people.find(p=>p.id===selected)||people[0];
 const [modal,setModal] = useState<Modal>(null);
 const [appointmentFilter,setAppointmentFilter] = useState<string|null>(null);
 const [sourceSelection,setSourceSelection] = useState<{index:number;rows?:number[];resources?:readonly ResourceId[]}|null>(null);
 const source=sourceSelection?.index??null;
 const setSource=(index:number|null)=>setSourceSelection(index===null?null:{index});
 const setRecordSource=({facility,resources}:SourceSelection)=>setSourceSelection({index:facility,resources});
 const [menu,setMenu] = useState(false);
 const [notifications,setNotifications] = useState(false);
 const [toast,setToast] = useState('');
 const [tab,setTab] = useState('medications');
 const [before,setBefore] = useState(false);
 const [builtMembers,setBuiltMembers] = useState<string[]>([]);
 const [buildingMembers,setBuildingMembers] = useState<string[]>([]);
 const [decisions,setDecisions] = useState<ReviewDecisions>({});
 const [grants,setGrants] = useState(seedGrants);
 const [backend,setBackend] = useState<Health|null>(null);
 const [careTasks,setCareTasks] = useState<Record<string,Task[]>>({});
 const [careRefresh,setCareRefresh] = useState(0);
 const [pendingGrants,setPendingGrants] = useState<Record<string,Grant>>({});
 const [today,setToday] = useState(calendarDate);
 const [step,setStep] = useState(0);
 const [householdRequest,setHouseholdRequest] = useState(false);
 const [photoAdded,setPhotoAdded] = useState(false);
 const [verified,setVerified] = useState<VerifiedIdentity|null>(null);
 const [discovery,setDiscovery] = useState<Discovery>('options');
 const [providerQuery,setProviderQuery] = useState('');
 const [included,setIncluded] = useState<number[]>([]);
 const [loading,setLoading] = useState(false);
 const [authorized,setAuthorized] = useState<number[]>([]);
 const [pulls,setPulls] = useState<Partial<Record<number,PullStage>>>({});
 const [failSource,setFailSource] = useState<number|null>(null);
 const [lastPulls,setLastPulls] = useState<Record<string,string>>({});
 const [requests,setRequests] = useState<Partial<Record<string,AccessRequest>>>({});
 const tracked=Object.keys(requests);
 const [revoked,setRevoked] = useState<string[]>([]);
 const [sourceTab,setSourceTab] = useState('sources');
 const [query,setQuery] = useState('');
 const [chatDrafts,setChatDrafts] = useState<Record<string,{message?:string;note?:string}>>({});
 const [messages,setMessages] = useState<Record<string,ChatMessage[]>>({});
 const [notes,setNotes] = useState<Record<string,string[]>>({raj:['Prefers morning appointments.','Simone helps coordinate care with her doctors.'],leo:['Bring vaccination record to the next pediatric visit.'],maya:['Goal: make more time for daily walks.']});
 const [audit,setAudit] = useState<Audit[]>([{text:'Viewed unified health record',time:'2026-12-05T09:42:00',person:'raj',actor:'Simone Hodge'},{text:'Received records from Riverside General',time:'2026-12-05T09:38:00',person:'raj',actor:'Star'},{text:'Granted full access to Simone',time:'2026-12-04T16:15:00',person:'raj',actor:'Grace Sebastien'}]);
 const [ready,setReady] = useState(false);
 const dialog=useRef<HTMLDivElement>(null);
 const requestBody=useRef<HTMLDivElement>(null);
 const requestFooter=useRef<HTMLDivElement>(null);
 const focusRetrieve=useRef(false);
 const returnFocus=useRef<HTMLElement|null>(null);
 const pullTimers=useRef(new Set<ReturnType<typeof setTimeout>>());
 useEffect(()=>{
  try {
   // Keep the original storage keys so existing demo sessions survive the rename.
   const saved=JSON.parse(localStorage.getItem('continuum-demo-v1')||'{}');
   const staleFamily=saved.people?.some((p:Person)=>seedPeople.some(seed=>seed.id===p.id&&(seed.full!==p.full||seed.age!==p.age||seed.dob!==p.dob)));
   const s=staleFamily?{}:saved;
   const restoredPeople=[...seedPeople,...(s.people||[]).filter((p:Person)=>!seedPeople.some(seed=>seed.id===p.id))];
   const restoredAccount=sessionStorage.getItem('continuum-demo-account');
   setPeople(restoredPeople);
   if(restoredAccount&&(restoredAccount===husband.id||restoredPeople.some((p:Person)=>p.id===restoredAccount))){
    setAccount(restoredAccount);
    if(restoredAccount!=='maya'&&restoredAccount!==husband.id){setSelected(restoredAccount);setView('access');}
   }
   const reconciliation=restoreReconciliation(s);
   setDecisions(reconciliation.decisions);setBuiltMembers(reconciliation.builtMembers);setNotes(s.notes||notes);setMessages(s.messages||{});
   setRevoked(s.revoked||[]);setRequests(s.requests||Object.fromEntries((s.tracked||(s.requested?['raj']:[])).map((id:string)=>[id,demoRequest])));setLastPulls(s.lastPulls||{});setAudit(s.audit||audit);
   if(s.grants) setGrants(s.grants);
   else if(s.proxy!==undefined) setGrants({...seedGrants,raj:{...seedGrants.raj,scope:s.scope?.startsWith('Limited')?'Limited access':'Full access',expiry:s.expiry||seedGrants.raj.expiry,status:s.proxy?'active':'revoked'}});
   setPendingGrants(s.pendingGrants||{});
  } catch {}
  setReady(true);
  /* eslint-disable-next-line react-hooks/exhaustive-deps */
 },[]);
 useEffect(()=>{if(ready) localStorage.setItem('continuum-demo-v1',JSON.stringify({decisions,notes,messages,grants,pendingGrants,revoked,builtMembers,people,requests,lastPulls,audit}));},[ready,decisions,notes,messages,grants,pendingGrants,revoked,builtMembers,people,requests,lastPulls,audit]);
 useEffect(()=>{const refresh=()=>setToday(calendarDate());const timer=setInterval(refresh,1000);window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);};},[]);
 useEffect(()=>{
  if(modal!=='request')return;
  const timers=pullTimers.current;
  return ()=>{timers.forEach(clearTimeout);timers.clear();};
 },[modal]);
 useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(''),4000);return()=>clearTimeout(t);}},[toast]);
 useEffect(()=>{
  requestBody.current?.scrollTo({top:0,behavior:'instant'});
  if(step===3&&focusRetrieve.current){
   focusRetrieve.current=false;
   requestFooter.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});
  }
 },[step]);
 useEffect(()=>{if(modal||source!==null){returnFocus.current=document.activeElement as HTMLElement;setTimeout(()=>dialog.current?.focus({preventScroll:true}),10);const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'){setModal(null);setSource(null);}if(e.key==='Tab'){const els=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, textarea, [href]');if(!els?.length)return;const first=els[0],last=els[els.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',onKey);document.body.style.overflow='hidden';return()=>{document.removeEventListener('keydown',onKey);document.body.style.overflow='';returnFocus.current?.focus({preventScroll:true});};}},[modal,source]);
 useEffect(()=>{
  const dialogElement=dialog.current;
  const cited=dialogElement?.querySelector<HTMLElement>('[data-cited="true"]');
  if(dialogElement&&cited){
   const top=cited.getBoundingClientRect().top-dialogElement.getBoundingClientRect().top;
   if(top+cited.offsetHeight>dialogElement.clientHeight) dialogElement.scrollTop=top-32;
  }
 },[sourceSelection]);
 const notify=(s:string)=>setToast(s);
 const log=(text:string,id=selected,actor=viewer.full)=>setAudit(a=>[{text,time:new Date().toISOString(),person:id,actor},...a]);
 const go=(v:View,id?:string)=>{if(id)setSelected(id);setView(v);if(v==='record'){setBefore(!builtMembers.includes(id||selected));setTab('medications');}setSource(null);setMenu(false);setNotifications(false);window.scrollTo({top:0,behavior:'smooth'});};
 const openRequest=(id=selected,fromHousehold=false)=>{
  if(!seedPeople.some(p=>p.id===id)){notify('New profiles have no seeded records. Choose Simone, Grace, or Malik to explore connections.');return;}
  setHouseholdRequest(fromHousehold);
  setSelected(id);setStep(0);setPhotoAdded(false);setVerified(null);setDiscovery('options');setProviderQuery('');setIncluded([]);setAuthorized([]);setPulls({});setFailSource(null);setModal('request');
 };
 const seededProfile=seedPeople.some(p=>p.id===person.id);
 const grantFor=(id:string)=>grants[id]??pendingGrants[id];
 const accessFor=(member:Person)=>permission(account,member,grantFor(member.id),today);
 const visiblePeople=owner?people:people.filter(p=>p.id===account||accessFor(p)!=='none');
 const access=accessFor(person);
 const grant=grantFor(selected);
 const pendingGrant=pendingGrants[selected]??(grant?.status==='pending'?grant:undefined);
 const canRead=(id:string)=>visiblePeople.some(p=>p.id===id&&['full','self'].includes(accessFor(p)));
 const canCoordinate=(id:string)=>canRead(id)||visiblePeople.some(p=>p.id===id&&accessFor(p)==='limited');
 const canAccess=seededProfile&&canRead(selected);
 const teenProfile=person.age>=13&&person.age<18;
 const canViewTeenRecord=person.id===demoTeen.id&&canCoordinate(selected);
 const canViewAudit=canRead(selected);
 const personFacilities=person.id==='raj'?facilities:person.id==='maya'?[{...facilities[2],count:16},facilities[0]]:[{...facilities[0],name:'Willow Pediatrics',short:'Willow Pediatrics',count:12},facilities[2]];
 const providers=personFacilities.map((facility,index)=>({facility,index}));
 const eligibleProviders=verified?.id===person.id?providers:[];
 const matchingProviders=eligibleProviders.filter(({facility})=>discovery==='network'||`${facility.name} ${facility.network}`.toLowerCase().includes(providerQuery.trim().toLowerCase()));
 const authorizedProviders=eligibleProviders.filter(({index})=>included.includes(index)&&authorized.includes(index));
 const unstartedProviders=authorizedProviders.filter(({index})=>!pulls[index]);
 const retrieved=authorizedProviders.filter(({index})=>pulls[index]==='done');
 const pulling=authorizedProviders.some(({index})=>['matching','matched','pulling'].includes(pulls[index]||'authorized'));
 const discoveryBusy=discovery==='searching';
 const trackedRequest=requests[person.id];
 const scheduleRequest=(callback:()=>void,delay:number)=>{
  const timer=setTimeout(()=>{pullTimers.current.delete(timer);callback();},delay);
  pullTimers.current.add(timer);
 };
 const searchNetwork=()=>{
  if(!verified||discoveryBusy)return;
  setDiscovery('searching');
  scheduleRequest(()=>{setIncluded(eligibleProviders.map(({index})=>index));setDiscovery('network');},900);
 };
 const pullRecords=(batch:typeof authorizedProviders,simulateFailure=false)=>{
  if(!verified||!batch.length)return;
  setPulls(previous=>({...previous,...Object.fromEntries(batch.map(({index})=>[index,'matching']))}));
  batch.forEach(({facility,index},order)=>{
   const advance=(stage:PullStage)=>setPulls(previous=>({...previous,[index]:stage}));
   const offset=order*380;
   scheduleRequest(()=>advance('matched'),350+offset);
   scheduleRequest(()=>advance('pulling'),750+offset);
   scheduleRequest(()=>{
    if(simulateFailure&&index===failSource){
     advance('failed');
     log(`Simulated retrieval failed for ${facility.name}`);
     return;
    }
    advance('done');
    const key=verified.id+'-'+index;
    const time=new Date().toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    setLastPulls(previous=>({...previous,[key]:time}));
    setRevoked(previous=>previous.filter(source=>source!==key));
    log(`Retrieved ${facility.count} synthetic resources from ${facility.name}`);
    if(verified.id==='raj'&&!decisions.dose)notify('New pull: Grace’s records have a medication conflict to review.');
   },1350+offset);
  });
 };
 const manageSources=()=>{setModal(null);setSourceTab('sources');go('sources');};
 const trackRequest=()=>{
  if(person.id!=='raj'||trackedRequest)return;
  setRequests(previous=>({...previous,[person.id]:demoRequest}));
  log('Simulated sending a records request to Lakeside Rehabilitation Clinic');
  notify('Demo request tracked. No letter was actually sent.');
 };
 const auditSurface=view==='record'&&(canAccess||canViewTeenRecord)?(before?'Viewed original records':canAccess?'Viewed unified health record':'Viewed teen health record')
  : view==='chat'&&canAccess?'Opened health chat'
  : view==='sources'&&sourceTab==='sources'&&canAccess?'Viewed connected sources':'';
 const auditTarget=source!==null&&canAccess?personFacilities[source]?.name:'';
 useEffect(()=>{
  if(!ready||!auditSurface)return;
  setAudit(a=>[{text:auditSurface,time:new Date().toISOString(),person:selected,actor:viewer.full},...a]);
 },[ready,account,auditSurface,selected,viewer.full]);
 useEffect(()=>{
  if(!auditTarget)return;
  setAudit(a=>[{text:`Opened source record from ${auditTarget}`,time:new Date().toISOString(),person:selected,actor:viewer.full},...a]);
 },[auditTarget,selected,viewer.full]);
 const startProxy=()=>{if(owner&&selected!=='maya')setModal('proxy');};
 const saveGrant=(next:Grant)=>{
  if(next.status==='pending'){
   setPendingGrants(all=>({...all,[selected]:next}));
   log('Submitted proxy document for review');
   return;
  }
  setGrants(all=>({...all,[selected]:next}));
  setPendingGrants(({[selected]:_,...remaining})=>remaining);
  log(`Granted ${next.scope.toLowerCase()} until ${next.expiry} · ${next.proof}`,selected,next.proof==='Patient delegation'?person.full:next.proof==='Document review'?'Simulated reviewer':viewer.full);
 };
 const openAccountSwitcher=()=>setModal('accounts');
 const switchAccount=(id:string)=>{
  setModal(null);
  if(id===account)return;
  sessionStorage.setItem('continuum-demo-account',id);
  setAccount(id);setSourceTab('sources');setToast('');setQuery('');setChatDrafts({});
  go(id==='maya'||id===husband.id?'household':'access',id==='maya'||id===husband.id?'raj':id);
 };
 const addMember=(member:Person)=>{setPeople(all=>[...all,member]);setModal(null);go('access',member.id);notify('Member added. Set up authorization to share care.');};
 const showCalendar=(id?:string)=>{setAppointmentFilter(id??null);setModal('appointment');};
 const visibleAppointments=appointments.filter(a=>canCoordinate(a.who));
 const sourceCount=(p:Person)=>p.sources-revoked.filter(key=>key.startsWith(p.id+'-')).length;
 const peopleResults=visiblePeople.filter(p=>p.full.toLowerCase().includes(query.toLowerCase()));
 const issueResults=canRead('raj')?issues.filter(i=>query&&i.title.toLowerCase().includes(query.toLowerCase())):[];
 const rajConflicts=['dose','allergy','stopped'].filter(id=>!decisions[id]).length;
 const hasRajConflict=canRead('raj')&&rajConflicts>0;
 useEffect(()=>{let live=true;const check=()=>backendHealth().then(h=>{if(live)setBackend(h);});check();const t=setInterval(check,15000);return()=>{live=false;clearInterval(t);};},[]);
 const careProfiles=backend?visiblePeople.filter(p=>seedPeople.some(s=>s.id===p.id)&&canRead(p.id)).map(p=>p.id).join(','):'';
 useEffect(()=>{
  if(!careProfiles){setCareTasks({});return;}
  let live=true;
  const load=()=>Promise.all(careProfiles.split(',').map(id=>api<Task[]>(profilePath(id,'tasks'),account).then(tasks=>[id,tasks] as const).catch(()=>[id,[]] as const))).then(entries=>{if(live)setCareTasks(Object.fromEntries(entries));});
  load();const t=setInterval(load,10000);return()=>{live=false;clearInterval(t);};
 },[careProfiles,account,careRefresh]);
 const careReminders=Object.entries(careTasks).flatMap(([id,tasks])=>tasks.filter(t=>t.state==='PROPOSED'&&t.evidence_current||t.state==='REQUESTED').map(t=>({id:`care-${t.id}`,kicker:`${(people.find(p=>p.id===id)?.name??id).toUpperCase()} · CARE AGENT`,title:t.title,detail:t.state==='REQUESTED'?'Request sent to the simulated scheduling desk. Waiting for confirmation.':`Suggested from ${t.evidence.length} source ${t.evidence.length===1?'record':'records'} · due ${t.due_date}`,action:t.state==='REQUESTED'?'View request':'Review in Health chat',icon:CalendarDays,tone:t.state==='REQUESTED'?'sage':'amber',click:()=>go('chat',id)})));
 const hasAlert=hasRajConflict||canRead('leo')||careReminders.length>0;
 const reviewRaj=()=>{go('record','raj');setBefore(false);setTab('review');};
 const openVaccineRecord=()=>{go('record','leo');setBefore(false);setTab('immunizations');};
 const reminders=[
  ...careReminders,
  ...(hasRajConflict?[{id:'conflicts',kicker:'GRACE’S RECORDS',title:decisions.dose?'Review conflicting records':'Medication dose conflict',detail:decisions.dose?`${rajConflicts} unresolved ${rajConflicts===1?'conflict':'conflicts'} across Grace’s connected sources.`:'Grace’s records disagree on the metformin dose.',action:'Review findings',icon:TriangleAlert,tone:'amber',click:reviewRaj}]:[]),
  ...(canRead('leo')?[{id:'vaccine',kicker:'MALIK’S PREVENTIVE CARE',title:'Annual flu vaccine due',detail:'Discuss the vaccine at Malik’s December 12 wellness visit.',action:'View vaccine record',icon:Syringe,tone:'lavender',click:openVaccineRecord}]:[]),
  ...(canRead('raj')?[{id:'refill',kicker:'GRACE’S MEDICATIONS',title:'Apixaban refill reminder',detail:'Demo refill due December 15. Confirm timing with Grace’s pharmacy.',action:'View medications',icon:Pill,tone:'sage',click:()=>{go('record','raj');setBefore(false);setTab('medications');}}]:[]),
  ...tracked.filter(canRead).map(id=>({id:`deadline-${id}`,kicker:'RIGHT OF ACCESS',title:`${people.find(p=>p.id===id)?.name} · Lakeside request`,detail:`Response due ${requests[id]?.dueOn} · Demo only, not sent.`,action:'Track request',icon:FileText,tone:'sage',click:()=>{setSourceTab('sources');go('sources',id);}})),
  ...(canRead('raj')&&!tracked.includes('raj')?[{id:'request',kicker:'GRACE’S RECORDS',title:'Request records from Lakeside',detail:'Prepare a right-of-access letter for the demo.',action:'Prepare access request',icon:FileText,tone:'sage',click:()=>{setSourceTab('sources');go('sources','raj');}}]:[]),
 ];
 const sources=recordSources[person.id]||[];
 const sourceRecord=source!==null?sources[source]:undefined;
 const resourceChips=(ids:readonly ResourceId[])=><span className="source-chips">{groupCitations(sources,ids).map(citation=><button key={citation.facility} onClick={()=>setRecordSource(citation)} title={citation.resources.map(id=>`#${id}`).join(', ')}><span className={`tiny-dot ${personFacilities[citation.facility].color}`}/>{personFacilities[citation.facility].short}<ChevronRight size={10}/></button>)}</span>;
 const built=builtMembers.includes(person.id);
 const building=buildingMembers.includes(person.id);
 const findings=person.id==='raj'?issues:[];
 const medicationRows=person.id==='raj'?expandRecordRows(medications,decisions):person.id==='maya'?[{name:'Vitamin D',detail:'1,000 IU · daily',note:'Primary care supplement list',sources:['1-1'] as const,status:'Active'}]:[];
 const conditionRows=person.id==='raj'?expandRecordRows(conditions,decisions):person.id==='maya'?[{name:'Routine wellness encounter',detail:'No active conditions in the demo record',status:'Preventive care',sources:['1-2'] as const}]:[];
 const recordSourceCount=personFacilities.reduce((total,facility)=>total+facility.count,0);
 const review=(issue:typeof issues[number],decision?:ReviewDecision)=>{
  setDecisions(current=>{
   const next={...current};
   if(decision)next[issue.id]=decision;
   else delete next[issue.id];
   return next;
  });
  log(`${viewer.name} ${decision==='accepted'?'accepted':decision==='kept-separate'?'kept separate':'undid review of'}: ${issue.label}`);
  notify(decision==='accepted'?'Finding accepted. Original records are unchanged.':decision==='kept-separate'?'Finding kept separate. Original records are unchanged.':'Review decision undone.');
 };
 const build=()=>{
  if(built||building)return;
  const member=person.id;
  setBuildingMembers(members=>[...members,member]);
  setBefore(false);
  setTimeout(()=>{
   setBuiltMembers(members=>[...members,member]);
   setBuildingMembers(members=>members.filter(id=>id!==member));
   log(`Built unified record from ${recordSourceCount} source resources`,member);
  },1100);
 };
 const downloadJSON=()=>{const birthDate:Record<string,string>={raj:'1946-11-02',maya:'1971-03-12',leo:'2014-05-09'};const blob=new Blob([JSON.stringify({resourceType:'Bundle',type:'collection',meta:{tag:[{code:'SYNTHETIC-DEMO'}]},entry:[{resource:{resourceType:'Patient',id:person.id,name:[{text:person.full}],...(birthDate[person.id]?{birthDate:birthDate[person.id]}:{})}}]},null,2)],{type:'application/fhir+json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`star-${person.id}-synthetic-bundle.json`;a.click();URL.revokeObjectURL(a.href);notify('Synthetic patient FHIR Bundle exported.');};
 const letter=async(identity:VerifiedIdentity)=>{const {jsPDF}=await import('jspdf');const doc=new jsPDF();doc.setFontSize(19);doc.text('Patient right of access request',20,25);doc.setFontSize(11);const lines=doc.splitTextToSize(`SYNTHETIC DEMONSTRATION — NOT A SUBMITTED REQUEST\n\nDate: ${demoRequest.sentOn}\nTo: Lakeside Rehabilitation Clinic, Medical Records Department\nPatient: ${identity.name}\nDate of birth: ${identity.dob}\nVerified address (simulated): ${identity.address}\n\nUnder 45 CFR 164.524, I request an electronic copy of my complete designated record set, including medications, allergies, diagnoses, encounter notes, lab results, immunizations, discharge summaries, and appointments, for all available dates.\n\nRequested format: electronic PDF and FHIR R4 JSON when available.\nDelivery: securely to my Star patient account through a delivery method agreed with the facility. Please contact the patient before arranging delivery; no real destination has been provisioned in this mockup.\n\nPlease respond within 30 calendar days (${demoRequest.dueOn}), or notify me in writing of any permitted extension and its reason. Please notify me of any applicable fees in advance.\n\nPatient signature: ________________________\nDate: ________________________\n\nCaregiver: Simone Hodge (subject to valid proxy authority).\nThis demo letter is not legal advice and has not been sent.`,170);doc.text(lines,20,40);doc.save(`star-${identity.id}-access-request.pdf`);};
 const downloadLetter=async(identity:VerifiedIdentity)=>{
  try{await letter(identity);log('Downloaded right of access letter',identity.id);notify('Demo PDF downloaded. Nothing was sent.');}
  catch{notify('The demo PDF couldn’t be downloaded. Please try again.');}
 };

 if(!ready)return null;
 return <div className="app-shell">
  <aside className={`sidebar ${menu?'mobile-open':''}`}>
   <a className="brand" href="#" onClick={e=>{e.preventDefault();go(owner||partner?'household':'access');}}><Mark/><span>star<span className="brand-dot">.</span></span></a>
   <button className="household-switch" onClick={()=>{go(owner||partner?'household':'access');}}><span className="house-icon"><UsersRound size={17}/></span><span><strong>{owner||partner?'The Hodge family':viewer.full}</strong><small>{owner?'Personal workspace':'Patient workspace'}</small></span><ChevronDown size={14}/></button>
   <div className="nav-label">YOUR CARE SPACE</div>
   <nav aria-label="Main navigation">{nav.filter(item=>owner||item.id!=='household').map(({id,icon:Icon})=><button key={id} className={view===id?'active':''} onClick={()=>go(id)}><Icon size={19} strokeWidth={1.7}/><span>{viewNames[id]}</span>{id==='record'&&hasRajConflict&&<span className="nav-count">2</span>}{id==='chat'&&<span className="ai-nav">AI</span>}</button>)}</nav>
   <div className="sidebar-members"><div className="nav-label">YOUR PEOPLE {owner&&<button aria-label="Add household member" onClick={()=>setModal('add')}><Plus size={15}/></button>}</div>{visiblePeople.map(p=><button key={p.id} onClick={()=>go('record',p.id)}><Avatar person={p} size="xs"/><span>{displayName(p)}<small>{p.role}</small></span>{p.id==='raj'&&canRead(p.id)&&<span className="status-dot amber"/>}{p.id==='leo'&&canRead(p.id)&&<span className="status-dot lavender"/>}</button>)}</div>
   <div className="sidebar-bottom"><div className="privacy-card"><ShieldCheck size={23}/><strong>Your health. Your control.</strong><p>Private by design.<br/>Always yours to share.</p><button onClick={()=>go('access')}>How we protect your data <ArrowRight size={13}/></button></div><button className="utility" onClick={()=>setModal('settings')}><Settings size={18}/>Settings & preferences</button><button className="utility" onClick={()=>{setModal('settings');}}><CircleHelp size={18}/>Help & getting started</button><div className="account"><Avatar person={viewer} size="xs"/><span><strong>{viewer.full}</strong><small>{owner?'Household owner':partner?'Limited caregiver':'Patient'}</small></span><button aria-label="Account settings" onClick={()=>setModal('settings')}><MoreHorizontal size={18}/></button></div></div>
  </aside>
  {menu&&<button className="sidebar-scrim" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
  <div className="main-shell">
   <header className="topbar"><div className="breadcrumb"><button className="mobile-menu" aria-label="Open navigation" onClick={()=>setMenu(true)}><Menu size={22}/></button><span className="crumb-home">My care space</span><ChevronRight size={13}/><strong>{viewNames[view]}</strong></div><div className="top-actions"><span className="demo-label" title={backend?'Connected to the FastAPI care agent':'Care agent offline; using built-in demo answers'}><span/>{backend?`Care agent · ${modelLabel(backend)}`:'Interactive demo'}</span><button aria-label="Search records and people" onClick={()=>setModal('search')}><Search size={19}/></button><button className="notification-button" aria-label="Open notifications" onClick={()=>setNotifications(!notifications)}><Bell size={19}/>{hasAlert&&<i/>}</button><span className="header-divider"/><button aria-label="Switch demo account" onClick={openAccountSwitcher}><Avatar person={viewer} size="xs"/></button></div></header>
   {notifications&&<div className="notification-panel"><div className="section-heading"><h3>You’re in the loop</h3><button aria-label="Close notifications" onClick={()=>setNotifications(false)}><X size={16}/></button></div>{hasRajConflict&&<button onClick={reviewRaj}><span className="round-icon amber"><Pill size={18}/></span><span><strong>Mom’s records need a second look</strong><small>Metformin doses don’t match · 18 min ago</small></span><ChevronRight size={15}/></button>}{canRead('leo')&&<button onClick={openVaccineRecord}><span className="round-icon lavender"><Syringe size={18}/></span><span><strong>Malik’s flu vaccine is due</strong><small>Bring it up at his next visit</small></span><ChevronRight size={15}/></button>}{careReminders.map(r=><button key={r.id} onClick={()=>{setNotifications(false);r.click();}}><span className={`round-icon ${r.tone}`}><CalendarDays size={18}/></span><span><strong>{r.title}</strong><small>{r.kicker.toLowerCase().replace(/^./,c=>c.toUpperCase())}</small></span><ChevronRight size={15}/></button>)}{!hasAlert&&<p>No new alerts for this account.</p>}</div>}
   <main className={view==='household'?'household-dashboard':undefined}>
    {view==='household'&&<>
     <div className="page-top"><span className="eyebrow">A LITTLE CLARITY. A LOT OF CARE.</span><div className="date-label"><CalendarDays size={14}/>Saturday, December 5, 2026</div></div>
     <section className="welcome"><div><div className="greeting">Good morning, {viewer.name} <span className="sun-symbol">✳</span></div><h1>Care feels better,<br/>{' '}<em>together.</em></h1><p>Your family’s health, finally in one place.<br className="desktop-br"/> Here’s what needs a little love today.</p>{owner&&<Button onClick={()=>openRequest('maya',true)}><Plus size={17}/>Connect health records<ArrowRight size={16}/></Button>}</div><Botanical/><div className="hero-note"><span className="note-heart"><Heart size={16}/></span><span>A clearer picture.<br/><strong>For everyone you love.</strong></span></div></section>
     <div className="dashboard-bottom">
      <section className="attention-section" id="household-reminders"><div className="section-heading"><div><h2>A little attention goes a long way</h2><p>A few things to keep everyone feeling their best.</p></div><span className="soft-counter">{reminders.length} reminders</span></div><div className="attention-card">
       {reminders.map(({id,kicker,title,detail,action,icon:Icon,tone,click})=><button key={id} className="attention-item" onClick={click}><span className={`round-icon ${tone}`}><Icon size={20}/></span><span className="attention-body"><span className="item-kicker">{kicker}</span><strong>{title}</strong><p>{detail}</p><span className="inline-action">{action} <ArrowRight size={13}/></span></span><ChevronRight size={16}/></button>)}
       {!reminders.length&&<div className="empty-inline">No reminders for this account.</div>}
      </div></section>
      <section className="upcoming-section"><div className="section-heading"><h2>Coming up</h2><button className="icon-button" aria-label="View all appointments" onClick={()=>showCalendar()}><CalendarDays size={17}/></button></div><div className="appointments-card"><div className="month-heading">DECEMBER <span>2026</span></div>
       {visibleAppointments.map(a=><button className="appointment" key={a.who} onClick={()=>showCalendar(a.who)}><span className="date-block"><small>{a.weekday}</small><strong>{a.day}</strong></span><span className="appointment-info"><strong>{a.title}</strong><small>{a.time} · {a.doctor}</small><span className={`mini-person ${a.color}`}><span/>{a.name}</span></span></button>)}
       <button className="all-appointments" onClick={()=>showCalendar()}>View care calendar <ArrowRight size={14}/></button></div>
       {canRead('raj')&&<button className="chat-teaser" onClick={()=>go('chat','raj')}><span className="sparkle-box"><Sparkles size={21}/></span><span><strong>A question on your mind?</strong><small>Make sense of the records, together.</small></span><ArrowRight size={18}/></button>}
      </section></div>
     <div className="summary-strip"><div><span className="summary-icon"><UsersRound size={20}/></span><span><strong>{visiblePeople.length}</strong><small>Family members</small></span></div><div><span className="summary-icon"><Link2 size={19}/></span><span><strong>{people.filter(p=>canRead(p.id)).reduce((total,p)=>total+sourceCount(p),0)}</strong><small>Connected sources</small></span></div><button onClick={()=>document.getElementById('household-reminders')?.scrollIntoView({behavior:'smooth'})}><span className="summary-icon amber"><TriangleAlert size={19}/></span><span><strong>{reminders.length} <i>need attention</i></strong><small>Let’s take a look together</small></span><ChevronRight size={17}/></button><div><span className="summary-icon"><CircleCheck size={20}/></span><span><strong className="last-synced">All up to date</strong><small>Last synced 18 minutes ago · simulated</small></span></div></div>
     <section className="family-section"><div className="section-heading"><div><h2>Your people<span className="quiet-number">{visiblePeople.length}</span></h2><p>Different care journeys. One connected family.</p></div>{owner&&<button className="text-button" onClick={()=>setModal('add')}><Plus size={15}/>Add family member</button>}</div><div className="family-grid">{visiblePeople.map(p=><button className={`person-card ${p.id==='raj'?'featured':''}`} key={p.id} onClick={()=>go('record',p.id)}><div className="person-card-top"><Avatar person={p} size="lg"/><span className="role-tag">{p.role==='You'?<><UserRound size={10}/>You</>:p.role}</span><ChevronRight className="person-arrow" size={18}/></div><h3>{displayName(p)} <span>{p.age} years</span></h3><div className="person-meta"><Link2 size={12}/>{canRead(p.id)?`${sourceCount(p)} connected sources · `:''}<ShieldCheck size={12}/>{accessLabels[accessFor(p)]}</div><div className={`person-status ${p.id==='raj'?'amber':p.id==='leo'&&canRead(p.id)?'purple':'green'}`}>{p.id==='raj'&&hasRajConflict?<TriangleAlert size={13}/>:p.id==='leo'&&canRead(p.id)?<Syringe size={13}/>:<CircleCheck size={13}/>}<span>{canRead(p.id)?p.id==='raj'?`${rajConflicts||'No'} conflicts to review`:p.status:'Clinical details are private'}</span><span className="updated">{canRead(p.id)?p.last:''}</span></div></button>)}</div></section>
    </>}

    {view!=='household'&&<>
     <div className="section-page-head"><div><span className="eyebrow">{view==='record'?'THE WHOLE PICTURE':view==='chat'?'A LITTLE UNDERSTANDING':view==='sources'?'CONNECTED, NOT COMPLICATED':'CARE ON YOUR TERMS'}</span><h1>{view==='record'?'One person. One clearer record.':view==='chat'?'Good questions. Grounded answers.':view==='sources'?'Every piece, in its place.':'Shared care. Your choice.'}</h1><p>{view==='record'?'A connected view of their health, with the original story always close by.':view==='chat'?'Understand the record in plain language, with sources you can always check.':view==='sources'?'Know where your records come from and stay in control of every connection.':'The right people, the right access, for exactly as long as you choose.'}</p></div>{view==='record'&&canAccess&&<div className="consent-actions"><Button variant="secondary" onClick={()=>setModal('notes')}>Care notes</Button><Button variant="secondary" onClick={()=>{downloadJSON();log('Exported a demo FHIR bundle');}}><ArrowDownToLine size={16}/>Export demo FHIR</Button></div>}</div>
     <div className="profile-bar"><div className="profile-select"><Avatar person={person}/><div><strong>{person.full}</strong><small>{person.age} years · {person.role}{canRead(selected)&&` · DOB ${person.dob}${person.born?` · Born ${person.born}`:''}${person.residence?` · ${person.residence}`:''}`}</small></div>{owner&&<><select aria-label="Active family member" value={selected} onChange={e=>{setSelected(e.target.value);setBefore(!builtMembers.includes(e.target.value));setTab('medications');}}>{visiblePeople.map(p=><option key={p.id} value={p.id}>{displayName(p)}</option>)}</select><ChevronDown size={15}/></>}</div><div className="profile-access"><ShieldCheck size={15}/>{accessLabels[access]}<span className="bar-divider"/><span>Synthetic demo data</span></div></div>
    </>}

    {view==='record'&&(canAccess?<>
     <div className="record-toolbar"><div className="segment"><button className={!before?'active':''} aria-pressed={!before} onClick={()=>setBefore(false)}><Sparkles size={14}/>Unified record</button><button className={before?'active':''} aria-pressed={before} onClick={()=>setBefore(true)}><Copy size={14}/>Original records</button></div><div><Badge tone="neutral"><Clock3 size={12}/>{person.last}</Badge><Button onClick={()=>openRequest()}><Plus size={15}/>Find my records</Button></div></div>
     {before?<><div className="before-banner"><div><h2>{personFacilities.length} sources. A few different stories.</h2><p>This is the original data before Star connects the dots. Nothing is overwritten.</p></div>{built?<Button onClick={()=>setBefore(false)}><Sparkles size={16}/>View unified record</Button>:<Button onClick={build} disabled={building}><Sparkles size={16}/>Build unified record</Button>}</div>
      <div className="raw-grid">{personFacilities.map((f,i)=>{
       const original=sources[i];
       return <article className="raw-card" key={f.name}><span className={`round-icon ${f.color}`}><Hospital size={22}/></span><h3>{f.name}</h3><p>{f.kind} · {f.count} resources</p><Badge tone="neutral">Original · synthetic FHIR R4</Badge>
        <button className="raw-patient" onClick={()=>setRecordSource({facility:i,resources:[original.patientId]})}><small>Patient · #{original.patientId}</small><strong>{original.patientName||person.full}</strong><small>{person.dob}</small></button>
        {original.resources.map(r=><button className="raw-line" key={r.id} onClick={()=>setRecordSource({facility:i,resources:[r.id]})}><FileText size={13}/><span>{r.value}</span><small>#{r.id}</small></button>)}
        <button className="text-button" onClick={()=>setRecordSource({facility:i})}>Inspect source record<ArrowRight size={13}/></button>
       </article>;
      })}</div></>:!built?<section aria-label={tab==='review'?'Review findings':undefined} className={tab==='review'?'review-list':undefined}><div className="before-banner" aria-busy={building}><div><h2>{tab==='review'?'Review findings in the unified record':'Build a unified record for '+person.name}</h2><p>{building?'Comparing the original records in this simulation…':'Build the record to compare the connected sources. Original records stay unchanged.'}</p></div><Button onClick={build} disabled={building}>{building?<Loader2 size={16} className="spin"/>:<Sparkles size={16}/>}{building?'Connecting the dots…':'Build unified record'}</Button></div></section>:<>
      <div className="record-overview"><div className="record-state"><span className="record-state-icon"><FileCheck2 size={26}/></span><div><h3>The dots are connected.</h3><p>{recordSourceCount} source resources, organized into one record.{findings.length>0&&` ${findings.length} findings explained.`}</p></div><Badge><Check size={12}/>Sources preserved</Badge></div>{findings.length>0&&<button className="review-banner" onClick={()=>setTab('review')}>{rajConflicts?<TriangleAlert size={18}/>:<CircleCheck size={18}/>}<span><strong>{rajConflicts?`${rajConflicts} ${rajConflicts===1?'conflict needs':'conflicts need'} review.`:'All conflict reviews are saved.'}</strong> Original records stay unchanged.</span><span>Review findings<ArrowRight size={14}/></span></button>}</div>
      <div className="record-layout"><section className="record-main"><div className="tabs">{([['medications','Medications',medicationRows.length],['allergies','Allergies',person.id==='raj'?1:0],['conditions','Conditions',conditionRows.length],...(person.id==='leo'?[['immunizations','Immunizations',1] as const]:[]),['review','Review',findings.length]] as const).map(([id,label,count])=><button key={id} className={tab===id?'active':''} aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}<span>{count}</span></button>)}</div>
       {tab==='medications'&&<div className="record-table"><div className="table-caption"><h3>Medication list</h3><span>Every item tells you where it came from.</span></div>{medicationRows.map(m=><div className="med-row" key={m.sources.join(',')}><span className={`med-icon ${m.status.includes('conflict')||m.status==='Review needed'?'amber':''}`}><Pill size={18}/></span><div><h4>{m.name}<Badge tone={m.status.includes('conflict')||m.status==='Review needed'?'amber':'neutral'}>{m.status}</Badge></h4><p>{m.detail}</p><small>{m.note}</small>{resourceChips(m.sources)}</div></div>)}{person.id==='leo'&&<div className="empty-inline"><CircleCheck size={25}/><h3>No active medications in this demo record.</h3><p>Malik’s influenza vaccine is due. Ask his pediatrician at the December 12 visit.</p>{resourceChips(['1-1','1-2'])}</div>}<div className="record-footnote"><Info size={14}/>A record summary, not a prescription. Always confirm medicines with your care team.</div></div>}
       {tab==='immunizations'&&person.id==='leo'&&<div className="record-table"><div className="table-caption"><h3>Immunization record</h3><span>Synthetic preventive care</span></div><div className="med-row"><span className="med-icon"><Syringe size={18}/></span><div><h4>Influenza vaccine <Badge tone="amber">Due</Badge></h4><p>Annual flu vaccine</p><small>Discuss at Malik’s December 12 wellness visit.</small>{resourceChips(['1-1'])}</div></div></div>}
       {tab==='allergies'&&<div className="record-table"><div className="table-caption"><h3>Allergies & sensitivities</h3></div>{person.id==='raj'?<div className="med-row"><span className="med-icon amber"><TriangleAlert size={18}/></span><div><h4>Penicillin <Badge tone="amber">Conflicting records</Badge></h4><p>Reported reaction: rash</p><small>Warning retained. Riverside says “no known allergies”; Oakwood records penicillin.</small>{resourceChips(['1-5','3-4'])}</div></div>:<div className="empty-inline"><ShieldCheck size={25}/><h3>No known allergies documented</h3><p>This reflects the available synthetic records, not a clinical assessment.</p>{resourceChips(['1-3'])}</div>}</div>}
       {tab==='conditions'&&<div className="record-table"><div className="table-caption"><h3>Conditions & history</h3></div>{person.id==='leo'?<div className="empty-inline"><CircleCheck size={25}/><h3>No active conditions in this demo record.</h3><p>A well-child visit is scheduled for December 12.</p>{resourceChips(['1-2'])}</div>:conditionRows.map(({name,detail,status,sources})=>
<div className="med-row" key={sources.join(',')}><span className="med-icon"><Activity size={18}/></span><div><h4>{name}<Badge tone={status==='Possibly stale'?'amber':'neutral'}>{status}</Badge></h4><p>{detail}</p>{resourceChips(sources)}</div></div>)}</div>}
       {tab==='review'&&<div className="review-list"><div className="table-caption"><h3>A clear view of every finding</h3>{findings.length>0&&<span aria-live="polite">{findings.filter(issue=>decisions[issue.id]).length} of {findings.length} reviewed</span>}</div>{findings.length>0?findings.map(issue=>{
        const decision=decisions[issue.id];
        return <article className={`finding ${decision?'resolved':''}`} key={issue.id}><div className="finding-title"><span className={`round-icon ${decision==='accepted'?'sage':decision?'':'amber'}`}>{decision==='accepted'?<Check size={17}/>:decision==='kept-separate'?<X size={17}/>:decision==='reviewed'?<Clock3 size={17}/>:<TriangleAlert size={17}/>}</span><div><span className="item-kicker">{issue.label}</span><h3>{issue.title}</h3></div><Badge tone={decision==='accepted'?'green':decision?'neutral':'amber'}>{decision==='accepted'?'Accepted':decision==='kept-separate'?'Kept separate':decision==='reviewed'?'Reviewed earlier (choice not saved)':issue.type}</Badge></div><p>{issue.detail}{'groupedDetail' in issue&&` ${decision==='kept-separate'?'The source entries are shown separately in the unified record.':issue.groupedDetail}`}</p>{resourceChips(issue.sources)}<div className="finding-actions">{decision?<button className="text-button" onClick={()=>review(issue)}>Undo review</button>:<><Button variant="secondary" onClick={()=>review(issue,'accepted')}>{issue.action}<Check size={13}/></Button><button className="text-button" onClick={()=>review(issue,'kept-separate')}>Keep separate</button></>}</div></article>;
       }):<div className="empty-inline"><CircleCheck size={28}/><h3>No reconciliation conflicts in this profile.</h3><p>Each family member has a separate record.</p></div>}</div>}
      </section><aside className="record-aside"><div className="aside-card"><div className="section-heading"><h3>Behind the record</h3><Network size={16}/></div>{personFacilities.map((f,i)=><button className="compact-source" key={f.name} onClick={()=>setRecordSource({facility:i})}><span className={`round-icon ${f.color}`}><Hospital size={16}/></span><span><strong>{f.short}</strong><small>{f.count} resources · connected</small></span><ChevronRight size={13}/></button>)}<button className="text-button" onClick={()=>go('sources')}>Manage connections <ArrowRight size={13}/></button></div><div className="aside-card calm"><Sparkles size={23}/><h3>Less medical jargon.<br/>More understanding.</h3><p>Ask a question about {person.name}’s record. Every answer stays close to the source.</p><Button variant="secondary" onClick={()=>go('chat')}>Ask health chat<ArrowRight size={14}/></Button></div><div className="care-note"><LockKeyhole size={15}/><p>Only {person.name}’s records are shown here. Your family’s information stays separate.</p></div></aside></div>
     </>}
    </>:canViewTeenRecord?<div className="audit-list"><div className="table-caption"><h3>{person.name}’s teen health record</h3><span>{access==='self'?'Private to this demo account.':'Limited parent view. Sensitive categories are hidden; rules vary by state.'}</span></div>{visibleTeenRecords(access).map(row=><div className="audit-row" key={row.category}><span className="round-icon sage"><FileHeart size={17}/></span><div><strong>{row.title}</strong><small>Synthetic demo record</small></div></div>)}<Button variant="secondary" onClick={()=>setModal('notes')}>Care notes</Button></div>:<div className="access-empty"><ShieldCheck size={40}/><h2>{canCoordinate(selected)?`${person.name}’s care profile`:`${person.name}’s record is private.`}</h2><p>{access==='limited'?'This grant includes appointments and care notes, not full clinical records.':canCoordinate(selected)?'No clinical records are connected to this demo profile.':`${accessLabels[access]}. An active grant is required before you can see this record.`}</p>{canCoordinate(selected)&&<Button variant="secondary" onClick={()=>setModal('notes')}>Care notes</Button>}{owner&&selected!=='maya'&&<Button onClick={()=>go('access')}>View authorization<ArrowRight size={16}/></Button>}</div>)}

    {view==='chat'&&(canAccess?backend?<LiveCare key={`${account}-${selected}`} person={person} actor={account} health={backend} notify={notify} onChanged={()=>setCareRefresh(n=>n+1)} mark={<Mark/>} avatar={<Avatar person={viewer} size="xs"/>}/>:<HealthChat person={person} people={people} messages={messages[selected]||[]} notes={notes[selected]||[]} drafts={chatDrafts[selected]||{}} updateDraft={(key,value)=>setChatDrafts(all=>({...all,[selected]:{...all[selected],[key]:value}}))} setMessages={setMessages} setNotes={setNotes} facilities={personFacilities} openCitation={({source,rows})=>setSourceSelection({index:source,rows})} mark={<Mark/>} avatar={<Avatar person={people[0]} size="xs"/>}/>:<div className="access-empty"><LockKeyhole size={36}/><h2>Health chat is unavailable for this profile.</h2><p>Health chat requires seeded clinical data and an active full-access grant or your own seeded record.</p>{owner&&selected!=='maya'&&<Button onClick={()=>go('access')}>View authorization</Button>}</div>)}

    {view==='sources'&&<><div className="record-toolbar"><div className="tabs"><button className={sourceTab==='sources'?'active':''} onClick={()=>setSourceTab('sources')}>Connected sources</button><button className={sourceTab==='audit'?'active':''} onClick={()=>setSourceTab('audit')}>Activity & audit log</button></div>{canAccess&&<Button onClick={()=>openRequest()}><Plus size={15}/>Connect a source</Button>}</div>{sourceTab==='sources'?(canAccess?<><div className="sources-list">{providers.map(({facility:f,index:i})=>{
     const key=selected+'-'+i;
     const off=revoked.includes(key);
     return <article className="connected-card" key={f.name}><span className={`round-icon ${f.color}`}><Hospital size={23}/></span><div className="connected-detail"><h3>{f.name}<Badge tone={off?'neutral':'green'}>{off?'Revoked':<><span className="tiny-dot sage"/>Connected</>}</Badge></h3><p>{f.kind} · {f.network} <span className="simulated">simulated</span></p><div><span>Connected Dec 4, 2026</span><span>Last pull: {lastPulls[key]||'Dec 5, 9:38 AM'}</span><span>{f.count} resources</span></div></div><button className="text-button" onClick={()=>{setRevoked(r=>off?r.filter(x=>x!==key):[...r,key]);log(`${off?'Restored':'Revoked'} connection to ${f.name}`);notify(off?'Demo connection restored.':'Connection revoked. Authorize it again to retrieve new records.');}}>{off?'Reconnect':'Revoke access'}<ArrowRight size={13}/></button></article>;
    })}</div>{person.id==='raj'&&<div className="fallback-card"><span className="round-icon peach"><FileText size={24}/></span><div><Badge tone="neutral">Not on a network</Badge><h3>Lakeside Rehabilitation Clinic</h3><p>Your right to your records doesn’t end where the network does. Prepare a patient access request instead.</p>{trackedRequest&&<div className="request-deadline"><Clock3 size={14}/>Simulated send: {trackedRequest.sentOn} · Response due {trackedRequest.dueOn} · Not actually sent</div>}</div><div className="request-actions"><Button variant="secondary" onClick={()=>downloadLetter(demoIdentity(person))}><ArrowDownToLine size={15}/>Download letter</Button>{!trackedRequest&&<Button variant="secondary" onClick={trackRequest}>Simulate sending</Button>}</div></div>}<div className="privacy-statement"><ShieldCheck size={25}/><div><h3>Your records work for you. Not the other way around.</h3><p>Star brings your authorized records together so you can understand and share them. You choose who has access and can revoke connections at any time. Your health data is not used to train AI models. This UI uses only synthetic data.</p></div></div></>:<div className="access-empty"><LockKeyhole size={36}/><h2>Clinical sources aren’t available.</h2><p>Sources are shown only for connected profiles with full access.</p></div>):canViewAudit?<div className="audit-list"><div className="table-caption"><h3>A transparent trail</h3><span>Who accessed what, and when. Demo activity is kept in this browser.</span></div>{audit.filter(a=>a.person===selected).map((a,i)=><div key={i} className="audit-row"><span className="round-icon sage"><FileCheck2 size={17}/></span><div><strong>{a.text}</strong><small>{a.actor??'Legacy demo activity'} · {person.full}</small></div><time dateTime={a.actor?a.time:undefined}>{a.actor?new Date(a.time).toLocaleString('en-US'):a.time}</time></div>)}{!audit.filter(a=>a.person===selected).length&&<div className="empty-inline">No activity recorded for this profile yet.</div>}</div>:<div className="access-empty"><LockKeyhole size={36}/><h2>This audit log is private.</h2><p>The member can sign into their own demo account to review access history.</p></div>}</>}

    {view==='access'&&<><div className="consent-grid"><section className="aside-card consent-main">
     <div className="section-heading"><h2>{selected==='maya'?'You’re in charge.':`Access for ${person.name}`}</h2><ShieldCheck size={23}/></div>
     <p>{selected==='maya'?'Your own record is always yours to view and manage.':owner?`See and manage the permission that lets you help ${person.name}.`:partner?`You have limited access to ${person.name}’s appointments and care notes. Only ${person.name} or Simone can change it.`:'Decide what Simone can access. You can revoke an active grant at any time.'}</p>
     {selected!=='maya'&&<><div className="grant-people"><div><Avatar person={person} size="lg"/><strong>{displayName(person)}</strong><small>Record owner</small></div><span className="grant-connection"><ShieldCheck size={22}/><span/></span><div><Avatar person={people[0]} size="lg"/><strong>Simone Hodge</strong><small>Caregiver</small></div></div>
     <div className="grant-details"><div><span>Grant status</span><Badge tone={['full','limited'].includes(permission('maya',person,grant,today))?'green':'amber'}>{accessLabels[permission('maya',person,grant,today)]}</Badge></div>
     <div><span>Permission scope</span><strong>{grant?.scope??'Not set'}</strong></div><div><span>Expires</span><strong>{grant?new Date(grant.expiry+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'Not set'}</strong></div>
     <div><span>Verification</span><strong>{grant?`${grant.proof} · simulated`:'Not completed'}</strong></div></div>
     {pendingGrant&&grant?.status!=='pending'&&<div className="info-box"><Upload size={16}/>Replacement authorization pending review. Your current grant is unchanged.</div>}
     <div className="consent-actions">{owner?<><Button onClick={startProxy}>{pendingGrant?'Review submission':grant?'Manage authorization':'Set up authorization'}<ArrowRight size={15}/></Button><button className="text-button" onClick={openAccountSwitcher}>Switch demo account</button></>:account===selected&&grant?.status==='active'&&grant.expiry>=today&&<button className="danger-link" onClick={()=>{setGrants(all=>({...all,[selected]:{...grant,status:'revoked'}}));log('Revoked Simone’s proxy access');notify('Simone no longer has access to your record.');}}>Revoke Simone’s access</button>}</div></>}
     </section><aside>{teenProfile&&<div className="aside-card calm"><LockKeyhole size={24}/><h3>Some things stay personal.</h3><p>Teen proxy access is limited. Reproductive health, mental health and substance use records are hidden from the parent view. Exact rules vary by state.</p><p>{owner?`${person.name} can view private records by switching to their own demo account.`:'You’re signed into your own demo account.'}</p></div>}
     <div className="aside-card"><h3>Access history</h3><p>See who accessed the record, what they did, and when.</p><button className="text-button" onClick={()=>{setSourceTab('audit');go('sources');}}>View access history<ArrowRight size={14}/></button></div></aside></div></>}
    <footer><span><Mark small/>A little more connected. A little more peace of mind.</span><span><LockKeyhole size={11}/>Synthetic data only<span className="footer-dot">·</span><a href="https://app.devin.ai/sessions/ee5ddca76952495d92a23a28d6179bb4" target="_blank" rel="noreferrer">Request changes<ArrowRight size={11}/></a></span></footer>
   </main>
  </div>
  {toast&&<div className="toast" role="status"><CircleCheck size={18}/>{toast}<button aria-label="Dismiss notification" onClick={()=>setToast('')}><X size={14}/></button></div>}

  {(modal||source!==null)&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget){setModal(null);setSource(null);}}}><div ref={dialog} role="dialog" aria-modal="true" aria-label={source!==null?'Original source record':modal==='request'?'Find and connect health records':modal==='proxy'?'Manage proxy authorization':modal==='add'?'Add a family member':modal==='search'?'Search people and records':modal==='appointment'?'Care calendar':modal==='notes'?'Care notes':modal==='accounts'?'Switch demo account':'Demo settings'} tabIndex={-1} className={`modal ${modal==='request'?'request-modal':''} ${modal==='proxy'?'proxy-modal':''}`}><button className="modal-close" aria-label="Close dialog" onClick={()=>{setModal(null);setSource(null);}}><X size={20}/></button>
   {source!==null&&sourceRecord&&canAccess&&<><span className="round-icon sage"><FileText size={24}/></span><span className="eyebrow">THE ORIGINAL STORY</span><h2>{personFacilities[source].name}</h2><p>Synthetic source record · {sourceRecord.patientName||person.full}</p><Badge tone="neutral">FHIR R4 · cached demo fixture</Badge>{!!sourceSelection?.resources?.length&&<p className="source-citation-label">Cited {sourceSelection?.resources.length===1?'resource':'resources'}: {sourceSelection?.resources.map(id=>`#${id}`).join(', ')}</p>}<div className="source-document"><div data-cited={sourceSelection?.resources?.includes(sourceRecord.patientId)?'true':undefined}><span>Patient <code className="source-record-id">#{sourceRecord.patientId}</code></span><strong>{sourceRecord.patientName||person.full}</strong></div><div><span>Date of birth</span><strong>{person.dob}</strong></div><div><span>Record ID</span><code>{person.id}-facility-{source+1}-bundle</code></div><div><span>Record type</span><strong>{personFacilities[source].kind}</strong></div><hr/>{sourceRecord.resources.map((r,i)=><p key={r.id} className={sourceSelection?.rows?.includes(i)?'cited-source-row':undefined} data-cited={sourceSelection?.resources?.includes(r.id)?'true':undefined}><span className="source-record-id">#{r.id}</span>{r.type}: {r.value}{sourceSelection?.rows?.includes(i)&&<strong className="cited-row-label">Cited in chat</strong>}</p>)}</div><div className="modal-footnote"><ShieldCheck size={14}/>Original source values are never silently overwritten.</div></>}
   {modal==='request'&&canAccess&&<><div className="request-body" ref={requestBody}><div className="modal-eyebrow"><Network size={17}/>CONNECT {person.name.toUpperCase()}’S RECORDS <Badge tone="neutral">Simulated</Badge></div><h2>A more complete picture,<br/><em>one connection at a time.</em></h2><div className="request-steps">{['Verify','Discover','Authorize','Retrieve','Request','Control'].map((s,i)=><button key={s} className={step===i?'current':step>i?'done':''} aria-current={step===i?'step':undefined} disabled={i>step||pulling||discoveryBusy} onClick={()=>setStep(i)}><span>{step>i?<Check size={12}/>:i+1}</span><small>{s}</small></button>)}</div><div className="request-content" key={step}>
    {step===0&&<>
     <h3>First, make sure it’s really {person.name}.</h3><p>A patient identity check keeps records with the right person. In a live product, this would be handled by an IAL2 verification provider.</p>
     <div className="identity-card"><Avatar person={person}/><div><strong>{person.full}</strong><small>{person.dob} · {demoIdentity(person).address}</small></div>{verified?<Badge><Check size={12}/>Verified</Badge>:<Fingerprint size={25}/>}</div>
     <div className="identity-options"><button className={photoAdded?'complete':''} disabled={photoAdded} onClick={()=>setPhotoAdded(true)}><Upload size={22}/><strong>{photoAdded?'Photo ID added':'1. Add a photo ID'}</strong><span>Simulate a document upload</span>{photoAdded&&<CircleCheck size={17}/>}</button><button className={verified?'complete':''} disabled={!photoAdded||Boolean(verified)} onClick={()=>{setVerified(demoIdentity(person));log('Identity check completed using synthetic verified demographics');}}><UserRound size={22}/><strong>{verified?'Identity verified':'2. Take a quick selfie'}</strong><span>Simulate a liveness check</span>{verified&&<CircleCheck size={17}/>}</button></div>
     <div className="info-box"><LockKeyhole size={15}/>Only these verified demographics will be used in the simulated discovery.</div>
    </>}
    {step===1&&<>
     <h3>Let’s find where the story lives.</h3><p>Search participating networks using {person.name}’s verified identity, or find a provider you already know.</p>
     {discovery==='options'||discoveryBusy?<div className="discovery-options">
      <button disabled={discoveryBusy} onClick={searchNetwork}>{discoveryBusy?<Loader2 className="spin" size={25}/>:<Network size={25}/>}<strong>{discoveryBusy?'Looking across the network…':'Search the network'}</strong><span>TEFCA-style patient discovery · simulated</span><ArrowRight size={18}/></button>
      <button disabled={discoveryBusy} onClick={()=>setDiscovery('manual')}><Search size={25}/><strong>Pick my providers</strong><span>Search the demo provider directory · simulated</span><ArrowRight size={18}/></button>
     </div>:<>
      <div className="provider-heading"><div className="discovered-title"><CircleCheck size={17}/>{discovery==='network'?`${eligibleProviders.length} potential matches for ${verified?.name}`:'Choose providers to include'}</div><button className="text-button" onClick={()=>{setDiscovery('options');setProviderQuery('');setIncluded([]);setAuthorized([]);setPulls({});setFailSource(null);}}>Change discovery method</button></div>
      {discovery==='manual'&&<label className="provider-search"><span>Search providers</span><input type="search" value={providerQuery} onChange={event=>setProviderQuery(event.target.value)} placeholder="Provider name or network"/></label>}
      {matchingProviders.map(({facility,index})=><label className="discovered-facility provider-choice" key={facility.name}><input type="checkbox" checked={included.includes(index)} onChange={event=>{
       const checked=event.target.checked;
       setIncluded(previous=>checked?[...previous,index]:previous.filter(source=>source!==index));
       if(!checked){setAuthorized(previous=>previous.filter(source=>source!==index));setPulls(previous=>({...previous,[index]:undefined}));if(failSource===index)setFailSource(null);}
      }}/><span className={`round-icon ${facility.color}`}><Hospital size={18}/></span><div><strong>{facility.name}</strong><small>{facility.network} · simulated</small></div>{discovery==='network'&&<Badge>99% match</Badge>}</label>)}
      {discovery==='manual'&&!matchingProviders.length&&<p role="status">No providers match that search.</p>}
      <p className="provider-count" aria-live="polite">{included.length} selected</p>
     </>}
    </>}
    {step===2&&<>
     <h3>Your permission. For every connection.</h3><p>Authorize at least one provider to continue. These portal logins are simulated; no real credentials are collected.</p>
     {included.length>1&&<button className="bulk-link" onClick={()=>{setAuthorized(included);notify('All selected demo organizations authorized.');}}><Link2 size={18}/><span><strong>Link multiple organizations at once</strong><small>A MyChart Central-inspired experience · simulated</small></span><ArrowRight size={16}/></button>}
     {eligibleProviders.filter(({index})=>included.includes(index)).map(({facility,index})=><div className="discovered-facility" key={facility.name}><span className={`round-icon ${facility.color}`}><Hospital size={18}/></span><div><strong>{facility.name}</strong><small>{revoked.includes(person.id+'-'+index)?'Previously revoked · authorize again to reconnect':'Read-only patient access · simulated'}</small></div><Button variant={authorized.includes(index)?'authorized':'secondary'} disabled={authorized.includes(index)} onClick={()=>setAuthorized(previous=>[...previous,index])}>{authorized.includes(index)?<><Check size={13}/>Authorized</>:<>Authorize<ArrowRight size={12}/></>}</Button></div>)}
    </>}
    {step===3&&<>
     <h3>{retrieved.length===authorizedProviders.length?'The pieces are coming together.':'Bring the records home.'}</h3><p>Star uses the verified identity to retrieve only the records you authorized.</p>
     {authorizedProviders.map(source=>{
      const {facility,index}=source;
      const stage=pulls[index]||'authorized';
      const progress={authorized:0,matching:20,matched:45,pulling:75,done:100,failed:75}[stage];
      const detail={authorized:'Awaiting simulated retrieval',matching:'Matching the verified identity…',matched:'Matched · 99% confidence',pulling:'Matched 99% · Pulling demo resources…',done:`Matched 99% · Pulled ${facility.count} resources`,failed:'Matched 99% · Simulated retrieval failed'}[stage];
      return <div className="pull-row" key={facility.name}><div><Hospital size={18}/><strong>{facility.name}</strong><Badge tone={stage==='done'?'green':stage==='failed'?'amber':'neutral'}>{stage==='done'?'Done':stage==='failed'?'Failed':stage==='authorized'?'Authorized':stage==='matched'?'Matched':'In progress'}</Badge></div><div className="pull-progress" role="progressbar" aria-label={`${facility.name} retrieval`} aria-valuenow={progress} aria-valuetext={detail}><span style={{width:`${progress}%`}}/></div><small aria-live="polite">{detail}</small>{stage==='failed'&&<Button variant="secondary" disabled={pulling} onClick={()=>pullRecords([source])}>Retry {facility.short}</Button>}</div>;
     })}
     {unstartedProviders.length>0&&<>
      {!pulling&&<details className="retrieval-options"><summary>Demo options</summary><label>Simulate a failure for<select value={failSource??''} onChange={event=>setFailSource(event.target.value===''?null:Number(event.target.value))}><option value="">None</option>{unstartedProviders.map(({facility,index})=><option key={index} value={index}>{facility.name}</option>)}</select></label></details>}
     </>}
    </>}
    {step===4&&<>
     {person.id==='raj'&&verified?<><h3>Not on a network? Still your right.</h3><p>Lakeside Rehabilitation Clinic isn’t connected. Prepare a HIPAA right of access letter to request an electronic copy directly.</p><div className="letter-preview"><span className="round-icon peach"><FileText size={27}/></span><div><strong>Patient right of access request</strong><p>{verified.name} · {verified.dob}<br/>All records · Electronic format · Delivery to Star patient account</p><Badge tone="neutral">Demo response deadline if sent: {demoRequest.dueOn}</Badge></div></div><div className="request-actions"><Button variant="secondary" onClick={()=>downloadLetter(verified)}><ArrowDownToLine size={15}/>Download prefilled PDF</Button>{!trackedRequest&&<Button variant="secondary" onClick={trackRequest}>Simulate sending</Button>}</div>{trackedRequest&&<div className="success-box"><CircleCheck size={17}/>Simulated send: {trackedRequest.sentOn} · Response due {trackedRequest.dueOn}. Added to your dashboard reminder. Nothing was actually sent.</div>}</>:<><h3>No requests needed outside the network.</h3><p>No offline providers are included for {person.name} in this demo. Continue to review what you retrieved and manage your connections.</p></>}
    </>}
    {step===5&&<>
     <div className="completion-icon"><CheckCheck size={35}/></div><h3>You’re connected. You’re in control.</h3><p>Your synthetic records are ready to organize. Star doesn’t train AI models on health information, and every source can be disconnected at any time.</p>
     <div className="completion-stats"><div><strong>{retrieved.length}</strong><span>Sources retrieved</span></div><div><strong>{retrieved.reduce((total,{facility})=>total+facility.count,0)}</strong><span>Resources retrieved</span></div><div><strong>100%</strong><span>Yours to control</span></div></div>
     <div className="info-box"><ShieldCheck size={17}/>Manage access and review every connection from Connected sources.</div>
    </>}
   </div></div><div className="request-footer" ref={requestFooter}><span><LockKeyhole size={12}/>Synthetic data. Simulated connections.</span>{step<5?<div className="request-actions">
    {step===3&&unstartedProviders.length>0&&<Button disabled={pulling} onClick={()=>pullRecords(unstartedProviders,true)}><ArrowDownToLine size={15}/>Retrieve records</Button>}
    {(step!==3||!unstartedProviders.length||retrieved.length>0)&&<Button disabled={step===0?!verified:step===1?!included.length:step===2?!authorizedProviders.length:step===3?pulling||!retrieved.length:false} onClick={()=>{if(step===2)setToast('');focusRetrieve.current=step===2;setStep(previous=>previous+1);}}>{step===3&&retrieved.length>0&&retrieved.length<authorizedProviders.length?'Continue with retrieved records':'Continue'}<ArrowRight size={15}/></Button>}</div>:<div className="request-actions"><Button variant="secondary" onClick={manageSources}>Manage connected sources<ArrowRight size={15}/></Button><Button onClick={()=>{setModal(null);go('record');setBefore(true);}}>See original records<ArrowRight size={15}/></Button>{householdRequest&&<Button onClick={()=>{setModal(null);go('access','raj');}}>Continue to Grace’s access<ArrowRight size={15}/></Button>}</div>}</div></>}
   {modal==='request'&&!canAccess&&<div className="access-empty"><ShieldCheck size={36}/><h2>Full permission comes first.</h2><p>Record discovery requires full access to {person.name}’s demo record.</p><Button onClick={()=>{setModal(null);go('access');}}>View authorization</Button></div>}
   {modal==='proxy'&&owner&&selected!=='maya'&&<ProxyFlow key={selected} member={person} grant={pendingGrant??grant} save={saveGrant} close={()=>setModal(null)}/>}
   {modal==='add'&&owner&&<><span className="round-icon sage"><UsersRound size={26}/></span><h2>Add a household member</h2><p>Use a synthetic name and age. Adding a profile does not grant access to their records.</p><form className="member-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')).trim();const age=Number(f.get('age'));if(!name)return;addMember({id:crypto.randomUUID(),name:name.split(' ')[0],full:name,age,role:String(f.get('role')),initials:name.slice(0,2).toUpperCase(),color:'sage',dob:'Not provided',sources:0,last:'Not connected',status:'Ready to get connected'});}}><label>Full name<input name="name" placeholder="e.g. Kiara Hodge" required maxLength={60}/></label><div className="field-row"><label>Age<input name="age" type="number" min="0" max="120" required placeholder="Age"/></label><label>Household role<select name="role"><option>Child</option><option>Parent</option><option>Other</option></select></label></div><Button type="submit"><Plus size={15}/>Add member</Button></form>{!people.some(p=>p.id===demoTeen.id)&&<button className="alternative-proxy" onClick={()=>addMember(demoTeen)}>Add test teen profile instead <ArrowRight size={13}/></button>}</>}
   {modal==='settings'&&<><span className="round-icon sage"><Settings size={25}/></span><h2>A space that’s<br/><em>yours to control.</em></h2><p>Star is a clickable UI mockup. All medical content, identity checks, connections, and AI responses are synthetic simulations.</p><div className="settings-block"><h3>About this demo</h3><p>No external APIs or real patient records are used. Your demo notes and review choices are saved only in this browser. Do not enter personal health information.</p><Badge tone="neutral">Demo mode · no API keys needed</Badge></div><div className="settings-block"><h3>Care agent</h3><p>{backend?`Health chat and care updates come from the FastAPI care agent (${modelLabel(backend)}, synthetic data). Reset its data from the demo controls in Health chat.`:'The FastAPI care agent isn’t reachable, so Health chat uses built-in demo answers. Start it from the repository root to connect.'}</p><Badge tone={backend?'green':'neutral'}>{backend?'Connected':'Offline'}</Badge></div>{owner&&<div className="settings-block"><h3>Start fresh</h3><p>Reset the household, saved notes, conversation history, and review choices to the original demo.</p><Button variant="secondary" onClick={()=>{localStorage.removeItem('continuum-demo-v1');sessionStorage.removeItem('continuum-demo-account');window.location.reload();}}>Reset demo<ArrowRight size={14}/></Button></div>}<Button onClick={openAccountSwitcher}><UsersRound size={15}/>Switch demo account</Button></>}
   {modal==='search'&&<><h2>Find a little clarity.</h2><div className="search-field"><Search size={19}/><input autoFocus aria-label="Search demo people and records" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people, medications, or sources…"/></div><div className="search-results">{peopleResults.map(p=><button key={p.id} onClick={()=>{setModal(null);go('record',p.id);}}><Avatar person={p}/><span><strong>{p.full}</strong><small>{p.role} · {p.age} years</small></span><ChevronRight size={16}/></button>)}{issueResults.map(i=><button key={i.id} onClick={()=>{setModal(null);reviewRaj();}}><span className="round-icon amber"><FileHeart size={19}/></span><span><strong>{i.title}</strong><small>Grace’s health record</small></span><ChevronRight size={16}/></button>)}{!peopleResults.length&&!issueResults.length&&<p>No available demo results.</p>}</div></>}
   {modal==='appointment'&&<><span className="round-icon sage"><CalendarDays size={25}/></span><h2>{appointmentFilter?'Appointment details':'Care calendar'}</h2><p>December 2026 · synthetic appointments</p>{visibleAppointments.filter(a=>!appointmentFilter||a.who===appointmentFilter).map(a=><div className="calendar-event" key={a.who}><small>December {Number(a.day)} · {a.time}</small><h3>{a.name} · {a.title}</h3><p>{a.doctor} · {a.where}</p>{canRead(a.who)&&<div className="info-box"><FileText size={15}/>{a.note}</div>}</div>)}{appointmentFilter&&<Button variant="secondary" onClick={()=>setAppointmentFilter(null)}>View all appointments</Button>}</>}
   {modal==='notes'&&canCoordinate(selected)&&<><h2>Care notes for {person.name}</h2><p>Shared with the patient and authorized caregivers. Use synthetic details only.</p>{(notes[selected]||[]).map((note,i)=><div key={i} className="memory-item"><p>{note}</p><button aria-label={`Delete care note ${i+1}`} onClick={()=>{setNotes(all=>({...all,[selected]:all[selected].filter((_,j)=>i!==j)}));log('Removed a care note');}}><X size={14}/></button></div>)}<form className="member-form" onSubmit={e=>{e.preventDefault();const note=String(new FormData(e.currentTarget).get('note')||'').trim();if(note){setNotes(all=>({...all,[selected]:[...(all[selected]||[]),note]}));log('Added a care note');e.currentTarget.reset();}}}><label>New care note<textarea name="note" required maxLength={500}/></label><Button type="submit"><Plus size={15}/>Save care note</Button></form></>}
   {modal==='accounts'&&<><div className="modal-eyebrow"><UsersRound size={17}/>INTERACTIVE DEMO</div><h2>Switch demo account</h2><p>Explore Star as Simone or a patient. These are synthetic accounts; no credentials are needed.</p><div className="search-results">{[...people,husband].map(p=><button key={p.id} onClick={()=>switchAccount(p.id)} aria-label={`Switch to ${displayName(p)}`} aria-current={p.id===account?'true':undefined}><Avatar person={p}/><span><strong>{displayName(p)}</strong><small>{p.id==='maya'?'Household owner':p.age>=13&&p.age<18?'Teen demo account':'Patient demo account'}{p.id===account?' · Current account':''}</small></span><ChevronRight size={16}/></button>)}</div></>}
  </div></div>}
 </div>;
}
