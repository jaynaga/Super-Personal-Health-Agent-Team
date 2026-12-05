'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, CalendarDays, Check, ChevronRight, FileText, Loader2, RefreshCw, RotateCcw, ShieldCheck, Sparkles, SunMedium, TriangleAlert, X } from 'lucide-react';
import { api, ApiError, modelLabel, newId, profilePath, type Coordination, type Health, type Memory, type Message, type Shared, type Source, type Task, type VisitSummary } from './api';
import type { Person } from './data';

type Props = { person: Person; actor: string; health: Health; mark: ReactNode; avatar: ReactNode; notify: (text: string) => void; onChanged?: () => void };
type Review = { task: Task; shared: Shared };

const suggestions = (person: Person, actor: string) => person.id === actor
  ? ['What do you remember about my routine?', 'I prefer morning appointments.']
  : [`Can you help me book ${person.id === 'grace' ? 'her' : `${person.name}’s`} follow-up?`, `${person.id === 'grace' ? 'Grandma' : person.name} prefers morning appointments.`, `What do you know about ${person.name}’s routine?`];

export default function LiveCare({ person, actor, health, mark, avatar, notify, onChanged }: Props) {
  const pid = person.id;
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [memory, setMemory] = useState<Memory[]>([]);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<{ text: string; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<Coordination | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [summary, setSummary] = useState<VisitSummary | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const generation = useRef(0);
  const chatEnd = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const g = generation.current;
    try {
      const [m, t, mem] = await Promise.all([
        api<Message[]>(profilePath(pid, 'messages?limit=100'), actor),
        api<Task[]>(profilePath(pid, 'tasks'), actor),
        api<Memory[]>(profilePath(pid, 'memory'), actor),
      ]);
      if (g !== generation.current) return;
      setMessages(m); setTasks(t); setMemory(mem); setError('');
    } catch (e) {
      if (g !== generation.current) return;
      setError(e instanceof ApiError && [401, 403].includes(e.status) ? `The care agent says ${actor === pid ? 'you' : 'this account'} can’t open ${person.name}’s record.` : 'The care agent is unreachable. Retrying…');
    }
  }, [pid, actor, person.name]);

  useEffect(() => {
    generation.current += 1;
    setMessages(null); setTasks([]); setMemory([]); setOptions(null); setReview(null); setSummary(null); setSource(null); setPending(null); setError('');
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, [refresh]);
  useEffect(() => { const t = chatEnd.current?.parentElement; t?.scrollTo({ top: t.scrollHeight }); }, [messages?.length, busy, options, review]);

  async function run<T>(job: () => Promise<T>, done?: (result: T) => string | void) {
    if (busy) return;
    const g = generation.current;
    setBusy(true);
    try {
      const result = await job();
      if (g !== generation.current) return;
      const text = done?.(result);
      if (text) notify(text);
    } catch (e) {
      if (g !== generation.current) return;
      const status = e instanceof ApiError ? e.status : 0;
      notify(status === 409 ? 'That request changed or the time was taken. Review the latest options.' : status === 503 ? 'The care agent couldn’t finish. Your message was saved; try again.' : e instanceof Error ? e.message : 'Something went wrong.');
      if (status === 409) { setReview(null); setOptions(null); }
    } finally {
      if (g === generation.current) { setBusy(false); await refresh(); onChanged?.(); }
    }
  }

  function send(input: string) {
    const text = input.trim();
    if (!text) return;
    const id = pending?.text === text ? pending.id : newId();
    setPending({ text, id }); setDraft('');
    run(() => api<{ coordination?: Coordination }>(profilePath(pid, 'chat'), actor, { message: text, client_message_id: id }), result => {
      setPending(null);
      if (result.coordination?.options?.length) setOptions(result.coordination);
    });
  }
  const coordinate = (task: Task) => run(() => api<Coordination>(profilePath(pid, `tasks/${task.id}/coordinate`), actor, {}), found => {
    setOptions(found);
    return found.status === 'available' ? undefined : 'No appointment times are available right now.';
  });
  const choose = (taskId: string, slot: string) => run(() => api<Review>(profilePath(pid, `tasks/${taskId}/request`), actor, { slot_id: slot }), setReview);
  const approve = ({ task }: Review) => run(() => api<Task>(profilePath(pid, `tasks/${task.id}/approve`), actor, { client_action_id: `approve-${task.id}-${task.revision.slice(0, 12)}`, expected_revision: task.revision }), () => {
    setReview(null); setOptions(null);
    return 'Request sent to the simulated scheduling desk.';
  });
  const dismiss = (task: Task) => run(() => api<Task>(profilePath(pid, `tasks/${task.id}/dismiss`), actor, { client_action_id: `dismiss-${task.id}` }), () => 'Suggestion dismissed.');
  const confirm = (task: Task) => run(() => api<Task>('/v1/demo/confirm', actor, { profile_id: pid, task_id: task.id, client_action_id: `confirm-${task.id}` }), () => 'Simulated provider confirmation received.');
  const openSummary = (task: Task) => run(() => api<VisitSummary>(profilePath(pid, `tasks/${task.id}/visit-summary`), actor), setSummary);
  const openSource = (id: string) => run(() => api<Source>(profilePath(pid, `sources/${encodeURIComponent(id)}`), actor), setSource);
  const demo = (path: string, body: object, text: (r: never) => string) => run(() => api<never>(path, actor, body), text);

  const taskFor = (m: Message) => tasks.find(t => t.id === (m.result?.coordination?.task_id ?? m.result?.task_id));
  const evidenceChips = (task?: Task) => !!task?.evidence.length && <div className="answer-sources">
   <small>FROM THE ORIGINAL RECORDS · {task.evidence.length} {task.evidence.length === 1 ? 'SOURCE' : 'SOURCES'}</small>
   <span className="source-chips">{task.evidence.map(e => <button key={e.id} onClick={() => openSource(e.id)} aria-label={`Open source: ${e.source_name}`}><span className="tiny-dot sage"/>{e.source_name}<ChevronRight size={12}/></button>)}</span>
  </div>;
  const slotPicker = (found: Coordination) => <div className="live-card">
   <strong>{found.provider.name ? `${found.provider.name} · ${found.provider.practice}` : 'Appointment options'}</strong>
   <small>{found.coverage.plan_name ? `${found.coverage.plan_name} · eligibility ${found.eligibility.status} · ${found.network.status.replaceAll('_', ' ')} · simulated checks` : 'Simulated checks'}</small>
   {found.options.length ? <div className="slot-list">{found.options.map(o => <button key={o.slot_id} className="button secondary" disabled={busy} onClick={() => choose(found.task_id, o.slot_id)}><CalendarDays size={14}/>{o.label}{o.matches_preference && <span className="badge green">Preferred</span>}</button>)}</div> : <p>No times are available. Try again later.</p>}
  </div>;

  function actionsFor(m: Message, task?: Task) {
   if (!task) return null;
   const proposal = task.state === 'PROPOSED' && task.evidence_current;
   if (m.processing_status === 'proactive') return <>{evidenceChips(task)}{proposal && options?.task_id !== task.id && review?.task.id !== task.id && <div className="live-actions"><button className="button" disabled={busy} onClick={() => coordinate(task)}>Help arrange it<ArrowRight size={14}/></button><button className="button secondary" disabled={busy} onClick={() => dismiss(task)}>Not now</button></div>}</>;
   if (m.result?.coordination && proposal && options?.task_id !== task.id && review?.task.id !== task.id) return slotPicker(m.result.coordination);
   if (m.processing_status === 'status' && m.result?.state === 'REQUESTED' && task.state === 'REQUESTED' && health.demo_mode) return <div className="live-actions"><button className="button secondary" disabled={busy} onClick={() => confirm(task)}>Simulate provider confirmation</button></div>;
   if (m.processing_status === 'status' && m.result?.state === 'CONFIRMED') return <div className="live-actions"><button className="button secondary" disabled={busy} onClick={() => openSummary(task)}><FileText size={14}/>Visit summary</button></div>;
   return null;
  }

  return <div className="chat-layout">
   <section className="chat-card">
    <div className="chat-header">
     <span className="sparkle-box"><Sparkles size={19}/></span>
     <span><strong>Health chat</strong><small>Connected to the care agent for {person.name}’s records.</small></span>
     <span className="badge green">{modelLabel(health)}</span>
     <button className="icon-button" aria-label="Refresh conversation" onClick={() => refresh()}><RefreshCw size={15}/></button>
    </div>
    <div className="chat-messages" role="log" aria-label={`${person.name}’s conversation`}>
     {error && <div className="info-box"><TriangleAlert size={15}/>{error}</div>}
     {messages === null ? !error && <div className="thinking" role="status"><Loader2 className="spin" size={16}/><span>Loading {person.name}’s conversation</span></div>
      : !messages.length ? <div className="chat-welcome">
       <span className="chat-orb">{mark}</span><span className="eyebrow">LET’S MAKE SENSE OF IT</span>
       <h2>A little clarity starts<br/>with a question.</h2>
       <p>Ask about {person.name}’s records, routines,<br/>or the next follow-up.</p>
      </div> : messages.map(m => {
       const task = taskFor(m);
       return <div key={m.id} className={`chat-message ${m.role}`}>
        <span className={m.role === 'assistant' ? 'assistant-avatar' : 'user-chat-avatar'}>{m.role === 'assistant' ? <Sparkles size={16}/> : avatar}</span>
        <div>
         {m.role === 'assistant' && <span className="answer-label">STRONG · {m.processing_status === 'proactive' ? 'CARE UPDATE' : m.processing_status === 'status' ? 'REQUEST STATUS' : modelLabel(health).toUpperCase()}</span>}
         <div className="message-content">{m.content.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
         {m.role === 'assistant' && actionsFor(m, task)}
        </div>
       </div>;
      })}
     {options && !review && <div className="chat-message assistant"><span className="assistant-avatar"><CalendarDays size={16}/></span><div>{slotPicker(options)}<button className="text-button" onClick={() => setOptions(null)}>Close options</button></div></div>}
     {review && <div className="chat-message assistant"><span className="assistant-avatar"><ShieldCheck size={16}/></span><div className="live-card review">
      <strong>Review the exact request</strong><small>Nothing is sent until you approve. Scheduling is simulated.</small>
      <dl>{Object.entries(review.shared).map(([k, v]) => <div key={k}><dt>{k.replaceAll('_', ' ')}</dt><dd>{v}</dd></div>)}</dl>
      <div className="live-actions"><button className="button" disabled={busy} onClick={() => approve(review)}><Check size={14}/>Approve and send</button><button className="button secondary" disabled={busy} onClick={() => setReview(null)}>Choose another time</button></div>
     </div></div>}
     {busy && pending && <div className="thinking" role="status"><Sparkles size={16}/><span>Reading the relevant records</span><span className="thinking-dots">•••</span></div>}
     <div ref={chatEnd}/>
    </div>
    {messages !== null && !messages.some(m => m.role === 'user' && m.processing_status !== 'seeded') && <div className="suggestions live-suggestions">{suggestions(person, actor).map(q => <button key={q} disabled={busy} onClick={() => send(q)}>{q}<ArrowRight size={15}/></button>)}</div>}
    <form className="chat-composer" onSubmit={e => { e.preventDefault(); if (!busy) send(draft); }}>
     <input aria-label={`Ask about ${person.name}'s health record`} value={draft} onChange={e => setDraft(e.target.value)} placeholder={`Ask about ${person.name}’s health record…`}/>
     <button type="submit" aria-label="Send message" disabled={!draft.trim() || busy}><ArrowRight size={20}/></button>
    </form>
    <div className="chat-disclaimer"><ShieldCheck size={11}/>Answers come from the care agent using synthetic records. Not clinical advice.</div>
   </section>
   <aside>
    {source && <div className="aside-card"><div className="section-heading"><h3>Original record</h3><button className="icon-button" aria-label="Close original record" onClick={() => setSource(null)}><X size={14}/></button></div><small>{source.source_name} · {new Date(source.occurred_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</small><p>{source.payload.text}</p></div>}
    {summary && <div className="aside-card"><div className="section-heading"><h3>Visit summary</h3><button className="icon-button" aria-label="Close visit summary" onClick={() => setSummary(null)}><X size={14}/></button></div><small>{summary.patient} · {summary.appointment}</small>{summary.items.map((item, i) => <div className="memory-item" key={i}><span className="tiny-dot sage"/><p>{item.text}<small>{item.section}{item.source_name ? ` · ${item.source_name}` : ''}</small></p></div>)}</div>}
    <div className="aside-card memory">
     <div className="section-heading"><span className="round-icon sage"><BookOpen size={19}/></span><span className="badge neutral">{person.name}’s context</span></div>
     <h3>What Star knows</h3><p>Facts the care agent has remembered, each linked to its source. Correct them in the conversation.</p>
     {memory.length ? memory.map(item => <div className="memory-item" key={item.id}><span className="tiny-dot sage"/><p>{item.content}<small>{item.kind} · {item.category.replaceAll('_', ' ')}</small></p><div className="memory-actions"><button type="button" aria-label="Open source record" onClick={() => openSource(item.source_id)}><FileText size={13}/></button></div></div>) : <p>Nothing remembered yet.</p>}
    </div>
    {health.demo_mode && <div className="aside-card">
     <h3>Demo controls</h3><p>Drive the simulated clock and data feed for the care agent.</p>
     <div className="live-controls">
      <button className="button secondary" disabled={busy} onClick={() => demo('/v1/demo/advance', {}, () => 'Demo clock advanced to the next morning.')}><SunMedium size={14}/>Advance to next morning</button>
      <button className="button secondary" disabled={busy} onClick={() => demo('/v1/demo/sync', {}, (r: { created: string[] }) => r.created.length ? 'New records received.' : 'No new records available.')}><RefreshCw size={14}/>Sync new records</button>
      <button className="button secondary" disabled={busy} onClick={() => demo('/v1/demo/reset', { variant: 'main' }, () => 'Care agent data reset.')}><RotateCcw size={14}/>Reset care agent data</button>
     </div>
    </div>}
   </aside>
  </div>;
}
