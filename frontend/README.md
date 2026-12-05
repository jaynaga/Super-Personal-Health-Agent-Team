# Star frontend

Star's Next.js web and phone-first interfaces use this repository's existing FastAPI care service. The Python application, static console, SQLite runtime, and authorization rules are preserved.

## Run the connected workspace

Use Python 3.11–3.14, uv, and Node.js 20.9+ (Node 24 is used for tests).

From the repository root:

```sh
uv sync --locked
uv run --locked python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In another terminal, from frontend:

```sh
npm ci
CARE_API_URL=http://127.0.0.1:8000 npm run dev
```

Open http://localhost:3000 or http://localhost:3000/mobile. CARE_API_URL enables a same-origin Next.js proxy at /care-api, forwarding requests including X-Acting-User to FastAPI. No CORS setting is needed for this option. Set the variable for both build and start in production.

Alternatively set NEXT_PUBLIC_CARE_API_URL to a browser-reachable API URL and configure the backend's CORS_ORIGINS to the frontend origin; see the root README. This public variable is embedded at build time. Do not put credentials in it.

Without either connection setting, the workspace displays a configuration screen, **not** local patient data or fabricated AI answers. Separate offline design prototypes remain explicitly available at /mockup and /mockup/mobile; their browser-local state is unrelated to the care service. The original mockup walkthrough is in DEMO_SCRIPT.md.

## Connected behavior

- Identity and profile selection use /v1/identities and /v1/household. Every patient request carries X-Acting-User; restricted records cannot be selected. View-only caregivers cannot prepare, approve, dismiss, or confirm care requests.
- Records, memory, conversations, timeline, insights, review runs, and tasks come from existing profile APIs and refresh every three seconds. Switching profiles clears the previous patient's view; failed refreshes retain a labeled last snapshot, except authorization failures, which clear it.
- The **Chat** tab natively renders Jacob's original conversation layout: paper background, dated timeline, caregiver bubbles, source-linked STAR replies, care updates and bottom composer. Star supplies the single navigation and patient/actor selector; there is no iframe, embedded page, duplicate sidebar or static-asset bridge. Saved memories open from **What STAR remembers**. Jacob's standalone static companion remains available at the backend root, unchanged.
- Chat uses the existing typed API client and Jacob's idempotent send/retry, saved conversation, memory, evidence and scheduling routes. `X-Acting-User` is preserved through `/care-api`. Actor/profile changes clear drafts and stale records. Opening the missed-appointment notification creates an editable draft and never sends, prepares, approves or calls automatically. The demo caregiver is displayed as **Maya Sebastian**; her existing internal `emily` identifier and grants remain stable so saved data and authorization still work. Restart the backend to pick up that fixture display-name change; previously stored source text is kept verbatim.
- Care actions use the existing flow: find options, prepare a slot, review the exact draft, approve its revision, simulate provider confirmation, and open a source-backed visit summary.
- Presenter controls sync upstream fixtures, advance the persisted demo clock, or reset fictional profiles. They are hidden when backend demo mode is off. Care actions and identities remain synthetic.
- The household dashboard joins source-backed wearable trends with dated EMR and family-report markers. Select a device, metric, date range, point or record marker; original events remain accessible from the linked context and chart data table. Gaps are not filled or treated as zero. Context only includes records on or before the selected day, and the chart uses Eastern time. The snapshot combines recent, wearable and clinical source pages (up to 100 each), not unlimited history.
- Grace has a fictional care-support watch with seven days of sleep, steps and resting heart rate, plus explicitly unverified simulated fall-like movement and safe-zone alerts. These are examples, not real monitoring, location tracking, notifications, emergency dispatch, or Alzheimer's treatment. Existing Ruth device records also work. Other profiles have an empty state instead of invented data. Reset the **disposable demo** after updating fixtures to load new wearable records into an already-seeded database.
- Grace's simulated missed-appointment notification opens her chat with the original attendance source and an editable rescheduling prompt. Opening it never sends a message, prepares a request or places a call.
- Chat uses the existing backend chatbot and displays the same approval-gated scheduling actions as the care plan. Where `/health` reports `voice_enabled`, review offers an explicit **Approve and call the office** action using Jacob's ElevenLabs transport. This places a real call to the configured consenting demo receptionist; simulated approval remains a separate option and the default API transport. Scheduling constraints, changed-time approval/decline, call status, transcript and execution evidence use the existing backend routes. No keys or phone numbers belong in the Next.js client. See the root `VOICE_DEMO_RUNBOOK.md`; testing should use a fake transport, never dial automatically.

## Checks

```sh
npm run typecheck
CARE_API_URL=http://127.0.0.1:8000 npm run build
node --experimental-strip-types --test app/*.test.mjs app/mobile/*.test.mjs
```

The client smoke script exercises a running **disposable synthetic demo** backend, resetting its dataset. Start the backend above and then, from frontend, run:

```sh
CARE_SMOKE_URL=http://127.0.0.1:8000 node --experimental-strip-types scripts/care-smoke.mjs
```

Use http://localhost:3000/care-api instead to include the Next.js proxy. Do not run against a shared presentation in progress. Backend tests remain `uv run --locked python -m pytest -q -W error` from the repository root.

## Deployment

Keep the current Vercel demo on its working repository until this integration is reviewed. After merging into the deployment branch, set the Vercel Root Directory to frontend, use the Next.js preset and npm ci / npm run build, and set CARE_API_URL to an independently hosted, reachable synthetic FastAPI service. Vercel does not start the root Python service automatically. Verify /, /mobile, /care-api/health, and the permission-aware workflow before switching the public project. No production authentication or real clinical integrations are introduced here.
