# Strong

A clickable UI mockup for a calmer way to manage your family's health. All people, records, identity checks, network activity, and AI responses are synthetic simulations. No real clinical decisions or live integrations are provided.

## Run

Requires Node.js 20.9+.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` then `npm start`. `npm run typecheck` checks TypeScript.

The mockup works without API keys. `DEMO_MODE=true` documents the intended demo configuration; this UI always uses seeded fixtures and never calls SMART, TEFCA, RxNav, or an AI API. Do not enter real health information. Browser-local demo changes can be cleared with Settings → Reset demo.

See DEMO_SCRIPT.md for the walkthrough and pitch content.

## Repository layout and deployment

This directory is the standalone Strong web/mobile **UI mockup**, transferred from `jaynaga/concord` after the Strong rename. The existing Python application in the repository root is unchanged. This frontend uses synthetic fixtures and does **not** call the Python API; adding backend integration is separate work.

After this frontend is reviewed and merged, keep the existing Vercel project and public URLs, change its connected Git repository to `JacobisEpic/Super-Personal-Health-Agent-Team`, and set its Root Directory to `frontend`. Use the Next.js preset, `npm ci` to install, and `npm run build` to build; retain `main` as the production branch. Do not disconnect the working deployment until the frontend is present in the selected branch.

The `/` and `/mobile` routes, original browser-storage namespaces, and seeded demo content are preserved. Run the Python app independently using the root README when needed; this directory does not replace its server or configuration.
