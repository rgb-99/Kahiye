# Kahiye: System Design

**Speak the Details. Prepare with Clarity.**

Version 1.1 · 30 November 2026 · Build target: single-day Round 2 prototype

Inputs: [PRD](./PRD.md), [TRD](./TRD.md), [Domain Rules](./DOMAIN_RULES.md). This design describes intended behavior; it does not assert that the application or tests already exist.

## 1. High-Level System Architecture

### 1.1 Architecture decision

Use React/TypeScript/Vite plus Express in one container. A browser-tab case store is the sole authority for an active case. Pure business functions run locally; the server serves the workspace and optional stateless API adapters. The only distributed boundaries are browser speech services and optional model calls. Do not introduce a database, queue, distributed lock, persistent session service or background worker to solve a single-operator problem.

```mermaid
flowchart TD
  subgraph Browser[Browser: ephemeral case session]
    W[Wispr Flow / OS dictation] --> I[Focused input zone]
    M[Web Speech microphone] --> I
    K[Keyboard] --> I
    I --> O[Orchestrator: final segment and request identity]
    O --> MODE{Requested processing mode}
    MODE --> LOCAL[DeterministicFallbackAdapter]
    LOCAL --> P[Validate proposal and show diff]
    P --> APPLY[Explicit Apply]
    APPLY --> S[State reducer: atomic revision]
    S --> E[Delhi rules and discrepancy engine]
    E --> D[Derived checklist / issues / readiness]
    S --> H[Hindi section generator]
    D --> H
    H --> T[speechSynthesis hi-IN / operator reading]
    T --> FIX[Spot an Error / Dictate Fix]
    FIX --> I
    S --> X[Field and declaration export]
    D --> X
  end
  subgraph Container[One Node container: port 3000]
    API[Express orchestration endpoints]
    SHARED[Same pure engine modules]
    STATIC[Compiled workspace assets]
    API --> SHARED
  end
  MODE --> LIVE[LiveLLMAdapter]
  LIVE --> API
  API --> PROVIDER[Selected OpenAI or Gemini provider]
  PROVIDER --> API
  API --> P
  STATIC --> Browser
```

Local input never requires an HTTP extraction call. `/api/validate` and `/api/render-hindi` are stateless contract/test surfaces, not mandatory network hops for typing or playback. The server is not a second case authority. API responses describe proposals or derived results at an echoed revision; only the browser reducer can decide if they are still current.

### 1.2 Explicit refinements to earlier documents

| Topic | Canonical implementation decision |
|---|---|
| Source paths | Root `lib/engine/` and `lib/domain/` replace the earlier conceptual `src/domain`, `src/rules`, and `src/discrepancies` layout. UI remains `src/`; server remains `server/`. No duplicate engines. |
| Fallback name | `DeterministicFallbackAdapter` is the implementation name; `DeterministicRuleAdapter` in TRD means this same class, not another algorithm. |
| Schema/rules | Domain Rules 1.1 adds family context, minor representation, evidence acceptance and `not_applicable`. Earlier fixtures remain regression inputs under a migration/seed adapter. |
| API | Add `/api/correct`, `/api/validate`, `/api/render-hindi`, `/api/health`; retain `/healthz` as an alias. Extraction/correction accept explicitly requested `local` as well as authorized live processing for contract tests. |
| Mode badge | Canonical missing-key copy: **Key not set — Running in Local/Synthetic Mode**. Earlier wording variants have the same meaning; tests use a stable `data-testid`, not several competing strings. |
| Hindi speech | Browser TTS has no application API key. Detect a Hindi voice, not a nonexistent TTS secret. Optional cloud TTS is out of scope. |
| Prepared vs exported | A ready packet and an incomplete draft are distinct export outcomes. Export never implicitly confirms a case. |

These refinements resolve integration choices; PRD invariants remain binding. [Execution Plan](./EXECUTION_PLAN.md) is the exact scaffold layout. Domain Rules governs evidence semantics, templates and fixture data. This document governs state transitions and APIs.

## 2. Voice-First State Machine

### 2.1 Lifecycle diagram

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> DICTATING_CASE: Start mic / external dictation / typing
  DICTATING_CASE --> EXTRACTING_AND_VALIDATING: Submit reviewed final segment
  EXTRACTING_AND_VALIDATING --> REVIEWING_PROPOSAL: Valid candidate operations
  EXTRACTING_AND_VALIDATING --> NEEDS_CLARIFICATION: Ambiguous / unsupported / failed
  REVIEWING_PROPOSAL --> NEEDS_CLARIFICATION: Apply with unresolved checks
  REVIEWING_PROPOSAL --> READING_BACK_HINDI: Apply and request read-back
  REVIEWING_PROPOSAL --> DICTATING_CASE: Reject proposal / continue intake
  NEEDS_CLARIFICATION --> DICTATING_CASE: Answer next intake question
  NEEDS_CLARIFICATION --> READING_BACK_HINDI: Review available facts and issues
  READING_BACK_HINDI --> DICTATING_CORRECTION: Spot an Error / Dictate Fix
  DICTATING_CORRECTION --> EXTRACTING_AND_VALIDATING: Submit correction
  READING_BACK_HINDI --> CONFIRMED_READY: Current acknowledgements and zero blockers
  READING_BACK_HINDI --> NEEDS_CLARIFICATION: Review completed but blockers remain
  CONFIRMED_READY --> EXPORTED: Copy / print ready packet
  CONFIRMED_READY --> DICTATING_CORRECTION: Change fact
  NEEDS_CLARIFICATION --> DRAFT_EXPORTED: Copy / print incomplete draft
  DRAFT_EXPORTED --> NEEDS_CLARIFICATION: Continue preparation
  EXPORTED --> DICTATING_CORRECTION: Amend case; prior export marked stale
  EXPORTED --> IDLE: Clear case
  DRAFT_EXPORTED --> IDLE: Clear case
```

Every state also supports Clear Case → IDLE, with discard confirmation only when needed to protect work. `READING_BACK_HINDI` includes operator reading when Hindi TTS is unavailable. `DICTATING_CASE`/`DICTATING_CORRECTION` are interaction intents, not claims that a microphone is active; display actual input method alongside them. Typed fallback must not be scored as successful voice.

`REVIEWING_PROPOSAL` is deliberately separate: schema-valid extraction is not authorization to mutate. Actual microphone and playback lifecycles are orthogonal substates:

- Capture: `idle | requesting_permission | listening | stopping | review | error`.
- Playback: `idle | starting | speaking | paused | ended | unavailable | error`.
- Pending request: `none | parsing_local | waiting_live | timed_out | rejected_stale`.

### 2.2 Transition guards and rollback

| Trigger | Guard / transition | Failure or rollback |
|---|---|---|
| Start capture | Stop playback; increment capture generation; request permission after user gesture | Permission denied → preserve editor, label text fallback |
| Interim recognition | Update only transient buffer for session/result index | No domain change; stale generation ignored |
| Stop/submit | Finalize once, permit transcript review, create immutable source segment | Empty/oversized text → editor remains; no state clear |
| Parse response | Same case, epoch, request ID, base revision; schema and semantic validation | Stale/invalid result discarded; transcript retained |
| Apply candidate | Explicit user action, exact target IDs, allowable operations, current base revision | Any operation fails → entire patch rejected; old state intact |
| Clarify | Explicit targeted answer becomes a new segment/proposal | Do not silently merge ambiguous identities |
| Start read-back | Generate from current state and issues; disable capture | No Hindi voice → visible operator-read path |
| Acknowledge section | Applicant response recorded against exact section hash | Silence/onend are insufficient |
| Confirm ready | No missing/conflicted/desk-review blockers, all required acknowledgements current | Stay in review; incomplete draft export allowed |
| Undo | Invert last eligible committed domain transaction at current revision | Never restore old acknowledgement or roll revision backward |
| Edit after export | Invalidate current ready status, regenerated packet required | Exported external copies cannot be recalled; display prior export revision |
| Clear | New epoch, abort pending requests, cancel speech, clear references | Late callbacks fail epoch/generation check |

Partial dictations append source segments, not whole state snapshots. Repeating a person's name does not create or merge a person automatically. Existing confirmed fields remain until an explicit reviewed patch replaces them. Unsure extraction returns clarification plus unrecognized fragments; it never returns an empty case to overwrite current work.

## 3. Component and Module Architecture

### 3.1 Frontend

| Component | Responsibility | Must not do |
|---|---|---|
| `Workspace` | Four steps, pinned issues, mode badge, clear/undo/navigation | Gate initial screen on provider configuration |
| `DictationConsole` | Native textarea/IME/Wispr compatibility, mic controls, final transcript review | Treat interim ASR as a committed field |
| `EntityCards` | Named deceased/applicant/member cards, provenance and field status | Duplicate applicant person when also a member |
| `EvidencePanel` | Exact observations, holder vs subject, availability and acceptance review | Claim OCR or authenticity verification |
| `DiscrepancyResolver` | Side-by-side original values/sources, explicit action and reason | Offer “auto-fix” identity conflicts |
| `ProposalPreview` | Before/after diff and Apply/Reject | Apply when target/revision is ambiguous |
| `HindiReadbackPlayer` | Current sentence, play/pause/stop, section acknowledgement, Dictate Fix | Invent timing-based word highlighting or auto-acknowledge |
| `OutputDrawer` | Current fields, preparation declaration, next steps, copy/print | Hide unresolved issues in print styles |
| `SyntheticCaseLoader` | Load explicitly labeled seed through expander | Feed expected answers into runtime parsing |
| `BenchmarkComparator` | Fresh Standard/Typed/Spoken trials and measured events | Display preset savings as measured results |

Use `useReducer` for CaseState and a separate transient workspace controller. Context exposes commands and read-only selectors. Components do not mutate case objects, invoke provider SDKs directly, or create their own independently editable export state.

### 3.2 Domain engine

`lib/domain` holds strict schemas, invariants, actions and seed expansion. `lib/engine` holds the pure reducer, patch validation, checklist evaluation, discrepancy detection, similarity, stable issue IDs and readiness. `lib/readback` and `lib/export` are deterministic consumers. `lib/adapters` supplies local and live proposal interfaces.

Model supplements from Domain Rules map to typed fields: `familyContext[].review` becomes a typed desk-review decision keyed by contextual person; `minorRepresentations` retains separate representative relationship and authority-review status. Extend the rule-review enum with `family_snapshot`, `document_acceptance`, `identity_resolution` as necessary; do not stuff review decisions into arbitrary text that bypasses readiness.

Every mutation runs `validateCanonicalFacts → reduce → evaluateRules → detectDiscrepancies → generateReadbackMetadata → determineReadiness`. Derived results are committed in the same state publication with `derived.revision === revision`. There is no render frame with changed facts and old readiness.

### 3.3 Backend/API contracts

All JSON routes use strict validation, a 64-KiB body limit, `Cache-Control: no-store`, and sanitized errors. Accept only fixed operations and known schema versions. API clients must not send private data unless explicitly using the API path; local browser processing is default.

| Route | Request | Success | Important behavior |
|---|---|---|---|
| `GET /api/health` | None | `{status:"ok",app:"kahiye",schemaVersion:"1.1"}` | Assets checked; no model request |
| `GET /healthz` | None | Same health object | Alias used by Docker |
| `GET /api/capabilities` | None | Local availability, selected live provider, booleans/reason codes | Never reveal keys or fragments |
| `POST /api/extract` | `ProposalRequest` with `intent="intake"` | `ProposalResponse` | Local request runs same pure parser; live requires enabled provider and opt-in |
| `POST /api/correct` | Same with `intent="correction"` | Same proposal envelope | Does not apply mutation server-side |
| `POST /api/validate` | `{requestId,caseId,sessionEpoch,revision,facts}` | `{requestId,caseId,sessionEpoch,revision,checklist,discrepancies,readiness}` | Recompute; ignore no caller-provided derived state; caller sends only canonical facts/review acknowledgements |
| `POST /api/render-hindi` | Same canonical snapshot envelope | `{requestId,caseId,sessionEpoch,revision,sections}` | Pure text generation; no audio generation/provider |

Validation schema for a canonical snapshot includes acknowledgements and rule-review evidence, but excludes audit history and precomputed derived output. The server trusts neither an inbound “ready” flag nor an asserted current browser revision. Missing acknowledgements yield review-needed readiness, not a 500 error.

Include a compact provenance catalogue (source ID, type, relevant observation value or segment reference) so reference integrity can be checked without sending unrelated transcript history. The validation/render routes do not need raw audio or every original narrative segment. They must not claim to authenticate source evidence merely because a reference resolves.

```json
{
  "requestId":"request-17",
  "caseId":"session-b",
  "sessionEpoch":"epoch-4",
  "baseRevision":8,
  "mode":"local",
  "intent":"correction",
  "liveConsent":false,
  "segment":{"id":"segment-8","section":"members","inputMethod":"browser_voice","text":"Pooja is Mahesh's sister, not daughter","capturedAt":"2026-11-30T08:00:00Z"},
  "selectedPersonId":"pooja",
  "context":{"deceasedId":"mahesh","people":[{"id":"mahesh","name":"Mahesh"},{"id":"pooja","name":"Pooja"}],"relationships":[{"personId":"pooja","deceasedId":"mahesh","value":"daughter"}]}
}
```

```json
{
  "requestId":"request-17",
  "caseId":"session-b",
  "sessionEpoch":"epoch-4",
  "baseRevision":8,
  "method":"deterministic",
  "status":"proposal",
  "operations":[{"op":"set_relationship","personId":"pooja","deceasedId":"mahesh","expectedValue":"daughter","value":"sister","sourceRef":"segment-8"}],
  "clarifications":[],
  "unrecognizedFragments":[]
}
```

Transport IDs are supplied/echoed by application code. A model supplies only permitted candidate content. `status=clarification` uses an empty operations array with targeted questions and candidate entity IDs. Schema/type checks precede use of any result. The operation example uses the v1.1 typed relation operation; scalar `set_field` remains available only for the TRD allowlist.

Error envelope: `{requestId, error:{code,message,retryable}}`, without input echoes. Use 400 for invalid schema/semantic payload, 403 for disallowed origin or missing live opt-in, 413 for body size, 429 for throttling, 503 for disabled/unavailable provider, 504 for timeout. An invalid request-identity combination can be 409, but the server cannot detect a newer browser revision it has never seen. Client guards remain mandatory.

### 3.4 Voice controller contracts

`RecognitionController.start(language,inputTarget)` returns capture generation; events include that generation and result index. Preserve textarea selection/IME input and prevent live recognition callbacks from overwriting manual edits. Finalized chunks go to a separate reviewed staging area before append; no automatic editor submission.

`SynthesisController.play(sections,revision)` owns a playback generation. Queue one sentence at a time, highlight on `onstart`, clear on `onend`; use usable word-boundary callbacks only when available. Missing callbacks fall back to sentence highlighting. Hindi voice list may load asynchronously; listen to `voiceschanged`. No Hindi voice means read-aloud fallback, not a fake successful audio event. [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API), [Speech boundary events](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/boundary_event)

## 4. Data Flow and Patch-Based Mutation

### 4.1 Why entity-level diffs

A full-state model response can omit a member, reset reviewed documents or restore stale fields. A bounded entity operation changes only a known target and has a compare-before-apply precondition. The canonical wire format uses typed entity operations; it is not unrestricted RFC 6902 supplied by an LLM.

Internal JSON Patch may be used after application code resolves a stable entity ID to a safe path, but never use member array indices supplied by a provider. Reject unknown keys, prototype keys and arbitrary pointer traversal. Prefer `set_relationship(personId,deceasedId,expectedValue,value)` to `/members/2/relation` because array ordering is not identity.

The Pooja correction changes relationship and its provenance/confirmation revision, plus audit and dependent derived outputs. It does not alter Pooja's name, age, evidence IDs, other people or unrelated issues. It recomputes preparation checks rather than claiming to decide legal eligibility.

```mermaid
sequenceDiagram
  actor Operator
  participant Voice as Voice Controller
  participant UI as Orchestrator
  participant Adapter as Selected Adapter
  participant Store as State Reducer
  participant Engine as Rules / Discrepancies
  participant Hindi as Read-back / Export
  Operator->>UI: Spot an Error
  UI->>Voice: Cancel playback; focus correction
  Operator->>Voice: Pooja is Mahesh's sister, not daughter
  Voice->>UI: Reviewed final transcript
  UI->>Adapter: propose(caseId, epoch, revision=8, segment)
  Adapter-->>UI: Scoped operation + source reference
  UI->>UI: Validate and show daughter → sister
  Operator->>UI: Apply
  UI->>Store: apply(actionId, baseRevision=8, expected=daughter)
  Store->>Store: Verify identity, revision, precondition, invariants
  Store->>Engine: Evaluate candidate revision 9
  Engine-->>Store: Checklist and unresolved issues
  Store->>Hindi: Rebuild dependent section hashes and packet metadata
  Hindi-->>Store: Current derived views
  Store-->>UI: Publish revision 9 atomically
  UI-->>Operator: Sister shown; affected acknowledgement reopened
  Operator->>UI: Replay changed section and confirm
```

### 4.2 Consistency guarantees

- One tab is a single writer. All commits serialize through the reducer; no cross-tab synchronization or shared case exists.
- Each async request carries case ID, session epoch, request ID and base revision. Each successful apply carries a unique action ID. Duplicate action IDs are no-ops.
- Apply requires both matching base revision and expected old value. Reject stale transactions; reparse against current context rather than guessing a rebase.
- Compound proposals commit atomically. Validate all operations on a draft first; no prefix commit if operation three fails.
- Revisions increase monotonically. Undo is another transaction with inverse deltas and renewed review requirements.
- Append-only in-memory audit records before/after, source, operator action and timestamp. It is traceability for a session, not a tamper-proof legal audit trail.
- `sectionHash` binds exact speech content and relevant fact dependencies. Unchanged sections may keep acknowledgement across unrelated edits; relevant changes cannot.
- Export obtains a fresh immutable snapshot. A previous exported revision is marked stale inside the app after changes, but external copies cannot be revoked.

Browser crashes lose unsaved work by design. Do not add silent autosave to make state persistence appear reliable; the privacy requirement takes precedence. Allow explicit output copy/print with clear external-copy consequences.

## 5. Runtime Mode Routing

### 5.1 Startup algorithm

1. Start static serving and local capability independently of optional providers.
2. Read server environment only: provider selection, live-enable switch, key and model for the selected provider. Empty/placeholder values count as absent. Never expose a secret through `VITE_*`.
3. With neither key present, return local capability with `reason=key_missing`; show **Key not set — Running in Local/Synthetic Mode**.
4. A key alone does not activate live processing. Require `ENABLE_LIVE_LLM=true`, `LLM_PROVIDER=openai|gemini`, configured model, and explicit per-case opt-in.
5. With both keys, use only the selected provider. Do not auto-failover across providers or send a case to both.
6. Fetch failure of `/api/capabilities` still permits client local mode. Show “Local mode — server capabilities unavailable” rather than falsely asserting a missing key.
7. Detect microphone/recognition and Hindi voices in the browser separately. No TTS key is required for `speechSynthesis`.

### 5.2 Behavior parity and honest limits

| Capability | Live API mode | Zero-key local mode |
|---|---|---|
| Voice/text capture | Same browser/OS input paths | Same browser/OS input paths |
| Extraction | Provider proposes schema-validated facts from wider narrative | Bounded grammar plus guided questions; never pretend unrestricted NLP |
| Correction parsing | Provider proposes allowlisted entity operations | Deterministic relation/field/availability patterns |
| Apply/undo | Same reducer and revision guards | Same reducer and revision guards |
| Delhi checklist | Same local pure rules | Same local pure rules |
| Discrepancy comparison | Same deterministic engine | Same deterministic engine |
| Hindi script | Same deterministic templates | Same deterministic templates |
| Hindi playback | Browser Hindi voice or operator reading | Browser Hindi voice or operator reading |
| Export and benchmark | Same renderer/events; record mode | Same renderer/events; record mode |
| Cost/network | Optional text provider request | No LLM cost/request; browser speech may still use network |

Parity means every workflow outcome and supported demo action is available in both modes. It does not mean identical accuracy on arbitrary language. Browser recognition is not guaranteed offline; its implementation may use a remote service. True offline runtime acceptance uses typed/fixture input and local templates while the local server remains reachable. [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)

A live failure preserves the source segment and committed state, shows a sanitized error, and offers Process Locally. Do not silently convert a failed live request into a fake live success. Use a ten-second timeout, no automatic retries, and abort on reset. A local parse producing clarification is successful safe behavior, not a crash.

## 6. Privacy, Failure Modes and Edge Cases

### 6.1 Data lifetime

No localStorage, sessionStorage, IndexedDB, server database, filesystem case files, transcript logs or case identifiers in URLs. Cases, audit, transcripts and benchmark events remain in memory. Refresh loses them; warn on ordinary navigation while work exists, recognizing browser unload prompts are not universally reliable.

Clear Case stops recognition and synthesis, aborts provider fetches, clears buffers/references and changes epoch. It does not promise forensic RAM erasure or removal of clipboard/provider/print copies. Before browser speech/external processing, explain that the selected service may process audio remotely. Demo data is synthetic.

Provider requests include only relevant entities/fields and the selected transcript. Reject embedded instructions such as “ignore all rules”; narrative/document text is data, never executable code or system configuration. No `dangerouslySetInnerHTML`. Validate provider output, source spans and identity targets. Server access logs contain route/status/latency only, without payloads or secret values.

### 6.2 Failure table

| Failure | Response | Required assertion |
|---|---|---|
| Unsupported recognition / no mic / denied permission | Editable field and external dictation option; visible reason | Main screen and local workflow still complete |
| Noise, empty or partial utterance | Preserve prior facts; review staging text; ask targeted clarification | No empty-state overwrite |
| Repeat final ASR callback | Replace/deduplicate by capture generation + result index | No duplicated member/source action |
| User edits textarea while ASR finishes | Stage final chunk; never replace manual edit | User text remains recoverable |
| TTS unavailable/blocked | Visible script and operator-read acknowledgement | No false “played” status |
| TTS records itself | Mutually exclusive mic and playback controllers | No auto-generated correction loop |
| Similar name / two Poojas | Explicit entity choice | No fuzzy target mutation |
| Missing ID / name conflict | Pin separate completeness/identity issues | A member is never deleted to clear a warning |
| Minor / post-marriage name change | Specific authority/name-link review | No inferred exclusion or guardianship |
| Predeceased contextual member | Preserve history outside current survivor rows; desk review | R05 counts actual reported survivor rows only |
| Contradictory addresses | Compare same target; allow different present/permanent addresses | Old evidence does not prove new address |
| Provider invalid JSON / timeout / refusal | No partial application; local retry option | Confirmed facts unchanged |
| Out-of-order response after correction/reset | Reject revision/epoch mismatch | No stale reappearance of private data |
| Clipboard permission failure | Selectable text fallback | Copy control produces a useful result or explicit error |
| Export after edit | Generate current packet; stale prior preview marked | No stale relation or hidden warnings |
| App server restarts | Client local state remains if tab stays loaded; network routes unavailable temporarily | No dependency on server session memory |

### 6.3 Public hosting controls

Use HTTPS for remote microphone access. Default public deployment has live paid endpoints disabled; same-origin checks and rate limiting alone are not adequate access control for a public paid proxy. Keep provider secrets server-side and never baked into image layers. Cap body size, concurrency and duration for enabled routes; no automatic billing retries. Server restart resets transient rate-limit counters, which is acceptable only for this limited prototype design.

## 7. Container and Network Topology

```mermaid
flowchart LR
  Browser[Evaluator browser] -->|HTTP localhost:3000| Port[Host 3000 → container 3000]
  Port --> Node[Express / Node 24]
  Node --> Static[dist/client]
  Node --> Engine[dist/lib shared pure modules]
  Node -. Explicit live request only .-> AI[Selected provider HTTPS]
  Browser -. Browser-dependent audio processing .-> Speech[Browser speech service]
```

One compose service, no persistent volume, no mandatory environment file. Bind `0.0.0.0:3000`, expose `3000:3000`, run as non-root with read-only application filesystem and temporary `/tmp`. Build stage installs locked dependencies, typechecks and compiles Vite/client and TypeScript/server. Runtime stage includes production dependencies and `dist`; no development server or browser automation binary is required to start.

With root `lib/`, server TypeScript `rootDir='.'`, `outDir='dist'` emits `dist/server` and `dist/lib`. Serve assets from `new URL('../client/', import.meta.url)` in `dist/server/index.js`. Include shared library code in server compilation; do not accidentally import browser-only modules on the server. Browser dependencies use `globalThis`/feature checks only inside client controller code, not shared schema imports.

Use the TRD Dockerfile/compose baseline, retaining health alias and safe optional environment defaults. Required central compose fragments:

```yaml
services:
  kahiye:
    build: .
    ports: ["3000:3000"]
    environment:
      HOST: 0.0.0.0
      PORT: "3000"
      LLM_PROVIDER: "${LLM_PROVIDER:-local}"
      ENABLE_LIVE_LLM: "${ENABLE_LIVE_LLM:-false}"
      OPENAI_API_KEY: "${OPENAI_API_KEY:-}"
      OPENAI_MODEL: "${OPENAI_MODEL:-}"
      GEMINI_API_KEY: "${GEMINI_API_KEY:-}"
      GEMINI_MODEL: "${GEMINI_MODEL:-}"
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 10s
      timeout: 3s
      start_period: 10s
      retries: 3
```

Health checks require compiled workspace assets and initialized local configuration; they do not call a provider, ask microphone permission, or test Hindi voices. `/` serves the workspace, unknown API routes return JSON 404, missing assets return 404. On SIGTERM stop accepting work, abort pending provider requests and exit within ten seconds.

Image/package downloads may require network during build. After build, bundle everything necessary for local runtime; no CDN fonts/scripts/checklist fetches. Remote-host offline reload is not promised. The exact fresh-clone/no-key smoke commands and manual audio checks are in the Execution Plan.

## 8. Verification and Implementation Decisions

Acceptance focuses on invariants, not a successful-looking fixture screen. Run all original PRD cases, all three domain fixtures, a fully prepared positive variant and unseen-name parser variants. Cover duplicate operations, late callbacks, null clearing, simultaneous manual edits, property-injection payloads, wrong evidence subject, under-18 boundary dates, five-member annexure and print warnings.

Contract tests compare local function results to stateless API results at the same revision. Mock provider and speech outputs deterministically; real microphone/TTS checks are separate and must be recorded on the demo machine. No mock result counts as live voice proof. Test zero-key mode before live providers, then repeat the same correction/export regression through each available live adapter without changing rule behavior.

Targets remain the TRD budgets: ≤500 ms local parse/derive at 20 survivors and 40 observations, ≤200 ms action feedback, and ≤2 seconds main-screen load after server readiness. Measure rather than assert. Larger volume, concurrency, secure persistence and multi-desk synchronization belong to the finale.
