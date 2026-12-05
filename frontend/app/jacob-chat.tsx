'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CareTask, Identity, Snapshot } from './care-api';
import { canRetrySavedMessage, savedMessageActor } from './care-messages';
import { careStamp } from './care-dates';
import s from './jacob-chat.module.css';

type Props = {
  actor: string; profile: string; name: string; identities: Identity[];
  data: Snapshot | null; draft: string; ready: boolean; disabled: boolean;
  onDraft: (value: string) => void;
  onSend: (text?: string, id?: string) => void;
  sourceButton: (id: string, label?: string) => ReactNode;
  taskCard: (task: CareTask) => ReactNode;
};
const day = (value: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' }).format(new Date(value));

// Native React rendering of Jacob's conversation layout. Star supplies the one
// navigation/profile shell; messages and all actions still use his existing API.
export default function JacobChat({ actor, profile, name, identities, data, draft, ready, disabled, onDraft, onSend, sourceButton, taskCard }: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const memory = useRef<HTMLDialogElement>(null);
  const stick = useRef(true);
  const [showMemory, setShowMemory] = useState(false);
  useEffect(() => {
    if (stick.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [data?.messages.at(-1)?.id, data?.tasks.map(task => `${task.id}:${task.revision}:${task.state}`).join('|')]);
  useEffect(() => {
    if (input.current) { input.current.style.height = 'auto'; input.current.style.height = Math.min(input.current.scrollHeight, 110) + 'px'; }
  }, [draft]);
  useEffect(() => {
    if (showMemory && !memory.current?.open) memory.current?.showModal();
    if (!showMemory && memory.current?.open) memory.current.close();
  }, [showMemory]);
  const names = Object.fromEntries(identities.map(person => [person.id, person.display_name]));
  const entries = [
    ...(data?.messages || []).map(message => ({
      id: message.id, at: message.created_at,
      node: <article className={`${s.turn} ${message.role === 'user' ? s.user : s.assistant}`}>
        <div className={s.byline}>{message.role === 'user' ? names[savedMessageActor(message, profile, data?.sources || [], identities) || ''] || 'Saved household message' : 'STAR'}</div>
        <p>{message.content}</p>
        <div className={s.actions}>
          {message.result?.evidence_ids?.map((id, index) => <span key={id}>{sourceButton(id, `Read source ${index + 1}`)}</span>)}
          {canRetrySavedMessage(message, actor, profile, data?.sources || [], identities) && <button type="button" disabled={!ready} onClick={() => onSend(message.content, message.client_id)}>Retry reply</button>}
        </div>
      </article>,
    })),
    ...(data?.tasks || []).map(task => ({
      id: `task:${task.id}`, at: task.updated_at,
      node: <div className={s.update}><div className={s.byline}>STAR · Care update</div>{taskCard(task)}</div>,
    })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  let previousDay = '';
  return <section className={s.chat} aria-label={`Chat about ${name}`}>
    <div className={s.scroll} ref={scroll} onScroll={() => { if (scroll.current) stick.current = scroll.current.scrollHeight - scroll.current.scrollTop - scroll.current.clientHeight < 75; }}>
      <div className={s.page}>
        <header className={s.heading}><div><small>{data?.system.llm_mode === 'mock' ? 'Scripted replies · Fictional data' : 'Fictional household data'}</small><h1>{actor === profile ? 'Your conversation' : `About ${name}`}</h1></div><button type="button" onClick={() => setShowMemory(true)}>What STAR remembers</button></header>
        <div role="log" aria-live="polite" aria-label="Conversation">
          {!data ? <p>Loading the saved conversation…</p> : !entries.length ? <p>{actor === profile ? 'What would you like to talk about?' : `Ask STAR about ${name.split(' ')[0]}’s records.`}</p> : entries.map(entry => {
            const currentDay = day(entry.at), showDate = currentDay !== previousDay;
            previousDay = currentDay;
            return <div key={entry.id}>{showDate && <div className={s.date}>{currentDay}</div>}{entry.node}</div>;
          })}
        </div>
      </div>
    </div>
    <div className={s.dock}>
      <form className={s.composer} onSubmit={event => { event.preventDefault(); stick.current = true; onSend(); }}>
        <label className={s.srOnly} htmlFor="star-chat-message">Message STAR about {name}</label>
        <textarea ref={input} id="star-chat-message" rows={1} maxLength={4000} value={draft} disabled={disabled} placeholder={actor === profile ? 'Tell STAR what’s on your mind…' : `Message STAR about ${name.split(' ')[0]}…`} onChange={event => onDraft(event.target.value)} onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !matchMedia('(pointer: coarse)').matches) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); }
        }}/>
        <button type="submit" className={s.send} disabled={!ready || !draft.trim()} aria-label="Send message">↑</button>
      </form>
      <small className={s.disclaimer}>A source-backed companion, not a clinician. Fictional data and simulated care actions.</small>
    </div>
    <dialog ref={memory} className={s.memory} aria-labelledby="chat-memory-title" onCancel={() => setShowMemory(false)} onClose={() => setShowMemory(false)}>
      <header><div><small>{name}</small><h2 id="chat-memory-title">What STAR remembers</h2></div><button type="button" aria-label="Close memories" onClick={() => setShowMemory(false)}>×</button></header>
      {data?.memory.length ? data.memory.map(item => <article key={item.id}><small>{item.category.replaceAll('_', ' ')} · {careStamp(item.observed_at)}</small><p>{item.content}</p>{sourceButton(item.source_id, 'Read source')}</article>) : <p>No saved memories for this profile yet.</p>}
    </dialog>
  </section>;
}
