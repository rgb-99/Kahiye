# Kahiye — Pitch deck copy

Ten text-first slides · Round 2 prototype · 30 November 2026

## Slide 1 — Kahiye / Team Zero1

# Hear the record. Before you sign.

Kahiye  कहिए

Speak the Details. Prepare with Clarity.

A voice-first preparation assistant that lets bereaved families hear and correct application facts in Hindi before the operator prepares the paperwork.

One certificate. One desk. North-West Delhi.

Round 2 working prototype · Six synthetic edge cases · Field pilot next

*Team Zero1 · Surviving Member Certificate preparation · 30 November 2026*

---

## Slide 2 — Problem and evidence

# Missing evidence has a documented cost: an application can be rejected.

**Published consequence.** Delhi e-District’s FAQ says required attachments not reaching the concerned subdivision within the applicable SLA can lead to rejection; a rejected application must be submitted again after completing the process.

**Published requirement.** North-West Delhi’s service guidance requires identity proof for the applicant and every surviving family member, plus death evidence. Aadhaar is one accepted option, not the only one.

**Our preparation problem.** An operator must reconcile spoken family accounts with records. “Mahesh Kumar” versus “Mahesh Chand,” a wrong relationship or a missing member’s ID needs review before copying the draft.

**Evidence boundary:** official rules establish the failure mechanism. The local rejection rate, time lost and monthly case volume still need measurement at the first desk.

*Sources: Delhi e-District FAQ, rejection and attachments · North-West Delhi Surviving Member guidelines*

---

## Slide 3 — Solution / four-step workflow

# Speak. Check. Hear. Prepare.

**1. Speak the case.** The operator dictates short sections after hearing the family, or types if preferred; each extracted proposal is previewed before applying.

**2. Check the evidence.** Local rules compare operator-entered document observations with the case, flag missing IDs and preserve conflicting names.

**3. Hear and correct.** The family hears plain Hindi and tells the operator what is wrong; the operator dictates the fix. Example: Pooja changes from daughter to sister only after preview and approval.

**4. Prepare the packet.** Copy fields, a declaration draft and next steps. Example output: “Draft — needs desk review. Outstanding check: deceased name conflict — Mahesh Kumar / Mahesh Chand.”

*Each correction updates the intended person; unrelated case details remain intact. The authority decides acceptance and issuance.*

---

## Slide 4 — Why voice / built today

# A spelling clash is a question to resolve, not a name to silently fix.

**Who speaks?** The operator uses dictation to enter or correct facts. The family speaks to the operator and listens to the Hindi record. Direct unrestricted family narration is not the current workflow.

**Why audio?** The value is another way to check meaning: a family can hear “daughter” and correct it to “sister.” Dictation is optional; we have not established that it beats typing.

**What works today?** Six synthetic cases, bounded Hindi/English/Hinglish parsing, reviewed corrections, source-specific name conflicts, per-person evidence checks, Hindi playback and copy/print drafts.

**The next voice test:** ask five Hindi speakers to repeat names, dates and relationships after playback. Record misunderstandings and comfort with the voice before using it at a live desk.

*Working prototype: browser speech input, external Wispr dictation compatibility and local Hindi audio. Real-user intelligibility study is next.*

---

## Slide 5 — Users and addressable opportunity

# Start with a private desk. Size demand before scaling.

**User and buyer.** Frontline operators use Kahiye; private CSC or facilitation-desk owners are the first buyer hypothesis. Bereaved families benefit without installing an app.

**Verified distribution.** MeitY reports 3,884 CSCs in Delhi and 516,787 nationally as of 30 June 2026. UP, Bihar and MP together account for 211,037. These are network counts, not certificate demand.

**Why Delhi?** One jurisdiction and an existing Delhi rulebook make in-person observation and operator feedback manageable. The urban wedge does not depend on rural CSC adoption. Delhi has 13 revenue districts and 39 subdivisions.

**Demand model.** Annual Delhi applications × assisted-desk share = assisted cases. Divide by observed annual cases per desk to estimate the serviceable desk base. Both demand inputs are currently unknown; obtain them from desk records and district data before claiming a TAM.

*Sources: MeitY / PIB, 5 August 2026, state-wise CSC counts · Delhi Gazette, 3 September 2026*

---

## Slide 6 — Business model / explicit planning assumptions

# Price the time saved. Prove the economics at one desk.

**Price to test: ₹499 per desk per month.** A software subscription paid by the desk; optional voice-provider subscriptions are separate. This is a proposed price, not a government fee or current revenue.

**Illustrative desk value.** Assume 50 cases/month, 5 minutes saved/case and labour valued at ₹150/hour. That equals 250 minutes, or ₹625/month of capacity. At these assumptions, about 40 cases/month cover the ₹499 fee.

**Initial rollout scenario.** 100 paying desks × ₹499 × 12 = ₹598,800 annual revenue (₹5.99 lakh), before hosting, support and acquisition costs. At 50 cases/desk/month, these desks handle 60,000 preparations/year; this is not an estimate of all Delhi certificates.

**Decision rule:** measure baseline time, eligible volume, support burden and willingness to pay. If the savings do not support the price, refine the product or stop expansion.

*Planning assumptions, not observed demand or bookings. Revisit savings and error reduction are not monetised in this scenario.*

---

## Slide 7 — Dependencies / cost and fallback

# A local core. Optional voice services with clear trade-offs.

**Wispr Flow is desktop compatibility, not an API integration.** Free desktop allowance: 2,000 words/week, slowing thereafter; hard cap 5,000. Pro: US$15/user/month or US$144/year; regional pricing varies. Select Hinglish explicitly. If installation is blocked or limits are reached, use browser input or typing.

**Browser speech depends on the device and provider.** SpeechRecognition support varies and can send audio to a server; test the chosen Chrome/Edge desktop. If capture fails, type. Hindi speechSynthesis falls back to local eSpeak NG.

**The local engine has no third-party model fee.** React/TypeScript, Zod rules and Express/Node 24 run in one Docker container. No LLM is enabled. eSpeak NG is robotic; local compute and hosting still cost money.

**Neural Hindi audio is a future option.** Google Neural2 is listed at US$16 per million characters beyond its free allowance. A 2,000-character read-back costs US$0.032 at that rate; 1,000 cost US$32. Not integrated; pilot intelligibility, consent and a spend cap come first.

**Hosting can add a cold start.** If deployed on Render Free, 15 idle minutes trigger sleep and restart takes about a minute. Our account tier is unconfirmed; keep the local Docker demo available.

*Price checks: 30 Nov 2026. Wispr plan details · Google TTS pricing · Render Free limits*

---

## Slide 8 — Privacy / present behavior and pilot gate

# Explain the data path. Ask before using external voice.

**What is stored today?** Case facts live in browser-tab memory and disappear on refresh or Clear Case. The app does not persist case records. Clipboard and printed exports remain outside that session.

**What leaves the device?** Browser recognition and Wispr may send audio to providers. Local-TTS requests send a sentence to the app server; on Render, that means the remote host. The app synthesizes in memory without storing text/audio files; provider retention is separate.

**Consent at the desk: proposed pilot procedure.** Explain purpose, external processing and the typed/manual alternative in plain Hindi. Ask permission before capture; record the response through an approved desk process, not raw audio. If declined, use the local typed/manual route. Do not assume an applicant can consent for every adult relative.

**Required before real-family use.** Add an explicit notice/choice flow, define desk/provider responsibilities and retention, and review children’s-data safeguards with the partner. DPDP implementation is phased; the notified 18-month tranche reaches May 2027. This prototype is not a compliance certification.

*Source: MeitY Digital Personal Data Protection Rules, 2025, phased commencement. Public demonstrations use synthetic families.*

---

## Slide 9 — Go-to-market / validation plan

# Private operators first. Government procurement is a separate track.

**1. Recruit one desk.** Team Zero1 will shortlist ten private CSC/facilitation operators in North-West Delhi, visit them with the demo, and request three workflow interviews. Offer one free 20-case shadow pilot; no partner or operator quotes are claimed yet.

**2. Establish a real baseline.** With permission, time ten consecutive standard preparations and log missing-evidence/rework causes without names. Have the operator choose anonymised held-out cases; counterbalance Standard, Typed and Spoken tasks, and independently score critical facts.

**3. Gate live use and payment.** Complete the privacy steps, then test 20 shadow cases and five Hindi listeners. Target at least 25% lower median preparation time with no unflagged critical seeded errors. Include failed dictations, fallback time and a 30-day revisit check.

**4. Expand through demonstrated value.** Seek paid conversion and two peer referrals. Approach government counters only through departmental approval/procurement. Add adjacent certificates after separate rule validation.

*Next evidence: observed baseline, held-out error checks, audio intelligibility and willingness to pay. Synthetic benchmarks alone do not prove field benefit.*

---

## Slide 10 — Kahiye / Team Zero1

# A family that can hear the record can help correct it.

Seeking one North-West Delhi desk for a 20-case shadow pilot.

**Github — inspect and run the code.** github.com/rgb-99/Kahiye · One-command Docker startup without API keys.

**Demo video — inspect the current workflow.** youtu.be/wf_zD9g9gmU · Prototype walkthrough; not evidence of real-world speech accuracy or a completed field pilot.

**Live app — try a synthetic family.** kahiye.onrender.com · Check a name clash, correct a relationship, play Hindi and prepare the draft.

**Speak the Details. Prepare with Clarity.** One certificate, one desk, one city—then expand with evidence.

*Team Zero1 · Working prototype · Human review stays in the loop*

---

## Evidence and submission notes (not additional slides)

- Grounded in application commit 17432d8, inspected 30 November 2026. PRD and SYSTEM_DESIGN contain planned capabilities; implementation takes precedence.
- Source [1]: [Delhi Revenue Department Gazette, 3 September 2026](https://revenue.delhi.gov.in/sites/default/files/revenue/circulars-orders/275980.pdf), pp. 4–5. Establishes 13 registration districts / 39 subdivisions coterminous with revenue boundaries and lists the 13 revenue districts. This replaces the brief's outdated 11/33 numbers. North-West's listed subdivisions are Kirari, Nangloi Jat and Rohini; verify the pilot desk's current jurisdiction.
- Source [2]: [MeitY written Lok Sabha reply, PIB, 5 August 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295103&lang=2&reg=48), state-wise CSC/VLE counts as of 30 June 2026: Delhi 3,884; India 516,787; UP 110,183 + Bihar 62,561 + MP 38,293 = 211,037 (our sum). These are network counts, not verified certificate-serving desks or paying customers. Do not add subdivisions as extra desks: that would conflate geographies and establishments. Market scenarios assume 50 cases/month, 100 desks and a proposed INR 499/month subscription; no measured demand, signed partners or performance gains are claimed.
- [North-West Delhi service guidance](https://dmnorthwest.delhi.gov.in/service/legal-heir-certificate/) and [Revenue Department Surviving Member information](https://revenue.delhi.gov.in/revenue/surviving-member) underpin docs/DOMAIN_RULES.md. Public sources differ on some formalities; desk confirmation remains necessary. Surviving Member and Lal Dora are separate services.
- Dependencies: package.json pins React 19.1.1, Express 5.1.0, Zod 4.6.7, Vite 7.3.8 and TypeScript 5.9.2. Docker uses Node 24 and eSpeak NG. [eSpeak NG](https://github.com/espeak-ng/espeak-ng) is GPL-3.0-or-later; preserve applicable licensing/source obligations when distributing it.
- [Wispr Flow plans](https://wisprflow.ai/pricing): optional subscription/usage limits; US list prices and desktop limits are shown on slide 7; regional/account terms can vary. [Native API quickstart](https://api-docs.wisprflow.ai/quickstart): separate approved access; not integrated. No active OpenAI/Gemini model; /api/extract returns live_mode_disabled even if a key is configured.
- Resilience is route-specific: local parsing is always used, not an implemented live-LLM failover. Browser Hindi audio automatically falls back to the local TTS endpoint. Microphone/Flow failure requires choosing typing/guided entry. A running local Docker instance can retain these local paths without internet; first installation/build requires dependency downloads. Hosted deployments still require access to their host. Browser ASR and Wispr are not guaranteed offline.
- Privacy: case state is ephemeral tab memory; local TTS processes sentences in server memory. Browser speech/Wispr may send audio externally. Clear Case cannot erase third-party history, downloaded exports or clipboard contents.
- Code evidence: src/Workspace.tsx (workflow/benchmark); src/domain/workflow.ts (bounded parsing/corrections); src/domain/caseState.ts (mutation/review); src/domain/evidence.ts and review.ts (checks); fixtures.ts and domainFixtures.ts (six synthetic cases); src/voice.ts and tts.mjs (audio); server.mjs (capabilities, disabled live adapter); Dockerfile and docker-compose.yml (zero-key startup).
- Benchmark protocol: compare the same factual difficulty across modes, rotate order to reduce learning effects, separate intake from correction actions, annotate typed fallbacks, and independently score unique seeded issues against the source packet. Current instrumentation records elapsed time, issues caught and correction effort; no completed comparative dataset is asserted. A shadow pilot is not proof of reduced official rejection rates.
- Evidence: the official [e-District FAQ](https://edistrict.delhi.gov.in/Public/ViewUploadScanDocumentTemplate?q=g6sa5aTbvm2FrSNk+Eid0rnfBI6JmZoYGKbydvAMPsc%3D) describes attachment/SLA rejection and reapplication; the source is older and the applicable submission process must be checked with the desk. [North-West guidance](https://dmnorthwest.delhi.gov.in/service/legal-heir-certificate/) requires identity proof for all surviving members and allows alternatives to Aadhaar. No rejection rate or operator interview is claimed.
- Economics assumptions: 50 cases × 5 minutes / 60 × INR 150/hour = INR 625/month capacity value. INR 499 / INR 12.50 per-case value = 39.92 cases for break-even. 100 × INR 499 × 12 = INR 598,800 annual gross revenue, not profit. Annual Delhi application volume and assisted share remain unknown.
- [Wispr languages](https://docs.wisprflow.ai/articles/3191899797-Use-Flow-with-multiple-languages): select Hinglish explicitly; it is not automatically detected. [Browser recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) has variable support and may use server processing. Installation permissions must be checked with desk owners.
- [Google TTS pricing](https://cloud.google.com/text-to-speech/pricing) lists Neural2 at USD 16/million characters after 1 million free characters/month. 2,000 characters × USD 16/1,000,000 = USD 0.032; 1,000 read-backs = USD 32 at list rate, ignoring the free allowance. Hindi Neural2 availability must be checked at integration; this is a future candidate, not a current dependency.
- Privacy: the consent procedure and notice UI are proposed pilot gates, not implemented controls. [MeitY rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) stage commencement over 18 months; [Act commencement](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) likewise phases provisions. Obtain partner-specific legal/operational review rather than asserting compliance from memory-only storage.
- User confirmed no operator interviews, real timings or Render-tier confirmation are available. [Render Free](https://render.com/docs/free) sleeps after 15 minutes without traffic and takes about a minute to restart; this is conditional, not an assertion of this deployment's tier.
- Demo retake instructions are in DEMO_RETAKE.md. Actual human speech, new video upload and field evidence cannot be fabricated from this codebase.
- Export: open deck.html in Chrome/Edge, click Print / Save as PDF, use Save as PDF, margins None, scale 100%, disable headers/footers and enable background graphics. CSS supplies 13.333 × 7.5 inch pages. Arrow keys navigate the screen deck; all ten slides print.
- Submission links supplied by Team Zero1: [Github](https://github.com/rgb-99/Kahiye), [Demo](https://youtu.be/wf_zD9g9gmU), [Live app](https://kahiye.onrender.com/). Verify video visibility and duration in the submission account. PDF must remain ≤30 pages and <10 MB. Regenerate HTML with node docs/pitch/build-deck.mjs after editing its slide data, then print again.
