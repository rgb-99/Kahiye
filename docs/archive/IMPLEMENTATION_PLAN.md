# Kahiye: Repair and Completion Plan After Code Audit

Implementation status, 30 November: WP1–WP5 core repairs and automated WP6 verification, including fresh GitHub clone/Docker startup, are implemented. See [verification evidence](../VERIFICATION.md) for actual results and the remaining physical-speech check. Live LLM and native Wispr API integration remain explicitly optional/deferred; [Wispr integration](../WISPR_INTEGRATION.md) documents the working desktop path and approval-gated API.

Baseline: teammate application `f8a8389` · 30 November 2026, approximately 16:30 IST.
Evidence: [Technical Audit](./TECHNICAL_AUDIT.md), [domain results](./audit-baseline/AUDIT_DOMAIN_RESULTS.json), [browser results](./audit-baseline/AUDIT_BROWSER_RESULTS.json).

## 1. Decision

**Continue the existing implementation. Fix silent record errors and false readiness before adding features.** Docker, UI, local parsing, evidence display and output are already valuable foundations. Do not migrate frameworks, rename every module to match an aspirational tree, or rewrite the visual design tonight.

The six-stage greenfield EXECUTION_PLAN is now a reference, not the current task order. This plan supersedes its implementation sequencing for the existing code. Domain rules and product safety invariants still apply.

Engineering target: core fixes by 20:00 IST, verification/freeze by 20:45–21:00, leaving time for the required video, pitch PDF and link checks. Target submission at 23:00, before the 23:59 deadline. These are timeboxes, not promises that testing can be skipped.

The work-package ranges total roughly 3 hours 45 minutes to 5 hours. The upper end would finish around 21:30 and leave less artifact time; review scope by 19:30 and defer optional fuzzy-ranking polish/live integrations rather than consume the final verification buffer. Reserve the last 45–60 engineering minutes for WP6 regardless of feature progress.

## 2. Ordered Work Packages

### WP1 — Parser and Correction Safety (35–45 minutes)

Files: `src/domain/workflow.ts`, `src/Workspace.tsx`, `tests/workflow.test.ts`, new focused parser tests.

1. Match Applicant/Deceased labels explicitly; if they conflict with selected intake section, return a targeted clarification with a switch-section action. Never use section as an override for an explicit different role.
2. Replace catch-all name parsing with full-consumption parsing of supported labeled fields. Reject malformed negative/out-of-range age and unknown trailing clauses. Preserve original text and unmatched fragments.
3. Make nonempty clarifications prevent compound Apply. Keep a clear message and transcript until the operator resolves it. Do not silently apply a recognized prefix.
4. Add correction intent independent of section, with selected person ID. Direct Read back and Continue-to-readback must share one entry action.
5. Add targeted person-field updates for survivor name/age/DOB and explicit confirmed clearing. Missing property means unchanged; null means deliberately clear. Add before-value preconditions.

Acceptance: A06–A09, A22, B02, B03, B06 pass; baseline tests stay green. Wrong-tab input cannot mutate applicant. Clear-age behavior is visible in preview. Duplicate-name selection remains mandatory.

### WP2 — Evidence and Readiness Integrity (50–65 minutes)

Files: `src/domain/caseState.ts`, `src/domain/workflow.ts`, `src/domain/review.ts`, relevant form controls.

1. Extend document metadata with accepted category, subject ID, target links and reviewed-fact fingerprint. Keep backward compatibility with existing fixtures through explicit migration defaults that require review where facts are not bound.
2. Replace “some inspected item of type X” with a target-specific predicate: correct person, permitted or desk-accepted category, relevant observation/fact binding, current review and no unresolved material conflict.
3. On changes to applicant/deceased identity or address, invalidate dependent evidence and declaration/signatory review. Preserve unrelated photos and other people's documents. A genuinely new applicant needs explicit reassignment, not quiet in-place identity replacement.
4. Add missing required survivor age/relationship checks. Support approximate ages without invented DOB; uncertainty at the under-18 boundary needs review.
5. Add per-minor representative identity/relationship and authority/signature review fields. Existing generic confirmations cannot automatically satisfy a newly added/changed minor.
6. Invalidate family completeness for changed identity, membership, relation, inclusion or life-status. Use section/family hashes or an equivalent dependency revision; no untethered boolean approval.
7. Derive readiness only from current facts/checks/acknowledgements; preserve incomplete draft export.

Acceptance: A10–A15 pass. Positive adult complete fixture still reaches prepared status. Changing an address reopens only its evidence/checks. Read-back acknowledgement alone cannot resolve an evidence or minor-authority question.

Do not loosen domain requirements to make fixtures look complete. Do not introduce Aadhaar-only acceptance or automatic guardianship.

### WP3 — Hindi Review and Reliable Voice Loop (35–45 minutes)

Files: `src/domain/review.ts`, `src/voice.ts`, `src/Workspace.tsx`, extracted small template module if needed.

1. Map rule/issue reason codes to H01–H16 Hindi templates from DOMAIN_RULES. Eliminate English questions from the spoken pending section; preserve names and explain unresolved document spellings.
2. Format dates as spoken day/month/year; nulls become questions, not literal placeholders read as facts.
3. Add a prominent Dictate Fix action that stops audio, selects correction context and focuses input. Use selected-person context for Hindi corrections when Latin names cannot be resolved. Curated aliases may assist but cannot pick an ambiguous entity.
4. Split playback into sentences and highlight the active sentence. Keep whole-section acknowledgements tied to content hashes. Word-boundary highlight remains optional.
5. Track actual input origin per final chunk and subsequent manual modifications; clicking the microphone must not permanently mark later typed text as voice. Stop capture before TTS and retain existing generation guards.
6. Perform a real short Hindi/English microphone capture and correction on the demonstration device now. Confirm Hindi voice availability. Use the already implemented operator-read fallback honestly if unavailable; solve the demo device setup before recording video.

Acceptance: A16, A21, B03, B13 pass; B11/B12/B15/B17 remain green. Record real mic/TTS results separately from mocks. Voice-first claim requires an actual voice-entered case fact and correction, not a fixture button.

### WP4 — Domain Coverage and Useful Preparation Packet (35–50 minutes)

Files: `src/domain/fixtures.ts`, `src/domain/caseState.ts`, `src/domain/review.ts`; add `src/domain/domainFixtures.ts` and JSON seed files only if useful.

1. Add context-only/deceased family records and explicit classification, without counting them in current survivor rows. Preserve uncertain timing for desk review rather than adjudicating entitlement.
2. Add the three DOMAIN_RULES v1.1 fixtures with separate input facts and expected-answer data. Keep original A/B/C as regression fixtures. Include minor, changed address, five members and predeceased child.
3. Add bounded Levenshtein/curated spelling-variant ranking; distinct material vs possible-variant reason codes. Never equate Kumar/Chand or auto-merge people.
4. Expand output to useful English/Hindi preparation drafts from DOMAIN_RULES, mapped supported fields and explicit blanks for uncollected fields. Retain all unresolved issues in full copy/print.
5. Keep declaration labels honest: preparation draft with applicable official format/signatures to be verified. No copied legacy legal clause represented as current portal wording.

Acceptance: A23/A24 pass; all new fixture invariants pass; original name-conflict and missing-ID output tests remain green. Five living rows plus context-only Ravi produce five survivor rows, not six. Pooja's correction changes only the selected relationship.

If the deadline compresses, prioritize the family/minor model and proper draft output over elaborate fuzzy ranking. Exact unequal-name detection already protects against silent identity merging; fuzzy ranking improves usability but must not consume correction-safety time.

### WP5 — Honest Benchmark and Runtime Capabilities (25–35 minutes)

Files: `src/Workspace.tsx`, `server.mjs`, `.env.example`, `.gitignore`, `.dockerignore`, README.

1. Reveal the source packet and start timer in the same action. Keep ground truth separately for scoring. Case B must specify the correction truth through the scripted applicant response, not only the erroneous initial intake.
2. Require a reviewed, meaningful packet to finish; allow correctly incomplete cases, reject empty preparation. Report abandoned/failed trials separately.
3. Count corrective events separately from normal intake, track typed fallback even after voice use, and manually score unique issue IDs with discovery actor. Do not claim an accuracy percentage from three rehearsals.
4. Preserve equal task/review conditions across Standard/Typed/Spoken. Standard uses static checklist but not automated answers.
5. Make capabilities honest and runtime-driven: local remains default; distinguish “no key” from “live integration not implemented/disabled.” Add `/api/health` alias and JSON API 404s without expanding architecture unnecessarily.
6. Exclude `.env.*` except `.env.example` from Git/Docker contexts. Keep secrets server-side. Update README with actual supported grammar, limitations and test commands.

Acceptance: B04/B05/B13 pass. An empty trial cannot record a preparation result. A fully typed transcript following an empty mic session is not labeled spoken. API health works and Docker remains keyless.

### WP6 — Regression, Submission Freeze and Optional Work (45–60 minutes)

1. Convert each repaired audit expectation into a focused automated regression test. Retain the audit scripts as integration checks; refresh result JSON only with actual reruns and record the tested commit.
2. Run baseline unit/browser tests, build, schema generation, expanded domain/browser probes, and new fixtures.
3. Repeat Docker build/start with no `.env` or keys from a fresh clone of the final pushed commit. Confirm root/health/assets and full local workflow.
4. Recheck no external calls for typed local mode, storage/reset behavior, print warnings, invalid/stale proposals and unsupported-speech fallback.
5. Record physical mic/TTS/Wispr checks in `docs/VERIFICATION.md`; neither mocks nor a Playwright green run are substitutes.
6. Freeze app changes and update README/demo instructions. Prepare the ≤3-minute YouTube demo and text-readable pitch PDF, then verify all submission links signed out.

Optional only after release gates pass: real LiveLLMAdapter plus selected provider API, safe server configuration, model schema checks, timeout/fallback and explicit opt-in. The app need not require a live model to satisfy the prototype. If implemented, do not expose an unauthenticated public paid endpoint; preserve the local contract.

Do not build extra stateless APIs solely to match a diagram if local correctness still fails. If those endpoints/live adapters remain deferred, update the implementation status clearly rather than claiming full TRD completion.

## 3. Dependency Order and Parallel-Safe Boundaries

WP1 and WP2 define the mutation/schema contracts used by later work. WP3 depends on current issue reason codes and acknowledgement semantics. WP4 depends on the schema extension. WP5 input accounting depends on WP3. WP6 runs on the integrated final state.

For human teammate coordination, assign file ownership before simultaneous edits: domain/reducer owner, UI/voice owner, fixture/output owner. Avoid two people changing `workflow.ts` or `Workspace.tsx` at once. Commit small tested slices; fetch before pushing; no force-push over teammate work. This plan does not require agent delegation.

## 4. Fix Acceptance Matrix

| Work | Audit evidence | Non-regression obligation |
|---|---|---|
| Role/full-consumption parsing | A06–A09, B02 | Unseen supported names still work; transcript retained on rejection |
| General edit/clear | A22, B06 | No remove/re-add identity workaround; document links preserved |
| Review invalidation | A10, A13, A14 | Only dependent evidence reopens; undo monotonic |
| Minor/age/category checks | A11, A12, A15 | Alternative ID supported; positive complete adult case works |
| Hindi and correction entry | A16, A21, B03 | Ambiguous person remains a clarification; no wrong-name phonetic mutation |
| Fuzzy taxonomy/context model | A23, A24 | Material name conflict persists; survivor count excludes context |
| Benchmark | B04, B05, B13 | Start conditions equal; incomplete valid outcomes permitted |
| Existing working features | A01–A05, A17–A20, B01, B07–B12, B14–B17 | Preserve original nine passing tests and these audit passes |

The audit scripts include known missing-feature expectations; a failed expectation is not automatically a unique production bug. Scope each fix using the associated audit finding before changing code.

## 5. Exact Retest Commands

```powershell
npm ci
npm run typecheck
npm test
npm run build
node scripts/generate-schemas.mjs
git diff --exit-code -- schemas/proposal.schema.json
$env:PLAYWRIGHT_CHANNEL='msedge'
$env:PLAYWRIGHT_PORT='3012'
npm run test:e2e
docker compose -p kahiye-audit up --build -d
node scripts/audit-domain.mjs
node scripts/audit-browser.mjs
docker compose -p kahiye-audit ps
```

Check every native-command exit code in automated scripts; do not let a later successful `git status` mask an earlier failing audit. On hosts without npm on PATH, use the documented Node/npm installation or the same temporary runner used for this audit; do not replace the lockfile with a different package manager's resolution.

The current audit scripts pin their baseline label to `f8a8389`. When fixing code, update result metadata to the actual tested commit (and dirty-state marker if relevant) before treating regenerated JSON as new evidence. Do not overwrite the initial findings without retaining the baseline audit document.

## 6. Completion Definition

Submission-ready means no known wrong-role or malformed-fact commit, no false-ready minor/evidence cases, current acknowledgements/output, complete local workflow, verified real voice correction, accurate benchmark labels and successful clean Docker boot. It does not mean every future architecture endpoint, full OCR, production storage or legal eligibility engine exists.

The current audit delivered evidence and a plan only. Application changes listed here remain to be implemented and retested.
