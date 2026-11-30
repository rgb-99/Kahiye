export type Field<T> = {
  value: T | null;
  status: 'unknown' | 'proposed' | 'confirmed' | 'conflicted';
  sourceRefs: string[];
  originalText: string | null;
  confirmedAtRevision: number | null;
};

export type Person = {
  id: string;
  name: Field<string>;
  ageYears: Field<number>;
  ageApproximate: boolean;
  dob: Field<string>;
};

export type Relation = 'wife' | 'husband' | 'son' | 'daughter' | 'mother'
  | 'father' | 'brother' | 'sister' | 'other';

export type SurvivingMember = {
  personId: string;
  deceasedId: string;
  relationship: Field<Relation>;
  relationshipOther: Field<string>;
  inclusion: 'reported' | 'disputed';
};

export type SourceSegment = {
  id: string;
  section: 'applicant' | 'deceased' | 'members' | 'documents' | 'purpose_address';
  inputMethod: 'typed' | 'browser_voice' | 'external_dictation' | 'mixed' | 'fixture';
  text: string;
  capturedAt: string;
};

// The intake slice owns the canonical people and original transcript segments.
export type IntakeState = {
  id: string;
  sessionEpoch: string;
  synthetic: boolean;
  revision: number;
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
  segments: SourceSegment[];
};

export function unknownField<T>(): Field<T> {
  return { value: null, status: 'unknown', sourceRefs: [], originalText: null, confirmedAtRevision: null };
}

export function createIntakeState(
  { synthetic = false, makeId = () => crypto.randomUUID() } = {},
): IntakeState {
  return {
    id: makeId(),
    sessionEpoch: makeId(),
    synthetic,
    revision: 0,
    people: {},
    applicantId: null,
    deceased: { personId: null, deathDate: unknownField(), deathPlace: unknownField() },
    survivingMembers: [],
    purpose: unknownField(),
    presentAddress: unknownField(),
    permanentAddress: unknownField(),
    citizenship: unknownField(),
    delhiResidence: unknownField(),
    segments: [],
  };
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateIntakeState(state: IntakeState): string[] {
  const errors: string[] = [];
  const entries = Object.entries(state.people);
  const people = new Set(entries.map(([id]) => id));
  const sources = new Set(state.segments.map(({ id }) => id));
  const survivors = new Set(state.survivingMembers.map(({ personId }) => personId));

  function checkField(path: string, field: Field<unknown>) {
    if (field.status === 'unknown' && field.value !== null) {
      errors.push(`${path}: an unknown field must have a null value`);
    }
    if (field.status === 'confirmed' &&
      (field.value === null || field.confirmedAtRevision === null ||
        !Number.isInteger(field.confirmedAtRevision) || field.confirmedAtRevision < 0 ||
        field.confirmedAtRevision > state.revision)) {
      errors.push(`${path}: confirmation requires a value and a valid revision`);
    }
    for (const source of field.sourceRefs) {
      if (!sources.has(source)) errors.push(`${path}: unknown source ${source}`);
    }
  }

  if (!Number.isInteger(state.revision) || state.revision < 0) errors.push('Invalid case revision');
  if (people.size > 22) errors.push('A case supports at most 22 people');
  if (state.survivingMembers.length > 20) errors.push('A case supports at most 20 survivors');
  if (survivors.size !== state.survivingMembers.length) errors.push('Duplicate survivor');
  if (sources.size !== state.segments.length) errors.push('Duplicate source segment');

  const deceasedId = state.deceased.personId;
  if (deceasedId !== null && !people.has(deceasedId)) errors.push('Unknown deceased person');
  if (state.applicantId !== null && !people.has(state.applicantId)) errors.push('Unknown applicant');
  if (deceasedId !== null && state.applicantId === deceasedId) errors.push('The deceased cannot be the applicant');
  if (deceasedId !== null && survivors.has(deceasedId)) errors.push('The deceased cannot be a survivor');

  for (const [id, person] of entries) {
    if (id !== person.id) errors.push(`Person ${id} has an inconsistent ID`);
    checkField(`${id}.name`, person.name);
    checkField(`${id}.ageYears`, person.ageYears);
    checkField(`${id}.dob`, person.dob);
    if (person.dob.value !== null && !isCalendarDate(person.dob.value)) errors.push(`${id}.dob: invalid calendar date`);
  }
  for (const member of state.survivingMembers) {
    if (!people.has(member.personId)) errors.push(`Unknown survivor ${member.personId}`);
    if (member.deceasedId !== deceasedId) errors.push(`Survivor ${member.personId} references a different deceased person`);
    checkField(`${member.personId}.relationship`, member.relationship);
    checkField(`${member.personId}.relationshipOther`, member.relationshipOther);
  }
  for (const [path, field] of Object.entries({
    purpose: state.purpose, presentAddress: state.presentAddress, permanentAddress: state.permanentAddress,
    citizenship: state.citizenship, delhiResidence: state.delhiResidence,
    deathDate: state.deceased.deathDate, deathPlace: state.deceased.deathPlace,
  })) checkField(path, field);
  if (state.deceased.deathDate.value !== null && !isCalendarDate(state.deceased.deathDate.value)) {
    errors.push('deathDate: invalid calendar date');
  }
  return errors;
}
