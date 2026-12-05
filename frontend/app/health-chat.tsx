import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { ArrowRight, BookOpen, ChevronRight, LockKeyhole, Pencil, Plus, ShieldCheck, Sparkles, Trash2, TriangleAlert, X } from 'lucide-react';
import { answerChat, emergencyAnswer, isEmergency, messageCitations, type ChatMessage, type Citation } from './chat';
import type { Person } from './data';

type Props = {
 person: Person;
 people: Person[];
 messages: ChatMessage[];
 notes: string[];
 drafts: { message?: string; note?: string };
 updateDraft: (key: 'message' | 'note', value: string) => void;
 setMessages: Dispatch<SetStateAction<Record<string, ChatMessage[]>>>;
 setNotes: Dispatch<SetStateAction<Record<string, string[]>>>;
 facilities: { short: string; name: string; color: string }[];
 openCitation: (citation: Citation) => void;
 mark: ReactNode;
 avatar: ReactNode;
};

const suggestions: Record<string, string[]> = {
 grace: ['What happened with Grandma’s fall and what is still outstanding?', 'Why is meclizine flagged?', 'Is Grandma on a blood thinner?'],
 leo: ['Is Leo up to date on his shots?', 'How is Leo growing?'],
 maya: ['Has my sleep or hydration changed since May, and do my headaches track with it?', 'What should I ask at my next visit?'],
};

export default function HealthChat({ person, people, messages, notes, drafts, updateDraft, setMessages, setNotes, facilities, openCitation, mark, avatar }: Props) {
 const id = person.id;
 const [editing, setEditing] = useState<{ profile: string; index: number; text: string } | null>(null);
 const [pendingFor, setPendingFor] = useState<string | null>(null);
 const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
 const chatEnd = useRef<HTMLDivElement>(null);
 const urgentReply = useRef<HTMLDivElement>(null);
 const draft = drafts.message || '';
 const noteDraft = drafts.note || '';
 const thinking = pendingFor === id;
 const emergency = messages.at(-1)?.emergency ? messages.at(-1) : undefined;

 function cancelPending() {
  if (pending.current !== null) clearTimeout(pending.current);
  pending.current = null;
 }

 useLayoutEffect(() => {
  setPendingFor(null);
  setEditing(null);
  return cancelPending;
 }, [id]);
 useEffect(() => {
  if (emergency) {
   urgentReply.current?.scrollIntoView({ behavior: 'instant', block: 'nearest' });
   return;
  }
  const transcript = chatEnd.current?.parentElement;
  transcript?.scrollTo({ top: transcript.scrollHeight });
 }, [messages, thinking, emergency]);

 function append(...entries: ChatMessage[]) {
  setMessages(all => ({ ...all, [id]: [...(all[id] || []), ...entries] }));
 }

 function updateNotes(update: (entries: string[]) => string[]) {
  setNotes(all => ({ ...all, [id]: update(all[id] || []) }));
 }

 function sendChat(input: string) {
  const question = input.trim();
  if (!question) return;
  const urgent = isEmergency(question);
  if (!urgent && pending.current !== null) return;
  updateDraft('message', '');
  const message: ChatMessage = { role: 'user', text: question };
  if (urgent) {
   cancelPending();
   setPendingFor(null);
   append(message, emergencyAnswer);
   return;
  }
  append(message);
  setPendingFor(id);
  const result = answerChat(question, person, people, notes);
  pending.current = setTimeout(() => {
   pending.current = null;
   if (result.note) {
    const note = result.note;
    updateNotes(entries => entries.includes(note) ? entries : [...entries, note]);
   }
   append(result.answer);
   setPendingFor(null);
  }, 950);
 }

 function clearConversation() {
  cancelPending();
  setPendingFor(null);
  setMessages(all => ({ ...all, [id]: [] }));
 }

 return <div className="chat-layout">
  <section className="chat-card">
   <div className="chat-header">
    <span className="sparkle-box"><Sparkles size={19}/></span>
    <span><strong>Health chat</strong><small>Grounded in {person.name}’s records, made for real life.</small></span>
    <span className="badge neutral">AI · simulated</span>
    <button className="icon-button" aria-label="Clear this conversation" onClick={clearConversation}><Trash2 size={15}/></button>
   </div>
   <div className="chat-messages" role="log" aria-label={`${person.name}’s conversation`}>
    {!messages.length ? <div className="chat-welcome">
     <span className="chat-orb">{mark}</span><span className="eyebrow">LET’S MAKE SENSE OF IT</span>
     <h2>A little clarity starts<br/>with a question.</h2>
     <p>Ask about {person.name}’s medications, care history,<br/>or what to bring up at the next appointment.</p>
     <div className="suggestions">{(suggestions[id] || []).map(question => <button key={question} onClick={() => sendChat(question)}>{question}<ArrowRight size={15}/></button>)}</div>
    </div> : messages.map((message, index) => {
     if (message.emergency) return <div key={index} className="chat-message assistant">
      <div className="emergency chat-urgent" role={message === emergency ? 'alert' : undefined} ref={message === emergency ? urgentReply : undefined}>
       <TriangleAlert size={22} aria-hidden="true"/><div><strong>Possible emergency — call 911</strong><p>{message.text}</p></div>
      </div>
     </div>;
     const citations = messageCitations(id, message);
     return <div key={index} className={`chat-message ${message.role}`}>
      <span className={message.role === 'assistant' ? 'assistant-avatar' : 'user-chat-avatar'}>{message.role === 'assistant' ? <Sparkles size={16}/> : avatar}</span>
      <div>
       {message.role === 'assistant' && <span className="answer-label">STAR · SIMULATED AI</span>}
       <div className="message-content">{message.text.split('\n\n').map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div>
       {!!citations.length && <div className="answer-sources">
        <small>FROM THE ORIGINAL RECORDS · {citations.length} {citations.length === 1 ? 'SOURCE' : 'SOURCES'}</small>
        <span className="source-chips">{citations.map(citation => {
         const facility = facilities[citation.source];
         return facility && <button key={citation.source} aria-label={`Open citation: ${facility.name}`} onClick={() => openCitation(citation)}>
          <span className={`tiny-dot ${facility.color}`}/>{facility.short}<ChevronRight size={12}/>
         </button>;
        })}</span>
        <p>Educational information, not a diagnosis or a treatment recommendation.</p>
       </div>}
      </div>
     </div>;
    })}
    {thinking && <div className="thinking" role="status"><Sparkles size={16}/><span>Reading the relevant records</span><span className="thinking-dots">•••</span></div>}
    <div ref={chatEnd}/>
   </div>
   <form className="chat-composer" onSubmit={event => { event.preventDefault(); sendChat(draft); }}>
    <input aria-label={`Ask about ${person.name}'s health record`} value={draft} onChange={event => updateDraft('message', event.target.value)} placeholder={`Ask about ${person.name}’s health record…`}/>
    <button type="submit" aria-label="Send message" disabled={!draft.trim() || (thinking && !isEmergency(draft))}><ArrowRight size={20}/></button>
   </form>
   <div className="chat-disclaimer"><LockKeyhole size={11}/>Private to {person.name}’s profile. Demo answers are prewritten, not clinical advice.</div>
  </section>
  <aside>
   <div className="aside-card memory">
    <div className="section-heading"><span className="round-icon sage"><BookOpen size={19}/></span><span className="badge neutral">{person.name}’s context</span></div>
    <h3>What Star knows</h3><p>The little details make care personal. These notes are kept only for {person.name}.</p>
    {notes.map((note, index) => {
     if (editing?.profile === id && editing.index === index) return <form key={index} className="memory-edit" onSubmit={event => {
      event.preventDefault();
      const text = editing.text.trim();
      if (!text) return;
      updateNotes(entries => entries.map((entry, i) => i === index ? text : entry));
      setEditing(null);
     }}>
      <label htmlFor="edit-care-note">Edit care note</label>
      <textarea id="edit-care-note" value={editing.text} onChange={event => setEditing({ ...editing, text: event.target.value })} required autoFocus/>
      <div className="memory-actions"><button type="submit" className="button secondary" disabled={!editing.text.trim()}>Save changes</button><button type="button" className="button secondary" onClick={() => setEditing(null)}>Cancel</button></div>
     </form>;
     return <div className="memory-item" key={index}>
      <span className="tiny-dot sage"/><p>{note}<small>Caregiver-reported · not a clinical record</small></p>
      <div className="memory-actions">
       <button type="button" aria-label={`Edit note ${index + 1}`} onClick={() => setEditing({ profile: id, index, text: note })}><Pencil size={13}/></button>
       <button type="button" aria-label={`Delete note ${index + 1}`} onClick={() => { setEditing(null); updateNotes(entries => entries.filter((_, i) => i !== index)); }}><X size={14}/></button>
      </div>
     </div>;
    })}
    <form onSubmit={event => {
     event.preventDefault();
     const note = noteDraft.trim();
     if (!note) return;
     updateNotes(entries => [...entries, note]);
     updateDraft('note', '');
    }}>
     <label htmlFor="care-note">Add a care note</label>
     <textarea id="care-note" name="note" placeholder="Something helpful to remember…" value={noteDraft} onChange={event => updateDraft('note', event.target.value)} required/>
     <button className="button secondary" type="submit" disabled={!noteDraft.trim()}><Plus size={13}/>Save note</button>
    </form>
   </div>
   <div className="care-note"><ShieldCheck size={17}/><p>Your records aren’t used to train AI models. You can edit or remove a note at any time. This mockup stores demo changes in this browser only.</p></div>
  </aside>
 </div>;
}
