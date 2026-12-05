import type { Identity, Message, Source } from './care-api';

// Failed/pending messages have no result. Recover their sender from stored provenance,
// never from whichever caregiver happens to be viewing the patient's conversation.
export function savedMessageActor(message: Message, profile: string, sources: Source[], identities: Identity[]) {
  if (message.result?.acting_user) return message.result.acting_user;
  const source = sources.find(source => source.id === message.source_id);
  if (source?.source_name === 'Patient conversation') return profile;
  // Renaming the caregiver must not orphan failed turns saved under her old label.
  // Bind only the known legacy name to its stable ID, never to the current viewer.
  return identities.find(identity => source?.source_name === `Caregiver conversation (${identity.display_name})`
    || (identity.id === 'emily' && source?.source_name === 'Caregiver conversation (Emily Sebasten)'))?.id;
}

export function canRetrySavedMessage(message: Message | undefined, actor: string, profile: string, sources: Source[], identities: Identity[]) {
  return Boolean(message && message.role === 'user' && ['failed', 'pending'].includes(message.processing_status)
    && savedMessageActor(message, profile, sources, identities) === actor);
}
