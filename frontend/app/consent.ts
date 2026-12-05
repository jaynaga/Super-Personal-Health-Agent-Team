export type Scope = 'Full access' | 'Limited access';
export type Proof = 'Patient delegation' | 'Parent attestation' | 'Teen proxy' | 'Document review';
export type Grant = { scope: Scope; expiry: string; proof: Proof; status: 'active' | 'pending' | 'revoked' };
export type Audit = { text: string; time: string; person: string; actor?: string };

export const seedGrants: Record<string, Grant> = {
  raj: { scope: 'Full access', expiry: '2027-12-05', proof: 'Patient delegation', status: 'active' },
  leo: { scope: 'Full access', expiry: '2027-12-05', proof: 'Parent attestation', status: 'active' },
};

export const partnerGrants: Record<string, Record<string, Grant>> = {
  desmond: {
    raj: { scope: 'Limited access', expiry: '2027-12-05', proof: 'Patient delegation', status: 'active' },
    leo: { scope: 'Limited access', expiry: '2027-12-05', proof: 'Parent attestation', status: 'active' },
  },
};

export const teenRecords = [
  { category: 'general', title: 'Annual wellness visit' },
  { category: 'reproductive', title: 'Reproductive health consultation' },
  { category: 'mental', title: 'Mental health follow-up' },
  { category: 'substance', title: 'Substance use screening' },
];

export function visibleTeenRecords(access: ReturnType<typeof permission>) {
  return access === 'self' ? teenRecords : access === 'limited' ? teenRecords.filter(row => row.category === 'general') : [];
}

export function calendarDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function permission(actor: string, member: { id: string; age: number }, grant?: Grant, today = calendarDate()) {
  if (actor === member.id) return 'self';
  if (actor !== 'maya') grant = partnerGrants[actor]?.[member.id];
  if (!grant) return 'none';
  if (grant.status !== 'active') return grant.status;
  if (grant.expiry < today) return 'expired';
  return grant.scope === 'Limited access' || (member.age >= 13 && member.age < 18) ? 'limited' : 'full';
}
