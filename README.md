# Kahiye

Kahiye is a local service-desk prototype for preparing a Surviving Member Certificate application in North-West Delhi. It keeps family statements and document observations visible during review, reads the case back in Hindi, and produces a preparation packet with outstanding checks.

## Start

```sh
docker compose up --build
```

Open http://localhost:3000. The legacy spelling is `docker-compose up --build`. No account, `.env`, API key, or speech service is required for typed use.

For local development, use Node.js 24.

```sh
npm ci
npm run dev
```

To check the production entry point, run `npm run build` and then `npm start`. `GET /healthz` reports whether the compiled workspace exists.

## Try the workflow

- In **Speak**, enter a section using the format shown in the transcript placeholder, or select **Guided entry**. Review and apply each proposal. Record the deceased before adding survivors.
- In **Check**, inspect the checklist and add source observations. An operator can mark a document inspected or correct a transcription error. Keep genuine source disagreements on record.
- In **Read back**, review each Hindi section and acknowledge it explicitly. Case B supports the correction “Pooja is Mahesh's sister, not daughter.” This screen automatically selects the correction section. Hindi playback highlights the active sentence.
- In **Prepare**, preview structured fields, the neutral declaration draft, and next steps. Copy or print exports the complete packet.

The local parser recognizes bounded forms, including `Applicant: Asha Sen, age: 46`, `Deceased: Arun Sen, death date: 2026-10-12`, `Member: Kavya Sen, daughter, age: 24`, and `Document: Asha Sen, Voter ID, available now` for an already recorded document. It also supports selected Hindi terms and a Hinglish death-date sentence. Ambiguous or unsupported lines appear under **Needs clarification**. Guided entry remains available.

Corrections also accept `Change Pooja age to 33`, `Change Pooja age to unknown`, `Change Pooja name to Pooja Verma`, `Change Pooja dob to 1994-03-12`, and `Change Pooja relation to sister`. Missing patch properties preserve existing facts; explicit clears require preview. Any unresolved line blocks the whole proposal. Duplicate first names require an explicit roster selection.

**Check** includes representative/authority review for minors and context-only predeceased relatives. Inspection is bound to current facts: identity/address changes reopen dependent evidence. Minor status, document-category uncertainty and genuine spelling conflicts remain pinned. Fuzzy spelling similarity never merges people or resolves a discrepancy automatically.

Expand **Domain scenarios** for the three complete DOMAIN_RULES cases. Original A/B/C fixtures remain for regression and benchmark trials. Compare Modes starts timing before exposing the source packet, counts unique manually scored issues and corrective actions, and requires current read-back/family acknowledgement before finishing. Results are rehearsal measurements, not validated accuracy or speed claims.

## Speech and privacy

Browser microphone access and Hindi playback depend on the browser, permissions, and installed voices. Browser recognition may use an external speech service. Text input and operator read-aloud work without recognition or Hindi audio. OS-level dictation can insert text in the transcript field when the operator has it configured.

**Wispr Flow:** click **Wispr Flow / External dictation**, use the installed desktop app's configured shortcut, then preview the inserted text. This compatibility path needs no Kahiye API key. Flow itself requires an account/internet. Its official native API exists but requires approved access and is not connected here. See [integration decision and setup](docs/WISPR_INTEGRATION.md).

Case records live in browser memory. Refreshing or closing the tab loses unsaved work. Clear case cancels capture and playback. Explicit clipboard and print actions create copies outside the app. Use invented data for demos.

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
node scripts/audit-domain.mjs
# Against the running Docker application:
node scripts/audit-browser.mjs
node scripts/smoke.mjs
node scripts/check-custom-lines.mjs
```

Set `PLAYWRIGHT_CHANNEL=msedge` to run the browser tests with an installed Edge. The tests cover the unseen intake preview, all three fixture scenarios at domain level, correction scope, undo, preserved evidence conflicts, and the small-screen layout. Test actual microphone capture, spoken correction, and installed Hindi playback on the submission device.

The preparation rules follow the bundled November 30 prototype brief. The packet is an aid for operator review. A service-desk review is required for applicable forms, locally accepted evidence, or disputed facts. Live provider calls are disabled in this build.

`/api/health` aliases `/healthz`; `/api/capabilities` reports actual local-only operation. Keys are never exposed to the client. Supplying OpenAI/Gemini keys does not activate an unimplemented adapter. No `.env` file is loaded or required. Docker build needs package/image network access; after startup the typed/synthetic workflow makes no external service calls. Offline speech recognition is not guaranteed.

See [verification evidence and remaining device checks](docs/VERIFICATION.md). Pitch deck, YouTube upload and optional public hosting are separate submission tasks.
