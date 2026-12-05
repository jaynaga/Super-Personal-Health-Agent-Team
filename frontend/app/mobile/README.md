# Star mobile UI prototype

Open `/mockup/mobile` for the phone-first companion prototype. On a desktop it appears in a phone-sized frame; on a phone it fills the screen, with safe-area-aware bottom navigation.

The prototype and CSS module are separate from the connected care workspace at `/mobile`. The connected route uses Jacob's existing API; this prototype does not. It reuses the synthetic people, findings, and medication fixtures in `app/data.ts` but has independent browser-local state under `continuum-mobile-v1`; resetting mobile does not reset the web demo.

Demo path: Home → Raj → review a finding → Ask → ask about ibuprofen → inspect both original sources → Care → save a note → More → Access & consent → simulate a limited grant → inspect allowed notes and audit history. Use Find records for the six-step simulated retrieval flow.

Raj begins with a synthetic full-access grant so the mobile story is immediately clickable. All approvals, identity checks, facilities, records, and assistant replies are simulated. There is no SMS, clinical backend, real patient data, native app-store binary, or offline service worker. This is a browser-based mobile app demo, not medical advice.

Validate with the repository’s `npm run typecheck` and `npm run build` commands. The scoped manifest supports a mobile start URL on hosts that allow installation; the app does not promise offline operation.
