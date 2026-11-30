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
- In **Read back**, review each Hindi section and acknowledge it explicitly. Case B supports the correction “Pooja is Mahesh's sister, not daughter.” Choose **Surviving family** before entering that correction.
- In **Prepare**, preview structured fields, the neutral declaration draft, and next steps. Copy or print exports the complete packet.

The local parser recognizes bounded forms, including `Applicant: Asha Sen, age: 46`, `Deceased: Arun Sen, death date: 2026-10-12`, `Member: Kavya Sen, daughter, age: 24`, and `Document: Asha Sen, Voter ID, available now` for an already recorded document. It also supports selected Hindi terms and a Hinglish death-date sentence. Ambiguous or unsupported lines appear under **Needs clarification**. Guided entry remains available.

## Speech and privacy

Browser microphone access and Hindi playback depend on the browser, permissions, and installed voices. Browser recognition may use an external speech service. Text input and operator read-aloud work without recognition or Hindi audio. OS-level dictation can insert text in the transcript field when the operator has it configured.

Case records live in browser memory. Refreshing or closing the tab loses unsaved work. Clear case cancels capture and playback. Explicit clipboard and print actions create copies outside the app. Use invented data for demos.

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Set `PLAYWRIGHT_CHANNEL=msedge` to run the browser tests with an installed Edge. The tests cover the unseen intake preview, all three fixture scenarios at domain level, correction scope, undo, preserved evidence conflicts, and the small-screen layout. Test actual microphone capture, spoken correction, and installed Hindi playback on the submission device.

The preparation rules follow the bundled November 30 prototype brief. The packet is an aid for operator review. A service-desk review is required for applicable forms, locally accepted evidence, or disputed facts. Live provider calls are disabled in this build.
