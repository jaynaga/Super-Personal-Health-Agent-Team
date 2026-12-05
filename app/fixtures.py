from datetime import UTC, datetime, timedelta

from .access import MEMBERS
from .coordination import seed_directory
from .domain import Event
from .store import MORNING, START, add_memory, encode, insert_event, one, utc

PROFILE_DATA = [(pid, member["display_name"], member["household_id"]) for pid, member in MEMBERS.items()]


def fixture(pid, sid, source, name, kind, when, text, **payload):
    return Event(schema_version=1, profile_id=pid, source_type=source, source_name=name,
                 external_id=sid, event_type=kind, occurred_at=when, payload={"text": text, **payload})


def pollen(pid, when):
    return fixture(pid, f"pollen-{when[:16]}", "environment", "Simulated regional feed", "environment_observation",
                   when, "High tree pollen reported for the synthetic New York region.")


def morning_environment(db, when):
    injected = []
    for pid, sid in [("sarah", "env_a_pollen"), ("daniel", "env_b_pollen")]:
        source, created = insert_event(db, pollen(pid, when), sid)
        if created:
            injected.append(source["id"])
    return injected


def seed(db, variant="main", demo=True, only=None):
    """Reset the whole owned store, or with `only`, add just those missing members and their fixtures."""
    # Called only for an owned store. Foreign keys keep the reset ordered and transactional.
    if only is None:
        for table in ("requests", "tool_calls", "slots", "providers", "actions", "tasks", "insights", "runs", "messages", "memory", "plans", "sources", "profiles", "settings"):
            db.execute(f"DELETE FROM {table}")
        db.execute("INSERT INTO settings VALUES (1,?,?,?)", (START, variant, "demo" if demo else "wall"))
        seed_directory(db)
    members = set(only or (pid for pid, _, _ in PROFILE_DATA))
    for pid, name, home in PROFILE_DATA:
        if pid not in members:
            continue
        next_review = MORNING if demo else (datetime.now(UTC) + timedelta(minutes=1)).isoformat()
        db.execute("INSERT INTO profiles VALUES (?,?,?,?,?,?,0)", (pid, home, name, "America/New_York",
                   "New York", next_review))
    events = [
        fixture("sarah", "rec_a_allergy", "ehr", "Hospital A / Allergy", "clinical_fact",
                "2026-03-12T10:00:00-04:00", "Allergy testing documented tree pollen sensitivity."),
        fixture("sarah", "rec_a_pcp", "ehr", "Primary care clinic", "clinical_encounter",
                "2026-04-10T11:00:00-04:00", "Routine primary care visit. No follow-up confirmation in this snapshot."),
        fixture("daniel", "rec_b_wellness", "ehr", "Family medicine clinic", "clinical_encounter",
                "2026-04-09T10:00:00-04:00", "Annual wellness visit. Discussed regular physical activity."),
        fixture("emma", "rec_c_wellchild", "ehr", "Pediatric clinic", "clinical_encounter",
                "2026-03-30T15:00:00-04:00", "Well-child visit. Growth on track and immunizations up to date."),
        fixture("ruth", "rec_d_cardiology", "ehr", "Cardiology clinic", "clinical_fact",
                "2026-04-02T09:30:00-04:00", "Hypertension managed with lisinopril. Check blood pressure at home weekly."),
        fixture("ruth", "wear_d_sleep", "wearable", "Oura Ring", "wearable_observation", "2026-04-13T07:00:00-04:00",
                "Sleep duration 6.1 hours for the night of April 12 to 13.", device_id="oura-ruth",
                observation_type="sleep_duration", value=6.1, unit="h"),
        fixture("ruth", "wear_d_heart", "wearable", "Apple Watch", "wearable_observation", "2026-04-13T08:00:00-04:00",
                "Resting heart rate 64 bpm on the morning of April 13.", device_id="apple-watch-ruth",
                observation_type="resting_heart_rate", value=64, unit="bpm"),
    ]
    events += [
        fixture("maya", "rec_m_physical", "ehr", "Oakwood Family Practice", "clinical_encounter",
                "2026-02-10T09:00:00-05:00", "Annual preventive visit. Migraine without aura since 2021, sumatriptan 50 mg as needed."),
        fixture("maya", "wear_m_sleep", "wearable", "Consumer wrist wearable", "wearable_observation", "2026-04-13T07:00:00-04:00",
                "Sleep duration 6.4 hours for the night of April 12 to 13.", device_id="wearable-maya",
                observation_type="sleep_duration", value=6.44, unit="h"),
        fixture("leo", "rec_l_wellchild", "ehr", "Willow Pediatrics", "clinical_encounter",
                "2025-11-18T09:00:00-05:00", "Well child preventive visit. Seasonal influenza vaccine given."),
        fixture("grace", "rec_g_cognitive", "ehr", "Massac Nursing Home", "clinical_fact", "2024-09-17T10:00:00-04:00",
                "Resident cognitive and functional assessment. Alzheimer's disease recorded. This diagnosis is not an incapacity determination."),
        fixture("grace", "rec_g_pcp", "ehr", "Oakwood Family Practice", "clinical_fact", "2026-02-24T09:00:00-05:00",
                "Primary care provider: Oakwood primary care team, Oakwood Family Practice. Essential hypertension managed with amlodipine 5 mg once daily."),
        fixture("grace", "rec_g_cardiology", "ehr", "Salterra at Dunedin", "clinical_encounter", "2026-03-17T10:00:00-04:00",
                "Quarterly care conference. Atrial fibrillation on apixaban 5 mg twice daily. Blood pressure 131/75 at the March wellness check."),
    ]
    if variant != "no_care_plan":
        events.append(fixture("sarah", "rec_a_discharge", "ehr", "Hospital B / Emergency", "care_plan",
                      "2026-04-08T14:00:00-04:00", "Treated for asthma exacerbation. Arrange follow-up within 7 calendar days. Contact the care team if nighttime symptoms return.",
                      care_plan_items=[dict(external_item_id="followup-1", action_type="arrange_followup",
                      instruction="Arrange follow-up within 7 calendar days.", due_date="2026-04-15",
                      trigger_conditions=["nighttime symptoms return"])]))
    for event in (e for e in events if e.profile_id in members):
        insert_event(db, event, event.external_id)
    for pid, sid, text in [("sarah", "msg_a_run", "I've started running outside most mornings lately."),
                           ("daniel", "msg_b_read", "I read a book every evening before bed."),
                           ("emma", "msg_c_soccer", "I play soccer after school on Tuesdays."),
                           ("ruth", "msg_d_walk", "I walk around the block after lunch most days."),
                           ("grace", "msg_g_walk", "I walk the garden path at Salterra after lunch most days."),
                           ("maya", "msg_m_yoga", "I keep a water bottle at my desk to drink more during the workday."),
                           ("leo", "msg_l_chess", "I go to chess club on Thursdays.")]:
        if pid not in members:
            continue
        ev = fixture(pid, sid, "patient", "Patient conversation", "patient_observation", "2026-04-11T18:00:00-04:00", text)
        source, _ = insert_event(db, ev, sid)
        mid = add_memory(db, pid, source, "semantic", "routine", "regular_activity", text, {"extraction": "seeded"}, mid="mem_"+sid)
        db.execute("INSERT INTO messages VALUES (?,?,?,?,?,?,?,?,?)",
                   (sid, pid, "user", text, source["occurred_at"], sid, sid, "seeded", encode({"extracted_memory_ids":[mid]})))
    if variant == "followup_confirmed" and only is None:
        plan = one(db, "SELECT id FROM plans WHERE profile_id='sarah'")
        ev = fixture("sarah", "provider_a_existing", "mock_provider", "Simulated scheduling desk", "provider_confirmation",
                     START, "Appointment confirmed for April 15 at 10:30 Eastern.", plan_item_id=plan["id"],
                     appointment_at="2026-04-15T10:30:00-04:00")
        record, _ = insert_event(db, ev, ev.external_id)
        db.execute("UPDATE plans SET resolution_event_id=? WHERE profile_id=? AND id=?", (record["id"], "sarah", plan["id"]))
    db.execute(f"UPDATE profiles SET dirty=0 WHERE id IN ({','.join('?' * len(members))})", tuple(members))


# A synthetic upstream clinical feed. Records become available at their timestamp and are pulled by `sync`,
# from both the scheduled worker and the presenter control, through the same idempotent ingestion path.
UPSTREAM = [
    fixture("grace", "upstream_g_bmp", "ehr", "Salterra at Dunedin", "clinical_fact", "2026-04-14T07:00:00-04:00",
            "Monthly resident wellness check. Blood pressure 134/76."),
    fixture("grace", "upstream_g_followup", "ehr", "Heart & Vascular Center", "care_plan", "2026-04-14T07:30:00-04:00",
            "Care coordination note. Blood pressure readings have trended up since February on amlodipine 5 mg. "
            "Arrange a primary care follow-up within 14 days for a blood pressure recheck.",
            care_plan_items=[dict(external_item_id="pcp-recheck-1", action_type="arrange_followup",
                                  instruction="Arrange a primary care follow-up within 14 days for a blood pressure recheck.",
                                  due_date="2026-04-28", trigger_conditions=[])]),
]


def upstream_due(clock):
    """Synthetic upstream records whose timestamp is at or before the current clock."""
    return [e for e in UPSTREAM if utc(e.occurred_at) <= clock]
