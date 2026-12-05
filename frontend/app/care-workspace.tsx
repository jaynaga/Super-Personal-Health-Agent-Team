'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Activity, ArrowUpRight, Bell, CalendarDays, ChevronRight, FileHeart, FileText, Heart, House, Star, Loader2, LockKeyhole, MessageCircle, Phone, RefreshCw, Send, ShieldCheck, Sparkles, UsersRound, X } from 'lucide-react';
import { careApiConfigured, careApiUrl, CareApiError, createCareClient, type CareTask, type Coordination, type Health, type Household, type Identity, type Snapshot, type Source, type VisitSummary } from './care-api';
import { canRetrySavedMessage, savedMessageActor } from './care-messages';
import WearableDashboard from './care-wearable-dashboard';
import CareDialogContent, { type CareModal } from './care-dialog-content';
import s from './care-workspace.module.css';

type View = 'home' | 'records' | 'chat' | 'care' | 'access';
type Scoped<T> = { key: string; value: T };
type Modal = CareModal;
const views = [{ id: 'home', label: 'My household', icon: House }, { id: 'records', label: 'Health records', icon: FileHeart }, { id: 'chat', label: 'Health chat', icon: MessageCircle }, { id: 'care', label: 'Care plan', icon: CalendarDays }, { id: 'access', label: 'Access & consent', icon: ShieldCheck }] as const;
const pretty = (value: string) => value.replaceAll('_', ' ').toLowerCase().replace(/^./, c => c.toUpperCase());
const nameFirst = (value: string) => value.split(' ')[0];
const initials = (value: string) => value.split(' ').map(x => x[0]).slice(0, 2).join('');
const stamp = (value?: string) => { if (!value) return 'Not recorded'; const date = new Date(value); return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
const humanState = (value: string) => ({ PROPOSED: 'Needs your review', REQUESTED: 'Request sent', RESOLVED: 'Appointment confirmed', DISMISSED: 'Dismissed' }[value] || pretty(value));
const failure = (error: unknown) => error instanceof Error ? error.message : 'The care service could not complete this request.';

function Empty({ children }: { children: ReactNode }) { return <div className={s.empty}>{children}</div>; }
function Panel({ title, count, children, aside }: { title: string; count?: number; children: ReactNode; aside?: ReactNode }) { return <section className={s.panel}><div className={s.panelHead}><h2>{title}{count !== undefined && <span>{count}</span>}</h2>{aside}</div>{children}</section>; }

export default function CareWorkspace({ mobile = false }: { mobile?: boolean }) {
  if (!careApiConfigured) return <div className={s.setup}><Star size={38}/><h1>Connect Star to your care workspace.</h1><p>The backend connection has not been configured. No patient records or AI replies are being simulated here.</p><p>Use the backend setup in the frontend README, then restart the app.</p><a href={mobile ? '/mockup/mobile' : '/mockup'}>Open the separate UI mockup <ArrowUpRight size={16}/></a></div>;
  return <ConnectedWorkspace mobile={mobile}/>;
}

function ConnectedWorkspace({ mobile }: { mobile: boolean }) {
  const [view, setView] = useState<View>('home');
  const [health, setHealth] = useState<Health | null>(null);
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [actor, setActor] = useState('');
  const [profile, setProfile] = useState('');
  const [householdState, setHousehold] = useState<Scoped<Household> | null>(null);
  const [snapshotState, setSnapshot] = useState<Scoped<Snapshot> | null>(null);
  const [bootError, setBootError] = useState('');
  const [error, setError] = useState<Scoped<string> | null>(null);
  const [notice, setNotice] = useState<Scoped<string> | null>(null);
  const [busy, setBusy] = useState<Scoped<string> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [draft, setDraft] = useState('');
  const [recordFilter, setRecordFilter] = useState('all');
  const [chatContext, setChatContext] = useState<Scoped<Source> | null>(null);
  const [options, setOptions] = useState<Scoped<Record<string, Coordination>> | null>(null);
  const [modalState, setModal] = useState<Scoped<Modal> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const messageList = useRef<HTMLDivElement>(null);
  const sourceSequence = useRef(0);
  const pendingChat = useRef<{ key: string; text: string; id: string } | null>(null);
  const key = `${actor}:${profile}`;
  const scope = useRef(key);
  scope.current = key;
  const household = householdState?.key === actor ? householdState.value : null;
  const selected = household?.profiles.find(p => p.id === profile && p.access === 'allowed');
  const data = snapshotState?.key === key ? snapshotState.value : null;
  const currentError = error?.key === key ? error.value : '';
  const currentNotice = notice?.key === key ? notice.value : '';
  const working = busy?.key === key ? busy.value : '';
  const modal = modalState?.key === key ? modalState.value : null;
  const choices = options?.key === key ? options.value : {};
  const canAct = Boolean(selected?.permissions.includes('act'));
  const ready = Boolean(data && selected && !currentError && !working);
  const api = createCareClient(careApiUrl, actor);
  const names = Object.fromEntries(identities.map(i => [i.id, i.display_name]));

  useEffect(() => {
    const controller = new AbortController();
    setBootError('');
    const client = createCareClient(careApiUrl, '');
    Promise.all([client.health(controller.signal), client.identities(controller.signal)]).then(([system, people]) => {
      if (controller.signal.aborted) return;
      setHealth(system); setIdentities(people);
      setActor(people.some(p => p.id === 'emily') ? 'emily' : people.some(p => p.id === 'maya') ? 'maya' : people[0]?.id || '');
      if (!people.length) setBootError('The service has no synthetic identities configured.');
    }).catch(e => { if (!controller.signal.aborted) setBootError(failure(e)); });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!actor) return;
    const controller = new AbortController();
    createCareClient(careApiUrl, actor).household(controller.signal).then(value => {
      if (controller.signal.aborted) return;
      setHousehold({ key: actor, value });
      setProfile(value.profiles.find(p => ['grace', 'raj'].includes(p.id) && p.access === 'allowed')?.id || value.profiles.find(p => p.id === actor && p.access === 'allowed')?.id || value.profiles.find(p => p.access === 'allowed')?.id || '');
    }).catch(e => { if (!controller.signal.aborted) setBootError(failure(e)); });
    return () => controller.abort();
  }, [actor]);

  useEffect(() => {
    if (!actor || !profile || !health || !selected) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const client = createCareClient(careApiUrl, actor);
    async function load() {
      try {
        const value = await client.snapshot(profile, health!.demo_mode, controller.signal);
        if (!controller.signal.aborted && scope.current === key) { setSnapshot({ key, value }); setError(null); }
      } catch (e) {
        if (!controller.signal.aborted && scope.current === key) {
          setError({ key, value: failure(e) });
          if (e instanceof CareApiError && [401, 403].includes(e.status)) setSnapshot(null);
        }
      } finally { if (!controller.signal.aborted) timer = setTimeout(load, 3000); }
    }
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [actor, profile, health, Boolean(selected), key, refresh]);

  useEffect(() => {
    const element = dialog.current;
    if (modal && element && !element.open) element.showModal();
    if (!modal && element?.open) element.close();
  }, [modal]);

  useEffect(() => {
    if (view === 'chat' && messageList.current) messageList.current.scrollTop = messageList.current.scrollHeight;
  }, [key, view, data?.messages.at(-1)?.id]);

  function clearPatient() {
    sourceSequence.current++; setSnapshot(null); setModal(null); setChatContext(null); setOptions(null); setError(null); setNotice(null); setDraft(''); pendingChat.current = null;
  }
  function switchActor(value: string) { clearPatient(); setHousehold(null); setProfile(''); setActor(value); setBootError(''); setView('home'); }
  function switchProfile(value: string) { clearPatient(); setProfile(value); }

  async function act(label: string, job: () => Promise<string | void>) {
    if (!ready) return false;
    const actionKey = key;
    setBusy({ key: actionKey, value: label }); setNotice(null);
    try {
      const message = await job();
      if (scope.current === actionKey) setNotice({ key: actionKey, value: message || 'Your care workspace is up to date.' });
      return true;
    } catch (e) {
      if (scope.current === actionKey) setNotice({ key: actionKey, value: failure(e) });
      return false;
    } finally {
      if (scope.current === actionKey) { setBusy(null); setRefresh(n => n + 1); }
    }
  }

  async function openSource(id: string) {
    const activeKey = key, sequence = ++sourceSequence.current;
    try {
      const value = await api.source(profile, id);
      if (scope.current === activeKey && sourceSequence.current === sequence) setModal({ key: activeKey, value: { kind: 'source', value } });
    } catch (e) { if (scope.current === activeKey && sourceSequence.current === sequence) setNotice({ key: activeKey, value: failure(e) }); }
  }
  const sourceButton = (id: string, label = 'View source') => <button type="button" className={s.source} onClick={() => void openSource(id)}><FileText size={13}/>{label}<ArrowUpRight size={12}/></button>;

  async function send(text = draft, existingId?: string) {
    text = text.trim();
    if (!text || !ready) return;
    if (existingId && (!data || !canRetrySavedMessage(data.messages.find(message => message.role === 'user' && message.client_id === existingId), actor, profile, data.sources, identities))) return;
    const pending = pendingChat.current;
    const id = existingId || (pending?.key === key && pending.text === text ? pending.id : crypto.randomUUID());
    pendingChat.current = { key, text, id };
    const sent = await act('Sending your message', async () => { await api.chat(profile, text, id); return 'Message saved to this profile.'; });
    if (sent && scope.current === key) { pendingChat.current = null; setDraft(current => current.trim() === text ? '' : current); }
  }

  function taskCard(task: CareTask) {
    const found = choices[task.id];
    const approvalReady = task.evidence_current && (!task.requires_slot || Boolean(task.request_status));
    return <article className={s.item} key={task.id}>
      <div className={s.row}><span className={`${s.tag} ${task.state === 'PROPOSED' ? s.warm : ''}`}>{({ ready_for_approval: 'Ready for your approval', calling: 'Calling the clinic', waiting: 'Waiting for confirmation', confirmed: 'Appointment confirmed', unable_to_confirm: 'Unable to confirm appointment' }[task.stage || '']) || humanState(task.state)}</span><small>Due {task.due_date}</small></div>
      <h3>{task.title}</h3>
      <details open={task.state === 'PROPOSED'}><summary>Review the exact appointment request</summary><p className={s.prewrap}>{task.draft}</p></details>
      {task.voice && <div className={s.voiceStatus}><strong><Phone size={16}/>{task.voice.state === 'pending' ? task.stage === 'calling' ? 'Calling the clinic' : 'Checking the office’s confirmation' : task.voice.state === 'needs_approval' ? 'The office offered a different time' : task.voice.state === 'follow_up' ? 'The call ended without a confirmed appointment' : 'Call result recorded'}</strong>{task.voice.state === 'needs_approval' && <><p>{task.voice.proposed_label}. No appointment is saved until you approve this new time.</p><div className={s.actions}><button className={s.primary} disabled={!ready || !canAct} onClick={() => void act('Approving the new appointment time', async () => { await api.voiceDecision(profile, task, 'approve'); return 'The new appointment time was approved.'; })}>Approve new time</button><button className={s.secondary} disabled={!ready || !canAct} onClick={() => void act('Declining the changed appointment time', async () => { await api.voiceDecision(profile, task, 'decline'); return 'The new time was declined. No appointment was saved.'; })}>Decline new time</button></div></>}{task.voice.state === 'follow_up' && <p>No appointment was saved. Star will not automatically redial.</p>}<button className={s.source} disabled={!ready} onClick={() => void act('Loading call details', async () => { const value = await api.voice(profile, task.id); if (scope.current === key) setModal({ key, value: { kind: 'voice', value } }); })}>Call details & transcript</button></div>}
      {!task.evidence_current && task.state === 'PROPOSED' && <p className={s.caution}>A supporting report changed. Approval is unavailable until the evidence is current.</p>}
      {task.state === 'PROPOSED' && task.requires_slot && <>
        <button className={s.secondary} disabled={!ready} onClick={() => void act('Finding appointment options', async () => { const value = await api.coordinate(profile, task.id); setOptions(prev => ({ key, value: { ...(prev?.key === key ? prev.value : {}), [task.id]: value } })); return value.options.length ? 'Choose an appointment below, then review and approve the prepared request.' : 'No simulated appointment options are available.'; })}>Find appointment options</button>
        {found && <div className={s.options}><p>{found.provider?.name || 'No provider found'}{found.provider?.practice && ` · ${found.provider.practice}`}</p><small>{found.coverage?.plan_name || 'No coverage on file'} · Eligibility: {found.eligibility?.status || 'unknown'} · Network: {pretty(found.network?.status || 'unknown')}</small>{found.status === 'available' && found.constraints && <div className={s.plan}><h3>Let Star arrange it</h3><p>{found.constraints.label}</p>{found.constraints.busy.map((item, index) => <small key={index}>{item.label}<br/></small>)}<button className={s.secondary} disabled={!ready || !canAct} onClick={() => void act('Preparing scheduling limits', async () => { await api.prepare(profile, task.id, null); return 'Scheduling limits prepared. Review them before approving a request or call.'; })}>Arrange within these limits</button></div>}{found.options.map(option => <button key={option.slot_id} className={s.slot} disabled={!ready || !canAct} onClick={() => void act('Preparing your request', async () => { await api.prepare(profile, task.id, option.slot_id); return 'Request prepared. Please review the updated draft before approving.'; })}>{option.matches_preference && <Heart size={14}/>} {option.label}<ChevronRight size={15}/></button>)}{!found.options.length && <p>No times are available. {pretty(found.status)}.</p>}</div>}
      </>}
      <div className={s.actions}>
        {task.state === 'PROPOSED' && <><button className={s.primary} disabled={!ready || !canAct || !approvalReady} onClick={() => setModal({ key, value: { kind: 'approval', value: task } })}>Review & approve request</button><button className={s.secondary} disabled={!ready || !canAct} onClick={() => void act('Dismissing proposal', async () => { await api.transition(profile, task, 'dismiss'); return 'Proposal dismissed.'; })}>Dismiss</button></>}
        {task.state === 'REQUESTED' && health?.demo_mode && (!task.voice || task.voice.state === 'follow_up') && <button className={s.primary} disabled={!ready || !canAct} onClick={() => void act('Confirming with the simulated provider', async () => { await api.confirm(profile, task.id); return 'The simulated provider confirmed the appointment. Attendance is not implied.'; })}>Simulate provider confirmation</button>}
        {task.resolution_event_id && <>{sourceButton(task.resolution_event_id, 'Confirmation record')}<button className={s.secondary} disabled={!ready} onClick={() => void act('Preparing visit summary', async () => { const value = await api.visitSummary(profile, task.id); setModal({ key, value: { kind: 'summary', value } }); })}>Visit summary</button></>}
      </div>
      {!canAct && <p className={s.muted}><LockKeyhole size={13}/> View-only access. Request preparation, approval and confirmation are unavailable.</p>}
      {task.requires_slot && !task.request_status && task.state === 'PROPOSED' && <p className={s.muted}>Choose a time before approving. Finding options never submits a request.</p>}
      {task.actions.length > 0 && <details><summary>Action history</summary>{task.actions.map(action => <p className={s.muted} key={action.id}>{pretty(action.event_type)} · {action.actor} · {stamp(action.occurred_at)}</p>)}</details>}
    </article>;
  }

  const attention = data?.tasks.filter(t => t.state === 'PROPOSED') || [];
  const filteredSources = data?.sources.filter(source => recordFilter === 'all' || source.source_type === recordFilter) || [];
  const missedAppointment = profile === 'grace' ? data?.sources.find(source => source.external_id === 'rec_g_missed') : undefined;
  function openMissedAppointment() {
    if (!missedAppointment) return;
    setChatContext({ key, value: missedAppointment });
    setDraft('Grace missed her appointment. Help me review her care plan and arrange a new time.');
    setView('chat');
  }

  return <div className={`${s.workspace} ${mobile ? s.phone : ''}`}>
    <aside className={s.sidebar}><a href={mobile ? '/mobile' : '/'} className={s.brand}><Star size={29}/>star<span>.</span></a><small className={s.eyebrow}>A LITTLE CLARITY. A LOT OF CARE.</small><nav aria-label="Care navigation">{views.map(item => <button key={item.id} aria-current={view === item.id ? 'page' : undefined} onClick={() => setView(item.id)}><item.icon size={19}/><span>{item.label}</span>{item.id === 'care' && attention.length > 0 && <b>{attention.length}</b>}</button>)}</nav><div className={s.sidebarNote}><ShieldCheck size={23}/><strong>Your people. Their permission.</strong><p>Records and care actions follow the household access granted by your care service.</p></div><div className={s.synthetic}>Synthetic household demo</div></aside>
    <div className={s.main}>
      <header className={s.topbar}><span><Star size={21}/><strong>star.</strong><span>Care, connected.</span></span><span className={s.connection}><i className={currentError || bootError ? s.offline : ''}/>{currentError || bootError ? 'Connection needs attention' : data ? 'Care service connected' : 'Connecting care service'}</span><a href={mobile ? '/' : '/mobile'}>{mobile ? 'Web view' : 'Mobile view'}<ArrowUpRight size={14}/></a></header>
      <main className={s.content}>
        <div className={s.breadcrumb}><House size={14}/><ChevronRight size={12}/>{views.find(item => item.id === view)?.label}<span>{data?.system.clock ? `Demo time · ${stamp(data.system.clock)}` : 'Fictional records only'}</span></div>
        {bootError && <div role="alert" className={s.error}><strong>We couldn’t connect to your care workspace.</strong><p>{bootError}</p><p>No local records or scripted replies have been substituted.</p><button onClick={() => { clearPatient(); setActor(''); setProfile(''); setHousehold(null); setHealth(null); setAttempt(n => n + 1); }}>Try again</button></div>}
        {!bootError && !household && <Empty><Loader2 className={s.spinner} size={22}/> Connecting your household…</Empty>}
        {household && <>
          <div className={s.context}>
            <label><span>Acting as · simulated identity</span><select aria-label="Acting as" value={actor} disabled={Boolean(working)} onChange={event => switchActor(event.target.value)}>{identities.map(identity => <option key={identity.id} value={identity.id}>{identity.display_name}</option>)}</select></label>
            <label><span>Whose care are we looking at?</span><select aria-label="Patient profile" value={profile} disabled={Boolean(working)} onChange={event => switchProfile(event.target.value)}>{household.profiles.filter(member => member.access === 'allowed').map(member => <option key={member.id} value={member.id}>{member.display_name}</option>)}</select></label>
            <span className={s.permission}><ShieldCheck size={17}/>{canAct ? 'View & act' : 'View only'}<small>{pretty(selected?.relationship || 'No access')}</small></span>
          </div>
          {currentError && <div role="alert" className={s.error}>The latest records could not be loaded: {currentError}<p>Any visible records are the last successful snapshot. Care actions are paused.</p><button onClick={() => setRefresh(n => n + 1)}>Reconnect</button></div>}
          {(working || currentNotice) && <div role="status" className={s.notice}>{working ? <><Loader2 size={17} className={s.spinner}/>{working}…</> : currentNotice}</div>}
          {selected && <>
            {view === 'home' && <>
              <section className={s.hero}><div><small className={s.eyebrow}>YOUR HOUSEHOLD, A LITTLE MORE CONNECTED</small><h1>A little clarity.<br/>For the people you love.</h1><p>{nameFirst(household.acting_user.display_name)}, here’s what’s happening with {nameFirst(selected.display_name)}’s care.</p><button className={s.primary} onClick={() => setView('chat')}>Ask a health question<ArrowUpRight size={16}/></button></div><div className={s.heroArt}><Star size={100} strokeWidth={0.7}/><Heart size={38} strokeWidth={1}/><span>Care that stays connected.</span></div></section>
              <div className={s.stats}><div><UsersRound size={23}/><strong>{household.profiles.length}<small>Household members</small></strong></div><div><FileHeart size={23}/><strong>{data?.sources.length ?? '—'}<small>{nameFirst(selected.display_name)}’s source records</small></strong></div><button onClick={() => setView('care')}><Sparkles size={23}/><strong>{data ? attention.length : '—'}<small>Care actions to review</small></strong><ChevronRight size={17}/></button></div>
              {missedAppointment && <button type="button" className={s.appointmentNotice} onClick={openMissedAppointment}><span><Bell size={22}/></span><div><small>SIMULATED NOTIFICATION · {stamp(missedAppointment.occurred_at)}</small><h3>Grace missed an appointment</h3><p>Her fictional follow-up with Dr. Rivera needs a new time. Talk it through with Star.</p><strong>Open Grace’s chat <ArrowUpRight size={14}/></strong></div><ChevronRight size={20}/></button>}
              {data && <WearableDashboard key={key} sources={data.sources} name={nameFirst(selected.display_name)} profile={profile} onSource={id => void openSource(id)} onRecords={() => setView('records')} onChat={() => { setDraft(profile === 'grace' ? 'What does Grace’s care plan say, and what wearable observations are recorded?' : 'What wearable observations and clinical plans are recorded?'); setView('chat'); }}/>}
              <div className={s.sectionTitle}><h2>Your people</h2><span>Access comes from your household permissions</span></div><div className={s.family}>{household.profiles.map(member => <button className={`${s.person} ${member.id === profile ? s.personSelected : ''}`} key={member.id} disabled={member.access !== 'allowed' || Boolean(working)} onClick={() => { if (member.id !== profile) switchProfile(member.id); }}><span className={s.avatar}>{initials(member.display_name)}</span><span className={s.tag}>{pretty(member.role)}</span><h3>{member.display_name}</h3><p>{member.access === 'allowed' ? pretty(member.relationship || 'self') : 'No access granted'}</p><div>{member.access === 'allowed' ? <ShieldCheck size={14}/> : <LockKeyhole size={14}/>} {member.permissions.includes('act') ? 'View & act' : member.access === 'allowed' ? 'View only' : 'Restricted'}{member.id === profile && <span>Selected</span>}</div></button>)}</div>
              <div className={s.columns}><Panel title="A little attention goes a long way" count={attention.length}>{data ? attention.length ? attention.slice(0, 2).map(task => <div key={task.id} className={s.item}><span className={`${s.tag} ${s.warm}`}>Your review matters</span><h3>{task.title}</h3><p>A care action based on {nameFirst(selected.display_name)}’s recorded plan is ready to review.</p><button className={s.link} onClick={() => setView('care')}>Review care plan <ChevronRight size={15}/></button></div>) : <Empty>No care actions need approval right now. New reviews appear here automatically.</Empty> : <Empty>Loading care actions…</Empty>}</Panel><Panel title="What’s new in their care">{data?.timeline.length ? data.timeline.filter(item => item.entry_type !== 'memory').slice(0, 4).map(item => <div className={s.timeline} key={`${item.entry_type}-${item.id}`}><span/><div><small>{stamp(item.at)}</small><h3>{item.source_name || pretty(item.event_type || 'Care update')}</h3><p>{item.payload?.text || item.content || (item.actor ? `Recorded by ${item.actor}` : 'A care event was recorded.')}</p></div></div>) : <Empty>No recent updates to show.</Empty>}</Panel></div>
            </>}
            {view === 'records' && <><div className={s.pageTitle}><div><small className={s.eyebrow}>THEIR HISTORY. ONE CLEARER PICTURE.</small><h1>{nameFirst(selected.display_name)}’s health records</h1><p>Original records, reported observations and wearable readings, with their sources intact.</p></div><button className={s.secondary} disabled={!ready} onClick={() => setRefresh(n => n + 1)}><RefreshCw size={15}/>Refresh</button></div><div className={s.filters} aria-label="Record type">{['all', 'ehr', 'wearable', 'patient', 'environment', 'mock_provider'].map(filter => <button key={filter} aria-pressed={recordFilter === filter} onClick={() => setRecordFilter(filter)}>{({ all: 'All records', ehr: 'Clinical', wearable: 'Wearables', patient: 'Reported', environment: 'Environment', mock_provider: 'Provider updates' }[filter])}</button>)}</div><Panel title="Source records" count={filteredSources.length}>{data ? filteredSources.length ? filteredSources.map(source => <article className={s.item} key={source.id}><div className={s.row}><span className={s.tag}>{pretty(source.source_type)}</span><small>{stamp(source.occurred_at)}</small></div><h3>{source.source_name}</h3><p>{source.payload.text}</p>{source.payload.care_plan_items?.map((plan, index) => <p className={s.plan} key={index}>{plan.instruction} · Due {plan.due_date}</p>)}{sourceButton(source.id, 'Read original record')}</article>) : <Empty>No records of this type are available for this profile.</Empty> : <Empty>Loading source records…</Empty>}</Panel></>}
            {view === 'chat' && <><div className={s.pageTitle}><div><small className={s.eyebrow}>A THOUGHTFUL PLACE TO ASK</small><h1>A little clarity for {nameFirst(selected.display_name)}.</h1><p>Answers use this profile’s records and permissions. Your conversations and memories stay with the care service.</p></div></div>{chatContext?.key === key && <article className={s.appointmentContext}><div><small>FROM GRACE’S SIMULATED NOTIFICATION</small><h3>Let’s find a new time</h3><p>{chatContext.value.payload.text}</p>{sourceButton(chatContext.value.id, 'Open appointment source')}</div><button type="button" aria-label="Dismiss appointment context" className={s.source} onClick={() => setChatContext(null)}><X size={17}/></button></article>}<div className={s.chatLayout}><section className={s.chat}><div className={s.chatHead}><span className={s.chatOrb}><Sparkles size={19}/></span><div><strong>Star care companion</strong><small>Talking about {selected.display_name}</small></div><span className={s.tag}>{(data?.system.llm_mode || health?.llm_mode) === 'mock' ? 'Scripted AI demo' : 'Configured AI service'}</span></div><div ref={messageList} className={s.messages} aria-live="polite">{!data ? <Empty>Loading the saved conversation…</Empty> : !data.messages.length ? <div className={s.chatWelcome}><Sparkles size={35}/><h2>What’s on your mind?</h2><p>Ask about a record, share a routine, or get help with a follow-up.</p><button disabled={!ready} onClick={() => setDraft(profile === 'raj' ? 'Dad prefers morning appointments.' : 'What do you know about this care plan?')}>Try a conversation starter</button></div> : data.messages.map(message => <article key={message.id} className={`${s.message} ${message.role === 'user' ? s.fromUser : ''}`}><small>{message.role === 'user' ? names[savedMessageActor(message, profile, data.sources, identities) || ''] || 'Saved household message' : 'Star care companion'} · {stamp(message.created_at)}{['proactive', 'status'].includes(message.processing_status) && ` · ${pretty(message.processing_status)}`}</small><p>{message.content}</p><div className={s.actions}>{message.result?.evidence_ids?.map(id => <span key={id}>{sourceButton(id)}</span>)}{canRetrySavedMessage(message, actor, profile, data.sources, identities) && <button className={s.source} disabled={!ready} onClick={() => void send(message.content, message.client_id)}>Retry processing saved message</button>}</div></article>)}</div><form className={s.composer} onSubmit={event => { event.preventDefault(); void send(); }}><label className={s.srOnly} htmlFor="care-message">Message the care companion</label><textarea id="care-message" maxLength={4000} value={draft} rows={2} disabled={!data || Boolean(working) || Boolean(currentError)} onChange={event => setDraft(event.target.value)} placeholder={`Ask about ${nameFirst(selected.display_name)}’s care…`}/><button className={s.primary} type="submit" disabled={!ready || !draft.trim()} aria-label="Send message"><Send size={18}/></button></form><small className={s.disclaimer}>A source-backed companion, not a clinician. Fictional data and simulated care actions.</small></section><div className={s.stack}><Panel title="Next steps with Star" count={data?.tasks.length}>{data?.tasks.length ? data.tasks.map(taskCard) : <Empty>Care actions from the care service will appear here after a review.</Empty>}<p className={s.disclaimer}>{health?.voice_enabled ? 'ElevenLabs office calls are enabled. Each call needs your explicit approval.' : 'Voice calls are not configured on this service. Simulated appointment requests remain available.'}</p></Panel><Panel title="What Star remembers" count={data?.memory.length}>{data?.memory.length ? data.memory.map(memory => <article className={s.item} key={memory.id}><span className={s.tag}>{pretty(memory.category)}</span><p>{memory.content}</p><small>{pretty(memory.source_type)} · {stamp(memory.observed_at)}</small><div>{sourceButton(memory.source_id)}</div></article>) : <Empty>Source-linked memories from this profile will appear here.</Empty>}</Panel></div></div></>}
            {view === 'care' && <><div className={s.pageTitle}><div><small className={s.eyebrow}>THOUGHTFUL FOLLOW-THROUGHS</small><h1>The next step, together.</h1><p>Evidence-linked suggestions for {nameFirst(selected.display_name)}. Nothing is submitted without an authorized person’s approval.</p></div><button className={s.secondary} disabled={!ready} onClick={() => void act('Reviewing care records', async () => { const result = await api.review(profile); return `${pretty(result.status)} · ${result.summary}`; })}><RefreshCw size={15}/>Run review</button></div><div className={s.columns}><Panel title="Care actions" count={data?.tasks.length}>{data ? data.tasks.length ? data.tasks.map(taskCard) : <Empty>No actions have been proposed. Share a relevant observation in chat, then let the care service review it.</Empty> : <Empty>Loading care actions…</Empty>}</Panel><div className={s.stack}><Panel title="Why this was suggested" count={data?.insights.length}>{data?.insights.length ? data.insights.map(insight => <article className={s.item} key={insight.id}><span className={s.tag}>{insight.task_state === 'PROPOSED' && insight.evidence_current ? 'Agent inference' : 'Historical review'}</span><h3>{insight.task_state === 'PROPOSED' && insight.evidence_current ? insight.title : humanState(insight.task_state)}</h3><p>{insight.summary}</p><p className={s.muted}>{insight.uncertainty}</p>{insight.evidence.map(evidence => <div key={evidence.id}>{sourceButton(evidence.id, evidence.source_name)}<small> · {pretty(evidence.role)}</small></div>)}</article>) : <Empty>Review evidence appears here when an insight is available.</Empty>}</Panel><Panel title="Review activity">{data?.runs.length ? data.runs.slice(0, 6).map(run => <details className={s.item} key={run.id}><summary>{pretty(run.trigger_type)} · {pretty(run.status)}</summary><p>{run.summary}</p><small>{stamp(run.context_time)} · {run.model_mode}</small></details>) : <Empty>No reviews recorded yet.</Empty>}</Panel></div></div></>}
            {view === 'access' && <><div className={s.pageTitle}><div><small className={s.eyebrow}>CARE WITH CLEAR BOUNDARIES</small><h1>Their health. Their permission.</h1><p>{household.acting_user.role_description}</p></div></div><Panel title="Household access">{household.profiles.map(member => <article className={s.accessRow} key={member.id}><span className={s.avatar}>{initials(member.display_name)}</span><div><h3>{member.display_name}</h3><p>{pretty(member.role)} · {member.relationship ? pretty(member.relationship) : 'No access granted'}</p></div><span className={s.tag}>{member.permissions.includes('act') ? 'View & act' : member.access === 'allowed' ? 'View only' : 'Restricted'}</span></article>)}</Panel><p className={s.disclaimer}>These are synthetic, preconfigured household permissions—not production sign-in or real patient consent. Access cannot be granted by changing this screen.</p></>}
          </>}
          {health?.demo_mode && <details className={s.demoControls}><summary>Presenter controls · synthetic data only</summary><p>These controls update the care service’s persisted demo state.</p><div className={s.actions}><button disabled={!ready} onClick={() => void act('Syncing synthetic upstream records', async () => { await api.sync(); return 'Synthetic upstream sync completed.'; })}>Sync demo records</button><button disabled={!ready} onClick={() => void act('Advancing the demo clock', async () => { await api.advance(); return 'Advanced to the next morning; scheduled reviews completed.'; })}>Advance to next morning</button><button disabled={!ready} onClick={() => { if (window.confirm('Reset all fictional profiles and their saved conversations in the backend demo dataset?')) void act('Resetting all synthetic profiles', async () => { await api.reset(); setOptions(null); return 'All fictional profiles were reset to the main dataset.'; }); }}>Reset all synthetic profiles</button></div></details>}
          <footer className={s.footer}><span><Star size={16}/>star. &nbsp; A little clarity. A lot of care.</span><span>{(data?.system.llm_mode || health?.llm_mode) === 'mock' ? 'Scripted model' : 'Configured model'} · {data?.system.worker_running ?? health?.worker_running ? 'Review worker running' : 'Review worker stopped'} · Fictional data</span></footer>
        </>}
      </main>
    </div>
    <nav className={s.bottomNav} aria-label="Mobile care navigation">{views.map(item => <button key={item.id} aria-current={view === item.id ? 'page' : undefined} onClick={() => setView(item.id)}><item.icon size={20}/><span>{{ home: 'Home', records: 'Records', chat: 'Chat', care: 'Care', access: 'Access' }[item.id]}</span></button>)}</nav>
    <dialog ref={dialog} className={s.dialog} aria-labelledby="care-dialog-title" onClose={() => setModal(null)}>
      <div className={s.dialogHead}><span className={s.eyebrow}>{modal?.kind === 'source' ? 'ORIGINAL SOURCE RECORD' : modal?.kind === 'approval' ? 'YOUR APPROVAL. THIS REQUEST ONLY.' : modal?.kind === 'voice' ? 'CALL DETAILS & TRANSCRIPT' : 'SOURCE-BACKED VISIT SUMMARY'}</span><button autoFocus aria-label="Close dialog" onClick={() => setModal(null)}><X size={21}/></button></div>
      {modal && <CareDialogContent modal={modal} name={selected?.display_name || ''} actor={household?.acting_user.display_name || ''} ready={ready} canAct={canAct} voiceEnabled={Boolean(data?.system.voice_enabled ?? health?.voice_enabled)} onClose={() => setModal(null)} onSource={id => void openSource(id)} onApprove={(task, transport) => { setModal(null); void act(transport === 'voice' ? 'Starting your approved call' : 'Submitting your approved simulated request', async () => { await api.transition(profile, task, 'approve', transport); return transport === 'voice' ? 'Approved call started. Follow its status and transcript in chat or the care plan.' : 'Your approved simulated request was sent.'; }); }}/>}
    </dialog>
  </div>;
}
