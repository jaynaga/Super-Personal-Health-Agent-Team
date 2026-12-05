# Strong

A clickable UI mockup for a calmer way to manage your family's health. All people, records, identity checks, network activity, and AI responses are synthetic simulations. No real clinical decisions or live integrations are provided.

## Run

Requires Node.js 20.9+.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` then `npm start`. `npm run typecheck` checks TypeScript.

The mockup works without API keys. `DEMO_MODE=true` documents the intended demo configuration; the UI never calls SMART, TEFCA, RxNav, or an AI API directly. Do not enter real health information. Browser-local demo changes can be cleared with Settings → Reset demo.

See DEMO_SCRIPT.md for the walkthrough and pitch content.

## Care agent backend

When the FastAPI app in the repository root is running, Strong connects to it automatically:

```sh
# repository root
uv sync --locked
uv run --locked python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# frontend/
npm ci
npm run dev
```

The Next.js server proxies `/api/*` to `BACKEND_URL` (default `http://127.0.0.1:8000`, see `.env.example`), so the browser stays same-origin and no CORS setup is needed. Requests carry the selected demo account (Maya, Raj, or Leo) in `X-Acting-User`; the backend enforces household permissions.

When connected (top bar shows “Care agent”):

- Health chat sends messages to `POST /v1/profiles/{id}/chat` and renders the persisted conversation, proactive care updates, and request status messages.
- Care updates offer **Help arrange it**: Strong reads simulated appointment options, shows the exact request, and sends it only after **Approve and send** (with the reviewed revision). Demo mode adds simulated provider confirmation and a source-backed visit summary.
- Evidence chips and remembered facts open the original backend source record.
- Household reminders and notifications include open backend tasks.
- Demo controls advance the clock, sync new records, and reset backend data.

If the backend is unreachable, Strong falls back to the built-in fixture answers. Records, sources, and access screens still use the seeded frontend fixtures.

## Deployment

Deploy with the Vercel project Root Directory set to `frontend`, the Next.js preset, `npm ci`, and `npm run build`. Set `BACKEND_URL` to a reachable care agent deployment to enable live chat; without it the deployed UI uses fixtures. The `/` and `/mobile` routes, original browser-storage namespaces, and seeded demo content are preserved.
