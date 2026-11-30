# Kahiye: Teammate Build Audit

Audit date: 30 November 2026, approximately 16:15–16:30 IST.
Reviewed application commit: **`f8a8389`**, including implementation commit `4ebc99f`.
Scope: inspect the teammate build, execute baseline and adversarial tests, assess progress, and plan repairs. Application source was not changed during this audit.

## 1. Verdict

**A substantial, runnable local prototype exists. It is not yet submission-ready because record correctness and readiness validation have reproducible defects.** Keep the existing interface and working infrastructure. Do not restart with another framework or spend the remaining time on a directory-only rewrite.

The production Docker app successfully starts at `http://localhost:3000`, with no `.env` or API keys, and serves the actual interactive workspace. Existing tests pass. The main remaining risks are false preparation-ready states, permissive parsing, incomplete Hindi/document output, unreliable benchmark measurement and missing newer domain scenarios.

## 2. Executed Verification

| Check | Result | Evidence / boundary |
|---|---|---|
| Fetch and compare GitHub | PASS | Local clean checkout fast-forwarded from `5392aa7` to `f8a8389` |
| Locked dependency installation | PASS | `npm ci`, using temporary npm runner because host npm was absent |
| Package audit during install | PASS at execution time | Installer reported zero known vulnerabilities; not a security certification |
| Existing domain tests | **5/5 PASS** | `node node_modules/vitest/vitest.mjs run` |
| TypeScript check | PASS | `node node_modules/typescript/bin/tsc --noEmit` |
| Production Vite build | PASS | 333.55-kB JS, 101.77-kB gzip; dependency comment-annotation warnings only |
| Existing browser tests | **4/4 PASS** | Installed Edge, production server on audit port 3012 |
| Docker build/start | PASS | `docker compose -p kahiye-audit up --build -d` |
| Container health | PASS | `healthy`, host/container port 3000, runtime UID 1000 |
| No-secret runtime | PASS | `/app/.env` absent; OpenAI/Gemini environment values absent |
| Root and `/healthz` | PASS | HTTP 200, interactive Kahiye UI and health JSON |
| Generated proposal schema | PASS | Regeneration produces no tracked schema change |
| Added domain probes | **9 PASS / 15 failed expectations** | 24 probes; raw results in [AUDIT_DOMAIN_RESULTS.json](./audit-baseline/AUDIT_DOMAIN_RESULTS.json) |
| Added browser probes | **11 PASS / 6 failed expectations** | 17 probes; raw results in [AUDIT_BROWSER_RESULTS.json](./audit-baseline/AUDIT_BROWSER_RESULTS.json) |
| 360px layout | PASS on exercised screen | No horizontal overflow; desktop/mobile screenshots visually inspected |
| Local flow with external browser requests blocked | PASS | Fixture checks and output still usable; localhost remains accessible |
| Browser storage / reload | PASS for inspected localStorage/sessionStorage and reload | Both empty; refreshing clears case; not forensic memory/provider-retention verification |
| Text injection | PASS on exercised payload | HTML-like name rendered as text, no event-handler execution |
| Mock speech lifecycle | PASS for duplicate finals, stale callback after clear, Hindi playback cancellation | These are synthetic events, not a physical microphone test |
| Real microphone / Wispr / actual Hindi TTS | **NOT VERIFIED** | Headless Edge had no usable Hindi voice initially. A physical demonstration-device check is still required |

The expanded checks total **41 expectations: 20 pass, 21 fail**. Some failures are missing requirements and some reproduce the same defect at two layers; this is not a count of 21 independent bugs or a statistical accuracy score.

Environmental failures were separated from product failures: Docker Desktop initially was stopped, and sandboxed browser startup could not communicate with its server. After starting Docker and running browser tests with the required local access, both succeeded. Initial custom-test selector errors were corrected before saving the final results. No application code was changed to obtain these results.

This was a clean fast-forwarded checkout with a clean dependency installation, not a separate second Git clone. Docker built from the reviewed source before audit scripts were added. The actual `docker compose` binary was tested; legacy `docker-compose` was not independently verified.

## 3. Progress Against the Planned MVP

| Capability | Status | What works / what remains |
|---|---|---|
| Public repository, README, Docker, port 3000, zero-key boot | Working | Packaging is functional; env documentation and ignore rules need hardening |
| Four-step operator workspace | Working foundation | Mounted screens, forms, roster, issue queue, output; correction navigation has a bug |
| Local intake | Partial | Explicit English labels and bounded patterns work; wrong-role and malformed-field parsing need repair |
| Guided input | Partial | Applicant/deceased/member/document/detail entry exists; no reliable clear-field or general survivor edits |
| Scoped patches and undo | Mostly working | Explicit Apply, atomic clone, epoch/revision rejection and undo; unresolved mixed inputs still partially apply |
| Checklist and evidence | Partial | R01–R08-like checks and per-person evidence exist; insufficient acceptance/binding/minor rules allow false readiness |
| Discrepancy detection | Partial | Same-subject unequal strings grouped; no fuzzy/phonetic variant taxonomy |
| Hindi review | Partial | Identity/family sentences and browser TTS hook exist; pending questions are largely English; ISO dates; whole-section highlighting |
| Read-back approval | Partial | All read-back flags clear on Apply; family-completeness flag does not clear on relationship changes; no content hashes |
| Declaration and field export | Partial | Full packet copy/print retains warnings; declaration is a short placeholder-style note, not the planned detailed bilingual preparation draft |
| Synthetic examples | Partial | Original A/B/C are implemented; new DOMAIN_RULES domain-01/02/03 and predeceased context are absent |
| Benchmark | Partial and currently unreliable | Fresh trial shell, timer and manual errors count; invalid completion, answer-key and input-origin issues |
| Live AI adapters | Not implemented | `/api/extract` always returns 503; no provider selection, configuration or adapter interface |
| Expanded APIs | Not implemented | Only `/healthz`, `/api/capabilities`, and disabled extraction route; newer system-design endpoints absent |
| Test coverage | Foundation exists | Nine baseline tests pass; expanded audit reveals untested failure paths |

The code contains approximately **1,079 nonblank, non-line-comment TS/TSX lines excluding the 54-line fixture module** (1,133 including it), plus server/CSS. This is a rough source count, includes types/UI markup, and is not a proof of authorship. There is plainly substantial custom implementation beyond a lightly modified template; line padding is unnecessary.

## 4. Priority Findings and Reproductions

Severity: P1 = fix before submission/demo because it affects correctness or a core claim; P2 = meaningful missing behavior or reliability gap. None of these tests demonstrates government acceptance or determines legal entitlement.

### F01 — P1: Verified evidence survives changes to the facts it supposedly verifies

**Evidence:** A13, A14. `src/domain/review.ts:19` accepts any `operator_reviewed` document of the selected type. `src/domain/workflow.ts:196` and the details branch replace facts without invalidating dependent evidence/desk review.

Reproduce with the complete-case builder in `scripts/audit-domain.mjs`: establish reviewed identity/address documents without observation values, then change the applicant name or current address. Re-acknowledge the read-back. **Actual: Prepared for operator review.** Old evidence and signatory confirmations remain sufficient for a new identity/address.

Fix: bind review to explicit person/target and observed fact version or fingerprint. Name/address changes must invalidate dependent checks unless matching evidence is explicitly re-reviewed. Separate correcting a name from replacing the applicant. Retain unrelated evidence.

### F02 — P1: Minor and missing-age safeguards do not exist

**Evidence:** A11, A12. `src/domain/review.ts:48` checks DOB/age contradictions only when DOB exists; there is no minor representative or missing survivor-age check. Generic global signatory confirmation can clear the case.

Reproduce: complete adult fixture with all required evidence, replace daughter age with 16 and leave representative data absent. **Actual: prepared.** Repeat with age omitted: also prepared, with no targeted missing-age question.

Fix: add known-age/unknown-age preparation requirements and per-minor representative/signatory review. Keep authority unconfirmed until specifically reviewed. Do not invent a minor ID exemption or legal guardianship.

### F03 — P1: Explicit role labels are ignored in favor of the selected tab

**Evidence:** A07, B02. `src/domain/workflow.ts:98–104` matches both applicant and deceased prefixes and then sets `role:section`.

Reproduce in Applicant: enter `Deceased: Wrong Role Person`, preview. **Actual: applicant update offered.** This is reproduced in the actual UI, not only a constructed state.

Fix: parse explicit label, reject/clarify if it conflicts with section, and use explicit entity targets for corrections. UI may offer switching to Deceased; never silently reinterpret the role.

### F04 — P1: Malformed metadata becomes a confirmed name

**Evidence:** A08, A09. `personFieldsFrom` at `src/domain/workflow.ts:81` accepts its entire fallback match as a name.

`Applicant: Asha Sen, age: -5` proposes name `Asha Sen, age: -5`; extra narrative after age is similarly swallowed into the name. Schema validation cannot catch it because it is a nonempty string.

Fix: fully consume known labeled fields, reject malformed age/date clauses, retain unmatched fragments, and prevent unresolved compound input from being silently committed.

### F05 — P1: Mixed valid and ambiguous instructions partially apply

**Evidence:** A06. `applyProposal` parses operations but does not reject nonempty `clarifications`; UI enables Apply whenever any operation exists (`Workspace.tsx:268`).

Reproduce: valid Pooja relationship correction on one line and an unresolved removal on the next. **Actual: relationship applies and source is recorded although part of the instruction was not understood.** It is visible in preview, but violates the specified atomic/clarify contract and can discard unresolved intent from the working editor.

Fix: disable compound Apply until clarified, or provide an explicitly separate “apply selected understood changes and retain unresolved text” workflow. The simpler deadline-safe option is whole-proposal rejection until clarification.

### F06 — P1: Relationship changes leave family completeness acknowledged

**Evidence:** A10. Relationship branch at `workflow.ts:225` clears read-back later but not `familyAcknowledged`; packet declaration uses that boolean.

Fix: invalidate family completeness on relationship, membership, life-status, identity or disputed-inclusion changes. Bind it to a family-content hash rather than an untethered boolean. Section acknowledgements need equivalent dependency tracking.

### F07 — P1: Read-back fails the plain-Hindi core requirement

**Evidence:** A16. `review.ts:114` places English checklist labels/questions into the Hindi speech text. Missing ID and permanent-address prompts are therefore not conversational Hindi.

Fix: reason-code-to-Hindi templates from DOMAIN_RULES, Hindi date formatting, plain missing/unknown/conflict wording, and correctly voiced relationship phrases. Keep original names unchanged. Use sentence-level utterances/highlights instead of speaking an entire multi-sentence section as one unit.

### F08 — P1: Correction entry depends on how the operator navigated

**Evidence:** B03. `Workspace.tsx:173` changes only step. Clicking Continue from Check selects the members section, but clicking Read back directly retains Applicant.

Reproduce: load Case B, click Read back navigation, type the documented Pooja correction. **Actual: needs clarification/no operation.** Selecting Surviving family manually makes it work.

Fix: explicit Dictate Fix action that chooses a correction intent and target; do not infer correction parsing from an unrelated prior intake tab. Consistent navigation/focus behavior for all entry paths.

### F09 — P1: Benchmark can record invalid success and mislabeled input

**Evidence:** B04, B05, B13. `Workspace.tsx:213,238,359`.

- Empty case → Prepare → Finish trial is allowed. This can produce a near-zero preparation time without preparing anything.
- Fact packet is available before Start, so source-reading time is excluded.
- Case B packet supplies the wrong “daughter” value and no separate correct “sister” truth needed for a valid correction task.
- After an empty microphone session, manually typed text remains `Browser voice` because input-origin state is sticky. It can be scored as dictation.
- “Correction effort” is a revision/action count including ordinary intake, not corrective actions. Errors are arbitrary manually entered totals without unique issue attribution.

Fix: start on source reveal, separate source packet and answer key, require documented terminal review/packet outcome, record actual input segments and manual modifications, distinguish correction events, and deduplicate manually scored error IDs. Incomplete-but-useful drafts may finish; empty work may not.

### F10 — P2: Existing survivor facts cannot be edited generally; clearing is ineffective

**Evidence:** A22, B06. Operations offer person edits only for applicant/deceased and relation-only survivor correction. Guided blank optional values become `undefined`, and reducer updates only supplied values.

Reproduce: enter applicant age 46, clear Age in guided form, preview/apply. **Actual: 46 returns.** Survivor age correction is unsupported, inviting remove/re-add workarounds.

Fix: explicit `set_person_field` and confirmed `clear_field` operations with stable ID, source and old-value preconditions. Add corresponding guided controls and bounded voice syntax. Never confuse omitted field with intentional null.

### F11 — P2: Evidence category and target acceptance are too coarse

**Evidence:** A15. Any label, including a lunch receipt, can satisfy identity if categorized as identity and marked inspected. No supported-category/desk-acceptance decision exists.

Fix: explicit supported evidence category, subject, target links and acceptance review. Inspection is not acceptance or authenticity. Preserve identity alternatives; no Aadhaar-only gate.

### F12 — P2: Hindi name resolution and fuzzy taxonomy are absent

**Evidence:** A21, A23. Devanagari `पूजा महेश की बेटी नहीं, बहन है` does not resolve Latin fixture names. Comparison at `review.ts:92` only tests normalized equality; no Levenshtein/curated phonetic classification exists.

Fix: selected entity context plus verified aliases for correction; conservative fuzzy ranking only for comparisons. Do not mutate the nearest name. Cross-script ambiguity must ask a question. Material Kumar/Chand conflicts must remain material regardless of similarity.

### F13 — P2: New domain scenarios and declaration/field coverage are missing

**Evidence:** A24 and source inspection. Existing fixtures are original PRD A/B/C, not DOMAIN_RULES domain-01/02/03. There is no life-status context, predeceased child, minor representative model, or current/permanent evidence-target separation. `packetFor` emits a short declaration note and subset of fields, not the planned bilingual preparation templates and mapped blanks.

Fix: additive domain schema changes and new seed expander; preserve existing regression fixtures. Keep context-only relatives separate from survivors; do not calculate legal entitlement. Populate original preparation templates with truthful blanks and unresolved issues; do not call them current official portal declarations.

### F14 — P2: Optional integrations and HTTP contracts remain unfinished

`/api/health`, `/api/correct`, `/api/validate`, `/api/render-hindi` return HTML 404; capabilities are `{local:true,live:false}` rather than the planned detailed contract; extraction returns 503 regardless of keys. The UI banner is hardcoded and not runtime capability-driven.

This is a documentation/feature gap, **not a no-key boot failure**. Live adapters are lower priority than local correctness. Either implement narrowly with safe configuration/timeouts or explicitly defer them and keep README/product claims accurate. Public hosting should keep paid endpoints disabled without proper access control.

Additional packaging hardening: `.gitignore` and `.dockerignore` exclude `.env` but not `.env.*`, so a later `.env.local` could be committed/copied inadvertently. No actual exposed secret was found or printed during this audit.

## 5. What Already Works and Should Be Preserved

- Real container build, non-root runtime, port 3000 and main UI; no framework replacement needed.
- Useful desktop/mobile layout and mounted four-step workflow.
- Explicit proposal preview/apply, snapshot-based undo and rejection of old case/revision proposals.
- Actual document conflicts remain visible in full export; applicant spelling preference does not clear them in tested Case A.
- Missing ID remains attached to its survivor; “available tomorrow” does not imply reviewed evidence.
- Duplicate first-name ambiguity is not auto-resolved in tested English correction.
- Print output retains missing-evidence and draft notices.
- No localStorage/sessionStorage case persistence observed; reload and clear reset state.
- Duplicate recognition-final and stale-after-clear callbacks are guarded in mocked tests; playback cancels before a correction preview.

## 6. Reproduction and Limits

```powershell
node node_modules/vitest/vitest.mjs run
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build
$env:PLAYWRIGHT_CHANNEL='msedge'
$env:PLAYWRIGHT_PORT='3012'
node node_modules/@playwright/test/cli.js test --reporter=line
docker compose -p kahiye-audit up --build -d
node scripts/audit-domain.mjs
node scripts/audit-browser.mjs
```

The audit scripts intentionally return exit code 1 while required expectations fail. They are separate from the teammate's existing `npm test` suite and produce the JSON evidence files. Browser script defaults to `http://127.0.0.1:3000`; override with `AUDIT_BASE_URL`. It uses installed Edge. Its ASR/TTS mocks are explicitly labeled; do not cite them as real speech validation.

Screenshots are local test artifacts under `test-results/audit/` and are excluded from Git. The active audit container can be stopped with `docker compose -p kahiye-audit down`; do not stop unrelated teammate containers.

Further work: actual mic/accent/latency check, real Hindi voice availability, Wispr insertion behavior, broader accessibility checks, bounded-load performance, and retesting the final fresh clone after fixes. Existing green tests are necessary but insufficient evidence of submission readiness.

The concrete repair sequence and acceptance gates are in [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md).
