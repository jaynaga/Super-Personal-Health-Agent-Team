# Star demo

## Scope

This is a UI mockup, not the full implementation in the supplied product specification. All records and responses are synthetic fixtures; no live SMART/OAuth, TEFCA, identity proofing, proxy document review, drug lookup, or AI APIs are connected. DEMO_MODE is effectively always on. State is kept in localStorage on this browser, not a clinical backend. The PDF is a real downloadable demo letter; it is not sent. FHIR export currently contains a synthetic Patient resource only, not the full clinical record. The hosted app requires network access; no offline service worker is registered.

## Exact 2–3 minute click path

1. Star opens as Maya on **My household**, without signing in. Click **Connect health records** to request her own EHR records. **Add a photo ID** → **Take a quick selfie** → **Continue** → **Search the network**. Show **Riverside General Hospital**, continue, and **Link multiple organizations at once**. Continue → **Retrieve records** and show the completed pull. Identity checks, provider authorization, and retrieval are all simulated. Click **Continue** through to the completion screen, then **Continue to Grace’s access**.
2. Introduce Maya’s grandmother Grace (80, born in St. Thomas, U.S. Virgin Islands, living at Salterra at Dunedin after four years at Massac Nursing Home) and Leo (8), for whom Maya is the verified guardian. In Grace’s **Access & consent**, click **Manage authorization**. Grace signs her own scoped delegation (Jan 20, 2026 to Jan 20, 2027); no power of attorney or guardianship is on file, and her consent explicitly denies sharing with Leo. Click **Simulate invitation to Grace’s phone** → **Verify my identity** → **I’m Grace — approve access** → **Done**. Explain the second-device identity check is simulated.
3. Click **Health records** → **Find my records**. In Verify, click **Add a photo ID** and **Take a quick selfie**. Continue.
4. Click **Search the network**; four seeded matches appear. Continue. Authorize each facility, or **Link multiple organizations at once**. Continue.
5. Click **Retrieve records**, watch the progress, then Continue. Download the prefilled PDF for Massac if desired; it contains Grace’s synthetic verified demographics and the 30-day deadline. Continue → **See original records**.
6. Show four original panels (Salterra, Heart & Vascular, Riverside, Oakwood). Click **Build unified record**. Show the medication source chips and click one to inspect the original source. Open **Review** to see all eight findings: the meclizine discrepancy (on Salterra’s list, not Riverside’s discharge list), the unarranged PT evaluation, apixaban listed by three sources, meclizine carried over from Massac, the Oct 14 fall documented twice, mild cognitive disorder as context (not an incapacity determination), the four-facility demographic match, and apixaban after a fall. No conflict is silently selected or removed.
7. Click **Health chat**, then the suggested question **What happened with Grandma’s fall and what is still outstanding?** The prewritten answer cites Riverside’s discharge records, Salterra’s safety review, Oakwood’s follow-up and the cardiology review, then lists the open meclizine review and PT evaluation. Add a caregiver note in the right panel; it persists locally and can be deleted. Type “Remember Grandma prefers afternoon visits” to demonstrate a remembered note. The chat is deterministic, not a live AI assistant.
8. Return to **My household** for upcoming appointments, Leo’s undocumented 2026–27 flu vaccine and school certificate, Grace’s December 15 care conference, and her open care gaps. **Connected sources** includes a revocation control, demo request tracker, and profile-specific audit history.

## Optional interactions

- **Access & consent → Simulate Grace revoking access** locks Grace’s record and chat. Reauthorize to continue.
- **Connected sources → Activity & audit log** shows browser-local access events.
- **Export demo FHIR** downloads a minimal synthetic Patient Bundle.
- **Settings & preferences → Reset demo** restores the original fixture state.
- Search, add family member, reminders, notifications, and the care calendar are clickable.

## Pitch slide content

### One family. One connected picture.
Star brings scattered health records into a single, source-linked view that families can understand and coordinate around.

### Path to production (proposed, not implemented)
1. Start with hospital patient-access APIs and SMART on FHIR OAuth.
2. Pursue TEFCA Individual Access Services participation through a QHIN, with a real IAL2 identity provider and legal review of the applicable IAS rules.
3. Evaluate the CMS Medicare App Library and applicable aligned-network participation requirements.

### Why it matters
Caregiving is shared. Health records rarely are. Patient-controlled scope, expiration, revocation, teen privacy, and an audit trail should be first-class features, not afterthoughts. Verify current regulatory requirements before presenting dates or eligibility as fact.
