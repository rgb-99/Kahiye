# Kahiye repair verification

This is a dated verification log. For current run commands, see [Testing](TESTING.md). Fresh audit reports are generated in ignored `test-results/audits/`.

30 November 2026 · baseline `c899ced` (audit of teammate app `f8a8389`).

## Implemented

- Atomic clarification blocking; explicit role checks; bounded name/age parsing; curly-apostrophe and supported Hindi/Hinglish relationship corrections.
- Existing-person name, age and DOB corrections; explicit nullable clears; revision/epoch protection and undo with renewed acknowledgement.
- Fact-bound document inspection, category acceptance review, dependent identity/address/death-evidence invalidation and reinspection controls.
- Unknown-age and minor-representative checks; contextual predeceased relatives kept outside the survivor count.
- Hindi pending prompts and spoken dates; sentence playback/highlighting; cancellation and manual read-aloud fallback.
- Three documented domain fixtures, preserved original A/B/C, material-vs-possible-spelling classification, fuller English/Hindi preparation drafts and pinned unresolved issues.
- Benchmark packet revealed only after timing starts; unique issue scoring with discovery actor; corrective-action count, mixed/text-fallback provenance and meaningful completion gate.
- Runtime capabilities, JSON health/404 endpoints, secret-file exclusions, Wispr focus/setup integration and documented gated API path.

## Automated evidence

| Check | Observed result |
|---|---|
| TypeScript strict check | Pass |
| Unit/regression tests | 25 passed |
| Playwright Edge scenarios | 9 passed, including original four |
| Expanded domain audit | 24 passed; baseline was 9 passed / 15 failed |
| Expanded browser audit | 17 passed; baseline was 11 passed / 6 failed |
| Production Vite build | Pass; non-fatal upstream Zod annotation warnings |
| JSON proposal schema generation | Pass |
| Custom source count | 1,212 nonblank/non-comment TS/TSX lines excluding fixture loaders, JSON, tests and dependencies |
| Docker rebuild and health | Pass; `3000:3000`, main app served, UID 1000, no OpenAI/Gemini keys |
| Fresh remote clone | Pass: GitHub commit `8e5a8db5574f3f2c70e037b2c878d4f706f616ec`, no `.env`, `docker-compose -p kahiye-audit up --build -d` |
| Fresh-clone runtime smoke | Pass: root, two compiled assets, `/api/health`, capabilities and JSON 404 |
| Fresh-clone browser audit | All 17 probes passed against Docker on port 3000 |
| Visual inspection | Desktop 1280 px and mobile 360 px reviewed; no horizontal overflow |

Audit JSON records the tested commit, working-tree modification flag and source digest. A modified-tree result is not represented as an exact clean-commit run. Original failing evidence is preserved in `docs/archive/audit-baseline/`. B05 was updated to enforce the new timed packet reveal; B16 accepts safe input rejection as well as safe text rendering. Neither assertion was removed.

The final application source commit is `8e5a8db`; subsequent release-evidence commits change documentation/results only. The fresh-clone image serves `index-Tl10TN42.js` and `index-gAnEPs-e.css`, matching the local release build. Runtime checks confirmed UID 1000, no `/app/.env`, no OpenAI/Gemini keys, healthy service and `3000:3000` mapping. Package/image layers were cached; this is a clean source-clone check, not a claim of a cold-cache network test.

## Physical speech checks

### Local Hindi audio fallback repair

The user confirmed relationship correction now works but Hindi read-back still does not. Docker now includes eSpeak NG with Hindi support. `/api/capabilities` reports `localHindiTts`; `/api/tts` accepts bounded plain text and emits an uncached WAV entirely in memory. The frontend uses local audio if browser Hindi voices are absent, falls back after native synthesis failure, and offers an explicit local option when both are available. Existing browser speech and operator-read paths remain.

Verified against the rebuilt Docker app with `node scripts/test-local-hindi.mjs`: actual 143,340-byte Hindi WAV produced, browser decode yielded non-silent audio (2.239-second separate test phrase), playback clock advanced with browser Hindi voices forced empty, pause/resume worked, Stop released the audio source, invalid/oversized inputs were rejected, and service failure showed a recoverable message. Strict type checking, production build and all 11 existing browser scenarios passed. This is real synthesis and media playback, **not** a physical listening/quality result. User audibility and pronunciation feedback remain pending. Earlier browser-only availability failures below are historical.

Privacy adjustment: read-back text now reaches the app server for local synthesis. It is not persisted or logged; on localhost that server is the user's Docker container. The UI and README disclose this. No outside TTS provider, key, audio file storage or host Windows modification is involved. The voice is intentionally labeled basic synthetic speech.

### Hindi input report, approximately 18:55 IST

The user supplied `पूजा महेश की बहन है, बेटी नहीं।` in an empty case. Two independent issues were identified: no existing members to mutate, and the parser only supported the reverse Hindi order (`बेटी नहीं, बहन है`). The parser now supports both orders, optional commas and common `है/हैं` forms. It validates positive and negated relationships, preserves unique-person matching and owner checks, and gives a bilingual load-case explanation when the case is empty. This is bounded Hindi grammar support, not general Hindi conversation understanding. Unit tests cover the exact phrase, variants and unsafe negations; browser coverage tests both empty and loaded-case behavior.

### User device report, approximately 18:31 IST

Repair verification: 30 unit tests and 10 Playwright browser scenarios passed, including the exact comma-free transcript. Strict type checking and production build passed; Docker was rebuilt on port 3000. These results supersede the earlier unit/browser totals above for this patch. The fresh-clone results above remain evidence for the earlier `8e5a8db` release, not a new fresh-clone claim for this repair.

The user supplied a screenshot of external-dictation text `Pooja is Mahesh's sister not daughter.`. The original parser rejected it because it required a comma before `not`. This is an application parser failure, not evidence that dictation failed. A repair accepts optional punctuation while validating both relationship terms; unknown, contradictory and compound negations remain clarification-only. A new browser regression replays the exact supplied sentence. End-to-end correction on the user's device still requires a retest after this repair.

The user's other screenshot explicitly shows **Hindi audio unavailable**. No browser Hindi voice was detected in that session; audible Hindi playback has not passed. Installing a Windows Hindi TTS voice and restarting the browser is a device setup path, subject to the browser exposing that voice. The operator-read fallback remains available.

- Real microphone recognition: **not verified by automated tests**.
- Actual Wispr desktop insertion: **user testing in progress**, not yet reported successful.
- Audible installed Hindi voice: **user testing in progress**, not yet reported successful.
- Automated ASR/TTS tests use explicitly mocked browser implementations. The Wispr compatibility test simulates text insertion only.

The user agreed to test Wispr Flow and Hindi playback on the demonstration computer. Record the actual outcome here when received. Browser recognition and external dictation may require internet and provider processing; only typed/local parsing is guaranteed without those services.

## Intentional limits

Live LLM adapters and native Wispr API capture remain disabled. The repair plan explicitly placed live adapters after release gates; Wispr API access additionally requires provider approval. Extraction is bounded deterministic parsing with guided-entry clarification, not arbitrary multilingual narrative understanding. Curated Hindi-name hints are limited and never resolve an ambiguous person. The declaration is a preparation draft, not a certified current government form. Contextual family disputes and genuine source conflicts remain desk-review items.

No public hosting, video or pitch deck is created by this implementation pass. They remain separate submission work. There is no unmeasured claim of accuracy or time saved.

## Reproduce

```sh
npm ci
npm run typecheck
npm test
npm run build
node scripts/generate-schemas.mjs
node scripts/audit-domain.mjs
node scripts/check-custom-lines.mjs
docker-compose up --build -d
node scripts/smoke.mjs
node scripts/audit-browser.mjs
```

For installed Edge: set `PLAYWRIGHT_CHANNEL=msedge`, then run `npm run test:e2e`. The browser audit uses Edge. Alternatively set `AUDIT_START_SERVER=1` and `AUDIT_BASE_URL=http://127.0.0.1:3014` to have the audit start its own production server. Docker checks must use a clone with no `.env`; never delete an existing user's secrets file just to perform this test.
