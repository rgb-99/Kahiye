# Kahiye · कहिए

**Speak the Details. Prepare with Clarity.**

Built by **Team Zero1** for the Round 2 hackathon.

Kahiye helps service desk operators prepare Surviving Member Certificate applications with bereaved families in North-West Delhi. Capture short spoken sections, check document discrepancies, let the family hear the record in Hindi, and prepare a draft with unresolved issues still visible.

**[Try the live app](https://kahiye.onrender.com/)** · **[Watch the demo](https://youtu.be/wf_zD9g9gmU)** · **[Read the pitch deck](docs/pitch/Kahiye_Pitch_Deck.pdf)**

## Run locally — no API keys needed

Install Docker with Compose, then run:

```sh
git clone https://github.com/rgb-99/Kahiye.git
cd Kahiye
docker compose up --build
```

Open **[localhost:3000](http://localhost:3000)** to enter the workspace. Legacy Compose also supports `docker-compose up --build`. No account, `.env` or API key is required. Docker includes local Hindi speech synthesis.

The first build needs internet to download dependencies. Once running locally, typed input, synthetic cases, rules and local Hindi playback work without external APIs. Browser recognition and Wispr Flow may require internet. Stop the app with `docker compose down`.

## Try a case in two minutes

1. **Speak:** load **B · Family correction**, or start a case using the microphone, Wispr Flow or guided entry. Preview extracted facts before applying them.
2. **Check:** review missing evidence and document-name conflicts. Genuine disagreements remain visible rather than being silently corrected.
3. **Read back:** select **Play in Hindi**. Dictate `Pooja is Mahesh's sister, not daughter.` or `पूजा महेश की बहन है, बेटी नहीं।` in the correction box. Preview and apply the change, then confirm the read-back with the family.
4. **Prepare:** copy or print structured fields, a declaration draft and next steps. Unresolved checks stay with the packet.

Use synthetic data for public demos. Three quick cases and three complete domain scenarios cover name conflicts, relationship corrections, missing IDs, minors and multi-member families.

## What is built

| Capability | Current behavior |
| --- | --- |
| Voice-first intake | Browser microphone and Wispr-compatible text boxes; typed/guided fallback |
| Extraction and corrections | Bounded Hindi, English and Hinglish parsing; preview/apply, scoped changes and undo |
| Evidence review | Per-person document checks, source-specific names, spelling warnings and material conflicts |
| Hindi verification | Sentence highlighting; browser Hindi voice with local eSpeak NG fallback; separate acknowledgement |
| Preparation packet | Copy/print fields, a preparation declaration draft and outstanding actions |
| Demo comparison | Standard, Typed and Spoken modes track time, unique issues caught and correction effort |

**Preparation support, not certificate issuance.** Operators enter document observations; Kahiye does not perform OCR, authenticate documents, determine legal entitlement or submit to the government portal. Benchmark instrumentation is built; field performance gains have not yet been established.

## Voice, dependencies and privacy

- **Wispr Flow:** install and sign into the desktop app, select **Wispr Flow / External dictation**, focus the transcript box and use your configured shortcut. Kahiye receives inserted text. The native Wispr API is not integrated. [Setup details](docs/WISPR_INTEGRATION.md).
- **Hindi playback:** a browser Hindi voice is preferred; Docker's eSpeak NG provides a basic synthetic fallback. If neither works, read the visible script and explicitly confirm manual read-back.
- **Local engine:** extraction and rules do not call an LLM. OpenAI/Gemini adapters are planned, not enabled by supplying a key. [Environment example](.env.example) documents optional server settings; the app does not load a `.env` file.
- **Session privacy:** case state stays in tab memory and is lost on refresh. Local TTS processes sentences in server memory without application text/audio logging or disk storage. On the hosted app, processing occurs on the host. Browser speech and Wispr may send audio to their providers. Clipboard, print and third-party history are outside Clear Case's control.

Stack: **React, TypeScript, Vite, Zod, Express, Node.js 24 and eSpeak NG**, in one Docker service on port 3000. [eSpeak NG](https://github.com/espeak-ng/espeak-ng) runs as a separate executable under GPL-3.0-or-later; its package notices remain in the container.

## Develop and verify

Requires **Node.js 24** and npm:

```sh
npm ci
npm run dev
```

Vite serves the frontend at its printed URL. For the production server and local audio endpoint, run `npm run build` followed by `npm start`. Outside Docker, the audio fallback requires `espeak-ng` on PATH; browser Hindi playback can work without it.

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
node scripts/check-custom-lines.mjs
# With the app running at localhost:3000:
node scripts/smoke.mjs
```

Set `PLAYWRIGHT_CHANNEL=msedge` to use installed Edge. `/api/health` reports application health; `/api/capabilities` reports runtime features. See the [testing guide](docs/TESTING.md) for deeper audits. Actual microphone capture and perceived Hindi audio quality also need a check on the demo device.

## Repository guide

| Path | Contents |
| --- | --- |
| `src/` | Operator workspace, voice controls and domain engine |
| `server.mjs`, `tts.mjs` | Static server, capabilities and local Hindi audio |
| `tests/`, `scripts/` | Regression coverage, audits, smoke and schema checks |
| `schemas/` | Generated proposal contract |
| `docs/` | Product, architecture, domain and verification notes |
| `docs/pitch/` | PDF, HTML presentation, slide copy and generator |
| `docs/archive/` | Historical audit and repair evidence |

[Documentation index](docs/README.md) · [Product requirements](docs/PRD.md) · [System design](docs/SYSTEM_DESIGN.md) · [Delhi domain rules](docs/DOMAIN_RULES.md)

Design documents include roadmap intentions; the capability table above describes the implemented prototype.
