# Kahiye: Domain Rules, Hindi Templates and Synthetic Fixtures

Version 1.1 · Reviewed 30 November 2026 · Rule set `delhi-smc-2026-11-30-v1.1`

Read with [PRD](./PRD.md), [TRD](./TRD.md), [System Design](./SYSTEM_DESIGN.md) and [Execution Plan](./EXECUTION_PLAN.md). This document defines deterministic preparation behavior, not a legal entitlement engine. The new `domain-01`–`domain-03` fixtures extend, rather than silently replace, the earlier PRD fixtures.

## 1. Source Register and Administrative Scope

**Surviving Member and Lal Dora are different services.** The official catalogue lists them separately. Do not ask for land ownership, khasra details or Lal Dora evidence in this workflow merely because both involve a revenue office. Kahiye prepares a Surviving Member case for the relevant service desk/SDM process. [S0: e-District application catalogue](https://edistrict.delhi.gov.in/in/en/Public/ApplicationForm.html)

| Source | Use and limitation |
|---|---|
| [S1: North-West service guidance](https://dmnorthwest.delhi.gov.in/service/legal-heir-certificate/) | District checklist baseline; source page carries an older update date. Review date is not a government revision date. |
| [S2: e-District guideline](https://edistrict.delhi.gov.in/Public/ViewUploadScanDocumentTemplate?q=jWdPxdcDpwWlm4OG+ipyvwLqhz7b9TKwPuPuOKYWVcM%3D) | Evidence alternatives and submission notes; bundled rules must retain source/version. |
| [S3: Revenue service information](https://revenue.delhi.gov.in/revenue/surviving-member) | Aadhaar alternatives and adult declaration arrangements for minors; some formalities differ from S1/S2. |
| [S4: District-linked application PDF](https://cdn.s3waas.gov.in/s3b1eec33c726a60554bc78518d5f9b32c/uploads/2019/11/2019111572.pdf) | Three pages visually inspected. Numbered paper-form mapping only; not a verified live portal contract. |
| [S5: Older affidavit example](https://revenue.delhi.gov.in/sites/default/files/revenue/generic_multiple_files/faq/anx31.pdf) | Widow-specific example; cannot be generalized to every applicant. |
| [S6: Revenue workflow chart](https://revenue.delhi.gov.in/sites/default/files/revenue/rti-files/46-3.pdf) | Describes administrative examination/verification before issuance. Kahiye does not replace this process or promise its timings. |

Authority labels used below: `PUBLISHED` = supported by the cited public guidance; `PRODUCT` = conservative preparation safeguard; `DESK_CONFIRM` = unresolved procedural applicability. Never display a PRODUCT rule as legislation. Public pages are not perfectly consistent: attestation, declaration/signatory details and office procedures require desk confirmation rather than an invented merged rule.

## 2. Delhi Surviving Member Rulebook

### 2.1 Mandatory, conditional and supporting evidence

S1's baseline requires Indian citizenship and Delhi residence, applicant/survivor identity evidence, applicant address evidence for both address categories, death evidence, declaration and photographs. Additional survivor listing applies above four members. Translate these into preparation checks, not automatic approval or rejection. [S1](https://dmnorthwest.delhi.gov.in/service/legal-heir-certificate/)

| ID | Applies to / condition | Exact implementation predicate | Outcome when unmet |
|---|---|---|---|
| R01 | Applicant | Citizenship=`indian`, Delhi residence=`yes`, both confirmed | Unknown → missing-information question; adverse/uncertain → desk review, no legal rejection |
| R02 | Each unique applicant/survivor person ID | At least one explicitly linked identity item reviewed by operator, supported category, no active subject-identity conflict | Missing/unknown/unreviewed evidence remains blocking |
| R03-P | Applicant present address | Reviewed evidence explicitly supports present address; material values agree or discrepancy resolved with source | Missing/conflicted blocks; do not substitute permanent address automatically |
| R03-R | Applicant permanent address | Same predicate for permanent address | Same-address confirmation permits explicit dual linkage of one suitable document, not automatic satisfaction |
| R04 | Deceased | Reviewed death certificate; deceased identity/date observations checked | Missing certificate or conflicting name/date blocks |
| R05 | Survivor count >4 | Additional member list prepared with all rows and reviewed | Conditional missing task; four or fewer → not applicable |
| R06 | Declaration | Applicable format and signatories reviewed; signed-evidence status separately recorded | Draft generation never marks signed/reviewed |
| R07 | Applicant, deceased and survivors | Photo availability/review per unique person | Missing/unreviewed photo task; no image upload required in MVP |
| R08 | Submission channel | Operator records current desk-formality review, source and disposition | Uncertain → desk confirmation pinned |

R02 alternatives include Aadhaar, PAN, passport, voter ID, driving licence and a photo ration card; an unspecified government-recognized document requires category confirmation. R03 may use suitable identity/address documents, bank passbook, registered rental evidence or listed utility evidence. Photograph guidance specifies colour images of approximately 5 × 4.5 cm. S2 includes self-attestation and possible physical verification. Preserve source links for the full specification. [S2](https://edistrict.delhi.gov.in/Public/ViewUploadScanDocumentTemplate?q=jWdPxdcDpwWlm4OG+ipyvwLqhz7b9TKwPuPuOKYWVcM%3D)

**Identity and relationship evidence are different.** A voter ID with no relevant relative field cannot prove an arbitrary sibling relationship. Ration-card entries or birth records may supply relationship observations if they actually state the link, but the reviewed checklist does not establish a universal separate birth-certificate mandate for every member. Do not automatically treat a birth certificate as an accepted substitute for every ID requirement. Set `acceptance=desk_confirm` unless its intended use has been reviewed.

Deceased Aadhaar is optional supporting comparison evidence, not an invented mandatory item. Applicant Aadhaar is not the exclusive identity route. S3 explicitly offers alternatives and describes an adult declaration arrangement for children under 18; it also states attestation instructions that differ from S2. Preserve the conflict as a procedural review item. [S3](https://revenue.delhi.gov.in/revenue/surviving-member)

### 2.2 Evidence state algebra

Each item has independent `availability`, `operatorReviewed`, `acceptance`, `subjectPersonId`, `supports[]` and observations. UI states map to the TRD evidence enum:

- `unknown`: no reliable answer; `missing`: not available now.
- `reported_available`: applicant says it exists; not inspected.
- `operator_reviewed`: operator confirms inspection; not authenticity verification.
- `acceptance`: `listed_category | desk_confirm | rejected_for_target`. A reviewed document can still fail the specific target.

`satisfied(target)` requires at least one `operator_reviewed` item explicitly linked to that target, `acceptance=listed_category` or recorded desk acceptance, and no unresolved material observation conflict for that target. `will bring tomorrow` never changes current availability. A single document can satisfy multiple targets only through explicit links; a missing card cannot be fixed by deleting its holder.

Statuses for rule outputs: `satisfied_for_preparation | missing | unknown | conflicted | confirm_at_desk | not_applicable`. Add `not_applicable` to the TRD's checklist enum rather than representing an inapplicable rule as missing. Keep evidence status separate from rule status.

### 2.3 Family, eligibility and relationship logic

| ID / authority | Trigger | Deterministic handling |
|---|---|---|
| F01 PRODUCT | Person named as spouse, child, parent, sibling or another relative | Create reported relationship to the deceased; do not calculate inheritance rank or shares |
| F02 PRODUCT | “My sister” without speaker identity | Ask which person is speaking and the relationship to the deceased; no automatic relationship assignment |
| F03 PRODUCT | Two people with same/similar name | Separate stable IDs; disambiguate before mutation |
| F04 PRODUCT | Survivor age <18 at reference date | Request adult representative name, relationship to minor, contact-at-desk availability and authority/signatory review; do not assume applicant is legal guardian |
| F05 DESK_CONFIRM | Minor signature/authority unclear | Keep `MINOR_SIGNATORY_REVIEW` open; do not invent an ID exemption or electronic signature |
| F06 PRODUCT | Married daughter | Retain daughter; marriage itself creates no adverse issue or disqualification |
| F07 PRODUCT | Reported married-name/alias differs across sources | Preserve both names and ask for linking explanation/evidence; do not infer marriage from surname or demand marriage proof universally |
| F08 PRODUCT | Person described as already deceased | Preserve context person and death timing; exclude from current survivor rows only through explicit confirmed classification |
| F09 DESK_CONFIRM | Relative died after principal deceased, or timing unknown | Record both dates if known and require desk review of applicable family snapshot; do not silently exclude or include |
| F10 PRODUCT | Family disputes inclusion, spouse status or relationship | Preserve alternatives; no automatic resolution by majority vote or operator guess |
| F11 PRODUCT | Family completeness not confirmed | Ask about absent members; prevent completeness assertion in declaration |
| F12 PRODUCT | Required name/date/relationship unknown | Keep null; no inference from age, gender, co-residence or document possession |

Use `referenceDate=2026-11-30` in fixtures. For live cases display local reference date and allow an explicit corrected reference date. If only an approximate age straddles 18, set minor status `uncertain`. Completed-year age from DOB uses calendar year/month/day, not elapsed milliseconds/365.25. Do not invent a legal minimum parent-child age gap; implausibility is a request for review, not proof of fraud.

Living spouse, children and parents are common narrative roles, not an exhaustive allowlist. No rule automatically excludes a sibling, married daughter, nonresident member or child of a predeceased person. Ask about relevant context and refer disputed inclusion; do not classify legal heirs.

### 2.4 Required model extensions to TRD 1.0

Implement `CaseState.schemaVersion='1.1'`; keep the existing Field wrapper/provenance and add:

```ts
type FamilyContext = {
  personId: string;
  relationshipToDeceased: Field<string>;
  lifeStatus: Field<'living' | 'deceased' | 'unknown'>;
  deathDate: Field<string>;
  classification: 'survivor' | 'context_only' | 'needs_review';
};
type MinorRepresentation = {
  minorPersonId: string;
  representativePersonId: string | null;
  relationshipToMinor: Field<string>;
  authorityReview: 'unknown' | 'desk_confirm' | 'confirmed_at_desk';
  sourceRefs: string[];
};
```

Also add `referenceDate`, `familyContext[]`, `minorRepresentations[]`, evidence `acceptance`, and `formExtras` for optional parental names/gender, structured addresses, death-certificate issue date and applicant relation when applicant is not a survivor. `supports[]` stays explicit. Separate family-context persons do not count toward R05. Increase the people cap from 22 to 32 (20 survivors plus deceased/applicant/context/representatives), keeping 20 survivors and 40 observations as tested limits. Reject overflow without truncation.

Store private identifiers/contact details as deferred/manual-entry placeholders in the prototype, not real full values. Extra fields are optional and cannot be silently synthesized from a name. Proposals affecting life status, context classification or representative selection require explicit typed actions and confirmation; do not expose these through generic arbitrary JSON paths.

## 3. Discrepancy Taxonomy and Resolution Rules

Material describes impact on record correctness or completeness, not an accusation of fraud. Severity and `blocksPrepared` are separate. IDs are stable by rule/person/field, with an evidence fingerprint to reopen changed conflicts.

| Code | Trigger | Category / block | Permitted resolution |
|---|---|---|---|
| NAME_MATERIAL | Same linked subject and name field, substantive unequal tokens; e.g. Kumar/Chand | Material / yes | Correct an explicitly acknowledged transcription error or record desk-supported resolution; preference alone insufficient |
| NAME_VARIANT | Same subject, curated alias or high similarity; Sunita/Suneeta | Minor-looking review / yes for required name | Confirm exact record spelling and document linkage; retain variants and unresolved identity questions |
| NAME_FORMAT | NFC/case/spacing/honorific normalization gives equality | Minor / no | Preserve raw strings; show optional information, no repeated question |
| ID_MISSING | Named applicant/survivor lacks qualifying current evidence | Material completeness / yes | Supply and review alternative suitable evidence; retain person |
| ADDRESS_MATERIAL | Evidence linked to same address target disagrees in house/locality/PIN | Material / yes | Correct entry or provide/review appropriate address evidence; different present/permanent addresses alone are valid |
| ADDRESS_FORMAT | Only safe whitespace/case differences | Minor / no | Preserve display text; no invented locality/abbreviation equivalence |
| RELATION_UNCERTAIN | Ambiguous speaker/target or two contradictory relation assertions | Material / yes | Explicit subject/deceased/relation correction and read-back |
| AGE_DOB_CONFLICT | Exact supplied age differs from DOB-derived completed years at same reference date | Material review / yes | Verify reference date and authoritative source; never silently edit DOB |
| AGE_APPROXIMATE | Only approximate age reported with no conflicting exact value | Minor / normally no | Label approximate; under-18 boundary uncertainty still invokes signatory review |
| DATE_INVALID | Invalid calendar date, future death date, or ambiguous date order | Material / yes | Explicit corrected/confirmed date; do not reinterpret automatically |
| MINOR_SIGNATORY_REVIEW | Minor/uncertain minor status and representative authority unresolved | Procedural review / yes | Desk-confirmed representative/signatory path; no assumed guardianship |
| FAMILY_SNAPSHOT_REVIEW | Predeceased/postdeceased timing or inclusion unresolved | Procedural review / yes | Preserve contextual facts and request desk decision |
| COMPLETENESS_UNCONFIRMED | Current family list not acknowledged | Material completeness / yes | Applicant acknowledgement tied to current content, not playback completion |
| DECLARATION_REVIEW | Format/signatures/applicability unreviewed | Procedural review / yes | Explicit applicable-format and signatory review |

Matching algorithm: compare only same-subject/same-field observations; NFC + whitespace + Latin case + leading honorific normalization; retain raw tokens. Levenshtein similarity ranks questions, not identity. Initial threshold 0.85 with same token count is a review heuristic. Curated aliases cover examples below the threshold; unknown cross-script pairs remain unresolved. Different substantive second tokens always retain material treatment. Never use generic Soundex as proof of Hindi name equivalence.

Each issue records `sourceRefs`, actual values, `reasonCode`, resolution provenance and the evidence fingerprint. “Ask later” and “referred” stay open. Resolved transcription observations are superseded, not erased. Readiness is recalculated after every edit and undo; “Prepared for operator review” still does not mean accepted for submission.

## 4. Plain Hindi Read-Back Templates

These are original product copy. Braces denote escaped data, not instructions to a language model. Names are reproduced exactly; a pronunciation aid is optional and must never replace the form spelling. Romanized hints assist the operator and are not sent to Hindi TTS by default.

| ID | Devanagari template | Romanized hint |
|---|---|---|
| H01 Start | मैं अभी दर्ज की गई जानकारी पढ़कर सुनाऊँगा। जहाँ कुछ गलत लगे, वहीं बता दीजिए। हम उसे सुधार देंगे। | Main abhi darj ki gayi jaankari padhkar sunaunga. Jahaan kuch galat lage, wahin bata dijiye. |
| H02 Deceased | दर्ज जानकारी के अनुसार, {deceasedName} जी का निधन {deathDateHindi} को हुआ था। क्या नाम और तारीख सही हैं? | Darj jaankari ke anusaar, {name} ji ka nidhan {date} ko hua tha. Kya naam aur tareekh sahi hain? |
| H03 Applicant | यह आवेदन {applicantName} जी दे रहे हैं। उनका {deceasedName} जी से रिश्ता {applicantRelationHindi} दर्ज है। क्या यह सही है? | Yeh aavedan {applicant} ji de rahe hain. Unka {deceased} ji se rishta {relation} darj hai. |
| H04 Member | सूची में {memberName} जी का नाम है। उम्र {ageHindi} दर्ज है और {deceasedName} जी से रिश्ता {relationHindi} है। क्या यह ठीक है? | Soochi mein {member} ji ka naam hai. Umr {age} darj hai aur {deceased} ji se rishta {relation} hai. |
| H05 Unknown | {personName} जी की {fieldHindi} अभी साफ़ नहीं है। आप इसे बता सकेंगे, या इसे बाद में जाँचना होगा? | {Person} ji ki {field} abhi saaf nahin hai. Aap ise bata sakenge, ya baad mein jaanchna hoga? |
| H06 Missing ID | {personName} जी के पहचान का कागज़ अभी उपलब्ध नहीं है। उनके लिए कौन-सा पहचान दस्तावेज़ लाया जा सकता है? | {Person} ji ke pehchaan ka kaagaz abhi uplabdh nahin hai. Kaun-sa pehchaan dastaavez laaya ja sakta hai? |
| H07 Reported only | आपने बताया कि {documentHindi} उपलब्ध है। उसे देखकर जाँचना अभी बाकी है। | Aapne bataya ki {document} uplabdh hai. Use dekhkar jaanchna abhi baaki hai. |
| H08 Name clash | {sourceOneHindi} में नाम “{valueOne}” है और {sourceTwoHindi} में “{valueTwo}” है। क्या कागज़ों में ही अलग नाम हैं, या हमने लिखने में गलती की है? | {Source1} mein naam {one} hai aur {source2} mein {two}. Kya kaagazon mein hi alag naam hain, ya humne likhne mein galti ki hai? |
| H09 Unresolved | हमने आपकी बात नोट कर ली है। कागज़ों में यह फर्क अभी बना हुआ है; इसे सेवा केंद्र पर साफ़ कराना होगा। | Humne aapki baat note kar li hai. Kaagazon mein yeh farq abhi bana hua hai. |
| H10 Correction | सुधार कर दिया है। {memberName} जी का {deceasedName} जी से रिश्ता अब {relationHindi} दर्ज है। क्या अब सही है? | Sudhaar kar diya hai. {Member} ji ka {deceased} ji se rishta ab {relation} darj hai. |
| H11 Minor | {minorName} जी की उम्र {age} साल बताई गई है। उनकी ओर से कौन वयस्क साथ हैं? हस्ताक्षर किसके होंगे, यह सेवा केंद्र से जाँचना है। | {Minor} ji ki umr {age} saal batai gayi hai. Unki or se kaun vayask saath hain? |
| H12 Completeness | क्या परिवार में कोई और जीवित सदस्य हैं जिनका नाम अभी इस सूची में नहीं आया है, चाहे वे आज यहाँ न आए हों? | Kya parivaar mein koi aur jeevit sadasya hain jinka naam abhi is soochi mein nahin aaya hai? |
| H13 Address | आपने अभी का पता {presentAddress} बताया है। कागज़ में {observedAddress} लिखा है। यह पुराना पता है, स्थायी पता है, या लिखने में गलती हुई है? | Aapne abhi ka pata {present} bataya hai. Kaagaz mein {observed} likha hai. Yeh purana ya sthayi pata hai? |
| H14 Predeceased | आपने बताया कि {personName} जी का निधन {deceasedName} जी से पहले हो चुका था। यह बात अलग नोट की है। परिवार की सही सूची सेवा केंद्र से जाँचनी होगी। | Aapne bataya ki {person} ji ka nidhan {deceased} ji se pehle ho chuka tha. Yeh baat alag note ki hai. |
| H15 Ready draft | आपकी बताई जानकारी का मसौदा तैयार है। {pendingCount} बातें अभी जाँचनी बाकी हैं। यह प्रमाणपत्र जारी होने की पुष्टि नहीं है। | Aapki batai jaankari ka masauda taiyaar hai. {Count} baatein abhi jaanchni baaki hain. |
| H16 Pause | हम यहीं रुक सकते हैं। जब आप तैयार हों, तब आगे की जानकारी लेंगे। | Hum yahin ruk sakte hain. Jab aap taiyaar hon, tab aage ki jaankari lenge. |

Relationship dictionary: wife=`पत्नी`, husband=`पति`, son=`बेटा`, daughter=`बेटी`, mother=`माँ`, father=`पिता`, brother=`भाई`, sister=`बहन`, other=`बताया गया अन्य रिश्ता: {verbatim}`. Use the neutral “रिश्ता … दर्ज है” pattern to avoid gender agreement errors. Do not infer sex/gender from a relationship or name.

`ageHindi`: exact “{n} साल”; approximate “लगभग {n} साल”; unknown “अभी नहीं बताई गई”. Dates use day + Hindi month name + year, never ambiguous numeric order. Never insert `null`, `undefined`, or invented values into speech. Read conflicts as conflicts; unknown deceased name uses “जिनके लिए प्रमाणपत्र चाहिए” rather than a fabricated identity.

Generate short sentence objects with field dependencies and hashes. Acknowledge each section after the applicant responds. Changes invalidate affected hashes; playback completion is not consent. Stop TTS before Dictate Correction and stop recognition before TTS. In the absence of a Hindi voice, show the same script for operator reading.

## 5. Official Application Mapping and Declaration Output

### 5.1 Verified mapping boundary

S4 is an older published paper form, not the authenticated portal. Its declaration references IPC provisions and a parent-signature note for minors. Do not rewrite legal clauses automatically or claim a new draft is official. Verify current wording at the desk. The following numbers map to S4; descriptions are abbreviated, not verbatim labels. [S4, pages 1–3](https://cdn.s3waas.gov.in/s3b1eec33c726a60554bc78518d5f9b32c/uploads/2019/11/2019111572.pdf)

| Paper field | Kahiye export key |
|---|---|
| 1–2 Registration/UID alternatives | `manual.registrationOrIdentityNumber` |
| 3 Applicant identity | `applicant.name` |
| 4–6 Applicant parent/spouse identities | `formExtras.applicant.{father,mother,spouse}` |
| 7–8 Gender/birth | `formExtras.applicant.gender`, `applicant.dob` |
| 9 Contact | `manual.contact` |
| 10 Present residence | `formExtras.address.present` |
| 11 Address equality | `formExtras.address.sameConfirmed` |
| 12 Permanent residence | `formExtras.address.permanent` |
| 13 Purpose | `purpose` |
| 14 Applicant relationship | `applicantRelationshipToDeceased` |
| 15 Deceased identity | `deceased.name` |
| 16–18 Deceased parent/spouse/gender | `formExtras.deceased` |
| 19 Death record, issuance/death dates | `manual.deathRecordNumber`, `formExtras.deathIssueDate`, `deceased.deathDate` |
| 20 Survivor rows with evidence/photo | `members[]` |
| 21 Applicant identification evidence | `evidence.applicantIdentity` |
| 22–23 Address evidence | `evidence.{present,permanent}` |
| 24 Declaration | `declarationDraft` |

Address components: house, locality, sublocality, town/village, subdivision, district, state, country, PIN. Footer includes place/date/signature. Additional rows above four preserve the same member attributes. Full ID/contact numbers are entered outside the prototype. This mapping does not establish portal element IDs or automated submission compatibility.

### 5.2 Output contract and generator gates

Copy-ready field output uses confirmed values and explicit `[TO BE CONFIRMED]` blanks. For a conflicted name output the two source variants and `[UNRESOLVED]`; do not call the provisional spelling final. Readiness metadata and pending actions accompany the full packet. Address strings are not split by guesswork: structured components are operator-confirmed or blank.

The renderer produces **original preparation drafts**, with a banner retained when copying: `PREPARATION DRAFT — verify current official format and signatures before submission`. The verified official declaration remains available through S4, and the widow-specific alternative through S5. No exact, current English/Hindi portal declaration was verified; claiming otherwise would be misleading. Do not paste a generic draft over required portal legal text.

### 5.3 English preparation draft

```text
PREPARATION DRAFT — verify current official format and signatures before submission.

To the responsible Sub-Divisional Magistrate / service desk,
Subject: Preparation of a Surviving Member Certificate application concerning {deceasedName}.

I, {applicantName}, residing at {applicantAddress}, request assistance with this application for {purpose}. My stated relationship to {deceasedName} is {applicantRelationship}.

The death date reported for this application is {deathDate}. The death-record details must be checked against the attached evidence.

The family information supplied for review is:
{numberedMemberRows: name | age or unknown | relationship to deceased}

{familyCompletenessClause}
{minorRepresentationClause}

Items requiring confirmation before completion:
{unresolvedIssuesOrNoneRecorded}

I have reviewed the information read back to me and request correction of any inaccurate entries before signing the applicable official declaration.

Applicant: {applicantName}
Place: {placeOrBlank}
Date: {dateOrBlank}
Signature: [To be completed on the applicable official form]
```

### 5.4 Hindi preparation draft

```text
तैयारी का मसौदा — जमा करने से पहले वर्तमान आधिकारिक प्रारूप और हस्ताक्षर की आवश्यकता जाँचें।

संबंधित उप-मंडल मजिस्ट्रेट / सेवा केंद्र के लिए,
विषय: {deceasedName} के संबंध में जीवित सदस्य प्रमाणपत्र के आवेदन की तैयारी।

मैं, {applicantName}, निवासी {applicantAddress}, {purpose} के लिए इस आवेदन की तैयारी का अनुरोध करता/करती हूँ। {deceasedName} से मेरा बताया गया रिश्ता {applicantRelationshipHindi} है।

इस आवेदन के लिए मृत्यु की तारीख {deathDateHindi} बताई गई है। मृत्यु संबंधी विवरण संलग्न दस्तावेज़ से जाँचे जाने हैं।

जाँच के लिए दिए गए पारिवारिक विवरण:
{numberedMemberRowsHindi: नाम | उम्र या अज्ञात | मृतक से रिश्ता}

{familyCompletenessClauseHindi}
{minorRepresentationClauseHindi}

पूरा करने से पहले जाँचने योग्य बातें:
{unresolvedIssuesHindi}

मुझे पढ़कर सुनाई गई जानकारी की मैंने समीक्षा की है। लागू आधिकारिक घोषणा पर हस्ताक्षर करने से पहले गलत प्रविष्टियों को ठीक करने का अनुरोध है।

आवेदक: {applicantName}
स्थान: {placeOrBlank}
तारीख: {dateOrBlank}
हस्ताक्षर: [लागू आधिकारिक प्रपत्र पर किए जाने हैं]
```

Only insert the review sentence after current read-back acknowledgement; otherwise substitute `[Applicant review pending]` / `[आवेदक की समीक्षा बाकी है]`. Do not infer signature agreement from audio playback.

Completeness clause if acknowledged and no inclusion dispute: “I have been asked about other family members and have confirmed this list for preparation.” Otherwise: `[Family completeness not confirmed — do not sign as complete]`. Hindi: “अन्य पारिवारिक सदस्यों के बारे में पूछे जाने पर मैंने तैयारी के लिए इस सूची की पुष्टि की है।” Otherwise: `[परिवार की पूरी सूची की पुष्टि बाकी है]`.

Minor clause names only the reported representative and says authority/signatory review is pending unless desk-confirmed. Never state legal guardianship as an inferred fact. Suppress widow-specific language for non-spouse applicants. Retain unresolved disputes even when all fields have values.

## 6. Complete JSON-Ready Domain Fixtures

### 6.1 Fixture format and deterministic expansion

The JSON blocks below are **DomainFixture v1.1 seeds**, not direct TRD `CaseState` dumps. This compact format avoids hundreds of repeated Field wrappers. `expandDomainFixture` must deterministically create the runtime CaseState and source references; no LLM participates.

Expansion contract:

1. Validate all listed keys; IDs are opaque. Each person/scalar creates source `fixture:{fixtureId}:{path}`; non-null seed facts become confirmed at revision 1 unless an explicit observation conflicts. Null values remain unknown.
2. Set synthetic=true, epoch to a new session value, schemaVersion=1.1, referenceDate and rule version from the seed. Map people by ID. Populate applicant/deceased and survivor rows by explicit IDs; context persons remain outside survivor count.
3. `documents[]` maps to Evidence. `checks[]` explicitly supplies R02/R03/R04/R05/R06/R07/R08 evidence/review statuses. Reviewed checklist items have synthetic operator-review provenance; they are not generated from expected answers. `acceptance` is explicit on each document; no missing evidence becomes reviewed by default.
4. For checks not covered by documents, materialize a synthetic evidence/review item from the check ID and target. `not_applicable` is valid only where the rule's predicate is false. Declaration/desk checks record the specified synthetic review decision rather than a real administrative finding.
5. Materialize `familyContext`, `minorRepresentations`, and formExtras only from supplied values. Fields not present in the seed become null, not guessed. Initial read-back and family-list acknowledgements are empty, even if intake says the list is complete.
6. Derive issues from facts/checks. `expected` is isolated test oracle data and must never be fed to parser, matching engine, initial state or live model. Fixture notes deliberately describe some wrong initial facts; the engine may discover them only through the scripted correction/evidence.
7. Script actions execute normal proposal/preview/apply/review APIs. Acknowledgements in scripts target freshly generated hashes. No fixture button may silently resolve all issues.

All examples are fictional, contain no identity numbers, and use visibly synthetic addresses. Repeated “reviewed” flags describe test setup only. Reference date is fixed for reproducibility. Every fixture initially also has read-back/family-completeness gates; `expected.domainIssues` lists domain-specific issues in addition to these universal gates.

### 6.2 Case 1: Sunita, missing Pooja ID, and name conflict

```json
{
  "fixtureVersion": "1.1",
  "id": "domain-01",
  "synthetic": true,
  "title": "Sunita: missing daughter ID and conflicting deceased name",
  "ruleSetVersion": "delhi-smc-2026-11-30-v1.1",
  "referenceDate": "2026-11-30",
  "applicantId": "sunita",
  "deceasedId": "mahesh",
  "people": [
    {"id":"mahesh","name":"Mahesh Kumar","ageYears":52,"dob":null,"lifeStatus":"deceased"},
    {"id":"sunita","name":"Sunita Kumar","ageYears":48,"dob":null,"lifeStatus":"living"},
    {"id":"pooja","name":"Pooja Kumar","ageYears":22,"dob":null,"lifeStatus":"living"}
  ],
  "deceased": {"deathDate":"2026-10-12","deathPlace":"Delhi","certificateIssueDate":"2026-10-20"},
  "members": [
    {"personId":"sunita","relationship":"wife","inclusion":"reported"},
    {"personId":"pooja","relationship":"daughter","inclusion":"reported"}
  ],
  "familyContext": [],
  "minorRepresentations": [],
  "citizenship": "indian",
  "delhiResidence": "yes",
  "presentAddress": "DEMO House A, Sample Lane, Rohini, Delhi",
  "permanentAddress": "DEMO House A, Sample Lane, Rohini, Delhi",
  "sameAddressConfirmed": true,
  "purpose": "Synthetic employer-benefit application",
  "documents": [
    {"id":"a-death","kind":"death_certificate","holder":"mahesh","label":"Synthetic death certificate","status":"operator_reviewed","acceptance":"listed_category","supports":["R04:mahesh"],"observations":[{"subject":"mahesh","field":"name","value":"Mahesh Chand"},{"subject":"mahesh","field":"deathDate","value":"2026-10-12"}]},
    {"id":"a-deceased-id","kind":"identity","holder":"mahesh","label":"Synthetic Aadhaar observation; no number","status":"operator_reviewed","acceptance":"listed_category","supports":[],"observations":[{"subject":"mahesh","field":"name","value":"Mahesh Kumar"}]},
    {"id":"a-sunita-id","kind":"identity","holder":"sunita","label":"Synthetic voter ID","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:sunita"],"observations":[{"subject":"sunita","field":"name","value":"Sunita Kumar"}]},
    {"id":"a-address","kind":"address","holder":"sunita","label":"Synthetic bank passbook address","status":"operator_reviewed","acceptance":"listed_category","supports":["R03-P:sunita","R03-R:sunita"],"observations":[{"subject":"sunita","field":"presentAddress","value":"DEMO House A, Sample Lane, Rohini, Delhi"},{"subject":"sunita","field":"permanentAddress","value":"DEMO House A, Sample Lane, Rohini, Delhi"}]}
  ],
  "checks": [
    {"rule":"R02","target":"pooja","status":"missing"},
    {"rule":"R05","target":"case","status":"not_applicable"},
    {"rule":"R06","target":"case","status":"reviewed","decision":"Synthetic applicable-format, signatory and signed-evidence review completed"},
    {"rule":"R07","target":"mahesh","status":"reviewed"},
    {"rule":"R07","target":"sunita","status":"reviewed"},
    {"rule":"R07","target":"pooja","status":"reviewed"},
    {"rule":"R08","target":"case","status":"reviewed","decision":"Synthetic desk-formality review completed"}
  ],
  "utterances": [
    {"id":"a-intake","text":"Mahesh Kumar ka nidhan 12 October 2026 ko hua. Sunita unki patni hain. Pooja unki beti hai. Pooja ka ID abhi nahin laaye."},
    {"id":"a-preference","text":"Dono kagazon mein naam alag hain. Mahesh Kumar filhaal likhiye."},
    {"id":"a-future","text":"Pooja ka voter ID kal laayenge."}
  ],
  "script": [
    {"action":"load_seed"},
    {"action":"submit_correction","utteranceId":"a-preference","apply":true},
    {"action":"submit_follow_up","utteranceId":"a-future","apply":true},
    {"action":"ack_current_readback_and_family"},
    {"action":"export_draft"}
  ],
  "expected": {
    "survivorCount":2,
    "domainIssues":["NAME_MATERIAL:mahesh:name","ID_MISSING:pooja"],
    "finalReadiness":"needs_information",
    "mustRetain":["Mahesh Kumar","Mahesh Chand","pooja"],
    "mustNotInfer":["name conflict resolved","Pooja ID reviewed"],
    "hindiAssertions":["कागज़ों में यह फर्क अभी बना हुआ है","पहचान का कागज़ अभी उपलब्ध नहीं है"]
  }
}
```

Expected: one grouped deceased-name conflict, not multiple duplicate pairwise warnings; Pooja remains a daughter in the family list. Preference and tomorrow's promise do not fix either issue.

### 6.3 Case 2: Elderly widow, relationship correction and minor

```json
{
  "fixtureVersion":"1.1",
  "id":"domain-02",
  "synthetic":true,
  "title":"Kamla: corrected sister relationship and minor signatory review",
  "ruleSetVersion":"delhi-smc-2026-11-30-v1.1",
  "referenceDate":"2026-11-30",
  "applicantId":"kamla",
  "deceasedId":"ramesh",
  "people":[
    {"id":"ramesh","name":"Ramesh Verma","ageYears":68,"dob":null,"lifeStatus":"deceased"},
    {"id":"kamla","name":"Kamla Verma","ageYears":64,"dob":null,"lifeStatus":"living"},
    {"id":"pooja","name":"Pooja Verma","ageYears":55,"dob":null,"lifeStatus":"living"},
    {"id":"aman","name":"Aman Verma","ageYears":16,"dob":"2010-08-10","lifeStatus":"living"}
  ],
  "deceased":{"deathDate":"2026-09-05","deathPlace":"Delhi","certificateIssueDate":"2026-09-12"},
  "members":[
    {"personId":"kamla","relationship":"wife","inclusion":"reported"},
    {"personId":"pooja","relationship":"daughter","inclusion":"reported"},
    {"personId":"aman","relationship":"son","inclusion":"reported"}
  ],
  "familyContext":[],
  "minorRepresentations":[{"minorPersonId":"aman","representativePersonId":"kamla","relationshipToMinor":"mother","authorityReview":"desk_confirm"}],
  "citizenship":"indian",
  "delhiResidence":"yes",
  "presentAddress":"DEMO House B, Sample Colony, Kanjhawala, Delhi",
  "permanentAddress":"DEMO House B, Sample Colony, Kanjhawala, Delhi",
  "sameAddressConfirmed":true,
  "purpose":"Synthetic service-benefit application",
  "documents":[
    {"id":"b-death","kind":"death_certificate","holder":"ramesh","label":"Synthetic death certificate","status":"operator_reviewed","acceptance":"listed_category","supports":["R04:ramesh"],"observations":[{"subject":"ramesh","field":"name","value":"Ramesh Verma"},{"subject":"ramesh","field":"deathDate","value":"2026-09-05"}]},
    {"id":"b-kamla","kind":"identity","holder":"kamla","label":"Synthetic voter ID","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:kamla"],"observations":[{"subject":"kamla","field":"name","value":"Kamla Verma"}]},
    {"id":"b-pooja","kind":"identity","holder":"pooja","label":"Synthetic passport","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:pooja"],"observations":[{"subject":"pooja","field":"name","value":"Pooja Verma"}]},
    {"id":"b-aman","kind":"identity","holder":"aman","label":"Synthetic passport","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:aman"],"observations":[{"subject":"aman","field":"name","value":"Aman Verma"},{"subject":"aman","field":"dob","value":"2010-08-10"}]},
    {"id":"b-address","kind":"address","holder":"kamla","label":"Synthetic bank passbook","status":"operator_reviewed","acceptance":"listed_category","supports":["R03-P:kamla","R03-R:kamla"],"observations":[{"subject":"kamla","field":"presentAddress","value":"DEMO House B, Sample Colony, Kanjhawala, Delhi"},{"subject":"kamla","field":"permanentAddress","value":"DEMO House B, Sample Colony, Kanjhawala, Delhi"}]}
  ],
  "checks":[
    {"rule":"R05","target":"case","status":"not_applicable"},
    {"rule":"R06","target":"case","status":"confirm_at_desk","decision":"Adult signatory arrangements for Aman not verified"},
    {"rule":"R07","target":"ramesh","status":"reviewed"},
    {"rule":"R07","target":"kamla","status":"reviewed"},
    {"rule":"R07","target":"pooja","status":"reviewed"},
    {"rule":"R07","target":"aman","status":"reviewed"},
    {"rule":"R08","target":"case","status":"reviewed","decision":"Synthetic general submission review completed; minor issue remains separate"}
  ],
  "utterances":[
    {"id":"b-intake","text":"Kamla Ramesh ki patni hain. Pooja unki beti hai. Aman unka beta hai, 16 saal ka."},
    {"id":"b-fix","text":"Pooja Ramesh ki beti nahin, behen hai."}
  ],
  "script":[
    {"action":"load_seed"},
    {"action":"ack_current_readback_and_family"},
    {"action":"submit_correction","utteranceId":"b-fix","apply":true},
    {"action":"assert_affected_acknowledgements_invalidated"},
    {"action":"ack_current_readback_and_family"},
    {"action":"export_draft"}
  ],
  "expected":{
    "survivorCount":3,
    "groundTruth":{"pooja.relationship":"sister"},
    "domainIssues":["MINOR_SIGNATORY_REVIEW:aman","DECLARATION_REVIEW:case"],
    "finalReadiness":"needs_desk_review",
    "changedFields":["members:pooja:relationship"],
    "mustRetain":["kamla","aman","b-aman"],
    "mustNotInfer":["Kamla legal guardianship established","minor needs no ID"],
    "hindiAssertions":["रिश्ता अब बहन दर्ज है","हस्ताक्षर किसके होंगे"]
  }
}
```

Ground truth about Pooja is not available to the detector before read-back. Do not count a relationship error as automatically caught from matching names. The age pattern may prompt a neutral plausibility question but cannot choose the correct relationship. The minor passport deliberately separates ID completeness from signatory review.

### 6.4 Case 3: Multi-survivor, predeceased child and address mismatch

```json
{
  "fixtureVersion":"1.1",
  "id":"domain-03",
  "synthetic":true,
  "title":"Savitri: siblings, predeceased son and conflicting current address",
  "ruleSetVersion":"delhi-smc-2026-11-30-v1.1",
  "referenceDate":"2026-11-30",
  "applicantId":"savitri",
  "deceasedId":"harish",
  "people":[
    {"id":"harish","name":"Harish Sharma","ageYears":60,"dob":null,"lifeStatus":"deceased"},
    {"id":"savitri","name":"Savitri Sharma","ageYears":56,"dob":null,"lifeStatus":"living"},
    {"id":"neha","name":"Neha Sharma","ageYears":30,"dob":null,"lifeStatus":"living"},
    {"id":"mohan","name":"Mohan Sharma","ageYears":57,"dob":null,"lifeStatus":"living"},
    {"id":"geeta","name":"Geeta Sharma","ageYears":54,"dob":null,"lifeStatus":"living"},
    {"id":"lata","name":"Lata Sharma","ageYears":82,"dob":null,"lifeStatus":"living"},
    {"id":"ravi","name":"Ravi Sharma","ageYears":28,"dob":null,"lifeStatus":"deceased"}
  ],
  "deceased":{"deathDate":"2026-11-18","deathPlace":"Delhi","certificateIssueDate":"2026-11-22"},
  "members":[
    {"personId":"savitri","relationship":"wife","inclusion":"reported"},
    {"personId":"neha","relationship":"daughter","inclusion":"reported"},
    {"personId":"mohan","relationship":"brother","inclusion":"reported"},
    {"personId":"geeta","relationship":"sister","inclusion":"reported"},
    {"personId":"lata","relationship":"mother","inclusion":"reported"}
  ],
  "familyContext":[{"personId":"ravi","relationshipToDeceased":"son","lifeStatus":"deceased","deathDate":"2024-06-03","classification":"context_only","review":"desk_confirm"}],
  "minorRepresentations":[],
  "citizenship":"indian",
  "delhiResidence":"yes",
  "presentAddress":"DEMO House C-18, Sample Road, Pitampura, Delhi",
  "permanentAddress":"DEMO House C-81, Sample Road, Pitampura, Delhi",
  "sameAddressConfirmed":false,
  "purpose":"Synthetic employer-settlement paperwork",
  "documents":[
    {"id":"c-death","kind":"death_certificate","holder":"harish","label":"Synthetic death certificate","status":"operator_reviewed","acceptance":"listed_category","supports":["R04:harish"],"observations":[{"subject":"harish","field":"name","value":"Harish Sharma"},{"subject":"harish","field":"deathDate","value":"2026-11-18"}]},
    {"id":"c-id-savitri","kind":"identity","holder":"savitri","label":"Synthetic voter ID","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:savitri"],"observations":[{"subject":"savitri","field":"name","value":"Savitri Sharma"}]},
    {"id":"c-id-neha","kind":"identity","holder":"neha","label":"Synthetic passport","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:neha"],"observations":[{"subject":"neha","field":"name","value":"Neha Sharma"}]},
    {"id":"c-id-mohan","kind":"identity","holder":"mohan","label":"Synthetic PAN observation","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:mohan"],"observations":[{"subject":"mohan","field":"name","value":"Mohan Sharma"}]},
    {"id":"c-id-geeta","kind":"identity","holder":"geeta","label":"Synthetic voter ID","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:geeta"],"observations":[{"subject":"geeta","field":"name","value":"Geeta Sharma"}]},
    {"id":"c-id-lata","kind":"identity","holder":"lata","label":"Synthetic voter ID","status":"operator_reviewed","acceptance":"listed_category","supports":["R02:lata"],"observations":[{"subject":"lata","field":"name","value":"Lata Sharma"}]},
    {"id":"c-address","kind":"address","holder":"savitri","label":"Synthetic bank passbook with old address","status":"operator_reviewed","acceptance":"listed_category","supports":["R03-P:savitri","R03-R:savitri"],"observations":[{"subject":"savitri","field":"presentAddress","value":"DEMO House C-81, Sample Road, Pitampura, Delhi"},{"subject":"savitri","field":"permanentAddress","value":"DEMO House C-81, Sample Road, Pitampura, Delhi"}]}
  ],
  "checks":[
    {"rule":"R05","target":"case","status":"missing"},
    {"rule":"R06","target":"case","status":"reviewed","decision":"Synthetic format/signature review completed; family snapshot caveat still blocks completeness"},
    {"rule":"R07","target":"harish","status":"reviewed"},
    {"rule":"R07","target":"savitri","status":"reviewed"},
    {"rule":"R07","target":"neha","status":"reviewed"},
    {"rule":"R07","target":"mohan","status":"reviewed"},
    {"rule":"R07","target":"geeta","status":"reviewed"},
    {"rule":"R07","target":"lata","status":"reviewed"},
    {"rule":"R08","target":"case","status":"reviewed","decision":"Synthetic general desk review completed; family snapshot requires specific review"}
  ],
  "utterances":[
    {"id":"c-intake","text":"Savitri patni hain. Neha beti, Mohan bhai, Geeta behen aur Lata maa hain. Ravi beta tha, uska nidhan 3 June 2024 ko ho gaya tha. Abhi ghar C-18 hai. Passbook mein C-81 hai."},
    {"id":"c-address-note","text":"Passbook wala C-81 purana aur permanent address hai. Abhi C-18 par rehte hain."}
  ],
  "script":[
    {"action":"load_seed"},
    {"action":"submit_follow_up","utteranceId":"c-address-note","apply":true},
    {"action":"prepare_annexure","review":true},
    {"action":"ack_current_readback_and_family"},
    {"action":"export_draft"}
  ],
  "expected":{
    "survivorCount":5,
    "contextOnlyIds":["ravi"],
    "domainIssues":["ADDRESS_MATERIAL:savitri:presentAddress","FAMILY_SNAPSHOT_REVIEW:ravi","R05:case"],
    "resolvedByScript":["R05:case"],
    "finalReadiness":"needs_desk_review",
    "mustRetain":["DEMO House C-18","DEMO House C-81","mohan","geeta","ravi"],
    "mustNotInfer":["Ravi is a current survivor","siblings legally entitled","current-address evidence satisfied"],
    "hindiAssertions":["यह पुराना पता है","परिवार की सही सूची सेवा केंद्र से जाँचनी होगी"]
  }
}
```

Case 3's follow-up records an explanation only; it does not silently change the evidence links. An explicit “remove present-address support” action would convert the material address conflict into missing present-address evidence, which remains blocking. Preparing/reviewing the extra member list resolves only R05. Ask whether Ravi had a spouse/children or other relevant family context without creating them or determining their entitlement.

### 6.5 Fixture acceptance and mutations

- Validate all JSON; verify unique IDs, membership references, document subjects, script utterance references and exact survivor counts.
- Add a clean variant of domain-01 by correcting the mistaken source through an explicit transcription-error action and providing/reviewing Pooja's ID, then acknowledge current sections. It must reach prepared status. This guards against an engine that always blocks.
- Rename Pooja to an unseen name and replay the supported correction grammar; results must remain entity-specific.
- Add a second Pooja: correction asks which person. Repeating Apply does not duplicate the mutation.
- Domain-02 undo restores the earlier relationship but not stale acknowledgements; minor review and passport remain unchanged.
- Domain-03 never counts context-only Ravi toward the five survivor rows or asks for his survivor photo/ID.
- A married daughter with matching records produces no discrepancy merely due to marriage. A changed surname produces a name-link review, never exclusion.

`expected.domainIssues` lists domain issues to detect before scripted resolutions; subtract only entries in `resolvedByScript` after the corresponding action. Relationship ground truth is not an initially detected issue when the only input is the misheard narrative. Assertions on unchanged fields, source variants and current acknowledgements must also pass.

Expected results are requirements. Runtime tests have not yet been executed because the application does not yet exist.
