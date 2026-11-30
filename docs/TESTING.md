# Verification commands

Run from the repository root with Node.js 24 and dependencies installed using `npm ci`.

## Core checks

```sh
npm test
npm run build
node scripts/check-custom-lines.mjs
npx playwright install chromium
npm run test:e2e
```

Build before the browser suite: it starts its own production server. Set `PLAYWRIGHT_CHANNEL=msedge` to use installed Edge; `PLAYWRIGHT_PORT` overrides port 3010.

## Deeper audits

```sh
node scripts/audit-domain.mjs
# Start Docker on localhost:3000 before these:
node scripts/smoke.mjs
node scripts/audit-browser.mjs
node scripts/test-local-hindi.mjs
```

Browser audits and local-audio checks use installed Edge. `AUDIT_BASE_URL` selects their app URL; `SMOKE_BASE_URL` selects the smoke URL. `AUDIT_START_SERVER=1` lets the browser audit start a production server instead.

Reports are generated in `test-results/audits/` and ignored by Git. See [dated verification evidence](VERIFICATION.md) for historical results; those are not a fresh test run.

## Submission-device check

1. Use a fresh clone with no `.env`; run `docker compose up --build`.
2. Open localhost:3000; confirm the workspace and local-mode indicator.
3. Dictate an intake, preview and apply it. Check spelling before accepting names.
4. Load Case B; dictate the Pooja correction and confirm only the relationship changes.
5. Play Hindi, check audible output and pause/resume/stop, then acknowledge separately.
6. Prepare a packet with unresolved checks visible. Clear the case between demonstrations.

Mocked speech tests verify UI behavior, not recognition accuracy. WAV checks verify synthesis/playback mechanics, not voice quality.
