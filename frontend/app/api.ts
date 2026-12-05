// Client for the FastAPI care agent in the repository root, reached through the /api rewrite in next.config.mjs.
export type Health = { status: string; llm_mode: string; configured: boolean; worker_running: boolean; demo_mode: boolean };
export type Evidence = { id: string; excerpt: string; source_name: string; occurred_at: string; role: string };
export type SlotOption = { slot_id: string; starts_at: string; label: string; matches_preference: boolean };
export type Coordination = {
  status: 'available' | 'none_available' | 'provider_unavailable' | 'no_provider';
  task_id: string;
  provider: { status: string; name?: string; practice?: string };
  coverage: { status: string; plan_name?: string; member_ref_masked?: string };
  eligibility: { status: string };
  network: { status: string };
  options: SlotOption[];
};
export type Message = {
  id: string; role: 'user' | 'assistant'; content: string; created_at: string; client_id: string; processing_status: string;
  result?: { kind?: string; task_id?: string; insight_id?: string; state?: string; evidence_ids?: string[]; coordination?: Coordination } | null;
};
export type Task = {
  id: string; title: string; state: 'PROPOSED' | 'REQUESTED' | 'CONFIRMED' | 'RESOLVED' | 'DISMISSED'; due_date: string;
  draft: string; revision: string; evidence: Evidence[]; evidence_current: boolean; updated_at: string; requires_slot: boolean;
};
export type Memory = { id: string; kind: string; category: string; content: string; source_id: string; source_type: string };
export type Source = { id: string; source_name: string; source_type: string; occurred_at: string; payload: { text: string } };
export type Shared = { patient: string; provider: string; appointment: string; reason: string; insurance: string; requested_by: string };
export type VisitSummary = { patient: string; appointment: string; items: { section: string; text: string; source_name?: string }[] };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function api<T>(path: string, actor: string | null, body?: unknown): Promise<T> {
  const headers: Record<string, string> = actor ? { 'X-Acting-User': actor } : {};
  const res = await fetch(`/api${path}`, body === undefined ? { cache: 'no-store', headers } : {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = typeof data.detail === 'string' ? data.detail : data.detail?.summary;
    throw new ApiError(detail || `Request failed (${res.status})`, res.status);
  }
  return res.json();
}

export const profilePath = (pid: string, path: string) => `/v1/profiles/${encodeURIComponent(pid)}/${path}`;
export const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

export async function backendHealth(): Promise<Health | null> {
  try {
    const health = await api<Health>('/health', null);
    return health.status === 'ok' ? health : null;
  } catch {
    return null;
  }
}

export const modelLabel = (health: Health) => health.llm_mode === 'mock' ? 'Scripted AI' : health.llm_mode === 'chatgpt' ? 'ChatGPT plan' : 'Live AI';
