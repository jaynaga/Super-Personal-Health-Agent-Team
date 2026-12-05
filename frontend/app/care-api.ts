// Typed boundary for Jacob's existing synthetic-care service. No local clinical fallback.
export const careApiUrl = (process.env.NEXT_PUBLIC_CARE_API_URL || '').trim().replace(/\/+$/, '');
export const careApiConfigured = Boolean((process.env.NEXT_PUBLIC_CARE_API_URL || '').trim());

export type Identity = { id: string; display_name: string };
export type Member = Identity & { role: string; relationship: string | null; access: 'allowed' | 'restricted'; permissions: string[] };
export type Household = { acting_user: Member & { role_description: string }; profiles: Member[]; roles: Record<string, string> };
export type Health = { status: string; llm_mode: string; configured: boolean; worker_running: boolean; worker_error: string | null; demo_mode: boolean; voice_enabled?: boolean };
export type SystemState = Partial<Health> & { clock?: string; variant?: string };
export type Source = { id: string; source_type: string; source_name: string; occurred_at: string; ingested_at: string; event_type: string; external_id: string; payload: { text: string; care_plan_items?: { instruction: string; due_date: string }[]; device_id?: string | null; observation_type?: string | null; value?: number | null; unit?: string | null } };
export type Memory = { id: string; content: string; source_id: string; source_type: string; kind: string; category: string; observed_at: string };
export type Message = { id: string; role: string; content: string; created_at: string; client_id: string; source_id?: string | null; processing_status: string; result?: { evidence_ids?: string[]; acting_user?: string } | null };
export type Evidence = { id: string; source_name: string; role: string };
export type Insight = { id: string; title: string; summary: string; uncertainty: string; proposed_action: string; task_state: string; evidence_current: boolean; evidence: Evidence[]; created_at: string };
export type CareTask = { id: string; created_at: string; updated_at: string; title: string; state: string; due_date: string; draft: string; revision: string; evidence_current: boolean; requires_slot: boolean; request_status: string | null; resolution_event_id: string | null; evidence: Evidence[]; actions: { id: string; event_type: string; actor: string; occurred_at: string }[]; stage?: string | null; authorized?: { patient: string; provider: string; appointment: string; reason: string; preferences: string[]; insurance: string; requested_by: string; constraints?: Constraints } | null; voice?: { state: string; phase: string | null; conversation_id: string | null; proposed_at: string | null; proposed_label: string | null; reasons: string[] } | null };
export type Constraints = { label: string; earliest_date: string; latest_date: string; busy: { label: string }[] };
export type VoiceCall = { state: string; phase: string | null; conversation_id: string | null; call_sid: string | null; approved_at: string; proposed_at: string | null; reasons: string[]; timings: { call_duration_secs?: number | null; post_call_processing_secs?: number | null; total_secs?: number | null }; request: unknown; outcome: { status?: string; evidence_excerpt?: string; transcript?: { role: string; message: string }[] } | null };
export type TimelineItem = { id: string; entry_type: string; at: string; source_name?: string; event_type?: string; content?: string; payload?: { text?: string }; actor?: string };
export type Run = { id: string; status: string; summary: string; trigger_type: string; context_time: string; model_mode: string; retrieved_source_ids: string[] };
export type Coordination = { status: string; provider?: { status: string; name?: string; practice?: string }; coverage?: { status: string; plan_name?: string; member_ref_masked?: string }; eligibility?: { status: string }; network?: { status: string }; constraints?: Constraints; options: { slot_id: string; label: string; matches_preference: boolean }[] };
export type VisitSummary = { patient: string; appointment: string | null; disclaimer: string; items: { section: string; text: string; source_id: string; source_name?: string }[] };
export type Snapshot = { sources: Source[]; messages: Message[]; memory: Memory[]; insights: Insight[]; tasks: CareTask[]; timeline: TimelineItem[]; runs: Run[]; system: SystemState };

export class CareApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.name = 'CareApiError'; this.status = status; }
}

export function createCareClient(baseUrl: string, actor: string, transport: typeof fetch = fetch) {
  const base = baseUrl.trim().replace(/\/+$/, '');
  async function request<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    const headers: Record<string, string> = {};
    if (actor) headers['X-Acting-User'] = actor;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await transport(base + path, { method: body === undefined ? 'GET' : 'POST', headers, cache: 'no-store', signal, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = data?.detail;
      throw new CareApiError(typeof detail === 'string' ? detail : detail?.summary || `Care service request failed (${response.status}).`, response.status);
    }
    if (data === null) throw new CareApiError('The care service returned an unreadable response.', response.status);
    return data as T;
  }
  function profilePath(profile: string, suffix: string) { return `/v1/profiles/${encodeURIComponent(profile)}/${suffix}`; }
  async function snapshot(profile: string, demo: boolean, signal?: AbortSignal): Promise<Snapshot> {
    const [recent, wearable, clinical, messages, memory, insights, tasks, timeline, runs, system] = await Promise.all([
      request<Source[]>(profilePath(profile, 'sources?limit=100'), undefined, signal),
      request<Source[]>(profilePath(profile, 'sources?source_type=wearable&limit=100'), undefined, signal),
      request<Source[]>(profilePath(profile, 'sources?source_type=ehr&limit=100'), undefined, signal),
      request<Message[]>(profilePath(profile, 'messages?limit=100'), undefined, signal),
      request<Memory[]>(profilePath(profile, 'memory?limit=100'), undefined, signal),
      request<Insight[]>(profilePath(profile, 'insights'), undefined, signal),
      request<CareTask[]>(profilePath(profile, 'tasks'), undefined, signal),
      request<TimelineItem[]>(profilePath(profile, 'timeline'), undefined, signal),
      request<Run[]>(profilePath(profile, 'agent/runs'), undefined, signal),
      request<SystemState>(demo ? '/v1/demo/state' : '/health', undefined, signal),
    ]);
    // Keep clinical context when frequent device observations dominate the recent-source page.
    const sources = [...new Map([...recent, ...wearable, ...clinical].map(source => [source.id, source])).values()]
      .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at));
    return { sources, messages, memory, insights, tasks, timeline, runs, system };
  }
  return {
    request, snapshot,
    health: (signal?: AbortSignal) => request<Health>('/health', undefined, signal),
    identities: (signal?: AbortSignal) => request<Identity[]>('/v1/identities', undefined, signal),
    household: (signal?: AbortSignal) => request<Household>('/v1/household', undefined, signal),
    source: (profile: string, id: string, signal?: AbortSignal) => request<Source>(profilePath(profile, `sources/${encodeURIComponent(id)}`), undefined, signal),
    chat: (profile: string, message: string, id: string) => request(profilePath(profile, 'chat'), { message, client_message_id: id }),
    review: (profile: string) => request<{ status: string; summary: string }>(profilePath(profile, 'agent/review'), { reason: 'Star care workspace' }),
    coordinate: (profile: string, task: string) => request<Coordination>(profilePath(profile, `tasks/${encodeURIComponent(task)}/coordinate`), {}),
    prepare: (profile: string, task: string, slot: string | null) => request(profilePath(profile, `tasks/${encodeURIComponent(task)}/request`), slot ? { slot_id: slot } : { mode: 'constraints' }),
    transition: (profile: string, task: CareTask, action: 'approve' | 'dismiss', transport: 'simulated' | 'voice' = 'simulated') => request(profilePath(profile, `tasks/${encodeURIComponent(task.id)}/${action}`), { client_action_id: `${action}-${task.id}-${task.revision}`.slice(0, 120), ...(action === 'approve' ? { expected_revision: task.revision, transport } : {}) }),
    voice: (profile: string, task: string) => request<VoiceCall>(profilePath(profile, `tasks/${encodeURIComponent(task)}/voice`)),
    voiceDecision: (profile: string, task: CareTask, action: 'approve' | 'decline') => request(profilePath(profile, `tasks/${encodeURIComponent(task.id)}/voice/${action}`), { client_action_id: `voice-${action}-${task.id}-${task.voice?.proposed_at || ''}`.slice(0, 120), ...(action === 'approve' ? { proposed_at: task.voice?.proposed_at } : {}) }),
    confirm: (profile: string, task: string) => request('/v1/demo/confirm', { profile_id: profile, task_id: task, client_action_id: `confirm-${task}` }),
    visitSummary: (profile: string, task: string) => request<VisitSummary>(profilePath(profile, `tasks/${encodeURIComponent(task)}/visit-summary`)),
    advance: () => request('/v1/demo/advance', {}),
    sync: () => request('/v1/demo/sync', {}),
    reset: () => request('/v1/demo/reset', { variant: 'main' }),
  };
}
