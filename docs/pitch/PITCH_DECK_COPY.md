# Kahiye — Pitch deck copy

Eight text-first slides · Round 2 prototype · 30 November 2026

## Slide 1 — KAHIYE / ROUND 2 PROTOTYPE

# Hear the record. Before it becomes the application.

Kahiye  कहिए

Speak the Details. Prepare with Clarity.

Voice-first intake and Hindi verification for service desk operators helping bereaved families prepare Surviving Member Certificate applications.

Working prototype · 6 synthetic edge cases · Field pilot next

*Team Zero1 · Working prototype · 30 November 2026*

---

## Slide 2 — 01 / PROBLEM & SOLUTION

# A family tells a story. The form needs precise facts.

Operators translate grief, documents and spoken accounts into administrative fields. Families may struggle to check the result.

**01**

**Names disagree**
“Mahesh Kumar” on one record; “Mahesh Chand” on another. A confident transcription cannot resolve identity.

**02**

**Relationships shift**
“Pooja is his sister” becomes “daughter.” Dense forms can hide an error the family would immediately hear.

**03**

**Evidence arrives late**
A named survivor’s ID is missing. Discovering it after preparation can mean rework or another visit.

**Our solution:** make the record audible, uncertainty visible, and corrections reviewable before copying it into the application.

*Team Zero1 · Designed for service desk operators and bereaved families*

---

## Slide 3 — 02 / PROBLEM & SOLUTION

# Speak → check → hear → prepare.

**1**

**Speak the case**
Dictate short sections with Wispr Flow or the browser microphone. Review the proposed fields before applying.

**2**

**Check & flag**
Local rules check entered document observations, missing evidence and conflicting names. Uncertainty stays visible.

**3**

**Hear & correct**
Play plain Hindi. Dictate a supported correction; preview and apply it to the right person without replacing the case.

**4**

**Prepare the packet**
Copy application fields, a declaration draft and next steps. Outstanding checks remain attached to the draft.

“पूजा महेश की बहन है, बेटी नहीं।” Before: daughter. After reviewed correction: sister.

**Preparation packet · example** Draft — needs desk review Outstanding check: deceased name conflict — “Mahesh Kumar” / “Mahesh Chand”.

*Prepare with the family. Keep unresolved evidence visible for the service desk.*

---

## Slide 4 — 03 / WHY VOICE FIRST · BUILT TODAY

# The family becomes part of the final check.

**Why the loop matters**
Dictation reduces the translation burden. Hindi read-back gives the applicant another way to inspect the facts.

**Our differentiator:** connect each correction to an existing person, preserve document conflicts, and re-check affected facts.

A spelling clash is a question to resolve—not a name to silently “fix.”

**Working prototype**

- Six synthetic cases, plus live dictation input.
- Supported Hindi, English and Hinglish extraction/corrections; preview, apply and undo.
- Per-person evidence checks and pinned discrepancies.
- Hindi audio: browser voice with local eSpeak NG fallback.
- Copy/print preparation packet; zero-key Docker startup.

**Built for accountable preparation:** the operator reviews document details, the family checks the Hindi read-back, and unresolved issues stay with the draft.

*Team Zero1 · Reviewable corrections, source-specific names and explicit next steps*

---

## Slide 5 — 04 / WHO IT IS FOR & ADDRESSABLE MARKET

# One desk first. A repeatable operator workflow next.

**User, beneficiary, buyer**
**User:** CSC, e-District facilitation-counter and SDM desk operators handling recurring applications.

**Beneficiary:** families visiting during bereavement; no new app to learn.

**Buyer hypothesis:** desk owners or facilitation networks. Test a per-desk subscription after demonstrating saved rework.

**A concrete distribution network**
**3,884 CSCs in Delhi;** 13 revenue districts / 39 subdivisions.[1,2]

**516,787 CSCs across India.** Within this network, UP, Bihar and MP together have **211,037 CSCs.**[2]

**Our wedge:** 1 North-West Delhi desk, then certificate-serving desks within these networks.

**Bottom-up planning:** at an assumed 50 cases per desk per month: 100 desks = 5,000 preparations/month; 1,000 desks = 50,000. CSCs are the distribution opportunity; the certificate-serving subset is the pilot’s sizing task.

*[1] Delhi Gazette, 3 Sep 2026. [2] MeitY / PIB, 5 Aug 2026; CSC counts as of 30 Jun 2026.*

---

## Slide 6 — 05 / THIRD-PARTY DEPENDENCIES & RESILIENCE

# Reliable by design. No paid AI API required.

Wired into this build | Cost / availability risk → response |

**Wispr Flow desktop dictation** Focused text-box insertion; no native API | Optional plan limits, subscription and connectivity → use browser microphone, typing or guided entry. |

**Web Speech APIs** SpeechRecognition + hi-IN speechSynthesis | If speech capture fails, use typed input. If the Hindi browser voice fails, playback falls back to local eSpeak NG. |

**eSpeak NG in Docker** Local Hindi audio endpoint | Hosting/CPU cost; synthetic voice quality → bounded requests; if audio fails, read the visible Hindi script. |

**Local extraction & Delhi checks** Structured fields, name comparisons and rules | Unsupported phrasing prompts clarification or guided entry. Rules remain versioned and subject to desk review. |

**React + Vite / Express / Node 24** One Docker container, port 3000 | Hosting and maintenance remain; a running local deployment can use typed input, rules and local audio without internet. |

**API-independent core:** extraction, checks and local Hindi audio incur no third-party AI/TTS API fees. Hosting costs remain. Broader OpenAI/Gemini parsing is planned, not enabled in this build.

*Case state: tab memory. Local TTS: server memory. Browser/Wispr voice may need internet and send audio to providers.*

---

## Slide 7 — 06 / VALIDATION & GO-TO-MARKET PLAN

# Earn the next desk with evidence from the first.

**1**

**Baseline & shadow pilot**
Recruit 1 North-West Delhi desk through direct operator outreach. Observe monthly volume and rework drivers; start with 20 consented shadow cases.

Run Standard vs Typed vs Spoken Kahiye on matched synthetic tasks.

**2**

**Live desk integration**
Proceed with desk approval after safety review. Refine Hindi phrasing and correction handling with operators.

Measure support effort and willingness to pay; test a per-desk subscription.

**3**

**District & service expansion**
Use pilot evidence and operator referrals to recruit neighbouring CSCs and subdivision desks.

Add Legal Heir, Domicile and Income workflows only after validating each jurisdiction’s rules.

**Preparation time** Median seconds to reviewed draft

**Factual errors caught** Unique seeded issues; verify attribution

**Correction effort** Actions + retries, including typed fallback

**Proposed pilot gate:** ≥25% lower median preparation time vs standard, with zero unflagged seeded critical errors. Measure on matched tasks with counterbalanced order.

*Next milestone: secure the first desk partner and complete the 20-case shadow pilot.*

---

## Slide 8 — KAHIYE / THE NEXT STEP

# A clearer record. A family that can check it.

One spoken account. Visible discrepancies. A Hindi confirmation loop before submission.

**What we have built**
A working, zero-key preparation prototype with live dictation input, local checks, Hindi audio, corrections and draft outputs.

**What we are asking for**
One North-West Delhi service desk partner for a 20-case shadow pilot—then expand only when the results justify it.

**Github** github.com/rgb-99/Kahiye

**3-minute demo** youtu.be/wf_zD9g9gmU

**Live app** kahiye.onrender.com

*Speak the Details. Prepare with Clarity. · Team Zero1 · Round 2 prototype*

---

## Evidence and submission notes (not additional slides)

- Grounded in application commit 17432d8, inspected 30 November 2026. PRD and SYSTEM_DESIGN contain planned capabilities; implementation takes precedence.
- Source [1]: [Delhi Revenue Department Gazette, 3 September 2026](https://revenue.delhi.gov.in/sites/default/files/revenue/circulars-orders/275980.pdf), pp. 4–5. Establishes 13 registration districts / 39 subdivisions coterminous with revenue boundaries and lists the 13 revenue districts. This replaces the brief's outdated 11/33 numbers. North-West's listed subdivisions are Kirari, Nangloi Jat and Rohini; verify the pilot desk's current jurisdiction.
- Source [2]: [MeitY written Lok Sabha reply, PIB, 5 August 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295103&lang=2&reg=48), state-wise CSC/VLE counts as of 30 June 2026: Delhi 3,884; India 516,787; UP 110,183 + Bihar 62,561 + MP 38,293 = 211,037 (our sum). These are network counts, not verified certificate-serving desks or paying customers. Do not add subdivisions as extra desks: that would conflate geographies and establishments. Market scenarios assume 50 cases/month and 100/1,000 desks; no measured demand, signed partners or performance gains are claimed.
- [North-West Delhi service guidance](https://dmnorthwest.delhi.gov.in/service/legal-heir-certificate/) and [Revenue Department Surviving Member information](https://revenue.delhi.gov.in/revenue/surviving-member) underpin docs/DOMAIN_RULES.md. Public sources differ on some formalities; desk confirmation remains necessary. Surviving Member and Lal Dora are separate services.
- Dependencies: package.json pins React 19.1.1, Express 5.1.0, Zod 4.6.7, Vite 7.3.8 and TypeScript 5.9.2. Docker uses Node 24 and eSpeak NG. [eSpeak NG](https://github.com/espeak-ng/espeak-ng) is GPL-3.0-or-later; preserve applicable licensing/source obligations when distributing it.
- [Wispr Flow plans](https://wisprflow.ai/pricing): optional subscription/usage limits; no fixed price is assumed. [Native API quickstart](https://api-docs.wisprflow.ai/quickstart): separate approved access; not integrated. No active OpenAI/Gemini model; /api/extract returns live_mode_disabled even if a key is configured.
- Resilience is route-specific: local parsing is always used, not an implemented live-LLM failover. Browser Hindi audio automatically falls back to the local TTS endpoint. Microphone/Flow failure requires choosing typing/guided entry. A running local Docker instance can retain these local paths without internet; first installation/build requires dependency downloads. Hosted deployments still require access to their host. Browser ASR and Wispr are not guaranteed offline.
- Privacy: case state is ephemeral tab memory; local TTS processes sentences in server memory. Browser speech/Wispr may send audio externally. Clear Case cannot erase third-party history, downloaded exports or clipboard contents.
- Code evidence: src/Workspace.tsx (workflow/benchmark); src/domain/workflow.ts (bounded parsing/corrections); src/domain/caseState.ts (mutation/review); src/domain/evidence.ts and review.ts (checks); fixtures.ts and domainFixtures.ts (six synthetic cases); src/voice.ts and tts.mjs (audio); server.mjs (capabilities, disabled live adapter); Dockerfile and docker-compose.yml (zero-key startup).
- Benchmark protocol: compare the same factual difficulty across modes, rotate order to reduce learning effects, separate intake from correction actions, annotate typed fallbacks, and independently score unique seeded issues against the source packet. Current instrumentation records elapsed time, issues caught and correction effort; no completed comparative dataset is asserted. A shadow pilot is not proof of reduced official rejection rates.
- Export: open deck.html in Chrome/Edge, click Print / Save as PDF, use Save as PDF, margins None, scale 100%, disable headers/footers and enable background graphics. CSS supplies 13.333 × 7.5 inch pages. Arrow keys navigate the screen deck; all eight slides print.
- Submission links supplied by Team Zero1: [Github](https://github.com/rgb-99/Kahiye), [Demo](https://youtu.be/wf_zD9g9gmU), [Live app](https://kahiye.onrender.com/). Verify video visibility and duration in the submission account. PDF must remain ≤30 pages and <10 MB. Regenerate HTML with node docs/pitch/build-deck.mjs after editing its slide data, then print again.
