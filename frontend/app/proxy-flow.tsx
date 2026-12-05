'use client';

import { useState } from 'react';
import { ArrowRight, Check, ShieldCheck, Smartphone, Upload } from 'lucide-react';
import type { Person } from './data';
import { calendarDate, type Grant, type Scope } from './consent';

export default function ProxyFlow({ member, grant, save, close }: {
  member: Person; grant?: Grant; save: (grant: Grant) => void; close: () => void;
}) {
  const child = member.age < 13;
  const teen = member.age >= 13 && member.age < 18;
  const [scope, setScope] = useState<Scope>(teen ? 'Limited access' : grant?.scope ?? 'Full access');
  const [expiry, setExpiry] = useState(() => {
    const next = new Date();
    next.setFullYear(next.getFullYear() + 1);
    return grant && grant.expiry > calendarDate() ? grant.expiry : calendarDate(next);
  });
  const [stage, setStage] = useState(grant?.status === 'pending' ? 'pending' : 'setup');
  const [verified, setVerified] = useState(false);
  const [document, setDocument] = useState(false);
  const [attested, setAttested] = useState(false);
  const validDate = expiry > calendarDate();
  const submit = (proof: Grant['proof'], status: Grant['status'] = 'active') => {
    if (!validDate) return;
    save({ scope, expiry, proof, status });
    setStage(status === 'pending' ? 'pending' : 'done');
  };

  return <>
    <div className="modal-eyebrow"><ShieldCheck size={17}/>CAREGIVER AUTHORIZATION</div>
    <h2>Access to {member.name}’s record</h2>
    <p>Simulated only. Use synthetic information and sample documents.</p>
    {stage === 'setup' && <>
      <p>{child ? 'Confirm your relationship and provide a birth certificate or guardianship document.'
        : teen ? 'Teen proxy access is limited. Reproductive health, mental health and substance use records stay private. Rules vary by state.'
        : `${member.name} can verify their identity and delegate access from their own phone. You can also submit a healthcare power of attorney or guardianship document for review.`}</p>
      <div className="field-row">
        <label>Access scope<select value={scope} disabled={teen} onChange={e => setScope(e.target.value as Scope)}><option>Full access</option><option>Limited access</option></select></label>
        <label>Expiration date<input type="date" value={expiry} min={calendarDate()} onChange={e => setExpiry(e.target.value)}/></label>
      </div>
      {!validDate && <p>Select an expiration date after today.</p>}
      {child ? <form className="member-form" onSubmit={e => { e.preventDefault(); if (attested && document) submit('Guardian verification'); }}>
        <label><span><input type="checkbox" required checked={attested} onChange={e => setAttested(e.target.checked)}/> I am {member.name}’s parent or legal guardian.</span></label>
        <label>Birth certificate or guardianship document<input type="file" required onChange={e => setDocument(Boolean(e.target.files?.length))}/></label>
        <button className="button" type="submit" disabled={!validDate || !attested || !document}>Simulate document check <Check size={15}/></button>
      </form> : teen ? <button className="button" disabled={!validDate} onClick={() => submit('Teen proxy')}>Enable limited teen access <Check size={15}/></button> : <>
        <button className="button" disabled={!validDate} onClick={() => setStage('phone')}><Smartphone size={15}/> Simulate invitation to {member.name}’s phone <ArrowRight size={15}/></button>
        <button className="alternative-proxy" disabled={!validDate} onClick={() => setStage('document')}>Use a power of attorney or guardianship document <ArrowRight size={13}/></button>
      </>}
    </>}
    {stage === 'phone' && <div className="phone-stage">
      <div className="phone-frame"><span className="phone-notch"/><span className="phone-time">9:41</span><h3>Hi, {member.name}.</h3>
        <p>Maya Sebastien would like to help manage your care.</p><div><strong>{scope}</strong><small>Until {expiry}</small><small>For {member.full}</small></div>
        {verified ? <><span className="phone-verified"><ShieldCheck size={14}/> Identity verified · simulated</span>
          <button className="button" onClick={() => submit('Patient delegation')}>I’m {member.name} — approve access <Check size={14}/></button></>
          : <button className="button" onClick={() => setVerified(true)}>Verify my identity</button>}
      </div><p>Simulated second device. No SMS was sent.</p>
    </div>}
    {stage === 'document' && <form className="member-form" onSubmit={e => { e.preventDefault(); if (document) submit('Document review', 'pending'); }}>
      <label>Healthcare power of attorney or guardianship document<input type="file" required onChange={e => setDocument(Boolean(e.target.files?.length))}/></label>
      <button className="button" type="submit" disabled={!document || !validDate}><Upload size={15}/> Submit for simulated review</button>
    </form>}
    {stage === 'pending' && <><div className="info-box"><Upload size={16}/> Pending review. This submission does not grant access.</div>
      <button className="button" disabled={!validDate || expiry !== (grant?.expiry ?? expiry)} onClick={() => submit('Document review')}>Simulate document approval <Check size={15}/></button>
      <button className="alternative-proxy" onClick={() => { setStage('setup'); setDocument(false); }}>Start a new authorization</button>
    </>}
    {stage === 'done' && <><div className="success-box"><ShieldCheck size={17}/> {scope} is active until {expiry} and can be revoked by the patient.</div>
      <button className="button" onClick={close}>Done <Check size={15}/></button>
    </>}
  </>;
}
