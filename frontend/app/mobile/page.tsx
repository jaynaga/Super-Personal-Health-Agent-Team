'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp, ClipboardList, Clock3, Copy, FileHeart, FileText, Heart, HeartPulse, History, Home, Link2, LockKeyhole, MessageCircle, MoreHorizontal, Plus, RefreshCw, Send, Settings2, Share2, ShieldCheck, Sparkles, Stethoscope, Trash2, TriangleAlert, UsersRound, X } from 'lucide-react';
import { answerQuestion, initialState, issues, localDateKey, profiles, restoreState, storageKey, type DemoState, type Entry, type MemberId, type Profile, type Tab } from './model';
import s from './mobile.module.css';

type SheetName = 'findings' | 'issue' | 'source' | 'consent' | 'activity' | 'connect' | 'settings' | 'share' | 'notifications' | 'appointment' | null;
const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home }, { id: 'records', label: 'Records', icon: FileHeart }, { id: 'ask', label: 'Ask', icon: Sparkles }, { id: 'care', label: 'Care', icon: Heart }, { id: 'more', label: 'More', icon: MoreHorizontal },
];

function Mark({ large = false }: { large?: boolean }) {
  return <svg width={large ? 42 : 27} height={large ? 46 : 30} viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 4 L24.7 14.5 L36 15.6 L27.5 23.2 L30 34.5 L20 28.6 L10 34.5 L12.5 23.2 L4 15.6 L15.3 14.5 Z" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function Avatar({ person, small = false }: { person: Profile; small?: boolean }) {
  return <span className={`${s.avatar} ${s[person.color]} ${small ? s.smallAvatar : ''}`} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M10 66c0-17 9-25 22-25s22 8 22 25" fill={person.id === 'grace' ? '#527463' : person.id === 'emily' ? '#B17C60' : '#918BAE'}/><ellipse cx="32" cy="27" rx="14" ry="17" fill={person.id === 'grace' ? '#D4B49B' : person.id === 'emily' ? '#D6AD8A' : '#D8B59C'}/><path d={person.id === 'grace' ? 'M18 25c-5-18 32-24 29 2-4-7-7-12-14-13-5 5-10 6-15 11' : person.id === 'emily' ? 'M17 48c-5-9-4-33 4-36 18-13 31 5 27 35l-9-4 7-13c-8-1-13-6-17-13-2 8-7 11-10 13l7 14z' : 'M17 25c-5-17 8-18 16-18 13-2 17 11 15 20l-9-10c-5 7-14 7-22 8'} fill={person.id === 'grace' ? '#E6E3DA' : '#4A4037'}/><path d="M27 30h1m9 0h1" stroke="#695043" strokeWidth="2" strokeLinecap="round"/><path d="M28 37q4 4 8 0" stroke="#A47461" strokeWidth="1.5" strokeLinecap="round"/>{person.id === 'grace' && <path d="M18 28h13m2 0h13m-15 0h2M20 27v6h10v-6m4 0v6h10v-6" stroke="#687268" strokeWidth="1.3"/>}</svg></span>;
}
function Button({ children, onClick, secondary, disabled, type = 'button', className = '' }: { children: ReactNode; onClick?: () => void; secondary?: boolean; disabled?: boolean; type?: 'button' | 'submit'; className?: string }) {
  return <button className={`${s.button} ${secondary ? s.secondary : ''} ${className}`} type={type} onClick={onClick} disabled={disabled}>{children}</button>;
}
function Sheet({ title, eyebrow = 'STAR', onClose, children }: { title: string; eyebrow?: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const focusable = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]') || []);
      const first = focusable[0], last = focusable.at(-1);
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || document.activeElement === ref.current)) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', keyboard);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', keyboard); previous?.focus(); };
  }, []);
  return <div className={s.overlay} onClick={e => { if (e.target === e.currentTarget) onClose(); }}><section className={s.sheet} role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} tabIndex={-1}><div className={s.sheetHandle}/><header className={s.sheetHeader}><div><span className={s.eyebrow}>{eyebrow}</span><h2 id={titleId}>{title}</h2></div><button className={s.iconButton} aria-label="Close dialog" onClick={onClose}><X size={20}/></button></header><div className={s.sheetBody}>{children}</div></section></div>;
}
function Sources({ ids, profile, open }: { ids: number[]; profile: Profile; open: (id: number) => void }) {
  return <div className={s.citations}>{ids.map(id => <button key={id} onClick={() => open(id)}><FileText size={11}/>{profile.sources[id].short}<ArrowUpRight size={10}/></button>)}</div>;
}

export default function MobileDemo() {
  const [state, setState] = useState<DemoState>(initialState);
  const [ready, setReady] = useState(false);
  const persisted = useRef<string | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [recordTab, setRecordTab] = useState('Overview');
  const [originals, setOriginals] = useState(false);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [issueId, setIssueId] = useState('dose');
  const [sourceId, setSourceId] = useState(0);
  const [sourceBack, setSourceBack] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [question, setQuestion] = useState('');
  const [answering, setAnswering] = useState<MemberId | null>(null);
  const answerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState('');
  const [notificationRead, setNotificationRead] = useState(false);
  const [draftScope, setDraftScope] = useState<'full' | 'limited'>('full');
  const [draftExpiry, setDraftExpiry] = useState('2027-01-20');
  const [consentStage, setConsentStage] = useState<'edit' | 'preview' | 'revoke'>('edit');
  const [requestStep, setRequestStep] = useState(0);
  const [identityVerified, setIdentityVerified] = useState(false);
  const [discovered, setDiscovered] = useState(false);
  const [authorized, setAuthorized] = useState<number[]>([]);
  const [retrieving, setRetrieving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resetConfirm, setResetConfirm] = useState(false);
  const profile = profiles.find(p => p.id === state.selected)!;
  const selected = profile.id;
  const [today, setToday] = useState('');
  const grantCurrent = state.grant.active && state.grant.expires >= today;
  const clinicalAllowed = selected !== 'grace' || (grantCurrent && state.grant.scope === 'full');
  const careAllowed = selected !== 'grace' || grantCurrent;
  const pending = issues.filter(i => !state.reviewed.includes(i.id));
  const issue = issues.find(i => i.id === issueId)!;
  const source = profile.sources[sourceId] || profile.sources[0];
  const appointment = profile.appointment;
  const total = profile.sources.reduce((sum, source) => sum + source.count, 0);
  const prompts = selected === 'grace' ? ['What happened with Mom’s fall and what is still outstanding?', 'Why is meclizine flagged?', 'Is Mom on a blood thinner?'] : selected === 'leo' ? ['Is Leo up to date on his shots?', 'How is Leo growing?'] : ['Has my sleep or hydration changed since May, and do my headaches track with it?', 'What should I ask at my next visit?'];

  useEffect(() => {
    const receive = (raw: string | null) => {
      const incoming = restoreState(raw);
      persisted.current = JSON.stringify(incoming);
      setState(incoming);
    };
    try { receive(localStorage.getItem(storageKey)); } catch { setState(initialState()); }
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;
      const incoming = restoreState(event.newValue);
      setState(current => {
        // Navigation and unsaved drafts belong to this tab, not the other one.
        const next = { ...incoming, selected: current.selected };
        persisted.current = JSON.stringify(next);
        return next;
      });
      setSheet(null);
      setRetrieving(false);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const serialized = JSON.stringify(state);
    if (serialized === persisted.current) return;
    try { localStorage.setItem(storageKey, serialized); persisted.current = serialized; } catch { /* The demo still works when storage is unavailable. */ }
  }, [ready, state]);
  useEffect(() => {
    const update = () => setToday(localDateKey());
    update();
    const timer = window.setInterval(update, 30000);
    window.addEventListener('focus', update);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update); };
  }, []);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); if (answerTimer.current) clearTimeout(answerTimer.current); }, []);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [tab, selected]);
  useEffect(() => { if (tab === 'ask') chatEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [tab, selected, state.chats, answering]);
  useEffect(() => {
    if (!retrieving) return;
    const id = window.setInterval(() => setProgress(p => Math.min(p + 20, 100)), 280);
    return () => window.clearInterval(id);
  }, [retrieving]);
  useEffect(() => {
    if (!retrieving || progress < 100) return;
    setRetrieving(false); setRequestStep(5);
    setState(current => ({ ...current, syncs: { ...current.syncs, [selected]: 'Just now' }, activity: [{ member: selected, text: `${total} synthetic source records retrieved and reconciled.`, time: 'Just now' }, ...current.activity].slice(0, 40) }));
  }, [progress, retrieving, selected, total]);

  function notify(message: string) { setToast(message); if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(''), 3500); }
  function navigate(next: Tab) { setTab(next); setSheet(null); setQuestion(''); }
  function chooseMember(id: MemberId) { setState(current => ({ ...current, selected: id })); setSheet(null); setRecordTab('Overview'); setOriginals(false); setQuestion(''); setNote(''); }
  function openSource(id: number, back = false) { setSourceId(id); setSourceBack(back); setSheet('source'); }
  function openConsent() { setDraftScope(state.grant.scope); setDraftExpiry(state.grant.expires); setConsentStage('edit'); setSheet('consent'); }
  function openRequest() { if (!clinicalAllowed) return openConsent(); setRequestStep(0); setIdentityVerified(false); setDiscovered(false); setAuthorized([]); setRetrieving(false); setProgress(0); setSheet('connect'); }
  function closeSheet() { setSheet(null); setRetrieving(false); }
  function addActivity(text: string, member = selected) { setState(current => ({ ...current, activity: [{ member, text, time: 'Just now' }, ...current.activity].slice(0, 40) })); }
  function sendChat(text: string) {
    if (!text.trim() || answering || !clinicalAllowed) return;
    const member = selected, record = profile;
    setQuestion(''); setAnswering(member);
    setState(current => ({ ...current, chats: { ...current.chats, [member]: [...current.chats[member], { role: 'user', text: text.trim() }] } }));
    answerTimer.current = setTimeout(() => { setState(current => ({ ...current, chats: { ...current.chats, [member]: [...current.chats[member], answerQuestion(text, record)] } })); setAnswering(null); }, 700);
  }
  function saveNote() {
    if (!note.trim() || !careAllowed) return;
    setState(current => ({ ...current, notes: { ...current.notes, [selected]: [...current.notes[selected], note.trim()] } })); setNote(''); notify('Care note saved on this device.');
  }
  async function share() {
    if (navigator.share) { try { await navigator.share({ title: 'Star mobile demo', text: 'A little clarity for the people you care for. Synthetic-data demo.', url: location.href }); return; } catch (e) { if (e instanceof Error && e.name === 'AbortError') return; } }
    setSheet('share');
  }
  function exportPatient() {
    const dob = { emily: '1971-03-12', grace: '1946-11-02', leo: '2014-05-09' };
    const blob = new Blob([JSON.stringify({ resourceType: 'Bundle', type: 'collection', meta: { tag: [{ code: 'SYNTHETIC-DEMO' }] }, entry: [{ resource: { resourceType: 'Patient', id: selected, name: [{ text: profile.full }], birthDate: dob[selected] } }] }, null, 2)], { type: 'application/fhir+json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = `star-mobile-${selected}-synthetic-patient.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); notify('Synthetic Patient FHIR bundle downloaded.');
  }
  const accessNotice = <div className={s.emptyState}><span className={s.emptyIcon}><LockKeyhole size={28}/></span><h3>{grantCurrent ? 'A little more permission.' : 'Grace is in control.'}</h3><p>{grantCurrent ? 'This grant includes care notes and appointments, not clinical records or health chat.' : 'Grace’s sharing is paused or expired. Her clinical records and shared care notes stay private.'}</p><Button onClick={openConsent}>View access & consent<ArrowRight size={16}/></Button>{grantCurrent && <button className={s.textButton} onClick={() => navigate('care')}>Open shared care notes</button>}<button className={s.textButton} onClick={() => setSheet('activity')}>View access history</button></div>;
  const entries = (items: Entry[]) => items.length ? items.map(item => <article key={item.label} className={s.entry}><div className={s.entryTop}><strong>{item.label}</strong>{item.warning && <TriangleAlert size={15} className={s.amberText}/>}</div><div className={s.entryValue}>{item.value}</div>{item.note && <p>{item.note}</p>}<Sources ids={item.sources} profile={profile} open={openSource}/></article>) : <div className={s.quietCard}><CheckCheck size={22}/><p>No {recordTab.toLowerCase()} in {profile.name}’s synthetic record.</p></div>;

  return <div className={s.mobileApp}>
    <aside className={s.presentation}><div className={s.desktopBrand}><Mark large/><span>star.</span></div><span className={s.presentationKicker}>CARE, CONNECTED. WHEREVER YOU ARE.</span><h1>A little closer.<br/><em>A lot clearer.</em></h1><p>Your family’s health doesn’t fit into one portal.<br/>Now it fits into your day.</p><div className={s.presentationFeatures}><span><UsersRound size={17}/>Your people, together</span><span><FileHeart size={17}/>Records with the whole picture</span><span><ShieldCheck size={17}/>Sharing that stays in your control</span></div><div className={s.desktopLinks}><a href="/">Open the web demo<ArrowUpRight size={15}/></a><button onClick={share}>Open on your phone<Share2 size={15}/></button></div><small>Interactive mobile prototype · Synthetic data only</small><div className={s.presentationOrbit}/></aside>
    <div className={s.phone}>
      <div className={s.deviceBar} aria-hidden="true"><span>9:41</span><span className={s.deviceIsland}/><span>▮▮▮ <span className={s.battery}/></span></div>
      <header className={s.header}><button className={s.brand} onClick={() => navigate('home')} aria-label="Star home"><Mark/><span>star<span>.</span></span></button><div className={s.headerActions}><span className={s.demoTag}>DEMO</span><button className={s.iconButton} aria-label="Notifications" onClick={() => setSheet('notifications')}><Bell size={20}/>{!notificationRead && <i className={s.notificationDot}/>}</button></div></header>
      <div ref={scrollRef} className={s.screen}>
        <main className={s.content}>
          {tab === 'home' ? <><div className={s.homeGreeting}><span className={s.eyebrow}>A LITTLE PEACE OF MIND</span><h1>Good morning,<br/>Emily<span className={s.greetingDot}>.</span></h1><p>Your people. Their health. All together.</p></div></> : <div className={s.pageHeading}><span className={s.eyebrow}>{tab === 'records' ? 'THE WHOLE PICTURE' : tab === 'ask' ? 'A LITTLE CLARITY' : tab === 'care' ? 'THE THINGS THAT MATTER' : 'ALWAYS IN YOUR CONTROL'}</span><h1>{tab === 'records' ? 'Health records' : tab === 'ask' ? 'Ask Star' : tab === 'care' ? 'Care, together' : 'Your care space'}</h1><p>{tab === 'records' ? 'One record. Every part of the story.' : tab === 'ask' ? 'Real questions. Answers rooted in records.' : tab === 'care' ? 'Make room for the everyday details.' : 'Your people, your preferences, your say.'}</p></div>}
          <div className={s.peopleLabel}><span>{tab === 'home' ? 'YOUR PEOPLE' : 'CARING FOR'}</span><span>The Sebasten family<UsersRound size={12}/></span></div>
          <div className={s.memberPicker} aria-label="Household members">{profiles.map(p => <button key={p.id} className={selected === p.id ? s.memberActive : ''} onClick={() => chooseMember(p.id)} aria-pressed={selected === p.id}><Avatar person={p} small/><span>{p.name}<small>{p.role}</small></span>{selected === p.id && <span className={s.memberCheck}><Check size={11}/></span>}</button>)}</div>

          {tab === 'home' && <>
            <section className={s.heroCard}><div className={s.heroTop}><span><ShieldCheck size={13}/>{selected === 'emily' ? 'YOUR PERSONAL SPACE' : selected === 'leo' ? 'PARENT ACCESS' : grantCurrent ? `${state.grant.scope === 'full' ? 'FULL' : 'LIMITED'} CAREGIVER ACCESS` : 'SHARING PAUSED'}</span><button aria-label={selected === 'grace' ? 'View sharing permissions' : 'Demo settings'} onClick={() => selected === 'grace' ? openConsent() : setSheet('settings')}><MoreHorizontal size={22}/></button></div><div className={s.heroBody}><div><h2>{profile.name}’s health,<br/><em>a clearer picture.</em></h2><p>{clinicalAllowed ? `${profile.sources.length} sources, thoughtfully brought together.` : 'Patient-controlled sharing, always.'}</p></div><div className={s.heroBloom}><HeartPulse size={39} strokeWidth={1.2}/><i/><i/></div></div><button className={s.heroFooter} onClick={() => clinicalAllowed ? navigate('records') : openConsent()}><span>{clinicalAllowed ? 'See the whole picture' : 'View sharing permissions'}</span><span><ArrowUpRight size={19}/></span></button></section>
            {clinicalAllowed ? <>
              <div className={s.statGrid}><button onClick={() => { setTab('records'); setOriginals(true); }}><span className={s.statIcon}><FileText size={18}/></span><strong>{total}<span>source records</span></strong><small>One connected story<ArrowUpRight size={13}/></small></button><button onClick={() => selected === 'grace' ? setSheet('findings') : navigate('records')} className={selected === 'grace' && pending.length ? s.warmStat : ''}><span className={s.statIcon}>{selected === 'grace' && pending.length ? <TriangleAlert size={18}/> : <CheckCheck size={18}/>}</span><strong>{selected === 'grace' ? pending.length : 0}<span>items to review</span></strong><small>{selected === 'grace' && pending.length ? 'A closer look, together' : 'Looking good'}<ArrowUpRight size={13}/></small></button></div>
              {selected === 'grace' && pending.length > 0 && <section className={s.attentionCard}><span className={s.attentionIcon}><TriangleAlert size={19}/></span><div><span className={s.microLabel}>WORTH A CLOSER LOOK</span><h3>{pending[0].title}</h3><p>Different records. Both originals kept.</p><button className={s.textButton} onClick={() => { setIssueId(pending[0].id); setSheet('issue'); }}>Review together<ArrowRight size={14}/></button></div></section>}
            </> : <div className={s.restrictedCard}><LockKeyhole size={20}/><p>{grantCurrent ? 'Care notes and appointments are shared. Clinical records stay private.' : 'Grace’s records and notes are private while sharing is paused.'}</p><button aria-label="Review access" onClick={openConsent}><ChevronRight size={19}/></button></div>}
            {careAllowed && <><div className={s.sectionTitle}><h2>Ahead for {profile.name}</h2><button onClick={() => navigate('care')}>Care plan<ArrowRight size={13}/></button></div><button className={s.appointment} onClick={() => setSheet('appointment')}><span className={s.dateTile}><small>{appointment.month}</small><strong>{appointment.day}</strong></span><span className={s.appointmentText}><strong>{appointment.title}</strong><small>{appointment.time} · {appointment.clinician}</small><span><span className={s.tinyDot}/>{profile.name} · {appointment.place}</span></span><ChevronRight size={18}/></button></>}
            <button className={s.askCard} onClick={() => navigate('ask')}><span className={s.sparkleIcon}><Sparkles size={22}/></span><span><strong>A question on your mind?</strong><small>Start with a little clarity.</small></span><ArrowUpRight size={19}/></button>
            <button className={s.addSource} onClick={openRequest}><Plus size={17}/>Find more records<span>Simulated<ChevronRight size={14}/></span></button>
          </>}

          {tab === 'records' && <>
            {clinicalAllowed ? <>
              <div className={s.recordSummary}><span><CheckCheck size={15}/>Connected from {profile.sources.length} sources</span><small>{state.syncs[selected] || 'Updated Dec 5'}</small></div>
              <div className={s.segment} aria-label="Record view"><button className={!originals ? s.segmentActive : ''} onClick={() => setOriginals(false)} aria-pressed={!originals}><Sparkles size={14}/>Unified record</button><button className={originals ? s.segmentActive : ''} onClick={() => setOriginals(true)} aria-pressed={originals}><FileText size={14}/>Originals</button></div>
              {originals ? <><div className={s.inlineIntro}><h2>Every original. Still here.</h2><p>See exactly what each source reported before reconciliation.</p></div>{profile.sources.map((source, i) => <button className={s.sourceCard} key={source.name} onClick={() => openSource(i)}><span className={s.sourceIcon}><Stethoscope size={20}/></span><span><strong>{source.name}</strong><small>{source.kind} · {source.count} records</small><span>{source.date}</span></span><ChevronRight size={17}/></button>)}</> : <>
                {selected === 'grace' && <button className={s.reviewBanner} onClick={() => setSheet('findings')}><TriangleAlert size={20}/><span><strong>{pending.length ? `${pending.length} findings to review` : 'All 8 findings reviewed'}</strong><small>Nothing silently merged. You stay in control.</small></span><ChevronRight size={18}/></button>}
                <div className={s.recordTabs} aria-label="Record categories">{['Overview', 'Medications', 'Labs', 'Timeline'].map(name => <button key={name} className={recordTab === name ? s.recordTabActive : ''} aria-pressed={recordTab === name} onClick={() => setRecordTab(name)}>{name}</button>)}</div>
                {recordTab === 'Overview' && <><div className={s.patientSummary}><Avatar person={profile}/><div><h2>{profile.full}</h2><p>{profile.age} years · {profile.dob}{profile.born && ` · Born ${profile.born}`}{profile.residence && ` · ${profile.residence}`}</p></div><ShieldCheck size={20}/></div><div className={s.sectionTitle}><h2>At a glance</h2><span>Synthetic record</span></div>{entries(profile.conditions)}</>}
                {recordTab === 'Medications' && <><div className={s.inlineIntro}><h2>Medication list</h2><p>Conflicting doses and statuses remain visible. Confirm changes with the care team.</p></div>{entries(profile.medications)}</>}
                {recordTab === 'Labs' && <><div className={s.inlineIntro}><h2>Recent results</h2><p>Original values and their sources, without a diagnosis.</p></div>{entries(profile.labs)}</>}
                {recordTab === 'Timeline' && <div className={s.timeline}>{profile.sources.map((source, i) => <article key={source.name}><span className={s.timelineDot}/><small>{source.date}</small><h3>{source.kind} record</h3><p>{source.clinician}</p><Sources ids={[i]} profile={profile} open={openSource}/></article>)}</div>}
              </>}
              <Button secondary onClick={openRequest}><Plus size={16}/>Find more records</Button>
            </> : accessNotice}
          </>}

          {tab === 'ask' && <>{clinicalAllowed ? <>
            <div className={s.chatContext}><ShieldCheck size={14}/>Only {profile.name}’s record · source-linked answers</div>
            {!state.chats[selected].length && <div className={s.chatWelcome}><span className={s.aiMark}><Mark large/></span><h2>Let’s make sense<br/>of it, together.</h2><p>{selected === 'grace' ? 'From Mom’s medications to the next visit—start with whatever’s on your mind.' : `A little help understanding ${selected === 'emily' ? 'your' : 'Leo’s'} records, one question at a time.`}</p><div className={s.promptList}>{prompts.map(prompt => <button key={prompt} onClick={() => sendChat(prompt)}>{prompt}<ArrowUpRight size={16}/></button>)}</div></div>}
            <div className={s.messages} aria-live="polite">{state.chats[selected].map((message, i) => <article key={i} className={message.role === 'user' ? s.userMessage : s.assistantMessage}>{message.role === 'assistant' && <div className={s.assistantLabel}><Sparkles size={14}/>STAR{message.emergency && <span>URGENT</span>}</div>}<p>{message.text}</p>{message.sources && <Sources ids={message.sources} profile={profile} open={openSource}/>}</article>)}{answering === selected && <div className={s.typing} aria-label="Preparing a simulated answer"><i/><i/><i/></div>}<div ref={chatEnd}/></div>
            <form className={s.chatComposer} onSubmit={e => { e.preventDefault(); sendChat(question); }}><label className={s.srOnly} htmlFor="mobile-question">Ask about {profile.name}’s record</label><textarea id="mobile-question" rows={1} value={question} maxLength={1500} onChange={e => setQuestion(e.target.value)} placeholder={`Ask about ${selected === 'emily' ? 'your' : `${profile.name}’s`} health…`} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(question); } }}/><button type="submit" aria-label="Send question" disabled={!question.trim() || !!answering}><ArrowRight size={20}/></button></form><p className={s.chatDisclaimer}>Simulated answers, not medical advice.<br/>For an emergency, call 911.</p>
          </> : accessNotice}</>}

          {tab === 'care' && <>{careAllowed ? <>
            <div className={s.sectionTitle}><h2>Next on the calendar</h2><CalendarDays size={17}/></div><button className={s.appointment} onClick={() => setSheet('appointment')}><span className={s.dateTile}><small>{appointment.month}</small><strong>{appointment.day}</strong></span><span className={s.appointmentText}><strong>{appointment.title}</strong><small>{appointment.time} · {appointment.clinician}</small><span>{appointment.place}</span></span><ChevronRight size={18}/></button>
            <div className={s.sectionTitle}><div><h2>The little details</h2><p>What you want to remember for {profile.name}.</p></div><span className={s.noteCount}>{state.notes[selected].length}</span></div>
            <div className={s.noteIntro}><Heart size={16}/><p>Caregiver-reported notes—not verified clinical records.{selected === 'grace' && state.grant.scope === 'limited' ? ' Included in Grace’s limited grant.' : ''}</p></div>
            {state.notes[selected].map((n, i) => <article className={s.noteCard} key={`${n}-${i}`}><span className={s.notePin}/><p>{n}</p><div><span>Added by Emily · Care note</span><button aria-label={`Delete care note ${i + 1}`} onClick={() => { setState(current => ({ ...current, notes: { ...current.notes, [selected]: current.notes[selected].filter((_, j) => i !== j) } })); notify('Care note deleted.'); }}><Trash2 size={15}/></button></div></article>)}
            <form className={s.noteForm} onSubmit={e => { e.preventDefault(); saveNote(); }}><label htmlFor="mobile-note">Make a little note</label><textarea id="mobile-note" placeholder="A question for the doctor, a preference, a reminder…" value={note} maxLength={1000} onChange={e => setNote(e.target.value)} rows={3}/><Button type="submit" disabled={!note.trim()}><Plus size={16}/>Save care note</Button></form>
          </> : accessNotice}</>}

          {tab === 'more' && <>
            <div className={s.ownerCard}><Avatar person={profiles[0]}/><div><strong>Emily Sebasten</strong><span>Household owner · 3 people</span></div><ShieldCheck size={21}/></div>
            <span className={s.groupLabel}>YOUR HOUSEHOLD</span><div className={s.menuGroup}>
              <button onClick={openConsent}><span className={s.menuIcon}><ShieldCheck size={20}/></span><span><strong>Access & consent</strong><small>{state.grant.active ? `Grace → Emily · ${state.grant.scope} access` : 'Grace’s sharing is paused'}</small></span><ChevronRight size={17}/></button>
              <button onClick={() => setSheet('activity')}><span className={s.menuIcon}><History size={20}/></span><span><strong>Access history</strong><small>Every change, out in the open</small></span><ChevronRight size={17}/></button>
              <button onClick={() => { setTab('records'); setOriginals(true); }}><span className={s.menuIcon}><Link2 size={20}/></span><span><strong>Connected sources</strong><small>{clinicalAllowed ? `${profile.sources.length} sources for ${profile.name}` : 'Clinical access required'}</small></span><ChevronRight size={17}/></button>
              <button onClick={share}><span className={s.menuIcon}><Share2 size={20}/></span><span><strong>Share this demo</strong><small>Send a little clarity</small></span><ChevronRight size={17}/></button>
            </div>
            <span className={s.groupLabel}>MAKE YOURSELF AT HOME</span><div className={s.menuGroup}>
              {clinicalAllowed && <button onClick={exportPatient}><span className={s.menuIcon}><ArrowDownToLine size={20}/></span><span><strong>Download demo patient</strong><small>Synthetic Patient-only FHIR bundle</small></span><ChevronRight size={17}/></button>}
              <button onClick={() => { setResetConfirm(false); setSheet('settings'); }}><span className={s.menuIcon}><Settings2 size={20}/></span><span><strong>Demo settings & help</strong><small>How it works, reset, and privacy</small></span><ChevronRight size={17}/></button>
              <a href="/"><span className={s.menuIcon}><FileHeart size={20}/></span><span><strong>Open the web experience</strong><small>The full desktop mockup</small></span><ArrowUpRight size={17}/></a>
            </div><div className={s.privacyNote}><ShieldCheck size={25}/><h3>Your health. Your control.</h3><p>Patient-controlled sharing is the idea.<br/>Everything here is a synthetic simulation.</p></div>
          </>}
          <div className={s.pageFootnote}><span className={s.tinyDot}/>A thoughtful demo. Not a clinical service.</div>
        </main>
      </div>
      <nav className={s.bottomNav} aria-label="Mobile navigation">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? s.navActive : ''} onClick={() => navigate(id)} aria-current={tab === id ? 'page' : undefined}><span><Icon size={21} strokeWidth={tab === id ? 2 : 1.6}/></span><small>{label}</small>{tab === id && <i/>}</button>)}</nav>
    </div>

    {sheet === 'findings' && <Sheet title="A closer look." eyebrow={`${profile.name.toUpperCase()}’S RECORD`} onClose={closeSheet}><p className={s.sheetIntro}>Eight planted checks, with every original kept. Reviewing one records your choice—it doesn’t change treatment.</p><div className={s.findingProgress}><span>{state.reviewed.length} of 8 reviewed</span><div><i style={{ width: `${state.reviewed.length / 8 * 100}%` }}/></div></div>{issues.map((i, index) => <button className={s.findingRow} key={i.id} onClick={() => { setIssueId(i.id); setSheet('issue'); }}><span className={state.reviewed.includes(i.id) ? s.findingDone : s.findingNumber}>{state.reviewed.includes(i.id) ? <Check size={16}/> : String(index + 1).padStart(2, '0')}</span><span><small>{i.label}</small><strong>{i.title}</strong></span><ChevronRight size={17}/></button>)}</Sheet>}
    {sheet === 'issue' && <Sheet title={issue.title} eyebrow={issue.label.toUpperCase()} onClose={closeSheet}><button className={s.backLink} onClick={() => setSheet('findings')}><ArrowLeft size={14}/>All findings</button><div className={s.issueBadge}><TriangleAlert size={14}/>{issue.type}</div><p className={s.issueDetail}>{issue.detail}</p><div className={s.sectionTitle}><h2>Go right to the source</h2></div>{issue.sources.map(id => <button className={s.sourceCard} key={id} onClick={() => openSource(id, true)}><span className={s.sourceIcon}><FileText size={20}/></span><span><strong>{profile.sources[id].name}</strong><small>{profile.sources[id].kind} · original record</small></span><ArrowUpRight size={17}/></button>)}<div className={s.safetyNote}><ShieldCheck size={17}/><p>Both originals are preserved. Confirm clinical decisions with the care team.</p></div><Button disabled={state.reviewed.includes(issue.id)} onClick={() => { setState(current => ({ ...current, reviewed: [...new Set([...current.reviewed, issue.id])] })); addActivity(`Reviewed the ${issue.label.toLowerCase()} finding.`); notify('Your review was saved. Original records are unchanged.'); }}><Check size={16}/>{state.reviewed.includes(issue.id) ? 'Review saved' : issue.action}</Button></Sheet>}
    {sheet === 'source' && <Sheet title={source.name} eyebrow="ORIGINAL SOURCE · SYNTHETIC" onClose={closeSheet}>{sourceBack && <button className={s.backLink} onClick={() => setSheet('issue')}><ArrowLeft size={14}/>Back to finding</button>}<div className={s.sourceMeta}><span><Stethoscope size={15}/>{source.clinician}</span><span><CalendarDays size={15}/>{source.date}</span><span><UsersRound size={15}/>{profile.full} · {profile.dob}</span></div><div className={s.originalPaper}><span className={s.paperLabel}>SOURCE EXCERPT · NOT A MEDICAL DOCUMENT</span>{source.rows.map((row, i) => <div key={i}><small>{row.label}</small><p>{row.value}</p></div>)}</div><p className={s.mutedText}>This synthetic excerpt belongs to {profile.full}. It has not been silently overwritten by reconciliation.</p></Sheet>}
    {sheet === 'appointment' && <Sheet title={appointment.title} eyebrow={`${profile.name.toUpperCase()}’S NEXT VISIT`} onClose={closeSheet}><div className={s.visitHero}><span className={s.dateTile}><small>{appointment.month}</small><strong>{appointment.day}</strong></span><div><h3>{appointment.date}</h3><p>{appointment.time} · Synthetic appointment</p></div></div><div className={s.visitDetail}><Stethoscope size={18}/><div><strong>{appointment.clinician}</strong><p>{appointment.place}</p></div></div><div className={s.quietCard}><ClipboardList size={23}/><div><h3>A little preparation helps.</h3><p>Bring your questions and any care notes you want to discuss.</p></div></div><Button onClick={() => navigate('care')}><Plus size={16}/>Add a note for this visit</Button></Sheet>}
    {sheet === 'consent' && <Sheet title={consentStage === 'revoke' ? 'Pause Grace’s sharing?' : consentStage === 'preview' ? 'Grace has the final say.' : 'Sharing, on your terms.'} eyebrow="ACCESS & CONSENT · GRACE → EMILY" onClose={closeSheet}>
      <div className={s.grantPeople}><div><Avatar person={profiles[1]}/><strong>Grace</strong><small>Patient</small></div><span><ShieldCheck size={20}/><ArrowRight size={20}/></span><div><Avatar person={profiles[0]}/><strong>Emily</strong><small>Caregiver</small></div></div>
      {consentStage === 'edit' && <><div className={s.currentGrant}><ShieldCheck size={17}/><span>{grantCurrent ? `Current: ${state.grant.scope} access · until ${state.grant.expires}` : 'No active grant. Grace’s record stays private.'}</span></div><fieldset className={s.scopeOptions}><legend>Choose a sharing scope</legend><label><input type="radio" name="scope" checked={draftScope === 'full'} onChange={() => setDraftScope('full')}/><span><strong>Full access</strong><small>Clinical records, source-linked chat, care notes, and appointments.</small></span></label><label><input type="radio" name="scope" checked={draftScope === 'limited'} onChange={() => setDraftScope('limited')}/><span><strong>Care coordination only</strong><small>Shared care notes and appointments. No clinical records or AI health chat.</small></span></label></fieldset><label className={s.fieldLabel} htmlFor="grant-expiry">Share until</label><input className={s.dateInput} type="date" id="grant-expiry" min={today} value={draftExpiry} onChange={e => setDraftExpiry(e.target.value)}/><p className={s.mutedText}>Edits do not change access until Grace approves.</p><Button disabled={!draftExpiry || draftExpiry < today} onClick={() => setConsentStage('preview')}>Preview Grace’s approval<ArrowRight size={16}/></Button>{state.grant.active && <button className={s.dangerButton} onClick={() => setConsentStage('revoke')}>Pause sharing</button>}</>}
      {consentStage === 'preview' && <><div className={s.approvalCard}><span className={s.microLabel}>SIMULATED PATIENT VIEW</span><h3>“Emily can help me with {draftScope === 'full' ? 'my health records and care' : 'my care notes and appointments'}.”</h3><p>Until {draftExpiry}. Grace can revoke this at any time.</p></div><Button onClick={() => { setState(current => ({ ...current, grant: { active: true, scope: draftScope, expires: draftExpiry } })); addActivity(`Grace approved ${draftScope} caregiver access until ${draftExpiry} (simulated).`, 'grace'); closeSheet(); notify('Grace’s simulated approval was saved.'); }}><Check size={17}/>Simulate Grace approving</Button><Button secondary onClick={() => setConsentStage('edit')}><ArrowLeft size={15}/>Back to scope</Button></>}
      {consentStage === 'revoke' && <><p className={s.sheetIntro}>Emily will no longer see Grace’s clinical records, chat, care notes, or appointments. The access history remains available. The synthetic originals are not deleted.</p><Button onClick={() => { setState(current => ({ ...current, grant: { ...current.grant, active: false } })); addActivity('Grace paused caregiver sharing with Emily (simulated).', 'grace'); closeSheet(); notify('Grace’s sharing is paused.'); }}>Simulate Grace pausing sharing</Button><Button secondary onClick={() => setConsentStage('edit')}>Keep sharing</Button></>}
      <div className={s.safetyNote}><CircleHelp size={17}/><p>Demo only. No identity checks, real patient consent, messages, or SMS are performed.</p></div><button className={s.textButton} onClick={() => setSheet('activity')}>View access history<ArrowRight size={14}/></button>
    </Sheet>}
    {sheet === 'activity' && <Sheet title="An open history." eyebrow={`${profile.name.toUpperCase()}’S ACCESS HISTORY`} onClose={closeSheet}><p className={s.sheetIntro}>A local demo log of sharing and record activity. Clinical access is not required to see this history.</p><div className={s.timeline}>{state.activity.filter(a => a.member === selected).map((a, i) => <article key={i}><span className={s.timelineDot}/><small>{a.time}</small><p>{a.text}</p></article>)}</div>{!state.activity.some(a => a.member === selected) && <div className={s.quietCard}><History size={23}/><p>No recorded activity for {profile.name} yet.</p></div>}</Sheet>}
    {sheet === 'notifications' && <Sheet title="A little heads-up." eyebrow="YOUR HOUSEHOLD" onClose={closeSheet}><p className={s.sheetIntro}>A few things to keep on your radar.</p><button className={s.notificationRow} onClick={() => { chooseMember('grace'); setTab(grantCurrent && state.grant.scope === 'full' ? 'records' : 'more'); }}><span className={s.warmIcon}><FileHeart size={20}/></span><div><strong>{grantCurrent && state.grant.scope === 'full' ? 'Grace’s connected record is ready' : 'Grace’s sharing preferences'}</strong><p>{grantCurrent && state.grant.scope === 'full' ? 'Originals preserved. Findings ready for review.' : 'View her current caregiver access.'}</p></div><ChevronRight size={16}/></button><button className={s.notificationRow} onClick={() => { chooseMember('leo'); setTab('care'); }}><span className={s.menuIcon}><CalendarDays size={20}/></span><div><strong>Leo’s school certificate is due</strong><p>December 11 · Willow Pediatrics</p></div><ChevronRight size={16}/></button><Button secondary onClick={() => { setNotificationRead(true); closeSheet(); notify('You’re all caught up.'); }}><CheckCheck size={16}/>Mark all as read</Button></Sheet>}
    {sheet === 'share' && <Sheet title="Care is better shared." eyebrow="SHARE THIS DEMO" onClose={closeSheet}><p className={s.sheetIntro}>Open this address on a phone for the full-screen mobile experience. Everything shown is synthetic.</p><label className={s.fieldLabel} htmlFor="mobile-share-url">Mobile demo link</label><input id="mobile-share-url" className={s.shareInput} readOnly value={typeof window === 'undefined' ? '' : location.href} onFocus={e => e.target.select()}/><Button onClick={async () => { try { await navigator.clipboard.writeText(location.href); notify('Mobile demo link copied.'); } catch { notify('Select the link above to copy it.'); } }}><Copy size={16}/>Copy mobile link</Button></Sheet>}
    {sheet === 'settings' && <Sheet title="Make yourself at home." eyebrow="DEMO SETTINGS & HELP" onClose={closeSheet}><div className={s.quietCard}><Sparkles size={24}/><div><h3>A small demo. A bigger idea.</h3><p>Explore records, ask a question, and save a care note. All identities, approvals, facilities, and answers are simulated.</p></div></div><div className={s.helpItem}><LockKeyhole size={18}/><div><h3>Only on this browser</h3><p>Mobile notes, reviews, and sharing settings are stored locally, separately from the web demo. Don’t enter real health information.</p></div></div><div className={s.helpItem}><ShieldCheck size={18}/><div><h3>Not a clinical service</h3><p>No records are requested, no SMS is sent, and no real patient access is granted. This mobile demo is not a native app-store release or an offline app.</p></div></div>{resetConfirm ? <div className={s.resetBox}><h3>Start fresh?</h3><p>This clears only the mobile demo’s notes, chat, reviews, and sharing changes on this device.</p><Button onClick={() => { if (answerTimer.current) clearTimeout(answerTimer.current); setAnswering(null); setState(initialState()); setTab('home'); setQuestion(''); setNote(''); setNotificationRead(false); closeSheet(); notify('A fresh start. Mobile demo reset.'); }}>Reset mobile demo</Button><Button secondary onClick={() => setResetConfirm(false)}>Keep my demo</Button></div> : <Button secondary onClick={() => setResetConfirm(true)}><RefreshCw size={16}/>Reset mobile demo</Button>}<a className={s.helpSession} href="https://app.devin.ai/sessions/ee5ddca76952495d92a23a28d6179bb4">Request a change<ArrowUpRight size={14}/></a></Sheet>}
    {sheet === 'connect' && <Sheet title={['Let’s connect the dots.', 'A quick identity check.', 'Find the missing pieces.', 'Your records. Your choice.', 'Bringing it together.', 'A clearer picture, ready.'][requestStep]} eyebrow={`FIND RECORDS · STEP ${requestStep + 1} OF 6`} onClose={closeSheet}>
      <div className={s.requestProgress} aria-label={`Step ${requestStep + 1} of 6`}>{[0, 1, 2, 3, 4, 5].map(i => <i key={i} className={i <= requestStep ? s.requestProgressActive : ''}/>)}</div>
      {requestStep === 0 && <><p className={s.sheetIntro}>We’ll find and bring together synthetic records for this household member.</p><div className={s.requestPerson}><Avatar person={profile}/><div><h3>{profile.full}</h3><p>{profile.dob} · {profile.role}</p></div><Check size={19}/></div><div className={s.safetyNote}><ShieldCheck size={19}/><p>{selected === 'grace' ? 'Grace’s active full-access demo grant authorizes this simulated flow.' : selected === 'leo' ? 'Emily is Leo’s parent in this synthetic household.' : 'You’re viewing your own synthetic identity.'}</p></div><Button onClick={() => setRequestStep(1)}>Continue<ArrowRight size={16}/></Button></>}
      {requestStep === 1 && <><p className={s.sheetIntro}>Real record requests need identity verification. Here, it’s just a tap—no documents, SSN, or phone number.</p><button className={`${s.verifyCard} ${identityVerified ? s.verifiedCard : ''}`} onClick={() => setIdentityVerified(v => !v)} aria-pressed={identityVerified}><span>{identityVerified ? <CheckCheck size={26}/> : <ShieldCheck size={26}/>}</span><strong>{identityVerified ? 'Demo identity verified' : 'Simulate identity verification'}</strong><small>{identityVerified ? `${profile.full} · synthetic identity` : 'No real identity checks or messages'}</small></button><Button disabled={!identityVerified} onClick={() => setRequestStep(2)}>Continue to discovery<ArrowRight size={16}/></Button></>}
      {requestStep === 2 && <><p className={s.sheetIntro}>A simulated network search finds records from places {profile.name} has received care. No real networks are contacted.</p>{discovered ? <>{profile.sources.map(source => <div className={s.discoveredSource} key={source.name}><span className={s.sourceIcon}><Stethoscope size={20}/></span><div><strong>{source.name}</strong><small>{source.kind}</small></div><Check size={17}/></div>)}<div className={s.discoveredCount}><CheckCheck size={17}/>{profile.sources.length} synthetic matches found</div><Button onClick={() => setRequestStep(3)}>Review permissions<ArrowRight size={16}/></Button></> : <><div className={s.discoveryArt}><span><Link2 size={35}/></span><i/><i/><i/></div><Button onClick={() => setDiscovered(true)}><Sparkles size={16}/>Run simulated discovery</Button></>}</>}
      {requestStep === 3 && <><p className={s.sheetIntro}>Choose which sources may share their synthetic records with Star. Nothing happens until you authorize.</p>{profile.sources.map((source, i) => <label className={s.authorizeRow} key={source.name}><input type="checkbox" checked={authorized.includes(i)} onChange={e => setAuthorized(current => e.target.checked ? [...current, i] : current.filter(id => id !== i))}/><span><strong>{source.name}</strong><small>{source.kind} · {source.count} records</small></span></label>)}<button className={s.textButton} onClick={() => setAuthorized(profile.sources.map((_, i) => i))}><CheckCheck size={15}/>Authorize all demo sources</button><p className={s.mutedText}>For this guided demo, authorize all sources to continue.</p><Button disabled={authorized.length !== profile.sources.length} onClick={() => setRequestStep(4)}>Continue<ArrowRight size={16}/></Button></>}
      {requestStep === 4 && <><p className={s.sheetIntro}>Authorized originals will be kept alongside the unified view. This progress is simulated.</p><div className={s.retrievalHero}><span className={retrieving ? s.retrievalSpin : ''}><RefreshCw size={35}/></span><h3>{retrieving ? 'A little less scattered…' : 'Ready when you are.'}</h3><p>{retrieving ? `${progress}% · Retrieving synthetic records` : `${total} records across ${profile.sources.length} sources`}</p></div>{profile.sources.map((source, i) => <div className={s.retrievalSource} key={source.name}><span>{source.short}</span><strong>{retrieving && progress > (i / profile.sources.length) * 100 ? source.count : '—'} <small>records</small></strong></div>)}<div className={s.retrievalBar}><i style={{ width: `${progress}%` }}/></div><Button disabled={retrieving} onClick={() => { setProgress(0); setRetrieving(true); }}><ArrowDownToLine size={16}/>{retrieving ? 'Retrieving…' : 'Retrieve authorized records'}</Button></>}
      {requestStep === 5 && <><div className={s.requestSuccess}><span><Check size={37}/></span><h3>{total} records.<br/>One connected story.</h3><p>{selected === 'grace' ? 'Eight planted checks surfaced. Both sides of every conflict kept. No clinical decisions made for you.' : `${profile.name}’s synthetic records are connected, with links back to each original.`}</p></div><Button onClick={() => { setOriginals(false); setRecordTab('Overview'); navigate('records'); }}>See the unified record<ArrowRight size={16}/></Button><Button secondary onClick={() => { setOriginals(true); navigate('records'); }}>View the originals</Button></>}
      {requestStep > 0 && requestStep < 5 && !retrieving && <button className={s.backLink} onClick={() => setRequestStep(current => current - 1)}><ArrowLeft size={14}/>Back</button>}
      <div className={s.simulationFootnote}><LockKeyhole size={12}/>Synthetic data · No real records requested</div>
    </Sheet>}
    {toast && <div className={s.toast} role="status"><Check size={17}/>{toast}</div>}
  </div>;
}
