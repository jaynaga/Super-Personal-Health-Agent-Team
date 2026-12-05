import type { Person } from './data';

export type Citation = { source: number; rows: number[] };
export type ChatMessage = {
 role: 'user' | 'assistant';
 text: string;
 sources?: number[];
 citations?: Citation[];
 emergency?: boolean;
};

export const emergencyAnswer: ChatMessage = {
 role: 'assistant',
 text: 'Call 911 now if you or someone else may be having a medical emergency. Do not wait for a chat response. This demo cannot assess an emergency.',
 emergency: true,
};

const normalize = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');

function mentionsAcuteStroke(text: string) {
 return text.split(/[.!?;]+|\b(?:and|but|however|yet)\b/).some(clause =>
  /\bstrokes?\b/.test(clause) &&
  (/(?:\b(?:is|are|am|might be|may be|could be)|'s) (?:having|experiencing) (?:(?:a|another|new) )?strokes?\b|\bjust had (?:(?:a|another) )?strokes?\b|\bcould (?:this|it|that) be (?:(?:a|another) )?strokes?\b/.test(clause) ||
  !/\b(?:prevent(?:s|ed|ing|ion|ive|ative)?|history of|risk (?:of|for) (?:having )?(?:(?:a|another) )?strokes?|strokes? risk|(?:past|prior|previous|remote) strokes?|last (?:year|month|week)(?:'s)?|(?:\d+|one|two|several|many) (?:days?|weeks?|months?|years?) ago|in (?:19|20)\d{2})\b/.test(clause))
 );
}

function mentionsOverdose(text: string) {
 // A risk question is no longer hypothetical after an intake reported anywhere in the message.
 const reportedIntake = [...text.matchAll(/\b(?:took|taken|swallowed|ingested)\b/g)].some(mention => {
  const before = text.slice(0, mention.index);
  const after = text.slice(mention.index + mention[0].length);
  const denial = before.match(/\b(?:(?:has|have|had|was|were|is|are|did)(?:n'?t| not)|not|never)(?: (?:yet|ever|actually|already|even|been))* $/)?.[0];
  // A period followed by a digit belongs to a decimal, including leading decimals like ".5".
  const remainder = after.split(/\.(?!\d)|[!?;]+|\b(?:and|but|however)\b/)[0];
  const previousAmount = /\bbefore\b|\buntil (?:just )?(?:now|today|yesterday|this (?:morning|afternoon|evening))\b/.test(remainder);
  // A trailing "yet" denies exposure; contrastive "yet he feels fine" does not.
  const notTakenYet = /\byet\s*$/.test(remainder);
  const comparesPastAmount = /^ (?:this|that|so|as) (?:much|many)\b/.test(after) &&
   (/\bnever\b/.test(denial || '') || previousAmount) && !notTakenYet;
  return !denial || comparesPastAmount;
 });
 return text.split(/[.!?;]+|\b(?:and|but|however|yet)\b/).some(clause => {
  if (!/\boverdos(?:e[ds]?|ing)\b/.test(clause)) return false;
  if (reportedIntake || /\boverdos(?:ed|ing)\b/.test(clause)) return true;
  return !/\b(?:could|can|would|might|may)\b.{0,100}\b(?:cause|lead to|result in)\b.{0,20}\boverdose\b/.test(clause);
 });
}

export function isEmergency(text: string) {
 const q = normalize(text).trim();
 const cannotWake = /\b(?:(?:won'?t|will not|wouldn'?t|would not|can'?t|cannot|can not|couldn'?t|could not|didn'?t|did not|doesn'?t|does not) wake|(?:isn'?t|aren'?t|wasn'?t|weren'?t|not) waking)\b(?! (?:up )?(?:until\b|before\b|early\b|late\b|on time\b|at (?:his|her|their|my|the) (?:usual|normal|regular) time\b))/.test(q);
 const activeStroke = mentionsAcuteStroke(q);
 return cannotWake || activeStroke || mentionsOverdose(q) || /\b(?:chest (?:pains?|pressure|tightness)|(?:can'?t|cannot|couldn'?t) (?:breathe|breath)|not breathing|stop(?:s|ped|ping)? breathing|(?:trouble|difficult(?:y|ies)) breathing|shortness of breath|struggl(?:e[ds]?|ing) to breathe|gasp(?:s|ed|ing)? for air|chok(?:e[ds]?|ing)|unresponsive|unconscious|fac(?:e|ial)(?: (?:is|was))? droop(?:s|ed|ing)?|slurred speech|(?:sudden |one-sided )(?:weakness|numbness)|(?:severe|heavy|uncontrolled) bleeding|bleed(?:s|ing)? (?:heavily|(?:that )?won'?t stop)|seizures?)\b/.test(q);
}

const questionStart = /^(?:please[ ,]+)?(?:what|when|where|which|why|how|who|whether|if|can|could|should|would|will|do|does|did|is|are|was|were|has|have|may|am|tell me|let me know|explain|describe|show me|summarize|clarify|confirm|check|find out)\b/i;
const noteCommand = /^(?:please[ ,]+)?(?:remember(?: that)?|note(?: that)?)\b[: ,]*/i;

export function extractCareNote(text: string) {
 const statement = text.trim();
 const note = statement.replace(noteCommand, '').trim();
 if (!note || /[?？]/.test(statement) || questionStart.test(normalize(note))) return;
 if (note !== statement || /\b(?:goal(?: is\b| to\b|:)|prefer(?:s|red)?\b|stopped\b|started\b|quit\b|no longer\b)|\b(?:has|have|had|reports?|experiences?|developed|felt|feels?|noticed)\b.{0,40}\b(?:symptoms?|pain|aches?|dizz\w*|rashes?|rash|cough\w*|fever|nause\w*|headaches?|fatigue|swell\w*|tired)\b|\b(?:clinician|doctor|cardiologist|pharmacist) (?:said|advised|recommended)\b/i.test(note)) return note;
}

const cite = (source: number, ...rows: number[]): Citation => ({ source, rows });

export function messageCitations(profile: string, message: ChatMessage): Citation[] {
 if (message.emergency) return [];
 if (message.citations) return message.citations;
 if (!message.sources?.length) return [];
 if (profile === 'raj' && message.text.includes('may increase bleeding risk')) return [cite(1, 0), cite(0, 2)];
 if (profile === 'raj' && message.text.includes('records disagree on metformin')) return [cite(0, 0), cite(2, 0)];
 if (profile === 'raj' && message.text.includes('conflicting penicillin allergy')) return [cite(0, 0, 4), cite(2, 0, 3)];
 if (profile === 'leo') return [cite(0, 0, 1)];
 if (profile === 'maya') return [cite(0, 0, 1)];
 return [];
}

type Topic = { match: RegExp; text: string; citations: Citation[] };
const recordTopics: Record<string, Topic[]> = {
 raj: [
  {
   match: /\b(?:interact\w*|blood thinner|apixaban|ibuprofen|nsaids?|anticoagulant)\b/,
   text: 'There is a combination worth checking with Dad’s care team. His cardiology record lists apixaban (a blood thinner), while Oakwood’s medication list includes ibuprofen (an NSAID). Taking an NSAID with apixaban may increase bleeding risk.\n\nAsk his doctor or pharmacist to review these together before he takes ibuprofen. Do not stop or change prescribed medicines based on this chat.',
   citations: [cite(1, 0), cite(0, 2)],
  },
  {
   match: /\b(?:metformin|dos(?:e|es|age)|conflicts?|summary|summarize|overview)\b/,
   text: 'Oakwood lists metformin 500 mg twice daily, while Riverside’s discharge lists 1,000 mg twice daily. Star keeps both values rather than selecting a dose. Please confirm the intended dose with his clinician.',
   citations: [cite(0, 0), cite(2, 0)],
  },
  {
   match: /\b(?:penicillin|allerg\w+|conflicts?|summary|summarize|overview)\b/,
   text: 'Oakwood reports a penicillin rash, while Riverside lists no known allergies. Please confirm the allergy information with his care team.',
   citations: [cite(0, 4), cite(2, 3)],
  },
 ],
 leo: [
  { match: /\b(?:vaccin\w*|immuniz\w*|flu|influenza|summary|summarize|overview)\b/, text: 'Leo’s synthetic pediatric record shows an influenza vaccine is due. Confirm the vaccine schedule with his pediatrician.', citations: [cite(0, 0)] },
  { match: /\b(?:visit|appointment|pediatrician|summary|summarize|overview)\b/, text: 'Leo’s next well-child visit is December 12. Confirm appointment details with his pediatrician.', citations: [cite(0, 1)] },
 ],
 maya: [
  { match: /\b(?:wellness|visit|appointment|summary|summarize|overview)\b/, text: 'Your synthetic primary care record includes an annual wellness visit. You can bring questions about follow-up care to your clinician.', citations: [cite(0, 1)] },
  { match: /\b(?:supplements?|vitamin d|medications?|summary|summarize|overview)\b/, text: 'Your synthetic record lists vitamin D as a supplement. Check with your clinician before making changes.', citations: [cite(0, 0)] },
 ],
};

const noteTopics = [
 /\b(?:appointment\w*|visits?|mornings?|afternoons?|schedul\w*|prefer\w*)\b/,
 /\b(?:symptoms?|pain|aches?|dizz\w*|rash\w*|cough\w*|fevers?|nause\w*|headaches?|fatigue|swell\w*|tired)\b/,
 /\b(?:goals?|exercise|walks?|walking)\b/,
 /\b(?:medications?|meds|taking|stopped|started)\b/,
];
const commonWords = new Set('about after before could dad does from have leo maya raj rajesh said should taking that their them there these they this what when which while will with would your'.split(' '));
const keywords = (text: string) => normalize(text).match(/\b[a-z]{4,}\b/g)?.filter(word => !commonWords.has(word)) || [];

function findNotes(question: string, notes: string[]) {
 const q = normalize(question);
 if (/\b(?:care notes|saved notes|what do you remember|what do you know)\b/.test(q)) return notes;
 const terms = keywords(question);
 return notes.filter(note => {
  const text = normalize(note);
  return noteTopics.some(topic => topic.test(q) && topic.test(text)) || keywords(note).some(word => terms.includes(word));
 });
}

const relationshipNames: Record<string, string[]> = {
 father: ['father', 'dad', 'daddy', 'papa', 'parent'],
 mother: ['mother', 'mom', 'mum', 'mama', 'parent'],
 parent: ['parent'],
 son: ['son', 'child', 'kid'],
 daughter: ['daughter', 'child', 'kid'],
 child: ['child', 'kid'],
 partner: ['partner', 'spouse'],
};

function profileMention(text: string, member: Person) {
 const positions = [
  member.name, member.full, member.full.split(' ')[0], ...(relationshipNames[normalize(member.role)] || []),
 ].map(alias => {
  const escaped = normalize(alias).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.search(new RegExp(`\\b${escaped}\\b`));
 }).filter(index => index >= 0);
 return positions.length ? Math.min(...positions) : -1;
}

export function answerChat(question: string, person: Person, people: Person[], notes: string[]): { answer: ChatMessage; note?: string } {
 if (isEmergency(question)) return { answer: emergencyAnswer };
 const q = normalize(question);
 const current = profileMention(q, person);
 const other = people.find(member => {
  if (member.id === person.id) return false;
  const mention = profileMention(q, member);
  if (mention < 0) return false;
  if (current < 0) return true;
  if (current < mention) return false;
  return !/\b(?:helps?|supports?|coordinat\w*|assists?|cares? for|caregiver for)\b/.test(q.slice(mention, current));
 });
 if (other) return { answer: { role: 'assistant', text: `This chat only uses ${person.name}’s profile. Switch to ${other.name} to ask about that person’s records or save a note for them.` } };

 const note = extractCareNote(question);
 if (note) return { note, answer: { role: 'assistant', text: `I’ve saved this to ${person.name}’s “What Star knows” panel as a caregiver-reported note, not a verified clinical record. You can edit or delete it there.` } };

 const topics = (recordTopics[person.id] || []).filter(topic => topic.match.test(q));
 const relevant = findNotes(question, notes);
 const citations = new Map<number, number[]>();
 for (const topic of topics) for (const { source, rows } of topic.citations) {
  citations.set(source, [...new Set([...(citations.get(source) || []), ...rows])]);
 }
 const parts = topics.map(topic => topic.text);
 if (relevant.length) parts.push(`From “What Star knows” (caregiver-reported, not a clinical record): ${relevant.map(text => `“${text}”`).join(' · ')}`);
 if (!parts.length) parts.push(`I couldn’t find an answer in ${person.name}’s demo records or care notes. Ask a more specific question or check with the care team.`);
 return { answer: { role: 'assistant', text: parts.join('\n\n'), ...(citations.size ? { citations: [...citations].map(([source, rows]) => ({ source, rows })) } : {}) } };
}
