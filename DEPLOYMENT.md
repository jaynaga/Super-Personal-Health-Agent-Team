# Star frontend and persistent care service

The frontend target is `https://star-care.vercel.app`. Keep Jacob's FastAPI
service on a **persistent container runtime**, not a Vercel Python function:
it runs a background worker and saves SQLite data and the voice-call ledger.
No chat, scheduling or voice implementation is changed by this container.

## Backend container

Build from the repository root (not `frontend/`):

```sh
docker build -t star-care-backend .
docker volume create star-care-data
docker run --name star-care-api --mount source=star-care-data,target=/data \
  -p 127.0.0.1:8000:8000 star-care-backend
```

The container runs Jacob's `app.main:app` behind the deployment-only
`scripts.hosted:app` ingress, which returns 404 for `/v1/events` (including
trailing-slash/encoded-slash spellings). The original loopback app remains
available unchanged for local ingestion. The container uses one process and its working directory is
`/data`, so the unchanged `.runtime/` database and voice ledger live on that
volume. Reuse the same volume after restarting or replacing the container;
do not run multiple replicas/workers against it. `PORT` defaults to `8000`.
The image excludes local databases, credentials and the standalone frontend.

Defaults are `LLM_MODE=mock`, `DEMO_MODE=true`, `HOUSEHOLD_AUTH=required` and
`VOICE_CALL_ENABLED=false`. The frontend labels the scripted synthetic model.
For an existing configured model, retain Jacob's documented environment and
credential setup instead of changing his backend. Never bake credentials into
the image. `STAR_CHATGPT_HOME` points into the persistent volume if Jacob's
ChatGPT sign-in is configured. See the root README and `VOICE_DEMO_RUNBOOK.md`.

### Hosted runtime (Railway fallback if Jacob has no existing host)

1. Connect this fork's reviewed integration branch to a Railway service.
2. Build from the repository root with the checked-in `Dockerfile`.
3. Attach a persistent volume at `/data`, and use a single replica.
4. Configure an HTTPS service domain targeting the container's `PORT`.
5. Verify `/health` reports a running worker and the expected model/voice mode.
6. Confirm a synthetic chat message survives a container restart before
   directing the frontend to it.

Provisioning a provider account/plan and attaching storage are separate from
building the image; no cloud service or paid plan is created by these files.
Railway's [Dockerfile](https://docs.railway.com/guides/dockerfiles) and
[volume](https://docs.railway.com/guides/volumes) documentation cover those settings.

## Vercel frontend

On the project owning `star-care.vercel.app`:

1. Deploy the validated integration commit from the fork; merging Jacob's
   upstream repository is not necessary to deploy the fork and is not implied.
2. Set **Root Directory** to `frontend`, **Framework** to Next.js, and use
   `npm ci` / `npm run build`.
3. Set production `CARE_API_URL=https://<backend-host>` (no trailing slash).
   Leave `NEXT_PUBLIC_CARE_API_URL` unset to use the same-origin, allowlisted
   `/care-api` proxy. Rebuild after changing this variable.
4. Verify `/`, `/mobile` and `/care-api/health`, then verify Emily → Grace,
   source-backed charts, the unsent missed-appointment chat draft, saved chat,
   and explicit simulated approval on the public deployment.

Do not point Vercel to `localhost`, a testing-agent database, or the injected
voice HTTP stub. The current standalone mockup is not an API backend.

## Voice and access boundary

Keep publicly reachable demos voice-disabled until Jacob reviews real
authentication. `X-Acting-User` enforces synthetic household permissions but is
not a real sign-in. His original `/v1/events` ingestion endpoint has no
authentication, so both the container ingress and Star's frontend proxy block
it. Do not override the container command with the unwrapped `app.main:app`
on a publicly reachable port. This narrow ingress rule is not an authentication gateway.
With an operator-controlled backend, Jacob's existing
voice configuration and explicit approval step are unchanged: a prepared draft
or opened notification never dials. Never enable live calling with test
credentials or use real patient data in this demo.
