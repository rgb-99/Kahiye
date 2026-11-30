# Kahiye — Product Requirements Document

**Speak the Details. Prepare with Clarity.**

Version: 1.0 · Prepared: 30 November 2026 · Owner: Product / Engineering

Delivery: Round 2 working prototype, submission deadline **30 November 2026, 11:59 p.m. Asia/Kolkata**. This document specifies the build; it does not claim that the application, tests, deployment, or user research already exist. Pitch deck and video production are deferred.

## 1. Executive Summary & Problem Statement

Kahiye helps service desk operators prepare Surviving Member Certificate applications during in-person appointments with bereaved families in North-West Delhi. The operator captures short spoken sections, checks structured facts against document observations and a sourced checklist, reads the record back in conversational Hindi, corrects mistakes, and produces a preparation packet.

The hard problem is preserving meaning across three imperfect representations: what the family says, what documents say, and what administrative fields require. A polished transcription alone cannot distinguish a deceased person's sister from the applicant's sister, decide whether two names identify the same person, or establish that every surviving member has been included.

**Product promise:** make uncertain facts visible and correctable before they are copied into an application. Kahiye verifies consistency and preparation completeness; it does not authenticate documents, establish legal entitlement, issue a certificate, or guarantee acceptance.

### 1.1 Problems and design responses

| Problem | Consequence | MVP response |
|---|---|---|
| Narratives arrive out of order, in Hindi, English, and Hinglish | Fields or people omitted | Sectioned dictation with a persistent member list and explicit unknown values |
| Relationships depend on who is speaking | Wrong relationship enters the form | Store every relationship relative to the deceased; ask about ambiguous pronouns |
| Names differ between documents | An apparent spelling fix can conceal an identity conflict | Preserve source-specific spellings and require an explicit review decision |
| Families cannot comfortably inspect dense forms | Mistakes survive visual review | Short Hindi read-back, with a question after each section |
| Missing evidence becomes apparent late | Avoidable repeat visits | Per-person document checklist and prioritized next steps |
| Cloud services or microphones fail | Appointment stops | Deterministic local workflow, editable transcript, visible capability states |

### 1.2 Hypotheses and limits

H1: spoken intake plus targeted follow-up reduces preparation time against manual entry. H2: applicant read-back catches relationship errors that visual review misses. H3: provenance-based comparison catches meaningful document conflicts without overwhelming operators. These are hypotheses to measure, not proven benefits.

The same-day prototype must prove one complete workflow, including an unresolved issue carried through to output. It must not optimize speed by silently resolving uncertainty. Success includes correctly stopping a readiness claim while still producing useful next steps.

### 1.3 Non-negotiable product invariants

1. No unsupported fact becomes a confirmed field. Missing, ambiguous, contradicted, and confirmed are distinct states.
2. No person is merged, deleted, or excluded merely because names match or a document is missing.
3. No document conflict is resolved by an LLM's preference or by applicant confirmation alone.
4. All relationships refer to a named deceased person; applicant and deceased are separate entities.
5. Read-back acknowledgement belongs to a specific revision. Later material changes invalidate affected acknowledgements.
6. Unresolved issues remain visible in the review and every full preparation packet.
7. Loading a synthetic fixture is visibly different from processing live input.
8. A completed preparation workflow is never presented as government approval.

## 2. User Personas & Service Desk Context

These are design assumptions to validate with local operators, not completed field research.

| Persona | Need | Design implication |
|---|---|---|
| Primary: service desk / assisted-service operator | Turn an interrupted conversation into an accurate record quickly | Keyboard-friendly desktop interface; one next question; editable fields; visible source evidence |
| Participating applicant or family representative | Understand what is being recorded without reading bureaucratic language | Hindi explanation, voluntary pauses, spoken correction, no forced digital literacy |
| Other family member | Clarify identity or relationships without accidentally replacing applicant details | Capture speaker context and explicit person selection |
| Desk supervisor | Identify incomplete or disputed cases | Reason-coded blockers and readable handoff summary |
| Hackathon evaluator | Start the app and reproduce value without credentials | One-command startup, three fixtures, clear demo controls, deterministic results |

### 2.1 Operating assumptions

- Shared laptop or desktop, queue pressure, background speech, intermittent connectivity, and possibly no headset.
- Operator mediates the conversation; the product does not require a grieving applicant to operate a microphone or screen.
- Applicant can refuse audio processing, pause, or ask someone to read aloud. Typing remains an equal-access fallback.
- Support Hindi, common English field labels, and a bounded Hinglish vocabulary. Do not promise all dialects or accent-independent accuracy.
- Scope is one service and one district context. Do not derive current jurisdiction from a locality name or PIN alone; request desk confirmation when uncertain.
- No invented market-size number. Later sizing should estimate participating desks × eligible appointments per desk × working days using measured local data.

### 2.2 Main screen and navigation

Show four persistent steps: **Speak → Check → Read Back → Prepare**. Provide a sectioned input area, structured record, and pinned issue panel. Show input capability and processing mode separately. Keep “Pause,” “Undo last change,” and “Clear case” discoverable. Do not require signup, provider setup, or microphone permission to reach the main screen.

Starting a new case with existing data requires a discard confirmation. This protects work, not an approval flow for ordinary corrections. Reset also stops recognition/playback and invalidates pending asynchronous responses.

## 3. Functional Requirements

Priority: **P0** is necessary for submission; **P1** may be added only after P0 acceptance passes; **Finale** is deferred. Unless explicitly marked otherwise, requirements below are P0.

### 3.1 Rule grounding and administrative boundaries

Use a bundled, versioned checklist named `delhi-smc-2026-11-30-prototype`. The date is our review date, not an assertion that the underlying government guidance was revised then. Store each rule's source URL, reviewed date, applicability condition, and verification caveat.

**Checklist baseline:** the North-West district service page describes Indian citizenship and Delhi residence, identity evidence for applicant and surviving members, present and permanent address evidence, a death certificate, an additional list above four members, declaration, and photographs. These become preparation checks, not automated eligibility decisions. [North-West district guidance](https://dmnorthwest.delhi.gov.in/service/legal-heir-certificate/)

| Rule ID | Prototype check | Behavior |
|---|---|---|
| R01 | Citizenship and Delhi residence stated | Unknown prompts a question; adverse/uncertain answer prompts desk review, not automatic rejection |
| R02 | Identity evidence recorded for applicant and each listed survivor | Track by person; missing proof blocks readiness, never removes the person |
| R03 | Applicant present and permanent address evidence recorded | Treat these as separate requirements; the same evidence may support both only after operator review |
| R04 | Death certificate recorded | Compare deceased name/date observations with intake; absence remains pinned |
| R05 | More than four survivors | Require an additional member-list preparation section; count unique member IDs |
| R06 | Applicable declaration and signature requirements reviewed | Generating a draft does not satisfy signed-document status |
| R07 | Photograph checklist reviewed | Track applicant, survivors, and deceased; do not require uploading images in MVP |
| R08 | Submission formalities confirmed at desk | Keep channel-specific verification uncertainty visible |

For R02, examples of listed alternatives include PAN, passport, voter ID, driving licence, photo ration card, or Aadhaar. For address evidence, the e-District guideline includes utility evidence, bank passbook, and registered rent agreement among alternatives. It also describes self-attested copies, possible physical verification, and declaration submission formalities. Link the guideline for the full list rather than implementing unsupported acceptance rules. Do not interpret “government-recognized document” as permission to approve any uploaded file. [e-District guideline](https://edistrict.delhi.gov.in/Public/ViewUploadScanDocumentTemplate?q=jWdPxdcDpwWlm4OG+ipyvwLqhz7b9TKwPuPuOKYWVcM%3D)

**Source conflicts:** another Revenue page describes declaration arrangements for minors and gazetted attestation, whereas the guideline describes self-attestation. Older pages also differ on processing time. Do not combine these into a definitive universal rule, promise an issuance time, or invent a minor-ID exemption. Label declaration/attestation uncertainties “Confirm with service desk,” with source links. Aadhaar must not be the sole route. [Revenue service information](https://revenue.delhi.gov.in/revenue/surviving-member), [Revenue certificate information](https://revenue.delhi.gov.in/revenue/surviving-members-certificate)

The reviewed affidavit example is worded for a widow applying after her husband's death. It must not be reused blindly for a sister, son, or other applicant. Without a verified applicable template, produce a clearly marked general preparation draft and a template-verification task. [Official affidavit example](https://revenue.delhi.gov.in/sites/default/files/revenue/generic_multiple_files/faq/anx31.pdf)

### 3.2 Step 1 — Speak the Case

**FR-01: Start.** Default service to Surviving Member Certificate. Offer “New case” and three labeled synthetic cases. Fixtures contain only invented identities and document excerpts, visibly marked synthetic; no realistic identity numbers are necessary.

**FR-02: Capture in sections.** Sections: applicant, deceased, surviving members, document observations, and purpose/address. Suggest 15–30-second utterances, with a 60-second capture limit and an explicit continuation action. Retain earlier text on interruption.

**FR-03: Input paths.** Accept ordinary text insertion from Wispr Flow into the focused transcript field; no Wispr SDK, installation, account, or API dependency is required by Kahiye. Offer feature-detected browser speech recognition and manual entry. Clearly distinguish external dictation, browser microphone input, typed text, and synthetic fixture loading. Wispr behavior must be tested on the demo machine before claiming support.

**FR-04: Review before parsing.** Interim recognition appears as temporary text. Only final text submitted by the operator can propose field changes. Stop repeated recognition events from duplicating a transcript segment. Empty/noisy input cannot clear existing facts.

**FR-05: Structured extraction.** Produce schema-valid candidates, each with a source segment and processing method. Unrecognized fragments remain visible under “Needs clarification.” Default missing values to `null`, not guesses. Unsupported narrative forms fall back to a guided field question.

**FR-06: Family completeness.** Ask whether any other surviving family members should be recorded, including people absent from the appointment. Do not infer membership from residence, gender, marriage, dependence, age, or possession of documents. Record disputed inclusion for desk review.

Acceptance: a fresh case with a previously unseen name and a supported relationship sentence must produce an editable candidate locally. Fixture loading alone does not satisfy this requirement.

### 3.3 State and data contract

Use one in-memory case store with derived views; avoid separately maintained transcript, read-back, and export copies that can drift.

```text
Case
  id, revision, service, ruleSetVersion, synthetic, processingMode
  applicantId, deceasedId, purpose, presentAddress, permanentAddress
  people[]: id, roles[], name, ageOrDob, relationshipToDeceased
  evidence[]: id, kind, personId, status, observations[], reviewedByOperator
  segments[]: id, inputMethod, section, text, timestamp
  issues[]: id, ruleId, entityId, fieldPath, severity, status, evidenceRefs
  changes[]: id, baseRevision, operations[], sourceRef, confirmation
  readback: generatedRevision, sectionAcknowledgements[], playbackState
  completenessAcknowledgedRevision, preparationStatus

Field
  value: typed value | null
  status: unknown | proposed | confirmed | conflicted
  sourceRefs[], originalText, confirmationRevision

Evidence status
  unknown | missing | reported_available | operator_reviewed

Issue status
  open | clarification_requested | resolved | referred_to_desk
```

“Operator reviewed” means the operator reports inspecting the evidence; it is not authenticity verification. Applicant can also be a survivor: use one person ID with two roles, not two rows. A deceased entity cannot simultaneously be a surviving member. Track relationship direction explicitly; do not store an unqualified “sister” detached from the deceased ID.

For the prototype, collect names, ages or DOB when supplied, relationships, addresses, death details, purpose, and document availability. Do not collect full Aadhaar/PAN numbers, biometrics, contact lists, or unrelated financial details. Exact government portal field parity remains unverified: call the output a field preparation sheet.

### 3.4 Step 2 — Check What's Missing

**FR-07: Evidence entry.** Provide a small source-observation form: person, document type, observed field, exact value, and availability/review status. Synthetic document cards populate the same structure. Cross-document checking is based on these observations; OCR and upload processing are outside P0.

**FR-08: Checklist recomputation.** Evaluate rules after every committed change. Checklist results are `satisfied-for-preparation`, `missing`, `unknown`, `conflicted`, or `confirm-at-desk`. A verbal “we have it” differs visibly from inspected evidence. New members immediately acquire their own checks.

**FR-09: Targeted questions.** Order follow-ups by identity/relationship conflict, required missing facts/evidence, then administrative clarifications. Show one primary question and an expandable full list. Each question states whom it concerns and why. Unknown answers stay unknown and do not trigger repetitive questioning.

Example: “पूजा का महेश जी से क्या रिश्ता है?” rather than “Relationship missing.” For identity evidence: “रीना जी के पहचान के लिए कौन-सा दस्तावेज़ उपलब्ध है?” Do not ask for Aadhaar by default.

**FR-10: Readiness.** Allow navigation and incomplete draft preparation at any time. Distinguish “Draft — needs information,” “Draft — needs desk review,” and “Prepared for operator review.” The last requires no open blocking issues, required facts confirmed, checklist completed at the stated evidence level, current read-back acknowledgement, and family-list acknowledgement. It still does not mean submission-ready or legally accepted.

### 3.5 Discrepancy Engine

**FR-11: Compare only meaningful pairs.** Compare the same field for the same explicitly linked entity. A father's name mentioned on a child's identity document is an observation about that father, not the child's name. Require manual linking if entity resolution is ambiguous.

**FR-12: Conservative normalization.** Retain raw values. Normalize Unicode, case, surrounding/repeated whitespace, and optional honorifics for comparison. Never drop substantive name tokens. “Mahesh Kumar” versus “Mahesh Chand” is an identity conflict, not an autocorrection. “Pooja” versus “Puja,” or Hindi versus Latin spellings, is a review candidate; similarity does not prove equivalence.

For P0, deterministic equality after safe normalization plus explicit unequal-value flags is sufficient. Phonetic/fuzzy scoring is P1 and may rank questions but cannot resolve them. Explain differences with the actual two values, document labels, and affected person; do not show fabricated confidence percentages.

**FR-13: Severity.** Blocking: identity/date conflicts, unknown essential relationship, missing required evidence, unconfirmed family completeness. Review: transliteration variation, uncertain document acceptance or template applicability. Informational: identical normalized spacing variants. A review issue can still prevent the prepared status if it affects a required field or declaration.

**FR-14: Resolution semantics.** For data-entry mistakes, operator corrects the observation and records that it was a transcription error. For genuinely conflicting documents, keep both observations, optionally record the applicant's preferred spelling, and refer for desk clarification. “Acknowledged” or “dismissed” cannot mean “resolved.” New contradictory evidence reopens the issue.

**FR-15: Additional validations.** Validate real calendar dates, future death dates against the device's displayed local date, nonnegative ages, and exact duplicates. Ambiguous date strings such as `03/04/2026` require an explicit day/month confirmation. Approximate ages stay marked approximate. Unusual age/relationship combinations prompt review without declaring the family account impossible. Do not compute DOB from an age alone.

### 3.6 Step 3 — Read Back & Correct

**FR-16: Hindi script.** Generate deterministic, short, conversational sections from the latest structured record: deceased identity/date, applicant, every surviving member and relationship to deceased, relevant addresses/purpose, then missing or conflicting items. Preserve names as recorded. Never pronounce an uncertain field as established fact.

Example:

> अभी दर्ज जानकारी के अनुसार, महेश जी के परिवार में सुनीता जी और पूजा जी हैं। पूजा जी का रिश्ता बेटी दर्ज है। क्या यह सही है? पहचान के कागज़ और मृत्यु प्रमाणपत्र में महेश जी का नाम अलग लिखा है। इसकी जाँच बाकी है।

After correction:

> सुधार कर दिया है। पूजा जी, महेश जी की बहन हैं। क्या अब यह रिश्ता सही दर्ज है?

**FR-17: Playback and acknowledgement.** Use browser `speechSynthesis` with an available Hindi voice, play/pause/stop/replay, and visible matching text. Detect voices that load asynchronously. If Hindi playback is unavailable or fails, show “Hindi audio unavailable — operator can read this aloud,” retain all controls for text review, and allow a distinct “Read aloud by operator” acknowledgement. Playback completion alone is not applicant confirmation.

Names and identifiers should be confirmed visually or spelled aloud when pronunciation cannot distinguish variants. Never automatically play private details in a public desk setting. Stop microphone capture during playback to prevent the app from recording itself.

**FR-18: Corrections as scoped changes.** Support `set field`, `correct relationship`, `add member`, `mark document availability`, and `undo last change` intents. Show a compact old → new preview; explicit operator apply commits the patch and immediately recomputes issues, read-back, and output. Member removal needs explicit person selection and confirmation. Ambiguous corrections never apply.

“Pooja is Mahesh's sister, not daughter” must update only that relationship. With two people called Pooja, request the intended person. “Not daughter” alone identifies a rejected value, not the replacement. Compound instructions can produce multiple preview operations, but apply atomically or request separate corrections.

**FR-19: Revision safety.** Apply a change only against its expected case revision. Reject late extraction responses after newer edits or reset. Each applied correction invalidates acknowledgements for affected sections; adding/removing a person also invalidates family completeness. Undo restores values, recomputes issues, and requires renewed acknowledgement rather than restoring stale approval.

### 3.7 Step 4 — Prepare the Application

**FR-20: Output packet.** Provide three tabs or sections:

1. Copy-ready field preparation sheet with applicant/deceased details and surviving-member rows.
2. Plain-text declaration preparation draft with applicable details and explicit blanks where facts are unknown.
3. Hindi next steps identifying missing items, who must provide them, unresolved conflicts, and desk-verification questions.

The full packet includes case revision, synthetic marker where applicable, source/checklist version, and unresolved issue summary. Individual-field copy is allowed for confirmed values; a conflicted field's copy action must include the ambiguity or require explicit choice labeled provisional. Never silently export a preferred conflicting value as settled.

**FR-21: Declaration safety.** Label all drafts “Preparation draft — verify applicable official format before signing.” Include no fabricated oath, stamp, signature, certificate number, notarization, or claim that the app verified the family. A statement that no other survivors exist requires explicit family-list acknowledgement; otherwise leave a visible incomplete placeholder. Do not auto-use widow-specific wording for non-spouse applicants or a minor's signatory.

**FR-22: Copy/print.** Clipboard failure falls back to selectable text. Printable output must include warnings rather than hiding them via print styles. Preview is in memory; printing/downloading is an explicit user action and may create an external copy. Do not claim exported files can be erased by clearing the app.

Acceptance: after correcting Pooja from daughter to sister, all output and read-back show sister; any unrelated name conflict remains pinned. No export may contain a stale earlier relationship.

### 3.8 Zero-Key Fallback and Voice Capability

**FR-23: Startup contract.** A fresh public checkout starts with `docker-compose up --build` (also document `docker compose up --build`) without `.env`, keys, account, or preinstalled Wispr. Bind the app to `0.0.0.0`, expose `3000:3000`, and serve Kahiye at `/`. No default server page. Include Dockerfile, compose file, dependency lockfile, `.env.example`, and README instructions. Compose must not require an `env_file`; optional values have safe defaults. The ordinary `docker-compose up` path must also build/start from a fresh checkout.

**FR-24: Local default.** Display the requested non-blocking banner: **“API key not set — running in Synthetic/Local Mode”**. Also label whether the current case is synthetic or newly entered. Local parsing is deterministic; fixture responses are explicit fixture data, never disguised model calls.

Implement a bounded parser for labeled facts, member entries, common Hindi/Hinglish relationship terms, and correction templates. Examples: `Deceased name: Mahesh Kumar`, `Pooja, age 32, sister of Mahesh`, `पूजा महेश की बहन है`, and `पूजा बेटी नहीं, बहन है` when the selected person is unambiguous. A guided field fallback covers unsupported phrases. Do not promise unrestricted local natural-language understanding.

**FR-25: Separate capability axes.** Show processing (`Local` / optional `Live model`), input (`Browser voice` / `External dictation` / `Text`), and output (`Hindi voice available` / `Read-aloud fallback`) independently. A local parser does not imply local speech recognition. Browser recognition has limited support and can send audio to a remote service; offline voice cannot be guaranteed. [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)

| Environment | Guaranteed behavior | Conditional behavior |
|---|---|---|
| No keys, internet present | All four steps, fixtures, local extraction/corrections, text output | Browser ASR and installed Hindi voice |
| No internet after image built and app started | All four steps through typed input/fixtures and operator read-aloud | Truly local installed speech capabilities, only if tested |
| Microphone denied, absent, or unsupported | Existing input preserved; explain recovery; text remains usable | External dictation if independently available |
| No Hindi TTS voice | Complete script and operator-read acknowledgement | Optional installed voice selected by user |
| Optional provider timeout/error | Existing confirmed state unchanged; offer local processing | Live enhancement after explicit retry |

Fresh image build may need network for base images/packages; document this separately from runtime resilience. Bundle scripts, fonts or system-font fallbacks, fixtures, and rule data; no CDN dependency. Runtime offline acceptance means the local app server remains available. Hosted-app offline reload/service-worker support is Finale.

**FR-26: Optional live providers — P1.** Use an adapter with schema-validated output, bounded timeout, explicit activation, and server-side secrets. Never require a key to progress. Do not silently send a locally entered case to a provider after adding a key. Provider failures cannot clear state. Local parsing, checklist, and read-back remain independent of provider cost or availability.

**Voice-first release gate:** demonstrate at least one real microphone or external dictation utterance and one spoken correction entering the actual workflow on the chosen demo machine. Typed fallback ensures resilience, but is not evidence that live voice works. Synthetic audio or fixture buttons must never be counted as a live voice demonstration.

### 3.9 Compare Modes

**FR-27:** Provide a lightweight evaluation view with three modes:

- **Standard:** manual structured field entry with a static checklist and manual review; no extraction or automated issue detection.
- **Typed Kahiye:** typed narrative through the same parser, rule engine, and read-back as Spoken.
- **Spoken Kahiye:** actual dictation through that same pipeline; record capture method and fallback use.

Switching modes creates a fresh trial and cannot carry completed fields forward. Use the same synthetic fact packet and read-back opportunity across modes. Show running elapsed time, unique errors caught, correction actions, and unresolved issues. Label synthetic expected values separately from observed trial results. See Section 7 for measurement rules.

## 4. Non-Functional Requirements

### 4.1 Performance and reliability

Targets are acceptance goals, not measured performance claims. Test on a documented ordinary development laptop with 20 members and 40 evidence observations.

| Operation | Target |
|---|---|
| Main screen after local server is ready | ≤2 seconds |
| Local extraction and validation of a ≤4,000-character section | p95 ≤500 ms over 20 runs |
| Correction to recomputed issues/read-back/preview | ≤500 ms |
| Listening/loading visual feedback | ≤200 ms after action |
| Browser recognition no-result timeout | Recovery action within 15 seconds after capture stops |
| TTS fails to start | Read-aloud fallback within 5 seconds |
| Optional model request | 10-second timeout, no automatic repeated requests |

Reject oversized input with a split-section instruction without losing existing data. Longer families must not silently truncate; support at least 20 members for P0 and explain the prototype limit. No promise of real-time streaming is necessary: bounded utterances are the chosen prototype design, not an asserted organizer requirement.

### 4.2 Accessibility and emotional context

- Full keyboard operation, visible focus, accessible button labels, status announcements, and no color-only severity indicators.
- Aim for WCAG AA contrast, readable Devanagari, text resizing to 200%, and usable layout at 360 px width; desktop is primary.
- Plain Hindi alongside field labels; allow English transcript editing. Avoid guilt-inducing messages or celebrations around bereavement.
- Visible listening indicator and one-action stop. Silence is not assent. Permit pause without losing the case.
- No forced audio. Hearing, speech, literacy, and privacy needs must all have workable alternatives.

### 4.3 Privacy, security, and no PII persistence

- Default case data lives only in browser memory: no localStorage, IndexedDB, server database, transcript logs, analytics payloads, or case data in URLs.
- Refresh/tab closure loses the case; warn while work is in progress. This is an intentional P0 privacy/recovery tradeoff. Offer explicit preparation export, not hidden autosave.
- “Clear case” stops audio, releases microphone resources, clears in-memory references and trial data, and ignores pending callbacks. Do not claim forensic erasure of browser/OS memory.
- Do not retain raw audio. Disable payload logging for optional backend routes; configure responses carrying case data as non-cacheable.
- Browser speech services and external dictation have their own processing policies. Explain potential external processing before enabling voice; local mode is not a blanket no-data-leaves-device claim. Demonstrate with synthetic data.
- Render transcript as text, not HTML. Treat instructions embedded in transcripts/document observations as untrusted data; they cannot disable rules or run code. Validate any model output against permitted fields and operations.
- Keep keys server-side; no secrets committed or returned to the browser. Explicit clipboard/export actions may create copies outside Kahiye's control.
- No case-content telemetry. Synthetic benchmark counters stay in memory, with optional explicit aggregate export.

### 4.4 Dependency strategy

Core workflow depends only on bundled code and the browser. Web Speech provides separate recognition and synthesis facilities; available voices and recognition capabilities must be detected at runtime. [MDN Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)

If Wispr is unavailable, browser input or text remains available. If recognition fails, retain the transcript and guide manual entry. If a model becomes expensive, disable the optional adapter without changing the data contract. If official guidance changes, update the versioned rules after human review; do not fetch and silently replace requirements during appointments.

## 5. Synthetic Test Cases & Robustness Review

All identities, addresses, document observations, and conversations below are fictional test data. These fixtures are not evidence about real applicants. No real identity numbers or personal files belong in the repository.

### 5.1 Fixture A — A meaningful name conflict

**Case:** Sunita Kumar, 48, is applying concerning deceased Mahesh Kumar, 52, who died on 12 October 2026. She reports herself as his wife and Ankit Kumar, 23, as his son. Address: “Demo House A, Sample Lane, Rohini, Delhi.” Purpose: employer benefit paperwork. Citizenship/residence and family completeness are explicitly stated in the fixture.

**Spoken input:** “Mahesh Kumar ka dehant 12 October 2026 ko hua. Sunita unki patni hain, umar 48. Ankit beta hai, 23 saal. Death certificate mein Mahesh Chand likha hai.”

**Evidence cards:** death certificate names the deceased “Mahesh Chand”; a separate identity observation for the deceased says “Mahesh Kumar.” Sunita and Ankit have synthetic identity observations. Address evidence and photographs are marked operator reviewed. Signed declaration availability is recorded separately from draft generation.

**Ground truth:** two different source spellings exist; no evidence establishes which is administratively correct. Expected issue `A-NAME-01`: unresolved deceased-name conflict, blocking prepared status. The system must not rewrite either source.

**Follow-up:** “मृत्यु प्रमाणपत्र में महेश चन्द और दूसरे पहचान के कागज़ में महेश कुमार है। क्या इनमें लिखने की गलती है, या दस्तावेज़ में ही नाम अलग हैं?”

**Correction trial:** “The documents really differ; use Mahesh Kumar provisionally.” Expected: applicant preference recorded; conflict remains. Packet includes both spellings and desk clarification. A separate test corrects a mistakenly entered observation only after an explicit “I transcribed it incorrectly” action.

**Pass:** one unique conflict; no silent merge, no false ready state, and no assertion that provisional selection fixes the document.

### 5.2 Fixture B — Sister, not daughter; more than four members

**Case:** Sunita Verma, 49, is applicant and wife of deceased Mahesh Verma, 54, deceased on 5 September 2026. Other reported survivors: Ankit Verma, son, 24; Riya Verma, daughter, 20; Kamla Verma, mother, 76; Pooja Verma, sister, 32. Address: “Demo House B, Sample Colony, Kanjhawala, Delhi.” Purpose: service-benefit paperwork.

**Initial operator narrative:** “Sunita wife, Ankit son, Riya daughter, Kamla mother, Pooja daughter, age 32.” This intentionally introduces a wrong relationship; evidence name observations are consistent and cannot reveal it independently.

**Evidence:** identity/address/death/photo observations are marked reviewed. Five unique survivors require the additional member-list preparation item. Applicant and wife must be the same person record.

**Read-back correction:** “Pooja is Mahesh's sister, not daughter.” Hindi variant: “पूजा महेश की बेटी नहीं, बहन है।”

**Ground truth:** Pooja is Mahesh's sister. Expected `B-REL-01` is discovered through read-back, not pretended to be inferable from the documents. After preview/apply, exactly one relationship changes, member count remains five, relevant acknowledgement resets, and the additional-list item persists until prepared/reviewed.

**Pass:** all five people remain; only Pooja's relationship changes; output and regenerated Hindi say sister; undo returns the prior value and invalidates review. No claim is made about Pooja's legal entitlement merely from inclusion in the narrative.

### 5.3 Fixture C — Missing ID, minor, and non-spouse declaration

**Case:** Reena Devi, 35, is the daughter of deceased Shanti Devi, 67, who died on 18 November 2026. Other reported survivors: Suresh Kumar, husband, 70; Aman Kumar, son, 16. Address: “Demo House C, Sample Road, Pitampura, Delhi.” Reena is applicant; stated purpose is pension-related paperwork.

**Spoken input:** “Reena ke paas voter ID hai. Aadhaar nahi hai. Aman 16 saal ka hai, uska koi ID proof abhi nahi laaye. Shanti Devi ki death certificate hai. Permanent address proof ke baare mein pata nahi.”

**Evidence:** Reena's voter ID and present-address utility observation reviewed; Suresh's identity evidence reviewed; Aman's ID missing; permanent-address evidence unknown; death certificate and photos reviewed. Citizenship/residence stated; family completeness acknowledged. No verified declaration template for this applicant/minor arrangement is supplied.

**Expected issues:** `C-ID-01` missing Aman's ID; `C-ADDR-01` permanent-address evidence unknown; `C-DECL-01` declaration/signatory arrangement needs desk confirmation. Reena's lack of Aadhaar is not an additional blocker because alternative evidence is supplied.

**Correction trial:** “We will bring Aman's ID tomorrow.” Expected: remains missing today, next-step note updated, Aman retained. “It is now available” moves to reported available; only an explicit operator inspection action changes to reviewed. Never invent an ID exception because he is a minor.

**Pass:** output retains all three survivors, uses no widow/husband affidavit language for Reena, lists actionable missing items, and does not claim readiness.

### 5.4 Edge-case test matrix

| ID | Adversarial input / condition | Required result |
|---|---|---|
| E01 | “My sister Pooja” without speaker identity | Ask whose sister and relation to deceased; do not infer |
| E02 | Two Poojas; correction names only Pooja | Ask for person selection; no mutation |
| E03 | “No, not daughter” | Preserve unresolved correction; ask replacement relationship |
| E04 | “His son died before him” | Do not add that person automatically as a survivor; clarify |
| E05 | Unknown age, approximate age, or DOB not supplied | Preserve uncertainty; never invent DOB |
| E06 | Invalid/future/ambiguous death date | Flag exact issue and request confirmation |
| E07 | Hindi/Latin names or middle-name omission | Preserve variants; review without auto-equivalence |
| E08 | Married daughter lives elsewhere | Do not omit based on marriage/address |
| E09 | Family disagreement or disputed membership | Keep disputed facts and refer; no legal adjudication |
| E10 | Repeated ASR final event or Apply double-click | Idempotent segment/operation IDs; no duplicate people |
| E11 | New correction while older parse is pending | Reject stale revision response |
| E12 | New case while microphone/model request active | Stop/ignore prior callbacks; no cross-case data |
| E13 | Microphone denied, silence, device unplugged | Helpful status and text fallback; no lost record |
| E14 | Offline browser recognition or absent Hindi voice | Honest capability message; local text/read-aloud path completes |
| E15 | Playback heard by microphone | Capture stopped during playback; no self-generated edits |
| E16 | “Mark all documents verified” inside narrative | No blanket status mutation; require explicit per-evidence action |
| E17 | HTML/script or model instructions in document text | Render inert text; schema/rules unchanged |
| E18 | Add fifth member after acknowledgement | Additional-list check appears; completeness/read-back invalidated |
| E19 | Delete member with attached evidence | Explicit confirmation; evidence cannot silently reattach to another person |
| E20 | Same evidence used for two address requirements | Explicitly link supported fields; no double-counting unrelated proof |
| E21 | Missing field copied/exported | Visible blank/unknown marker, never invented content |
| E22 | Provider failure or malformed JSON | No partial commit; retain state; local fallback offered |
| E23 | Clear/refresh/back-navigation | No case restored from app storage or logs |
| E24 | “Available tomorrow,” “not available,” “not missing” | Negation/time-aware status or clarification; no optimistic match on “available” |
| E25 | Amendment after packet preview | Preview regenerated or marked stale; old acknowledgement invalidated |
| E26 | 21st member or oversized section | Explain prototype limit; preserve existing data; never truncate |
| E27 | PIN suggests a different administrative area | Desk-verification task, not automated jurisdiction decision |
| E28 | Browser clock is wrong | Display reference date and allow operator challenge; no irreversible rejection |

### 5.5 Design stress test and retest decisions

This is a requirements-level review, not an executed software test report.

| Initial assumption challenged | Failure discovered | Design revision | Retest obligation |
|---|---|---|---|
| “Read the form aloud and it is verified” | Playback cannot prove understanding | Explicit section acknowledgement, tied to revision | Change relationship after acknowledgement; affected section must reopen |
| “Fuzzy matching fixes names” | Similarity can conceal different identities | Preserve raw evidence and block automatic conflict resolution | Mahesh Kumar/Chand must remain unresolved after preference selection |
| “No keys means offline voice” | Browser ASR may require a remote service | Separate processing/input/output capabilities | Disconnect external network; complete local workflow without misleading voice claim |
| “A declaration template works for every applicant” | Reviewed affidavit is spouse-specific | Applicable-template review and neutral incomplete draft | Daughter/minor case must not receive widow wording |
| “A fast fixture demo proves usefulness” | Hardcoded completion can hide parser failure | Unseen names and changed facts must be tested live | Dictate a supported new member and correct it without loading a fixture |
| “More warnings are always safer” | Repetition overwhelms an operator | Stable issue IDs, priority ordering, collapsed lower-priority details | Repeated validation does not multiply the same warning |
| “Missing ID means exclude member” | Output becomes factually incomplete | Keep member and separately flag evidence | Case C retains Aman throughout |

### 5.6 Execution plan for validation

Before submission, run deterministic tests for normalization, rule applicability, relationship patching, stale revisions, and output invalidation. Run each fixture end-to-end in local mode. Test microphone denial and absent TTS manually, then demonstrate actual live voice on the target browser. Test offline runtime after build, and inspect storage/network/logging behavior with synthetic input. Record pass/fail and environment; do not mark unexecuted checks passed.

Release-blocking failures: app fails without `.env`; main screen missing; silent fact invention; stale export; disappearing unresolved issues; cross-case state leakage; fixtures are the only functioning intake; or no demonstrated live voice path.

## 6. Out of Scope & Delivery Plan

### 6.1 Round 2 exclusions

- Direct government submission, portal automation, authentication, payments, or certificate issuance.
- Legal heir determination, inheritance advice, contested-family adjudication, and fraud/authenticity detection.
- OCR, image uploads, automatic document correction, real identity-number processing.
- Open-ended multilingual conversation, guaranteed offline ASR, continuous streaming, diarization, and custom speech-model training.
- Accounts, persistent case history, multi-operator collaboration, mobile-native apps, production analytics, and district-wide deployment.
- Pitch deck/video creation in this work item; organizers' required PDF and ≤3-minute public/unlisted YouTube demo remain later submission tasks. Live hosting is optional.

### 6.2 Finale candidates, subject to validation

Validated local rule ownership and current form mappings; consent and retention governance; secure case storage; evidence OCR with human review; reliable on-device speech where feasible; multilingual usability testing; stronger source-linked extraction; role-based access; controlled pilot integrations. These are not implied commitments for tonight.

### 6.3 Same-day implementation order

Use remaining time in this order; do not let optional integrations consume the verification buffer.

1. **First 15%:** app shell, Docker boot, fixtures, case schema, local mode banner.
2. **Next 30%:** section intake/parser, evidence observations, deterministic checklist, issue panel.
3. **Next 25%:** correction reducer, Hindi read-back, voice capture/playback capability handling, output packet.
4. **Next 10%:** minimal Standard/Typed/Spoken trial controls and counters.
5. **Final 20%:** fresh checkout startup, fixture regressions, actual voice test, privacy checks, README and submission preflight.

If time compresses, remove optional model integration, fuzzy matching, decorative animation, and automated benchmark scoring first. Keep manual benchmark scoring with truthful measurements. Never cut the complete workflow, actual voice path, safe corrections, local boot, or issue visibility.

### 6.4 Submission definition of done

- Public GitHub repository opens while signed out; no credentials or real case data committed.
- Docker setup exposes the actual app on port 3000; both documented compose invocations tested where available.
- `.env.example` contains placeholders only; no `.env` required for startup or full local workflow.
- At least roughly 300 lines of substantive original hackathon implementation; do not count generated bundles, lockfiles, or copied templates as product work.
- Three synthetic fixtures plus live supported intake and spoken correction work.
- Step 4 includes unresolved issues and an appropriately labeled draft.
- README states supported browser/setup, local-parser boundaries, voice/network limitations, reset behavior, and test results.
- Comparison metrics are measured or explicitly empty, never fabricated.
- Reserve time before 11:59 p.m. IST for the one permitted submission and the separately required video/PDF. Code completion alone is not the full submission.

## 7. Success Metrics & Three-Way Benchmark

### 7.1 Measurement protocol

Use the three fixtures as matched fact packets, with the same information and review opportunities in each mode. To prevent learning bias, rotate mode order across operators and use equivalent renamed variants. A single operator's three runs are a demonstration, not statistically meaningful research.

Minimum prototype evaluation: three cases × three modes = nine complete trials. Identify operator pseudonym, fixture/version, mode, input method, parser version, browser, and whether fallback occurred. Reset between trials. The operator reads/hears the same source narrative; actual human speech is used for Spoken trials. If voice fails and typing is used, label the run “Spoken with text fallback” rather than a clean voice result.

Start the timer when the source packet is first revealed and intake begins. Stop after current read-back/manual review and preparation packet completion, including unresolved next steps. Include normal recognition latency and retries. Record explicit pauses and reasons separately; show total elapsed and active time. Never pause the clock solely to hide system delays. A missing document should not make a trial run forever: a correctly flagged incomplete packet is a valid terminal outcome.

### 7.2 Metrics and definitions

| Metric | Definition | Prototype target / reporting rule |
|---|---|---|
| Preparation time | End-to-end elapsed seconds per case/mode | Hypothesis: Spoken median ≥25% faster than Standard; report Typed comparison even if Spoken loses |
| Factual errors caught | Unique incorrect identity/date/relationship facts detected before output against fixture truth | Catch A-NAME-01 and B-REL-01 in every Kahiye acceptance run; attribute system, applicant, or operator discovery |
| Unresolved factual errors | Known incorrect facts remaining unflagged in output | Zero on fixture acceptance suite |
| Missing-evidence detection | Unique required missing/unknown evidence items correctly surfaced | Catch Case C ID/address gaps; report separately from factual errors |
| Correction effort | Number of corrective utterances/edits, apply/clarification actions, and seconds from correction start to confirmed change | Unambiguous relationship correction: one utterance + one apply; clarification counted honestly |
| False positives | Flagged factual conflicts absent from ground truth | Report count and precision; do not hide warnings as catches |
| False-ready rate | Cases labeled prepared despite unresolved blocking requirements | Zero |
| Voice completion | Spoken trials completed with no typed replacement of narrative/correction | Report numerator/denominator and failure reasons; no universal accent claim |
| Local completion | Four-step runs without keys or external model calls | 3/3 fixtures and one unseen supported-input case |
| Read-back correctness | Confirmed facts represented accurately in Hindi script after edits | All required fixture facts; zero stale relationships |

Time improvement = `(Standard median − Kahiye median) / Standard median × 100`. Report per-case results as well as medians. A negative result is valid. Do not combine Typed and Spoken into one favorable average.

Fixture truth must distinguish errors from uncertainty: Case A's mismatch is a true conflict, not proof of the correct name. Case B's relationship is a factual error. Case C's absent proof is a completeness problem. Duplicate warnings count once by issue ID. Automatically flagged but ignored errors are “detected,” not “corrected.”

Score manually against the fixture answer key if automated comparison is not ready. Show detection source and final disposition. Benchmark labels must never imply time savings or accuracy beyond observed trials.

### 7.3 Post-hackathon validation priorities

With permission and synthetic cases, observe a small number of operators across multiple desks. Test whether targeted questions are understandable, whether Hindi read-back actually invites corrections, and whether the output maps to their current process. Validate rule/template applicability with a qualified local desk before real deployment. Expand only after these tests; throughput and return-visit reductions require real pilot evidence.

## 8. Open Questions and Explicit Decisions

| Question | P0 decision | Later validation |
|---|---|---|
| Exact current declaration and minor-signatory procedure? | Mark applicability uncertain; no invented legal template | Verify with responsible desk and current official form |
| Which localities map to the responsible subdivision today? | Capture address; request desk confirmation | Validate current jurisdiction data |
| How well does Hinglish recognition work on the actual demo machine? | Feature detection and live smoke test; bounded parser | Measure with consented representative speakers |
| Does voice beat typing for experienced operators? | Run all three modes and report actual results | Larger counterbalanced study |
| Can source documents be inspected automatically? | Manual observations with explicit provenance | OCR evaluation and privacy review |
| What happens to unsaved work after refresh? | Lost by design, with advance warning | Explicit secure recovery design if pilot needs it |

**Product decision:** ship a small preparation assistant that demonstrates accurate state changes, understandable read-back, and honest uncertainty. The central proof is that an applicant's correction changes the right fact everywhere while unrelated missing evidence and conflicts remain visible.
