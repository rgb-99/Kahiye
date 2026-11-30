# Kahiye: Submission Build Execution Plan

Version 1.1 · 30 November 2026 · Deadline: **30 November, 11:59 p.m. Asia/Kolkata**

Read [PRD](./PRD.md), [TRD](./TRD.md), [Domain Rules](./DOMAIN_RULES.md) and [System Design](./SYSTEM_DESIGN.md) before coding. This is a roadmap; checkboxes and gates below are not claimed passes. At planning time the repository contains specification documents, not a working application.

## 1. Build Contract and Repository File Tree

The deliverable is one interactive application on `http://localhost:3000`, started with `docker-compose up`, without `.env`, API keys, signup, Wispr installation or an initial model download. Core behavior is local; voice capability is detected separately. The public repo must contain >300 substantive original implementation lines, a lockfile, working Docker setup, `.env.example`, README, tests and synthetic data only.

Canonical missing-key badge: **Key not set — Running in Local/Synthetic Mode**. Browser Hindi TTS needs an available Hindi voice, not a TTS key. All four steps must work without live providers. A typed/fixture fallback is essential resilience but does not replace the required real voice demonstration.

### 1.1 Exact scaffold

Create these files as their owning phase needs them. Do not generate empty modules, placeholder tests or dead components just to match a tree. Root `lib/engine/` supersedes the TRD's conceptual `src/domain`/`src/rules` layout; there must be only one engine implementation.

```text
Kahiye/
  README.md
  package.json
  package-lock.json
  index.html
  vite.config.ts
  tsconfig.app.json
  tsconfig.server.json
  tsconfig.tools.json
  vitest.config.ts
  playwright.config.ts
  Dockerfile
  docker-compose.yml
  .dockerignore
  .gitignore
  .env.example
  docs/
    PRD.md
    TRD.md
    DOMAIN_RULES.md
    EXECUTION_PLAN.md
    SYSTEM_DESIGN.md
    VERIFICATION.md
  src/
    main.tsx
    styles.css
    app/
      Workspace.tsx
      CaseProvider.tsx
      useWorkspaceController.ts
    components/
      ModeBanner.tsx
      StepNavigation.tsx
      DictationConsole.tsx
      EntityCards.tsx
      EvidencePanel.tsx
      DiscrepancyResolver.tsx
      ProposalPreview.tsx
      HindiReadbackPlayer.tsx
      OutputDrawer.tsx
      SyntheticCaseLoader.tsx
      BenchmarkComparator.tsx
    voice/
      recognition.ts
      synthesis.ts
      types.ts
  lib/
    domain/
      schemas.ts
      types.ts
      actions.ts
      invariants.ts
      createCase.ts
      expandDomainFixture.ts
    engine/
      reducer.ts
      patch.ts
      checklist.ts
      discrepancies.ts
      normalize.ts
      levenshtein.ts
      aliases.ts
      readiness.ts
      issueIdentity.ts
    parsing/
      grammar.ts
      relationships.ts
      dates.ts
      negation.ts
    adapters/
      ExtractionAdapter.ts
      DeterministicFallbackAdapter.ts
      LiveLLMAdapter.ts
    readback/
      hindi.ts
      sections.ts
    export/
      fieldMapping.ts
      declaration.ts
      packet.ts
    benchmark/
      events.ts
      metrics.ts
    data/
      delhi-smc-rules.json
      domain-01.json
      domain-02.json
      domain-03.json
  server/
    index.ts
    config.ts
    middleware.ts
    routes/
      health.ts
      capabilities.ts
      extract.ts
      correct.ts
      validate.ts
      renderHindi.ts
    providers/
      openai.ts
      gemini.ts
  schemas/
    case-state.schema.json
    proposal.schema.json
    domain-fixture.schema.json
  scripts/
    generate-schemas.ts
    verify-fixtures.ts
    count-custom-lines.mjs
    smoke.mjs
  tests/
    domain/
      invariants.test.ts
      checklist.test.ts
      discrepancies.test.ts
      correction.test.ts
      readback-export.test.ts
      fixtures.test.ts
      benchmark.test.ts
    adapters/
      deterministic.test.ts
      providers.test.ts
    api/
      contracts.test.ts
    workflow/
      zero-key.spec.ts
      corrections.spec.ts
      voice-fallbacks.spec.ts
      accessibility.spec.ts
  .github/
    workflows/
      ci.yml
```

Use bundled JSON Schema `$defs` so the three generated schema files have no unresolved sibling references. Source Zod schemas are authoritative; do not hand-maintain parallel schema logic. Tests for the original PRD cases can construct seeds in `fixtures.test.ts`; the three domain JSON files remain the primary demo fixtures.

### 1.2 Build cadence and time budget

Use six sequential milestones. For a start around 1 p.m. IST, target functional completion around 8:30 p.m., code freeze by 9 p.m., and reserve the remaining time for the separately required video, pitch PDF, upload checks and the single submission. Do not schedule submission at 11:59 p.m.; target 11 p.m. with recovery time. These are planning targets, not organizer extensions.

| Phase | Timebox | Cumulative engineering budget |
|---|---:|---:|
| 1 Scaffold and zero-key Docker boot | 40 min | 0:40 |
| 2 State, rules and discrepancy engine | 90 min | 2:10 |
| 3 Extraction and correction adapters | 75 min | 3:25 |
| 4 Operator UI and real voice loop | 120 min | 5:25 |
| 5 Fixtures and benchmark | 45 min | 6:10 |
| 6 Fresh-clone verification and fixes | 80 min | 7:30 |

Timeboxes do not authorize skipping correctness gates. If behind, drop optional visual polish, cloud integrations beyond a working adapter contract, precise word highlighting and automated benchmark scoring first. Keep sentence highlighting, truthful manual scoring, deterministic parsing, actual browser voice validation, all four steps, safe corrections, export warnings and Docker boot. Any deferred live integration must be labeled, not represented as implemented.

## 2. Phased Implementation Milestones: 1–6

### Phase 1 — Scaffold, Docker and Zero-Key Configuration

**Entry:** documents reviewed; working tree understood; no unrelated files overwritten.

1. Create lean React/TS/Vite app and Express server. Pin compatible dependency versions and commit `package-lock.json`. Avoid full product templates, auth scaffolds and unused databases.
2. Mount a real `Workspace` at `/` with four visible steps, new-case control, editable intake and mode badge. It can be minimal at this phase, but cannot be a Vite/default server page.
3. Create `server/config.ts`: defaults to local; keys/models optional; provider enablement and explicit selection independent. No module-level SDK construction that throws when keys are missing.
4. Implement `/api/health`, `/healthz` alias and `/api/capabilities`. Health checks compiled UI presence, not model availability.
5. Add multi-stage Dockerfile, compose `3000:3000`, non-root runtime and `.env.example` with empty placeholders. No required `env_file`, bind mounts or external assets. Use System Design's path refinements with TRD Docker baseline.
6. Add npm scripts: `dev`, `typecheck`, `build:client`, `build:server`, `build`, `start`, `test`, `test:e2e`, `schemas:generate`, `fixtures:verify`, `count:custom`, `smoke`. `dev` uses Vite proxy for `/api` only in development; production is one Express port.
7. Add README startup and honest current status. Test Docker immediately without `.env`; record actual result.

**Exit gate:** root shows Kahiye, health returns 200, capabilities return local, server starts without credentials. Only after this passes proceed to engine depth.

**AI coding task:** “Implement Phase 1 only from the named documents; mount the workspace, add zero-key configuration and Docker startup; run typecheck/build and verify root/health. Report exact commands and failures. Do not claim later workflow features exist.”

### Phase 2 — Domain State, Delhi Checklist and Discrepancies

1. Implement strict CaseState 1.1 schemas and DomainFixture seed schema, including life-status context, minor representation, evidence acceptance and `not_applicable`.
2. Implement create-case, action types, immutable reducer, revision/epoch guards, typed patches, atomic validation, idempotent Apply and undo. Keep audit in memory.
3. Implement Domain Rules R01–R08 and F01–F12. Use explicit source URLs/review version in rule data. Identity alternative support must not make Aadhaar mandatory. A document marked available must not become reviewed.
4. Implement safe normalization, bounded Levenshtein, versioned alias table, grouping by subject/field and stable issue fingerprints. Kumar/Chand stays material; Sunita/Suneeta remains a review variant. No fuzzy identity mutation.
5. Implement preparation readiness separate from legal approval, read-back acknowledgement and navigation. No automatic exclusion of married daughters, siblings, minors or people missing ID.
6. Add meaningful tests for scoped corrections, missing evidence, address targets, fifth member, ambiguous dates, predeceased context, stale transactions and genuine document conflict persistence.

**Exit gate:** domain tests prove no unrelated fact/evidence changes after a Pooja relationship correction; missing ID remains pinned; positive complete case can reach prepared status; incomplete case cannot.

**AI coding task:** “Implement only the shared domain engine and tests. Treat sourced checklist requirements and PRODUCT safeguards distinctly. No UI-only fake statuses, persistence or model calls. Demonstrate exact before/after state invariants.”

### Phase 3 — Voice-to-Field Extraction and Correction Adapters

1. Define one adapter interface and strict proposal/result schema. Use `DeterministicFallbackAdapter` as the sole local implementation (TRD's DeterministicRuleAdapter is an alias in terminology).
2. Implement anchored fact/member patterns and Hindi/Hinglish relation vocabulary. Match negation before affirmative relationships. Return unmatched fragments and clarifications, not invented facts.
3. Resolve correction subject using selected person or unique exact normalized name. Two Poojas must ask which one. “Not daughter” must ask replacement. `will bring tomorrow` remains missing today.
4. Build `LiveLLMAdapter` and server provider modules with minimal context, selected model, strict response validation, ten-second timeout and no retries. Keyless route returns a structured unavailable result for live mode; local mode runs the same parser.
5. Implement `/api/extract`, `/api/correct`, `/api/validate`, `/api/render-hindi` as stateless wrappers. The browser still runs local functions without network. APIs cannot commit state or fabricate audit.
6. Implement deterministic Hindi templates and export functions now, so UI mounts working logic in Phase 4. Add draft labels, unresolved issues and paper-field mappings; never label original text an official current declaration.
7. Test previously unseen names, Unicode input, source spans, old revision responses, malformed/provider refusal responses and failure-to-local recovery. Provider mocks verify contracts; record any real-provider test separately.

**Exit gate:** same supported utterance produces a safe proposal locally and through the local API wrapper. Unsupported language yields clarification. Missing keys never crash startup or parsing. Live paths do not modify state without preview/Apply.

**AI coding task:** “Implement adapters, deterministic grammar, API envelopes and Hindi/export generators. Run contract tests. Do not preload fixture answers into parsing or claim arbitrary-language equivalence between regex and an LLM.”

### Phase 4 — Four-Step Operator Workspace and Voice Loop

1. Step 1: prominent microphone plus focused multiline text zone; language selection; Wispr/IME/paste compatibility; explicit listening indicator; final transcript staging and submit. Native browser voice must be usable without Wispr.
2. Step 2: live deceased/applicant/member cards, source-linked evidence editor, per-person checklist, pinned issue panel and side-by-side spelling comparison. All edit controls route through actions.
3. Add ProposalPreview with exact old → new values. Apply commits once; Reject keeps facts. Ambiguity renders a person selector/question, not a default choice.
4. Step 3: Hindi sentence generation, voice selection/late loading, play/pause/stop/replay, sentence highlight, applicant acknowledgement and prominent Dictate Fix. Word highlighting is enhancement only. Stop microphone during TTS.
5. Step 4: drawer with current fields, English/Hindi preparation declaration and next steps; copy and print include warnings; clipboard failures offer selectable text. Export is allowed incomplete but clearly marked.
6. Wire clear/reset/undo across every component; ignore stale requests and voice callbacks. Keyboard navigation, focus, contrast, 200% zoom and readable Hindi must work.
7. Test one real microphone utterance and correction immediately on the demonstration machine. Test actual Hindi playback if a voice is available. Do not wait until the last hour to discover microphone policy or voice installation problems.

**Exit gate:** a newly entered case completes Speak → Check → Read Back → Prepare without keys. A spoken relation correction updates exactly one entity, reopens acknowledgement and appears correctly in output. Permission-denied/TTS-unavailable paths remain usable and honest.

**AI coding task:** “Mount every Phase 4 component in Workspace and wire real domain actions. Audit every visible button. Test both normal and unavailable-speech paths; distinguish mocked browser tests from a physical microphone test.”

### Phase 5 — Synthetic Loader and Benchmark Comparator

1. Extract the three JSON blocks from Domain Rules into `lib/data/domain-01.json`–`domain-03.json` without editing the expected facts. Implement expansion and validation, including explicit synthetic source provenance.
2. Loader must ask before replacing active work, stop speech, reset epoch and announce the synthetic marker. Expectations live in the test/scoring layer, never in parsing prompts or initial derived state.
3. Add Standard mode with manual fields and static checklist; Typed and Spoken use identical engines. Same source packet and review opportunity for all modes. Do not prefill answers in timed trials; fixture loading for demonstration is separate from benchmark source reveal.
4. Add Start/Finish/Pause and event counters for total/active time, unique factual errors detected, missing-evidence issues, correction effort and fallback use. Start timing on source reveal, include system delays, and finish incomplete cases when their useful draft/next steps are prepared.
5. Implement manual scoring if automatic ground-truth scoring is not ready. Start all measured values empty. Report negative results and typed fallback in Spoken trials.
6. Run nine trials if time permits: three cases × three modes. If fewer are executed, show exactly those runs and label the sample as incomplete; never invent remaining measurements.

**Exit gate:** all three fixtures produce the specified issue/member/patch behavior; mode switches start fresh trials; metrics reflect events rather than constants. Check a clean positive variant to detect “always blocked” implementations.

**AI coding task:** “Implement the synthetic seed expander and honest benchmark events. Keep fixture answer keys outside the runtime decision path. Test distinct case IDs, current counts and no cross-trial carryover.”

### Phase 6 — Verification, Fresh-Clone Smoke Test and Submission Freeze

1. Run `npm ci`, schemas/fixtures checks, typecheck, meaningful unit/API tests, production build and browser workflow suite. Fix failures; do not loosen assertions solely to get green.
2. Validate no-key Docker from a fresh clone using the exact procedure below. Confirm no `.env` and no inherited provider variables. Main UI, root assets, health and all four steps must work.
3. Complete PRD E01–E28 and Domain Rules fixture checks; prioritize silent mutation, stale export, lost issues and cross-case leaks as release blockers.
4. Inspect browser storage and server logs with synthetic cases. Verify typed local processing makes no provider requests. Offline-runtime check keeps localhost reachable; browser remote ASR may fail and must be labeled.
5. Run the implementation-line report and manually inspect counted modules; inspect mounted component imports, links, button actions, console errors and print output.
6. Complete `docs/VERIFICATION.md`: commit, environment, commands, pass/fail, real voice/TTS observations, known limitations. Do not report unrun checks as passes.
7. Finalize README, push the tested commit, check public visibility signed out, and repeat critical smoke tests on that commit. Freeze features; fix only release-blocking defects.
8. Prepare/check the separately required ≤3-minute YouTube video and text-readable pitch PDF. Verify links before the single submission. Live hosting is bonus-only and must not displace required deliverables.

**Exit gate:** the submission checklist is supported by evidence, not only docs. If actual browser voice cannot work on the demo machine, fix setup or demonstrate a verified external dictation path; don't label a fixture click “live voice.”

## 3. Exact Verification Commands and Script Contracts

These commands are for the future implemented repository. They are deliberately not marked as executed now. Run them in a fresh PowerShell window so clearing inherited provider settings does not affect another development session. Prerequisites: Git, Docker daemon with Compose, Node 24/npm for source tests, and a supported browser.

### 3.1 Fresh public checkout and no-key launch

```powershell
$ErrorActionPreference = 'Stop'
$smokeRoot = Join-Path $env:TEMP ('kahiye-smoke-' + [guid]::NewGuid().ToString('N'))
git clone https://github.com/rgb-99/Kahiye.git $smokeRoot
if ($LASTEXITCODE -ne 0) { throw 'Clone failed' }
Set-Location -LiteralPath $smokeRoot
git rev-parse HEAD
if (Test-Path -LiteralPath '.env') { throw 'Fresh checkout must not contain .env' }
if (-not (Test-Path -LiteralPath '.env.example')) { throw 'Missing .env.example' }

$providerVariables = @('OPENAI_API_KEY','OPENAI_MODEL','GEMINI_API_KEY','GEMINI_MODEL','LLM_PROVIDER','ENABLE_LIVE_LLM','COMPOSE_FILE','COMPOSE_ENV_FILES','COMPOSE_PROJECT_NAME')
foreach ($name in $providerVariables) {
  Remove-Item -LiteralPath ('Env:' + $name) -ErrorAction SilentlyContinue
}

if (Get-Command docker-compose -ErrorAction SilentlyContinue) {
  $composeCommand = 'docker-compose'
  $composePrefix = @()
} else {
  $composeCommand = 'docker'
  $composePrefix = @('compose')
}
& $composeCommand @composePrefix -f docker-compose.yml -p kahiye-smoke config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Compose config failed' }
& $composeCommand @composePrefix -f docker-compose.yml -p kahiye-smoke up --build -d
if ($LASTEXITCODE -ne 0) { throw 'Compose startup failed' }

$healthy = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  try {
    $health = Invoke-RestMethod -Uri 'http://localhost:3000/api/health' -TimeoutSec 3
    if ($health.status -eq 'ok' -and $health.app -eq 'kahiye') { $healthy = $true; break }
  } catch { }
  Start-Sleep -Seconds 2
}
if (-not $healthy) { throw 'Health endpoint did not become ready' }
$root = Invoke-WebRequest -Uri 'http://localhost:3000/' -TimeoutSec 5
if ($root.StatusCode -ne 200 -or $root.Content -notmatch 'Kahiye') { throw 'Wrong root application' }
$caps = Invoke-RestMethod -Uri 'http://localhost:3000/api/capabilities'
if (-not $caps.local -or $caps.live.enabled) { throw 'Expected zero-key local mode' }
& $composeCommand @composePrefix -f docker-compose.yml -p kahiye-smoke ps
```

The HTML title check detects obvious wrong-server responses; it does not prove mounted UI. The browser workflow test below must assert interactive controls and full completion. If port 3000 is occupied, identify and intentionally stop only the conflicting task or run the smoke test on another machine; do not silently validate a different port/app.

Also verify the evaluator's literal command in a terminal, with the smoke container stopped first:

```powershell
& $composeCommand @composePrefix -f docker-compose.yml -p kahiye-smoke down
# If legacy binary is available:
docker-compose up
# Otherwise test/document the equivalent installed Compose plugin:
# docker compose up
```

Never claim both binaries were tested if only one is installed. Docker uses `build:` on a fresh checkout when no image exists. A startup command without `--build` is not a substitute for rebuilding changed source during development.

### 3.2 Source and browser checks

Run from the smoke clone, with the application listening on port 3000. Each native-command exit code must be checked; PowerShell's ErrorActionPreference does not automatically turn all native failures into exceptions.

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
npm run schemas:generate
if ($LASTEXITCODE -ne 0) { throw 'Schema generation failed' }
git diff --exit-code -- schemas
if ($LASTEXITCODE -ne 0) { throw 'Committed schemas are stale' }
npm run fixtures:verify
if ($LASTEXITCODE -ne 0) { throw 'Fixture validation failed' }
npm run typecheck
if ($LASTEXITCODE -ne 0) { throw 'Typecheck failed' }
npm test
if ($LASTEXITCODE -ne 0) { throw 'Tests failed' }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
npm run count:custom
if ($LASTEXITCODE -ne 0) { throw 'Custom logic count below requirement' }
npm run smoke
if ($LASTEXITCODE -ne 0) { throw 'HTTP smoke failed' }
npx playwright install chromium
if ($LASTEXITCODE -ne 0) { throw 'Browser installation failed' }
$env:BASE_URL = 'http://localhost:3000'
npm run test:e2e
if ($LASTEXITCODE -ne 0) { throw 'Workflow tests failed' }
git status --short
```

`playwright.config.ts` reads BASE_URL; when it is provided it must test that already running server, not start a second one. Synthetic snapshots/reports are gitignored. Browser binary installation is a testing prerequisite only, never an evaluator startup dependency.

### 3.3 Required smoke and line-count script behavior

`scripts/smoke.mjs` uses Node fetch to assert root 200/Kahiye title, `/api/health` and `/healthz`, local capabilities, static assets returning correct content types, JSON 404 for unknown API routes, and a no-key local `/api/correct` proposal. It must reject unexpected status/body and exit nonzero. It must not print request contents, keys or full case data.

`scripts/count-custom-lines.mjs` enumerates only tracked `.ts`, `.tsx`, `.js`, `.mjs` implementation files in `lib/engine`, `lib/parsing`, `lib/readback`, `lib/export`, `lib/adapters`, `src/app`, `src/components`, and `src/voice`. Exclude generated schemas, fixtures, tests, config, dependencies, build output and the counting script itself. Count nonblank non-comment code lines using a TypeScript scanner or equivalent block-comment-aware parser; print totals per module and fail if total ≤300. A line count is a lower-bound guard, not proof of originality or useful behavior; manually inspect the counted logic. Do not pad files to pass.

`scripts/verify-fixtures.ts` validates schemas, source/person references, unique IDs, script utterance references, survivor/context separation, and seed expansion. It derives expected checks through real engine functions and compares to the separate oracle; never assigns derived results from expectations.

### 3.4 Manual release checks

| Check | Evidence to record |
|---|---|
| Real mic intake and spoken correction | Browser/OS, actual utterance, target mutation and transcript source; synthetic identities only |
| Hindi TTS and highlighting | Voice name/language, sentence highlight, stop/correction loop; fallback if absent |
| Noisy/denied/unsupported voice | Explicit error plus preserved editable text; no dead workflow |
| Runtime offline | Block external internet after build while keeping localhost; complete typed/fixture flow |
| Zero persistence | DevTools storage inspection, clear/reset behavior, no case data in logs/network local path |
| Outputs | Corrected relationship, conflict/missing-doc warnings and draft label survive copy/print |
| Benchmark | Recorded trials, raw timings, fallbacks and correction actions; no claimed statistical proof |
| Public repo | Signed-out visibility, tested commit SHA, no secrets in tracked files/history |

## 4. Coding Standards and Anti-Patterns

### 4.1 AI-assisted coding discipline

For each phase, use the exact document sections as input, name the permitted modules, implement one vertical slice, run its focused tests, inspect the diff, then commit a meaningful checkpoint. Do not ask a coding agent to “build everything” without a contract. No sub-agent delegation is required by this plan.

Before declaring a phase done, report: changed behavior, tests actually run, failures/limitations, and remaining gate. Never substitute screenshots or an LLM explanation for executed checks. Keep secrets out of prompts and commits. Do not log full provider responses to debug parsing.

### 4.2 Implementation rules

- TypeScript strict mode; strict schemas at all external boundaries. No `any` used to skip unknown model-output checks.
- Pure functions for parsing/rules/reducer/templates; inject reference date and ID source for deterministic tests.
- No in-place state mutation, deep full-state merges from a provider, array-index identity, or generic unvalidated JSON Patch paths.
- No module-level access to `window` in shared/server imports. Detect Web Speech support inside client controllers.
- No missing-key startup exceptions; lazy provider initialization only after live routing is allowed.
- No generic “Mark all verified” action. Keep availability, acceptance, inspection and legal authority separate.
- No localStorage/sessionStorage/IndexedDB case persistence, hidden autosave or PII logs.
- Never turn a selected provisional name into proof that documents agree. Never omit people to satisfy the checklist.
- Avoid duplicated name/relationship copies in independent components or export state; derive from the canonical revision.
- All async callbacks carry epoch/generation/revision guards. Abort is useful but not a sufficient stale-result defense.
- Hindi script and export always preserve unknown/conflicted status. No arbitrary translation of names or invented legal text.

### 4.3 UI completion audit

Every visible button must have a registered, tested action or be visibly disabled with an explanation. No `onClick={() => {}}`, placeholder alert, `href="#"`, fake success toast, hardcoded metrics or inactive “coming soon” primary workflow. Conditional components must be mounted in the navigation path and exercised by a workflow test.

Provide stable test IDs for `workspace`, `mode-badge`, `dictation-input`, `mic-start`, `proposal-apply`, `issue-panel`, `readback-play`, `dictate-fix`, `export-copy`, `clear-case`, `fixture-picker`, and `benchmark-mode`. Tests assert effects (state/output), not merely element existence. External source links must use verified URLs; local docs links must resolve. Clipboards, mic permissions, TTS and provider errors each get an explicit useful fallback.

### 4.4 README completion checklist

Explain purpose/audience, exact startup command and URL, no-key behavior, optional env configuration, supported/tested browser, Wispr compatibility boundary, actual voice/TTS limitations, deterministic grammar examples, synthetic scenarios, privacy/reset behavior, commands/tests and limitations. Include architecture/docs links, the public repository, and optional demo/video/deck links only when they exist. Do not create dead placeholders presented as working links.

## 5. Stop Conditions and Submission Preflight

Release blockers: no-key boot failure, wrong root screen, missing full workflow, no verified real voice path, silent wrong-person correction, stale output, hidden unresolved issues, leaked cross-case data, or fabricated benchmark results. Fix these before polishing.

The hackathon requires code, a public/unlisted video of at most three minutes, and a text-readable PDF pitch deck; hosting is optional. Keep a separate final checklist with the exact tested repository commit and working artifact URLs. Submission is permitted once. Confirm every required artifact is present before submitting; this plan does not authorize pretending docs alone are the MVP.
