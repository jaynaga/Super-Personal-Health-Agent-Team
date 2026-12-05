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
  !/\b(?:prevent(?:s|ed|ing|ion|ive|ative)?|history of|risk (?:of|for) (?:having )?(?:(?:a|another) )?strokes?|strokes? risk|(?:past|prior|previous|remote) strokes?|last (?:year|month|week)(?:'s)?|(?:\d+|one|two|several|many) (?:days?|weeks?|months?|years?) ago|in (?:19|20)\d{2})\b/.test(clause)
 );
}

export function isEmergency(text: string) {
 const q = normalize(text).trim();
 const cannotWake = /\b(?:(?:won'?t|will not|wouldn'?t|would not|can'?t|cannot|can not|couldn'?t|could not|didn'?t|did not|doesn'?t|does not) wake|(?:isn'?t|aren'?t|wasn'?t|weren'?t|not) waking)\b(?! (?:up )?(?:until\b|before\b|early\b|late\b|on time\b|at (?:his|her|their|my|the) (?:usual|normal|regular) time\b))/.test(q);
 const activeStroke = mentionsAcuteStroke(q);
 return cannotWake || activeStroke || /\b(?:chest (?:pains?|pressure|tightness)|(?:can'?t|cannot|couldn'?t) (?:breathe|breath)|not breathing|stop(?:s|ped|ping)? breathing|(?:trouble|difficult(?:y|ies)) breathing|shortness of breath|struggl(?:e[ds]?|ing) to breathe|gasp(?:s|ed|ing)? for air|chok(?:e[ds]?|ing)|unresponsive|unconscious|fac(?:e|ial)(?: (?:is|was))? droop(?:s|ed|ing)?|slurred speech|(?:sudden |one-sided )(?:weakness|numbness)|(?:severe|heavy|uncontrolled) bleeding|bleed(?:s|ing)? (?:heavily|(?:that )?won'?t stop)|seizures?|overdos(?:e[ds]?|ing))\b/.test(q);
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
 if (profile === 'grace' && message.text.includes('fell on October 14')) return [cite(2, 4, 5, 6), cite(0, 5), cite(3, 2, 3, 4, 5), cite(1, 2)];
 if (profile === 'grace' && message.text.includes('carried over from Massac')) return [cite(0, 4), cite(2, 6), cite(3, 3)];
 if (profile === 'grace' && message.text.includes('takes apixaban 5 mg twice daily')) return [cite(0, 1), cite(1, 1, 2), cite(2, 1)];
 if (profile === 'leo') return [cite(0, 0, 1)];
 if (profile === 'maya') return [cite(0, 0, 1)];
 return [];
}

type Topic = { match: RegExp; text: string; citations: Citation[] };
const recordTopics: Record<string, Topic[]> = {
 grace: [
  {
   match: /\b(?:falls?|fell|fallen|hip|discharge\w*|hospital|emergency|outstanding|happened|summary|summarize|overview)\b/,
   text: 'Grandma fell on October 14 and was seen in Riverside’s emergency department with a left hip contusion. She stayed overnight for observation and returned to Salterra at Dunedin on October 16. Salterra did a safety review on October 20, Oakwood saw her on October 22, and Heart & Vascular reviewed her anticoagulation on November 4.\n\nStill outstanding: the meclizine discrepancy awaits prescriber review, and the physical therapy fall prevention evaluation hasn’t been arranged.',
   citations: [cite(2, 4, 5, 6), cite(0, 5), cite(3, 2, 3, 4, 5), cite(1, 2)],
  },
  {
   match: /\b(?:meclizine|discrepanc\w*|reconcil\w*|flagged|conflicts?|summary|summarize|overview)\b/,
   text: 'Salterra’s medication list includes meclizine 12.5 mg as needed for dizziness, carried over from Massac Nursing Home. Riverside’s October 16 discharge list does not include it. Star flagged the difference and changed nothing; prescriber review at Oakwood is still in progress.\n\nDo not stop or change medicines based on this chat.',
   citations: [cite(0, 4), cite(2, 6), cite(3, 3)],
  },
  {
   match: /\b(?:apixaban|blood thinner|anticoagula\w*|interact\w*|bleed\w*)\b/,
   text: 'Grandma takes apixaban 5 mg twice daily, a blood thinner listed by Salterra, Heart & Vascular and Riverside. After her fall, Heart & Vascular reviewed her anticoagulation on November 4.\n\nAsk her cardiology team or pharmacist about bleeding risk. Do not stop or change prescribed medicines based on this chat.',
   citations: [cite(0, 1), cite(1, 1, 2), cite(2, 1)],
  },
 ],
 leo: [
  { match: /\b(?:vaccin\w*|immuniz\w*|shots?|flu|influenza|up to date|summary|summarize|overview)\b/, text: 'Leo’s record shows a flu vaccine each fall through November 18, 2025, but no 2026–27 seasonal flu vaccine is documented. Ask Willow Pediatrics whether it is due. A school immunization certificate was requested on November 25.', citations: [cite(0, 0, 3, 4)] },
  { match: /\b(?:grow\w*|height|weight|bmi|wellness|well.child|visit|summary|summarize|overview)\b/, text: 'At his November 17, 2026 well-child visit at Willow Pediatrics, Leo measured 51.5 in and 59.5 lb (BMI 15.8). Growth percentiles aren’t calculated in this demo.', citations: [cite(0, 1, 2)] },
  { match: /\b(?:wrist|sprain\w*|injur\w*|urgent care|ibuprofen)\b/, text: 'Leo was seen at Riverside urgent care for a wrist sprain on March 21, 2026, took ibuprofen as needed for a week, and had a recheck at Willow Pediatrics on April 2.', citations: [cite(1, 0, 1, 2)] },
 ],
 maya: [
  { match: /\b(?:sleep\w*|hydrat\w*|water|headaches?|migraines?|trends?|summary|summarize|overview)\b/, text: 'Since your May 12 migraine follow-up, your monthly averages moved from 6.5 hours of sleep, 1,658 mL of water and 6 headache days in January to 7.1 hours, 2,271 mL and 3 headache days in November. Headache days were more likely after short-sleep and low-water days. This is a pattern in your own data, not a diagnosis.', citations: [cite(1, 0, 1, 2), cite(0, 2)] },
  { match: /\b(?:medications?|meds|sumatriptan|summary|summarize|overview)\b/, text: 'Oakwood lists sumatriptan 50 mg as needed for migraine. Check with your clinician before making changes.', citations: [cite(0, 0, 1)] },
  { match: /\b(?:visit|appointment|annual|physical|ask)\b/, text: 'Your 2027 annual preventive visit at Oakwood isn’t scheduled yet (due by February 15, 2027). Questions you could bring:\n• Is the sleep and hydration plan from May 12 still the right plan, given 3 headache days in November versus 6 in January?\n• How often should you use sumatriptan, and when should you call?\n• Should Oakwood keep receiving your wearable, nutrition and headache trend summary?\n\nThese are questions to discuss, not medical advice.', citations: [cite(0, 5, 2, 0), cite(1, 0, 1, 2)] },
 ],
};

const noteTopics = [
 /\b(?:appointment\w*|visits?|mornings?|afternoons?|schedul\w*|prefer\w*)\b/,
 /\b(?:symptoms?|pain|aches?|dizz\w*|rash\w*|cough\w*|fevers?|nause\w*|headaches?|fatigue|swell\w*|tired)\b/,
 /\b(?:goals?|exercise|walks?|walking)\b/,
 /\b(?:medications?|meds|taking|stopped|started)\b/,
];
const commonWords = new Set('about after before could does from grace grandma have leo maya said should taking that their them there these they this what when which while will with would your'.split(' '));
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
 grandmother: ['grandmother', 'grandma', 'granny', 'nana'],
 mother: ['mother', 'mom', 'mum', 'mama', 'parent'],
 father: ['father', 'dad', 'papa', 'parent'],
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
