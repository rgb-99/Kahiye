# Kahiye — Technical Requirements Document

**Speak the Details. Prepare with Clarity.**

Version 1.0 · 30 November 2026 · Principal Systems Architecture specification

Product baseline: [PRD](./PRD.md). Target: same-day Round 2 prototype. This is an implementation contract, not a claim that code, Docker execution, or acceptance tests have already been delivered.

## 1. System Architecture

### 1.1 Decision and boundaries

Build a React + TypeScript single-page application with Vite, served by a small Express server in one Docker container on port 3000. Keep the case, deterministic parser, correction reducer, rules, discrepancy detector, Hindi generator, and export generator in browser memory. The server serves compiled assets, a health endpoint, a capability endpoint, and an optional model proxy. No database, message queue, worker service, ORM, cloud storage, or authentication system is required for this prototype.

The central design is **propose → validate → preview → apply → recompute**. Neither recognition nor an LLM can write directly to confirmed state. All input paths use the same schema and reducer. This prevents a voice path and a typed path from developing different correctness behavior.

```mermaid
flowchart TD
    W[Wispr Flow: system dictation] --> T[Focused transcript editor]
    B[Browser SpeechRecognition] --> T
    K[Keyboard / guided fields] --> T
    F[Explicit synthetic fixture loader] --> V
    T --> I[Final segment + source reference]
    I --> A{Extraction adapter}
    A --> L[DeterministicRuleAdapter: browser]
    A --> P[LiveLLMAdapter: optional server proxy]
    P --> C[OpenAI or Gemini: explicit live mode]
    C --> V[Schema + semantic validation]
    L --> V
    V --> Q[Patch preview / clarification]
    Q --> R[State reducer: explicit apply]
    R --> S[Canonical in-memory CaseState]
    S --> E[Rule and discrepancy engine]
    E --> D[Derived checklist + pinned issues]
    S --> H[Hindi read-back generator]
    D --> H
    H --> Y[speechSynthesis / operator read-aloud]
    Y --> X[Dictate Correction]
    X --> T
    S --> O[Export generator]
    D --> O
    O --> Z[Fields + draft declaration + next steps]
```

`CaseState` contains the committed facts and an atomically refreshed derived slice. Derived values are computed by pure functions and cannot be edited by UI or model actions. Playback cursors, interim recognition, pending proposals, and selected tabs live in separate transient `WorkspaceState`; they do not increment the case revision.

### 1.2 Trust boundaries

| Boundary | Data crossing it | Required protection |
|---|---|---|
| User → browser | Spoken or typed narrative | Explicit capture, final-segment review, input limits, text-only rendering |
| Browser → speech service | Audio if the browser uses remote recognition | Explain before capture; do not describe this as guaranteed offline |
| External dictation → text field | Text inserted by Wispr/OS | Treat exactly like typed text; no interception of external credentials or audio |
| Browser → Kahiye server | Minimal text/context in explicitly enabled live mode | JSON schema, body cap, same-origin request, no body logging, no-store response |
| Kahiye server → model | Selected transcript and minimal entity context | Server-only key, fixed provider host, bounded request, no tool execution |
| Model → state | Untrusted candidate operations | Strict schema plus semantic checks, preview, operator apply |
| State → clipboard/print | Explicit preparation output | Current revision, synthetic marker, unresolved warnings, user-triggered action |

All case content and audit entries are ephemeral. Clear case must invalidate asynchronous callbacks as well as visible data. No raw audio is saved. The application cannot promise deletion of copies created by the OS, external speech services, clipboard, printing, or downloaded files.

### 1.3 Scope reconciliation

- Metadata means operator-entered observations or synthetic cards in P0. No document upload or OCR service is introduced; a future upload adapter must produce the same observation schema.
- This TRD specifies fuzzy name ranking and both live providers as requested. They do not relax the PRD's zero-key release gate. Implement the adapter contract early; external-provider availability never blocks local completion.
- Similar names can suggest a review question, never establish identity. “Kumar” and “Chand” are substantively different tokens, not phonetic equivalents.
- Word highlighting is best-effort; reliable sentence highlighting is the baseline when speech boundary events are absent.
- No guarantee of real-time continuous transcription, offline browser voice, or acceptance by an administrative authority.

## 2. Tech Stack Selection

| Layer | Choice | Reason / implementation constraint |
|---|---|---|
| Runtime | Node.js 24 LTS, Debian slim image | One JS/TS ecosystem; pin tested image digest before release |
| UI | React, TypeScript strict mode, Vite | Small client build; no SSR requirement or framework server state |
| State | React Context + `useReducer`; pure domain functions | Explicit action history and predictable local state; no state library needed |
| Styling | Plain CSS with variables | Accessible controls and print styles without template overhead |
| Server | Express 5 + native `fetch` | Static assets plus small optional provider proxy |
| Validation | Zod schemas; generated JSON Schema | One maintained contract; validate in browser and server |
| Voice | Browser Web Speech interfaces and ordinary textarea input | No paid speech service required for startup |
| Matching | Small custom Levenshtein function + versioned alias table | Explainable logic, no heavyweight NLP dependency |
| Tests | Vitest for domain tests; Playwright for workflow tests | Fast deterministic coverage; physical mic/TTS still manually checked |
| Packaging | npm lockfile, multi-stage Docker, one compose service | Reproducible install and single exposed port |

Node 24 is an LTS line at this specification date. Select exact compatible dependency versions during implementation, commit the lockfile, and run `npm ci`; do not assume “latest” versions will remain compatible. [Node release information](https://nodejs.org/en/about/previous-releases)

Build with Vite; serve the resulting assets through Express, not `vite preview`, which Vite documents as a local preview server. Express supports serving a designated static directory. [Vite deployment](https://vite.dev/guide/static-deploy.html), [Express static serving](https://expressjs.com/en/starter/static-files/)

### 2.1 Proposed source layout

```text
docs/PRD.md
docs/TRD.md
src/
  app/Workspace.tsx
  app/CaseProvider.tsx
  components/{Intake,Record,IssuePanel,Readback,Prepare,CompareModes}.tsx
  domain/schemas.ts
  domain/actions.ts
  domain/reducer.ts
  domain/invariants.ts
  domain/derive.ts
  adapters/ExtractionAdapter.ts
  adapters/DeterministicRuleAdapter.ts
  adapters/LiveLLMAdapter.ts
  parsing/{grammar,relationships,dates,negation}.ts
  rules/{checklist,readiness,questions}.ts
  discrepancies/{normalize,levenshtein,aliases,detect}.ts
  voice/{recognition,synthesis}.ts
  readback/{hindi,sections}.ts
  export/{packet,declaration,print}.ts
  benchmark/{events,metrics}.ts
  fixtures/{case-a,case-b,case-c}.json
  styles.css
server/
  index.ts
  config.ts
  routes/{capabilities,extract}.ts
  providers/{openai,gemini}.ts
schemas/                         # generated schema artifacts
tests/{domain,workflow,fixtures}/
index.html
package.json
package-lock.json
Dockerfile
docker-compose.yml
.dockerignore
.gitignore
.env.example
```

Use small handwritten modules; do not create empty abstractions merely to fill this tree. Expect the reducer, parser, checks, voice controllers, and four-step UI to exceed 300 substantive original lines naturally. Generated schemas, scaffolding, vendored files, and tests alone do not demonstrate product implementation depth.

## 3. Data Models & JSON Schemas

### 3.1 Canonical model

Use stable opaque IDs from `crypto.randomUUID()`; synthetic fixtures use deterministic IDs. Index people by ID and store surviving membership separately. Applicant details are a view of `people[applicantId]`; do not duplicate the same person inside applicant and survivor objects.

```ts
type FieldStatus = 'unknown' | 'proposed' | 'confirmed' | 'conflicted';
type Relation = 'wife' | 'husband' | 'son' | 'daughter' | 'mother'
  | 'father' | 'brother' | 'sister' | 'other';
type Field<T> = {
  value: T | null;
  status: FieldStatus;
  sourceRefs: string[];
  originalText: string | null;
  confirmedAtRevision: number | null;
};
type Person = {
  id: string;
  name: Field<string>;
  ageYears: Field<number>;
  ageApproximate: boolean;
  dob: Field<string>; // YYYY-MM-DD; validate calendar semantics
};
type SurvivingMember = {
  personId: string;
  deceasedId: string;
  relationship: Field<Relation>;
  relationshipOther: Field<string>;
  inclusion: 'reported' | 'disputed';
};
type SourceSegment = {
  id: string;
  section: 'applicant' | 'deceased' | 'members' | 'documents' | 'purpose_address';
  inputMethod: 'typed' | 'browser_voice' | 'external_dictation' | 'fixture';
  text: string;
  capturedAt: string;
};
type Observation = {
  id: string;
  subjectPersonId: string; // subject of the observed value, not necessarily document holder
  field: 'name' | 'dob' | 'deathDate' | 'presentAddress' | 'permanentAddress';
  rawValue: string;
  sourceRef: string;
  supersedesId: string | null;
};
type Evidence = {
  id: string;
  kind: 'identity' | 'address' | 'death_certificate' | 'photo' | 'declaration' | 'annexure';
  label: string; // e.g. voter ID; no full identifying numbers
  holderPersonId: string | null;
  status: 'unknown' | 'missing' | 'reported_available' | 'operator_reviewed';
  supports: string[]; // explicit rule target keys, e.g. R03:applicant:present
  observations: Observation[];
  reviewedAtRevision: number | null;
};
type ChecklistItem = {
  key: string;
  ruleId: string;
  targetId: string;
  status: 'satisfied_for_preparation' | 'missing' | 'unknown' | 'conflicted' | 'confirm_at_desk';
  evidenceIds: string[];
  sourceUrl: string;
  blocksPrepared: boolean;
};
type Discrepancy = {
  id: string;
  kind: 'name_conflict' | 'date_conflict' | 'relationship_uncertain'
    | 'missing_evidence' | 'administrative_review' | 'invalid_fact';
  targetId: string;
  field: string;
  sourceRefs: string[];
  values: string[];
  severity: 'blocking' | 'review' | 'info';
  status: 'open' | 'clarification_requested' | 'resolved' | 'referred_to_desk';
  blocksPrepared: boolean;
  reasonCode: string;
};
type Change = {
  id: string;
  beforeRevision: number;
  afterRevision: number;
  sourceRef: string | null;
  actor: 'operator';
  reason: 'intake' | 'correction' | 'evidence_review' | 'undo' | 'acknowledgement';
  deltas: Array<{ targetId: string; field: string; before: unknown; after: unknown }>;
  inverseOf: string | null;
  timestamp: string;
};
type CaseState = {
  schemaVersion: '1.0';
  id: string;
  revision: number;
  sessionEpoch: string;
  synthetic: boolean;
  ruleSetVersion: 'delhi-smc-2026-11-30-prototype';
  people: Record<string, Person>;
  applicantId: string | null;
  deceased: {
    personId: string | null;
    deathDate: Field<string>;
    deathPlace: Field<string>;
  };
  survivingMembers: SurvivingMember[];
  purpose: Field<string>;
  presentAddress: Field<string>;
  permanentAddress: Field<string>;
  citizenship: Field<'indian' | 'other' | 'uncertain'>;
  delhiResidence: Field<'yes' | 'no' | 'uncertain'>;
  evidence: Evidence[];
  ruleReviews: Array<{
    ruleId: string;
    targetId: string;
    check: 'template_applicability' | 'signatory' | 'signature_present' | 'submission_formalities';
    outcome: 'confirmed' | 'uncertain' | 'not_applicable';
    reason: string;
    sourceRef: string;
    reviewedAtRevision: number;
  }>;
  segments: SourceSegment[];
  audit: Change[];
  acknowledgements: {
    sections: Record<string, { contentHash: string; revision: number; method: 'tts' | 'operator_read' }>;
    familyListHash: string | null;
  };
  derived: {
    revision: number;
    checklist: ChecklistItem[];
    discrepancies: Discrepancy[];
    readiness: 'needs_information' | 'needs_desk_review' | 'prepared_for_operator_review';
  };
};
```

`unknown` in audit delta values represents a schema-validated previous/next field or entity value, not arbitrary executable content. Audit is a history view, never an input interface. The generated runtime schema must use the appropriate value union. Model output cannot supply audit entries or derived state.

For a blank case, IDs may be null and arrays empty. `schemaVersion` migrations are not required because there is no persistent case import in P0. Any future import must reject unsupported versions explicitly.

### 3.2 Enforced cross-field invariants

JSON shape checking is necessary but insufficient. After every proposed transaction and fixture load, assert:

1. All non-null person IDs and observation subjects exist; member IDs are unique; maximum 20 survivors.
2. Deceased is not a survivor. Applicant may also be one survivor, using the same ID.
3. Each member's deceased ID matches the case deceased ID.
4. Unknown field implies null value; confirmed field requires non-null value and a confirmation revision no greater than current revision. A conflicted field may retain a provisional value but cannot pass readiness.
5. Source references resolve to existing transcript segments or active evidence observations. Derived artifacts are not evidence sources.
6. A reported document is not operator reviewed. Only an explicit UI review action grants the latter state.
7. Date syntax is ISO plus calendar validation; DOB/age disagreements prompt review. Do not calculate DOB from approximate age.
8. Declaration availability, applicability, signed status, and generated draft are distinct facts/checks. Implement applicability/signature as typed rule-review inputs, not free-text override notes.
9. Derived revision equals current case revision. Recompute rather than trusting client-supplied checklist/discrepancies on an API call.
10. A genuine document contradiction remains open/referred until supported evidence change or desk-resolution evidence, never merely a preferred name selection.

### 3.3 JSON Schema strategy and extraction contract

Author strict Zod schemas in `domain/schemas.ts` for every model above; generate Draft 2020-12 artifacts under `schemas/`. Check generated artifacts into source control and verify regeneration produces no diff in CI. All object schemas reject unknown keys. The TypeScript model in Section 3.1 is the field inventory; generation must not silently omit nested checklist or audit constraints.

The following complete JSON Schema defines the **scalar correction proposal** subset shared by both extraction adapters. Compound add-member proposals use a separate strict schema referencing `Person` and `SurvivingMember`; the provider must not return arbitrary JSON Patch paths.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:kahiye:scalar-proposal:1",
  "type": "object",
  "additionalProperties": false,
  "required": ["requestId", "caseId", "sessionEpoch", "baseRevision", "sourceSegmentId", "operations", "clarifications"],
  "properties": {
    "requestId": {"type": "string", "minLength": 1},
    "caseId": {"type": "string", "minLength": 1},
    "sessionEpoch": {"type": "string", "minLength": 1},
    "baseRevision": {"type": "integer", "minimum": 0},
    "sourceSegmentId": {"type": "string", "minLength": 1},
    "operations": {
      "type": "array", "maxItems": 20,
      "items": {
        "type": "object", "additionalProperties": false,
        "required": ["op", "targetId", "field", "value", "sourceStart", "sourceEnd"],
        "properties": {
          "op": {"const": "set_field"},
          "targetId": {"type": "string", "minLength": 1},
          "field": {"enum": ["name", "ageYears", "dob", "relationship", "relationshipOther", "deathDate", "deathPlace", "purpose", "presentAddress", "permanentAddress"]},
          "value": {"type": ["string", "number", "null"], "maxLength": 500},
          "sourceStart": {"type": "integer", "minimum": 0},
          "sourceEnd": {"type": "integer", "minimum": 0}
        }
      }
    },
    "clarifications": {
      "type": "array", "maxItems": 20,
      "items": {"type": "string", "minLength": 1, "maxLength": 300}
    }
  }
}
```

Semantic validator checks `sourceStart < sourceEnd <= transcript.length`, target exists, value type matches the field, relationship value is in the enum, and null is an explicitly confirmed clear request. Source spans use JavaScript UTF-16 offsets into the unchanged submitted text. A span proves where a proposal came from; it does not by itself prove the proposal's interpretation is correct.

The transport wrapper (`requestId`, revision, epoch, source segment) is assigned by trusted application code and attached to provider results, not invented by the model. Provider-specific structured-output schemas may require a smaller supported subset; normalize that output into this canonical contract before client validation.

### 3.4 CaseState JSON Schema envelope

The generated `case-state.schema.json` must expose this strict envelope. Sibling schemas are generated from the corresponding Section 3.1 models, including typed `Field<T>` specializations; they are implementation deliverables, not files already shipped with this document. Bundle all references in validation builds so no schema lookup requires a network request. `deceased`, `acknowledgements`, and `derived` reference strict object schemas for their inline model definitions.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "additionalProperties": false,
  "required": ["schemaVersion", "id", "revision", "sessionEpoch", "synthetic", "ruleSetVersion", "people", "applicantId", "deceased", "survivingMembers", "purpose", "presentAddress", "permanentAddress", "citizenship", "delhiResidence", "evidence", "ruleReviews", "segments", "audit", "acknowledgements", "derived"],
  "properties": {
    "schemaVersion": {"const": "1.0"},
    "id": {"type": "string", "minLength": 1},
    "revision": {"type": "integer", "minimum": 0},
    "sessionEpoch": {"type": "string", "minLength": 1},
    "synthetic": {"type": "boolean"},
    "ruleSetVersion": {"const": "delhi-smc-2026-11-30-prototype"},
    "people": {"type": "object", "maxProperties": 22, "additionalProperties": {"$ref": "person.schema.json"}},
    "applicantId": {"type": ["string", "null"]},
    "deceased": {"$ref": "deceased.schema.json"},
    "survivingMembers": {"type": "array", "maxItems": 20, "items": {"$ref": "surviving-member.schema.json"}},
    "purpose": {"$ref": "field-string.schema.json"},
    "presentAddress": {"$ref": "field-string.schema.json"},
    "permanentAddress": {"$ref": "field-string.schema.json"},
    "citizenship": {"$ref": "field-citizenship.schema.json"},
    "delhiResidence": {"$ref": "field-residence.schema.json"},
    "evidence": {"type": "array", "items": {"$ref": "evidence.schema.json"}},
    "ruleReviews": {"type": "array", "items": {"$ref": "rule-review.schema.json"}},
    "segments": {"type": "array", "items": {"$ref": "source-segment.schema.json"}},
    "audit": {"type": "array", "items": {"$ref": "change.schema.json"}},
    "acknowledgements": {"$ref": "acknowledgements.schema.json"},
    "derived": {"$ref": "derived.schema.json"}
  }
}
```

Maximum 22 people permits 20 survivors, one deceased, and an applicant who is not already a listed survivor. Enforce identity uniqueness through semantic validation; JSON Schema `uniqueItems` alone cannot enforce unique IDs inside different objects.

### 3.5 SyntheticCase schema

Each fixture keeps initial facts separate from expected answers. The parser must never look up the answer key to interpret a live transcript. Generate `case-state.schema.json` from Section 3.1's strict runtime model before validating this referencing schema.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:kahiye:synthetic-case:1",
  "type": "object",
  "additionalProperties": false,
  "required": ["id", "version", "synthetic", "title", "initialState", "utterances", "expectations"],
  "properties": {
    "id": {"enum": ["case-a", "case-b", "case-c"]},
    "version": {"const": "1.0"},
    "synthetic": {"const": true},
    "title": {"type": "string", "minLength": 1},
    "initialState": {"$ref": "case-state.schema.json"},
    "utterances": {
      "type": "array", "minItems": 1,
      "items": {
        "type": "object", "additionalProperties": false,
        "required": ["id", "phase", "text"],
        "properties": {
          "id": {"type": "string"},
          "phase": {"enum": ["intake", "correction", "follow_up"]},
          "text": {"type": "string", "maxLength": 4000}
        }
      }
    },
    "expectations": {
      "type": "array", "minItems": 1,
      "items": {
        "type": "object", "additionalProperties": false,
        "required": ["id", "afterUtteranceId", "assertion", "target", "expected"],
        "properties": {
          "id": {"type": "string"},
          "afterUtteranceId": {"type": ["string", "null"]},
          "assertion": {"enum": ["field_equals", "issue_open", "member_count", "readiness_equals", "ack_invalidated"]},
          "target": {"type": "string"},
          "expected": {"type": ["string", "integer", "boolean", "null"]}
        }
      }
    }
  }
}
```

Fixture invariants: `initialState.synthetic=true`; answer IDs reference valid test actions; fixture IDs match the PRD; initial observations contain the intentional discrepancies. The loader resets revision/epoch for the new workspace and derives all checklist state anew rather than trusting serialized derived results. PRD labels such as `B-REL-01` are benchmark answer IDs, not an instruction to fabricate a detected issue before the applicant corrects it.

### 3.6 Operational state and action inventory

`WorkspaceState` contains `step`, `inputMethod`, `processingMode`, `captureStatus`, `playbackStatus`, `pendingRequest`, `proposal`, `selectedPersonId`, and benchmark state. It is in-memory only.

Domain actions: `COMMIT_SEGMENT`, `APPLY_PROPOSAL`, `ADD_MEMBER`, `REMOVE_MEMBER`, `EDIT_OBSERVATION`, `REVIEW_EVIDENCE`, `REVIEW_RULE_APPLICABILITY`, `ACK_SECTION`, `ACK_FAMILY_LIST`, `UNDO_CHANGE`, `RESET_CASE`, `LOAD_FIXTURE`. UI actions never set `prepared=true` directly. `REVIEW_RULE_APPLICABILITY` captures the specific rule, decision, reason/source, and operator confirmation; it cannot blanket-dismiss unknowns.

## 4. Core Algorithms & Logic Specifications

### 4.1 Input controller

Use a controlled textarea that accepts ordinary input events, paste, and IME composition. Do not submit on Enter while a composition is active. Wispr integration is text-field compatibility, not an assumed SDK integration. Label external dictation based on the user's selected input method; the browser cannot reliably distinguish its inserted text from typing.

Detect `window.SpeechRecognition` or `window.webkitSpeechRecognition`. Use `hi-IN` by default with an `en-IN` choice. Configure interim results for feedback, but only final segments enter the committed transcript. Keep recognition results in a map keyed by capture session and result index: updates replace earlier interim text, and a final result is appended once. Do not deduplicate by text alone because repeated names or phrases can be intentional.

Recognition lifecycle: `idle → starting → listening → stopping → review`, with failure to `error`. Limit an utterance to 60 seconds. A no-result/error callback or 15-second post-stop timeout returns control without wiping input. Clear timers and ignore callbacks from old `sessionEpoch` values. Stop recognition on reset, unmount, playback start, or deliberate pause; do not unexpectedly restart listening after a permission denial.

Browser recognition may use a remote engine and is not uniformly available. Require localhost or HTTPS for the supported microphone path; HTTP on a remote IP should display a capability explanation. No-keys does not imply no network. [SpeechRecognition documentation](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)

### 4.2 Extraction adapter contract

```ts
interface ExtractionAdapter {
  propose(input: {
    requestId: string;
    caseId: string;
    sessionEpoch: string;
    baseRevision: number;
    segment: SourceSegment;
    selectedPersonId: string | null;
    intent: 'intake' | 'correction';
    context: MinimalCaseContext;
  }, signal: AbortSignal): Promise<ProposalResult>;
}
// ProposalResult: validated proposed operations, unresolved fragments,
// clarification questions, and method ('deterministic' | 'openai' | 'gemini').
```

The deterministic adapter runs in-browser and requires no server call. The live adapter calls `/api/extract`; server provider modules share one provider-neutral result validator. Both produce proposals, not replacement CaseState objects. Requests can be cancelled, but cancellation is supplemented by epoch/revision checks because network cancellation alone does not prevent stale responses.

### 4.3 DeterministicRuleAdapter

Processing order:

1. Reject blank or >4,000-character segments with a non-destructive message.
2. Preserve exact original text; create a matching copy with NFC normalization, whitespace normalization, Latin case folding, and Devanagari digit conversion. Keep an offset map if normalization changes string length.
3. Identify explicit correction/negation patterns before affirmative relationship or availability rules.
4. Match anchored labeled fields and bounded member patterns. Use dictionaries for `wife/patni/पत्नी`, `daughter/beti/बेटी`, `sister/behen/बहन`, and the other supported relations; record every supported variant in tests.
5. Resolve the subject using selected entity or unique exact normalized name. Pronouns need explicit speaker/subject context. Do not fuzzy-select a person for mutation.
6. Parse absolute dates with explicit month names or confirmed date order. Ambiguous numeric dates produce a question. Relative dates require an explicit reference date and confirmation before becoming a fact.
7. Emit typed candidate operations and unmatched fragments. A substring match must not clear or replace fields outside its source span.
8. Validate and preview. Unsupported speech gets a guided field prompt, not a canned successful fixture response.

Required supported utterances include `Deceased name: Mahesh Kumar`, `Pooja, age 32, sister of Mahesh`, `पूजा महेश की बहन है`, and `पूजा बेटी नहीं, बहन है` with explicit selected subject. Tests must substitute unseen names so the implementation cannot pass by memorizing fixtures.

Availability parser must distinguish `missing`, `available now`, `will bring tomorrow`, and negated availability. Future promises update a note only. Document review status is never assigned by the parser. General family narratives outside this grammar remain correctable through guided fields.

### 4.4 LiveLLMAdapter

Provider implementation takes a constrained extraction instruction, transcript as data, allowed entity IDs, current relevant field values, and the operation schema. Do not send the whole audit log, full case history, raw audio, or unrelated document observations. Do not enable tools, browsing, or remote function execution.

Use the OpenAI Responses interface or Gemini content-generation interface with structured output supported by the configured model. Provider modules translate wire differences into `ProposalResult`. Schema conformance does not establish factual truth; retain source spans and human review. Structured-output constraints and supported schema subsets differ by provider. [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output)

Require an explicit server model ID for each live provider; keep it configurable because availability changes. Do not advertise live capability until key and model are configured. Handle refusal, missing content, truncation, malformed JSON, non-existent entity IDs, and unsupported operations as proposal failures. No partial commit; no regex repair of malformed model JSON. Requests time out after 10 seconds with no automatic retry or cross-provider failover. Display a “Process locally” action that reuses the preserved text.

### 4.5 Discrepancy Detection Engine

#### Comparable evidence graph

Create nodes `(subjectPersonId, field, sourceRef, rawValue)`. Include intake field values and active document observations. Group by person and field. Require an explicit subject link for parent/spouse names mentioned on another person's document. Never compare all names in the case indiscriminately.

Superseded transcription observations remain in the audit but are excluded from active comparisons. A real document difference cannot be made inactive by choosing a preferred output name.

#### Name normalization and similarity

1. NFC-normalize, trim, collapse spaces, lowercase Latin text, and remove only explicitly listed leading honorifics for comparison.
2. Preserve original script, punctuation, and tokens in evidence. Do not strip Hindi vowel marks or delete middle-name tokens.
3. Exact normalized equality produces no factual-conflict warning.
4. For unequal Latin strings, compute Levenshtein edit distance with two DP rows: `O(m*n)` time, `O(min(m,n))` memory. Bound each name to 120 Unicode code points; use `Array.from` rather than splitting UTF-16 units.
5. Ranking similarity `s = 1 - distance / max(lengthA, lengthB)`. Handle both-empty separately as missing evidence, never as a matching name.
6. Compare aligned tokens too. Equal first names must not conceal a different second token: `Mahesh Kumar` / `Mahesh Chand` is `SUBSTANTIVE_TOKEN_DIFFERENCE`, blocking required-field readiness regardless of full-string score.
7. Version a small curated review-alias table, e.g. `Sunita ↔ Suneeta`, `Pooja ↔ Puja`, `सुनीता ↔ Sunita`, `पूजा ↔ Pooja`. It identifies possible transliteration variants only. Unknown cross-script pairs remain unresolved; do not claim comprehensive phonetic Hindi matching.
8. Initial ranking heuristic: alias match or same token count with `s >= 0.85` suggests `POSSIBLE_SPELLING_VARIANT`; other differences are substantive/unknown conflicts. Threshold is a testable product heuristic, not accuracy probability. Both kinds require review when used in required fields.

`Sunita`/`Suneeta` is caught by the alias table even if raw edit distance falls below the threshold. `Kumar`/`Chand` must never appear in that table. A repeated exact name is not evidence that two people are the same person.

#### Issue generation and lifecycle

Emit a stable issue group ID from `ruleId + targetId + field`; keep source references and evidence fingerprints in its payload. A group displays all conflicting variants, avoiding six duplicate warnings for four observations. Store the last reviewed evidence fingerprint; changed evidence reopens a previously resolved group. Hashes support stable UI identity only, not authentication.

Ordering: identity/date conflicts → relationship ambiguity → missing required evidence → administrative applicability → informational variants. `blocksPrepared` is explicit and separate from display severity. “Referred to desk” remains unresolved. “Acknowledged” is not resolution. Apply the same logic after every committed transaction and after undo.

### 4.6 Voice Correction Patcher

Example proposal for an unambiguous Pooja:

```json
{
  "requestId": "req-17",
  "caseId": "case-b-session",
  "sessionEpoch": "epoch-2",
  "baseRevision": 6,
  "sourceSegmentId": "segment-8",
  "operations": [{
    "op": "set_field",
    "targetId": "person-pooja",
    "field": "relationship",
    "value": "sister",
    "sourceStart": 0,
    "sourceEnd": 32
  }],
  "clarifications": []
}
```

For the exact segment `Change Pooja's relation to sister`, the source span is `[0,32)`. Production must compute spans from submitted text and reject out-of-bounds values. The UI renders “Pooja: daughter → sister,” then operator Apply dispatches the transaction.

```text
applyProposal(state, proposal, actionId):
  if actionId already committed: return state
  assert same caseId and sessionEpoch
  assert proposal.baseRevision == state.revision
  validate proposal shape, sources, entity targets, field types
  require all ambiguous targets clarified
  before = state
  draft = clone canonical facts only
  apply allowlisted operations to explicit targets
  assert all domain invariants on draft
  nextRevision = state.revision + 1
  append exact field/entity deltas to audit
  invalidate acknowledgements whose dependencies changed
  rebuild checklist, discrepancies, readiness, read-back inputs
  assert derived.revision == nextRevision
  publish entire next state atomically
```

No generic merge of model objects. `set_field` resolves via an allowlisted field-to-entity accessor, not a user-supplied path. Reject `__proto__`, arbitrary JSON pointers, unknown IDs, and unknown fields. Member additions allocate IDs locally and require explicit relationships; removals identify the specific member and preserve associated evidence as unlinked history or explicitly remove it in the same reviewed transaction, never reassign it silently.

Null clears require explicit confirmation. “Not daughter” alone emits clarification. A single ambiguous operation blocks the entire compound proposal. Undo applies inverse deltas of the last eligible domain change as a new revision; it never decrements revision or restores old read-back approval. Already-applied action IDs prevent double-click duplication.

### 4.7 Checklist and readiness reducer

Bundle the PRD's R01–R08 rules with source URLs and review date. Rule functions consume case facts and evidence; they never call a model or fetch current law. Keep `reported_available` and `operator_reviewed` distinct. A required evidence item is satisfied for preparation only after operator review; reported availability is a pending verification state.

For present/permanent address, use separate target keys even when one reviewed document supports both. R05 applies at five survivors. Declaration review contains template applicability, required signatory review, and signed-evidence availability; producing draft text changes none of these. No minor exemption or Aadhaar-only requirement is inferred.

Readiness is derived in this order:

1. Missing/unknown essential facts or required evidence → `needs_information`.
2. Any remaining blocking discrepancy, applicability question, unacknowledged current section, or unconfirmed family list → `needs_desk_review`.
3. Otherwise → `prepared_for_operator_review`, with the persistent “not government approval” explanation.

The UI can always generate an incomplete packet. Navigation is not a readiness gate.

### 4.8 Hindi Read-Back and Highlighting

Generate `ReadbackSection {id, text, dependentFields[], contentHash, sentences[]}` with deterministic templates. Use relationship phrases such as `महेश जी की बहन` or `महेश जी के बेटे` through tested grammar mappings. Do not rewrite a person's stored spelling to improve pronunciation. Render unknowns as questions and conflicts as unresolved alternatives.

Call `speechSynthesis.getVoices()` initially and again on `voiceschanged`. Select exact `hi-IN`, then another Hindi language tag only with a clear label; do not silently use an English voice for Hindi. Set `utterance.lang='hi-IN'`. Use one sentence per utterance, enqueue sequentially after user Play, and highlight the current sentence on `onstart` until `onend`.

When `boundary` events provide usable `charIndex`/`charLength`, map those UTF-16 offsets to the sentence's rendered token spans. Preserve exact text between speech and DOM; use grapheme-safe spans for Devanagari combining marks. If boundary events are missing, invalid, or out of order, keep sentence-level highlighting. Never simulate precise word timing from character length. Boundary events expose speech-position information but support is not uniform. [MDN boundary event](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/boundary_event)

“Dictate Correction” cancels queued speech, clears highlights, focuses the correction box, retains selected person context, and starts capture only after the normal user/permission checks. A material edit cancels old playback and regenerates affected sections. Ignore old playback callbacks using a playback generation ID.

Acknowledgement records the exact section content hash and method (`tts` or `operator_read`) after the operator confirms the applicant's response. Acknowledgement events may increment state revision but do not change content hashes; avoid an infinite cycle in which acknowledging a section invalidates itself. Reuse unaffected section acknowledgements only when dependencies and generated content are identical. Family-list hash includes person IDs and inclusion/relationship facts.

### 4.9 Export Generator

`generatePacket(state)` must assert derived state is current, generate from that snapshot, and return `{caseId, revision, synthetic, fields, declarationDraft, nextSteps, unresolvedIssues}`. Do not cache independently editable output strings. Printing/copying captures a fresh snapshot at the time of action; a preview carries its revision and becomes stale immediately after changes.

Plain-text and printable HTML share the same packet model. Escape all text through React rendering. Include missing-field placeholders and unresolved issue summaries in print CSS. Full-packet exports preserve both variants for conflicts; individual confirmed-field copy can be concise. Provisional conflicted-field copying requires an explicit labeled choice and does not change readiness.

Declaration generator selects only verified applicable wording; otherwise produces neutral preparation text with blanks and a desk-format verification task. No signature, stamp, certificate number, or assertion that the software verified the family. Family completeness language is conditional on the current acknowledgement.

### 4.10 Benchmark implementation

Store trial events in memory using `performance.now()` for elapsed durations and ISO timestamps for display. Event types: `trial_start`, `input_submitted`, `issue_detected`, `correction_started`, `correction_applied`, `clarification`, `pause`, `resume`, `fallback_used`, `packet_completed`.

Start on source-packet reveal. End after current review and packet preparation, including incomplete outcomes. Manual baseline uses the same field models and static checklist, but no parser or automatic discrepancy suggestions. Guardrails still prevent malformed state; do not show automated factual answers in the baseline. Manual scoring supplies the factual-error metric for Standard.

Typed and Spoken share all processing after transcript entry. Count unique expected issue IDs, record discovery actor, and separate missing evidence from factual errors. Repeated rendering never increments catches. Record all corrective utterances, manual edits, apply actions, and clarification interactions, not just successful patches. Switching modes creates a fresh trial with fresh case facts. Actual observed metrics start empty; expected fixture answers are never displayed as measured outcomes.

## 5. Environment Variables & Graceful Degradation

### 5.1 Configuration contract

| Variable | Default | Behavior |
|---|---|---|
| `NODE_ENV` | `production` in container | Production asset serving and safe error messages |
| `HOST` | `0.0.0.0` | Server bind address |
| `PORT` | `3000` | Container port; compose mapping stays 3000 |
| `LLM_PROVIDER` | `local` | `local`, `openai`, or `gemini`; never auto-select by key presence |
| `OPENAI_API_KEY` | empty | Server-only optional credential |
| `OPENAI_MODEL` | empty | Required for configured OpenAI capability |
| `GEMINI_API_KEY` | empty | Server-only optional credential |
| `GEMINI_MODEL` | empty | Required for configured Gemini capability |
| `LLM_TIMEOUT_MS` | `10000` | Validated integer, bounded 1000–10000 |
| `ENABLE_LIVE_LLM` | `false` | Explicit deployment switch in addition to per-case operator opt-in |

No `VITE_*` secret variables. Keys must never enter client bundles or Docker build arguments. Empty or recognizable placeholder keys count as absent. Invalid optional settings disable live capability with a non-sensitive reason; they do not prevent local startup. Both keys present still uses only explicitly selected provider. Never silently fail over between providers.

Required future `.env.example` content:

```dotenv
# Optional. The application starts without this file.
LLM_PROVIDER=local
ENABLE_LIVE_LLM=false
OPENAI_API_KEY=
OPENAI_MODEL=
GEMINI_API_KEY=
GEMINI_MODEL=
LLM_TIMEOUT_MS=10000
# Add a provider key/model locally only if enabling live mode.
```

Empty values are intentional placeholders. Do not instruct evaluators to create `.env`. Node code reads process environment; compose passes variables with defaults. Local developer scripts can use their shell environment; a dotenv dependency is unnecessary.

### 5.2 Capability endpoint and failure matrix

`GET /api/capabilities` returns booleans and reason codes only, e.g. `{local:true, live:{enabled:false, provider:null, reason:"key_missing"}}`. Never return key fragments. If capability fetching fails, the client initializes local mode and all local functionality remains available.

| Condition | UI / processing behavior |
|---|---|
| No keys | Banner: “API key not set — running in Synthetic/Local Mode”; DeterministicRuleAdapter selected |
| Keys configured but live disabled/not opted in | “Local Mode — live processing not enabled”; no provider request |
| Provider selected but missing key/model | Local mode plus configuration reason; no startup exception |
| Live timeout, 401, 429, 5xx, refusal, invalid output | Preserve text/state; show sanitized error and “Process locally”; no retry loop |
| Browser recognition unsupported/denied | Disable mic action with reason; text and external dictation available |
| Hindi voice unavailable | Visible script; operator-read acknowledgement; no false playback-success state |
| External network disconnected | Local parsing, rules, corrections and exports still work while local server runs |
| Source guidance unavailable | Bundled versioned checklist remains usable with review date |

### 5.3 HTTP contracts and security

| Route | Contract |
|---|---|
| `GET /` | Compiled Kahiye workspace HTML; startup has no login/configuration gate |
| `GET /assets/*` | Bundled public files only |
| `GET /healthz` | 200 `{status:"ok", app:"kahiye"}` only after assets exist and configuration initialized |
| `GET /api/capabilities` | Non-sensitive capability JSON; `Cache-Control: no-store` |
| `POST /api/extract` | Live-only request envelope with selected segment/minimal context; returns validated proposal or structured error |

Reject non-JSON extraction requests; cap total body at 64 KiB, transcript at 4,000 characters, members at 20, observations at 40 in the MVP test envelope. No request body echo in errors. Return 400 for schema errors, 409 for invalid request context where applicable, 413 for size, 429 for throttling, 503 for disabled/provider unavailable, and 504 for timeout. The stateless server cannot validate the browser's latest revision; the browser reducer must do that final check.

Require same-origin browser requests; do not enable wildcard CORS. Configure a small in-memory request/concurrency limit for optional provider routes (e.g. 10 requests/minute per client and two concurrent requests per server), with expiring entries. Do not expose an anonymously callable paid proxy on a public demo: keep `ENABLE_LIVE_LLM=false` for public hosting unless access control is separately implemented. Local default remains fully usable.

Use safe headers and no inline executable HTML from case content. Serve only the build directory, not the repo root or `.env`. Logs may contain route/status/latency/error category, never request bodies, provider payloads, transcripts, secrets, or case IDs. `Cache-Control: no-store` on all case-bearing responses; no service worker case cache, localStorage, IndexedDB, sessionStorage, or database writes. Clear microphone, pending requests, memory state, and benchmark details on case reset.

## 6. Docker & Deployment Specification

The snippets below are implementation specifications. They require the corresponding package scripts and application source; adding these snippets alone would not constitute a runnable MVP.

### 6.1 Build scripts

Required `package.json` scripts:

```json
{
  "scripts": {
    "build:client": "vite build --outDir dist/client",
    "build:server": "tsc -p tsconfig.server.json",
    "build": "npm run build:client && npm run build:server",
    "start": "node dist/server/index.js",
    "typecheck": "tsc --noEmit -p tsconfig.app.json && tsc --noEmit -p tsconfig.server.json",
    "test": "vitest run",
    "test:e2e": "playwright test"
  }
}
```

Server TypeScript config uses NodeNext module resolution, `rootDir: "."`, `outDir: "dist"`, includes `server` and its shared schema dependencies, and explicit `.js` import suffixes for runtime imports. This emits `dist/server/index.js` and any needed `dist/src/domain` modules. Client compilation is handled by Vite. Root package uses `"type":"module"`. Resolve static assets relative to the built server file using `new URL('../client/', import.meta.url)`, not a fragile process working directory.

### 6.2 Dockerfile

```dockerfile
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run typecheck && npm run build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server/index.js"]
```

Pin the tested base image digest for the final submission if practical; never use an unversioned `latest` tag. Express and runtime schema dependencies belong under production dependencies. Browser tests run outside the runtime image; no browser download should be required to start the app.

### 6.3 docker-compose.yml

```yaml
services:
  kahiye:
    build:
      context: .
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      HOST: 0.0.0.0
      PORT: "3000"
      LLM_PROVIDER: "${LLM_PROVIDER:-local}"
      ENABLE_LIVE_LLM: "${ENABLE_LIVE_LLM:-false}"
      OPENAI_API_KEY: "${OPENAI_API_KEY:-}"
      OPENAI_MODEL: "${OPENAI_MODEL:-}"
      GEMINI_API_KEY: "${GEMINI_API_KEY:-}"
      GEMINI_MODEL: "${GEMINI_MODEL:-}"
      LLM_TIMEOUT_MS: "${LLM_TIMEOUT_MS:-10000}"
    init: true
    read_only: true
    tmpfs:
      - /tmp
    security_opt:
      - no-new-privileges:true
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 10s
      timeout: 3s
      start_period: 10s
      retries: 3
```

No required `env_file`, volumes, database dependency, or model download. Compose default interpolation permits absent environment values. Avoid displaying resolved compose configuration when real keys are set because it can reveal them. [Docker variable interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/)

Required `.dockerignore`: `.git`, `node_modules`, `dist`, `.env`, `.env.*`, test reports, local exports; allow `.env.example` with `!.env.example` if desired. `.gitignore` excludes secrets, dependencies, builds, exported case data and reports, while allowing `.env.example`. Build context must contain no real applicant data.

### 6.4 Runtime and health semantics

Register API routes before static serving. Serve `/` explicitly as the compiled index. Unknown `/api/*` returns JSON 404; missing assets return 404, never HTML disguised as JavaScript. With a single-screen app no catch-all router is required. Listen on `0.0.0.0:3000` after checking `dist/client/index.html` exists. If the asset is missing, fail startup with a clear build error rather than serve a default server page.

Healthcheck verifies process readiness and asset presence, not the availability of an external model or microphone. On SIGTERM stop accepting requests, abort optional provider work, and exit cleanly within ten seconds. No persistence flush is required.

### 6.5 Execution and deployment

Evaluator path:

```sh
git clone https://github.com/rgb-99/Kahiye.git
cd Kahiye
docker-compose up --build
# Open http://localhost:3000
```

Also document `docker compose up --build` for the maintained Compose plugin. Plain `docker-compose up` from a fresh checkout builds the service if its image is absent. The Docker daemon/Compose installation and image/package downloads are host prerequisites; no secret is a prerequisite.

Test runtime offline after building: block external network while keeping localhost available, then load and complete the workflow. This is different from promising a fresh offline image build. All assets and rule data must be bundled; use system fonts or shipped font files.

Optional live deployment uses this same container behind a hosting platform's HTTPS endpoint. Keep one application port; TLS termination is infrastructure, not an additional application service in the evaluator compose file. Public prototype uses local processing by default. Port conflicts should yield a clear README remedy; do not silently move to an undisclosed port.

## 7. Verification, Performance & Delivery Gates

### 7.1 Test layers and traceability

| Suite | Required assertions | PRD coverage |
|---|---|---|
| Schema / invariants | Unknown-key rejection, invalid refs, bounds, field-type validation | FR-05, FR-11, FR-19 |
| Parser | Hindi/Hinglish variants, unseen names, negation, ambiguous dates, future document promise | FR-02–06, FR-24 |
| Matching | Exact spacing, Sunita/Suneeta alias, Kumar/Chand conflict, unknown scripts | FR-11–15 |
| Reducer | Scoped Pooja correction, duplicate apply, stale epoch, atomic failure, undo | FR-18–19 |
| Rules | Fifth member, alternative ID, separate addresses, minor/template uncertainty | R01–R08 |
| Read-back/export | Updated relationship everywhere, retained conflicts, stale-ack prevention | FR-16–22 |
| Browser workflow | All four steps, fallback paths, keyboard operation, reset | FR-01–25 |
| Packaging | No `.env`, healthy root screen, port 3000, offline runtime | FR-23–26 |
| Benchmark | Fresh trials, elapsed-time accounting, no duplicate catches, labeled fallback | FR-27 |

Run all three PRD fixtures, then the E01–E28 adversarial cases. Include a separate clean synthetic case that can reach `prepared_for_operator_review`; otherwise an implementation that always blocks could falsely pass all three intentionally problematic fixtures.

Mock browser voice events for reproducible tests, including duplicated final events, missing boundary callbacks, and stale playback callbacks. Mocks do not establish that actual voice works. Manually test one genuine voice intake and one genuine spoken correction on the recorded browser/OS, plus denied microphone and absent Hindi voice. Store only synthetic test artifacts.

### 7.2 Performance budgets

At 20 survivors and 40 evidence observations, target local parse/validation p95 ≤500 ms over at least 20 samples, mutation-to-derived-view ≤500 ms, action feedback ≤200 ms, and main screen ≤2 seconds after server readiness. Speech/network latency is reported separately. Limit sections to 4,000 characters and name comparisons to 120 code points to bound work. No web worker is required unless measurement shows UI blocking.

Do not start a request on every keystroke. Parse on explicit submit and derive checks on committed changes. Complexity remains small: discrepancy comparisons are grouped by entity/field; full recomputation is preferable to brittle incremental caching for this prototype.

### 7.3 Release gate checklist

1. `npm ci`, typecheck, domain tests, production build and workflow tests pass from a fresh checkout.
2. Docker starts without `.env` or any key and opens Kahiye at port 3000.
3. Local mode works with a fresh unseen supported sentence, not just fixture loading.
4. Pooja's correction modifies only the intended relationship and invalidates relevant acknowledgements.
5. Name conflicts and missing documents survive through export; an incomplete case cannot show prepared status.
6. Real voice intake and correction work on the demo machine; fallbacks are accurately labeled.
7. Browser storage inspection shows no case persistence; network/log inspection shows no accidental payload transmission in local typed mode.
8. Public repository contains no secrets or real case data; README documents limitations and actual test outcomes.
9. Standard/Typed/Spoken metrics come from observed trials and retain unsuccessful/fallback runs.

### 7.4 Implementation order

Start with schema, reducer, deterministic fixtures and a Docker-served workspace. Add parser, rule engine and discrepancy grouping; then read-back, scoped corrections and exports. Integrate browser voice before cosmetic work so real-device failures are discovered early. Add the live adapters behind the already-tested interface, then comparison controls and the final fresh-checkout test. Do not delay zero-key validation until after a live-model demo works.

The principal engineering acceptance criterion is consistency: every committed correction updates the right entity, checks, read-back and packet in one revision, while unrelated evidence and unresolved problems remain intact.
