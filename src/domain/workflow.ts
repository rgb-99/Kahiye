import { z } from 'zod';
import { createIntakeState, unknownField, validateIntakeState } from './caseState.ts';
import type { Field, IntakeState, Person, Relation, SourceSegment } from './caseState.ts';

export const relations = ['wife','husband','son','daughter','mother','father','brother','sister','other'] as const;
export const sections = ['applicant','deceased','members','documents','purpose_address'] as const;
export const documentKinds = ['identity','present address','permanent address','death certificate','photo','declaration','additional list'] as const;
const statuses = ['unknown','missing','reported_available','operator_reviewed'] as const;
const nonblank = z.string().trim().min(1).max(500);
const dates = z.iso.date();
const personFields = { name: nonblank, age: z.number().int().min(0).max(130).optional(), approximate: z.boolean().optional(), dob: dates.optional() };
export const operationSchema = z.discriminatedUnion('kind', [
  z.strictObject({kind:z.literal('person'), role:z.enum(['applicant','deceased']), ...personFields, date:dates.optional()}),
  z.strictObject({kind:z.literal('member'), ...personFields, relationship:z.enum(relations), applicant:z.boolean().optional(), disputed:z.boolean().optional()}),
  z.strictObject({kind:z.literal('relationship'), personId:nonblank, relationship:z.enum(relations)}),
  z.strictObject({kind:z.literal('details'), purpose:nonblank.optional(), presentAddress:nonblank.optional(), permanentAddress:nonblank.optional(),
    citizenship:z.enum(['indian','other','uncertain']).optional(), delhiResidence:z.enum(['yes','no','uncertain']).optional()}),
  z.strictObject({kind:z.literal('document'), personId:nonblank, document:z.enum(documentKinds), label:nonblank,
    observedField:z.enum(['name','dob','deathDate','presentAddress','permanentAddress']).optional(), observedValue:nonblank.optional(),
    status:z.enum(statuses)}),
  z.strictObject({kind:z.literal('remove'), personId:nonblank}),
  z.strictObject({kind:z.literal('amend'), documentId:nonblank, value:nonblank}),
  z.strictObject({kind:z.literal('document-status'), documentId:nonblank, status:z.enum(statuses)}),
  z.strictObject({kind:z.literal('rule-review'), check:z.enum(['declaration template','signatory','signature','desk formalities']),
    outcome:z.enum(['confirmed','uncertain']), reason:nonblank}),
]);
export type Operation = z.infer<typeof operationSchema>;
type Document = Omit<Extract<Operation, {kind:'document'}>,'kind'> & {
  id:string; sourceRef:string; reviewedAtRevision:number | null;
  previousValues:{value:string; sourceRef:string}[];
};
export type Case = IntakeState & {
  documents:Document[];
  ruleReviews: Partial<Record<Extract<Operation,{kind:'rule-review'}>['check'],{outcome:'confirmed'|'uncertain';reason:string;sourceRef:string}>>;
  familyAcknowledged:boolean;
  readBack:Record<string,'tts'|'operator_read'>;
  changes:{revision:number;description:string}[];
};
export const proposalSchema = z.strictObject({
  id:nonblank,epoch:nonblank,revision:z.number().int().nonnegative(),
  segment:z.strictObject({id:nonblank,section:z.enum(sections),
    inputMethod:z.enum(['typed','browser_voice','external_dictation','fixture']),
    text:z.string().min(1).max(4000),capturedAt:z.iso.datetime()}),
  operations:z.array(operationSchema).min(1).max(40),
  clarifications:z.array(z.string().max(4000)),
});
export type Proposal = {
  id:string; epoch:string; revision:number; segment:SourceSegment;
  operations:Operation[]; clarifications:string[];
};

export function newCase(synthetic=false): Case {
  return {...createIntakeState({synthetic}),documents:[],ruleReviews:{},familyAcknowledged:false,readBack:{},changes:[]};
}

const aliases: Record<Relation,string[]> = {
  wife:['wife','patni','पत्नी'], husband:['husband','pati','पति'],
  son:['son','beta','बेटा','पुत्र'], daughter:['daughter','beti','बेटी','पुत्री'],
  mother:['mother','maa','माँ','माता'], father:['father','pita','पिता'],
  brother:['brother','bhai','भाई'], sister:['sister','behan','bahen','बहन'], other:['other','अन्य'],
};
export const hindiRelation = Object.fromEntries(relations.map(r=>[r,aliases[r].at(-1)!])) as Record<Relation,string>;
const months = 'january february march april may june july august september october november december'.split(' ');
const hindiMonths = 'जनवरी फरवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'.split(' ');
const digits = (text:string) => text.replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406));
function parseDate(value:string):string | undefined {
  const text=digits(value.trim().toLowerCase());
  if (dates.safeParse(text).success) return text;
  const parts=text.match(/^(\d{1,2})\s+([^\d]+?)\s+(\d{4})$/u);
  if (!parts) return;
  const month=Math.max(months.indexOf(parts[2]),hindiMonths.indexOf(parts[2]));
  const iso=parts[3]+'-'+String(month+1).padStart(2,'0')+'-'+parts[1].padStart(2,'0');
  return dates.safeParse(iso).success ? iso : undefined;
}
export function normalizeName(value:string) {
  return value.normalize('NFKC').toLowerCase().trim().replace(/^(?:(?:shri|smt|mr|mrs|dr)\.?|श्री|श्रीमती)\s+/u,'').replace(/\s+/gu,' ');
}
function relationEnding(text:string) {
  return relations.find(r=>aliases[r].includes(text.trim().toLowerCase()));
}
function personFieldsFrom(text:string) {
  const parts=text.match(/^(.*?)(?:[,; ]+(?:age|umar|उम्र|आयु)\s*[: ]?\s*(?:(about|लगभग|करीब)\s+)?(\d{1,3})(?:\s*(?:years|saal|साल))?)?$/iu);
  return {name:parts?.[1]?.trim() ?? text, age:parts?.[3]===undefined?undefined:Number(parts[3]), approximate:!!parts?.[2]};
}

export function parseSection(state:Case, section:SourceSegment['section'], original:string, method:SourceSegment['inputMethod']):Proposal {
  const proposal:Proposal={
    id:crypto.randomUUID(),epoch:state.sessionEpoch,revision:state.revision,
    segment:{id:crypto.randomUUID(),section,inputMethod:method,text:original,capturedAt:new Date().toISOString()},
    operations:[],clarifications:[],
  };
  if (!original.trim() || original.length>4000) {
    proposal.clarifications.push('Enter a section of 1–4,000 characters. Split longer accounts into separate sections.');
    return proposal;
  }
  for (const line of digits(original).split(/[\n।]+/u).map(s=>s.trim()).filter(Boolean)) {
    let result:Operation|undefined;
    if (section==='applicant' || section==='deceased') {
      const match=line.match(/^(?:applicant|deceased|आवेदक|मृतक)\s*:\s*(.+)$/iu);
      if (match) {
        const parts=match[1].split(/[,;]\s*(?:death date|died|मृत्यु तिथि)\s*:\s*/iu);
        const date=parts[1]?parseDate(parts[1]):undefined;
        if (parts.length===1 || (section==='deceased' && date)) {
          result={kind:'person',role:section,...personFieldsFrom(parts[0]),date};
        }
      } else if (section==='deceased') {
        const spoken=line.match(/^(.+?)\s+(?:ka dehant|का निधन|की मृत्यु)\s+(.+?)\s+(?:ko hua|को हुआ)[.!]?$/iu);
        const date=spoken && parseDate(spoken[2]);
        if (spoken && date) result={kind:'person',role:'deceased',name:spoken[1],date};
      }
    } else if (section==='members') {
      const correction=line.match(/^(?:correct\s+)?(.+?)\s+(?:is|का रिश्ता)\s+(?:deceased(?:'s)?\s+|(?:[^ ]+)'s\s+|मृतक की\s+)?([^,]+?)(?:,\s*not\s+.+)?[.!]?$/iu);
      const hindi=line.match(/^([^ ]+)\s+([^ ]+)\s+(?:की|का|के)\s+(.+?)\s+नहीं\s*[,،]?\s+([^ ]+)\s+है[.!]?$/u);
      if (correction || hindi) {
        const desired=relationEnding(hindi?.[4] ?? correction![2]);
        const name=normalizeName(hindi?.[1] ?? correction![1]);
        const matches=state.survivingMembers.filter(m=>{
          const actual=normalizeName(state.people[m.personId]?.name.value ?? '');
          return name && (actual===name || actual.split(' ')[0]===name);
        });
        const owner=hindi?.[2] ?? line.match(/\bis\s+([^ ]+)'s\s+/iu)?.[1];
        const deceased=normalizeName(state.deceased.personId?state.people[state.deceased.personId]?.name.value ?? '':'');
        if (desired && matches.length===1 && (!owner || owner.toLowerCase()==='deceased' || deceased.split(' ')[0]===normalizeName(owner))) {
          result={kind:'relationship',personId:matches[0].personId,relationship:desired};
        }
      }
      const add=line.match(/^(?:member|सदस्य)\s*:\s*([^,]+),\s*([^,]+)(.*)$/iu);
      if (add) {
        const relation=relationEnding(add[2]);
        if (relation) result={kind:'member',...personFieldsFrom(add[1]+add[3]),relationship:relation};
      }
    } else if (section==='documents') {
      const status=line.match(/^document\s*:\s*([^,]+),\s*([^,]+),\s*(missing|available now|unknown)[.!]?$/iu);
      if(status){
        const people=Object.values(state.people).filter(p=>normalizeName(p.name.value??'')===normalizeName(status[1]));
        const matching=state.documents.filter(d=>d.personId===people[0]?.id && d.label.toLowerCase()===status[2].trim().toLowerCase());
        if(people.length===1 && matching.length===1) result={kind:'document-status',documentId:matching[0].id,
          status:status[3].toLowerCase()==='available now'?'reported_available':status[3].toLowerCase()==='missing'?'missing':'unknown'};
      }
    } else if (section==='purpose_address') {
      const field=line.match(/^(purpose|present address|permanent address|उद्देश्य|वर्तमान पता|स्थायी पता)\s*:\s*(.+)$/iu);
      if (field) {
        const keys={purpose:'purpose','present address':'presentAddress','permanent address':'permanentAddress','उद्देश्य':'purpose','वर्तमान पता':'presentAddress','स्थायी पता':'permanentAddress'} as const;
        result={kind:'details',[keys[field[1].toLowerCase() as keyof typeof keys]]:field[2]};
      }
    }
    const parsed=operationSchema.safeParse(result);
    if (parsed.success) proposal.operations.push(parsed.data);
    else proposal.clarifications.push(line);
  }
  return proposal;
}

export function manualProposal(state:Case, section:SourceSegment['section'], op:Operation, label:string):Proposal {
  const p=parseSection(state,section,label,'typed');
  return {...p,operations:[op],clarifications:[]};
}

export function describeOperation(state:Case, op:Operation):string {
  const name=(id:string|null)=>id ? state.people[id]?.name.value ?? id : 'Not recorded';
  switch(op.kind) {
    case 'person': return [op.role+': '+name(op.role==='applicant'?state.applicantId:state.deceased.personId)+' → '+op.name,
      op.age===undefined?'':'Age: '+op.age+(op.approximate?' (approximate)':''),op.date?'Death date: '+op.date:'',op.dob?'Date of birth: '+op.dob:''].filter(Boolean).join(' · ');
    case 'member': return (op.applicant?'Link applicant: ':'Add survivor: ')+op.name+' · '+op.relationship+(op.disputed?' · disputed inclusion':'')+(op.dob?' · DOB: '+op.dob:'');
    case 'relationship': return name(op.personId)+': '+(state.survivingMembers.find(m=>m.personId===op.personId)?.relationship.value ?? 'Unknown')+' → '+op.relationship;
    case 'document': return op.label+' · '+name(op.personId)+' · '+op.status.replaceAll('_',' ');
    case 'details': return Object.entries(op).filter(([k,v])=>k!=='kind'&&v!==undefined).map(([k,v])=>k+': '+v).join(' · ');
    case 'remove': return 'Remove survivor membership for '+name(op.personId);
    case 'amend': return 'Correct transcription: '+state.documents.find(d=>d.id===op.documentId)?.observedValue+' → '+op.value;
    case 'document-status': return 'Document status → '+op.status.replaceAll('_',' ');
    case 'rule-review': return op.check+': '+op.outcome+' · '+op.reason;
  }
}

function dayStamp(now=new Date()) {
  return [now.getFullYear(),now.getMonth()+1,now.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
}
export const referenceDate=dayStamp;

export function applyProposal(state:Case, proposal:Proposal, makeId=()=>crypto.randomUUID() as string):Case {
  if (proposal.epoch!==state.sessionEpoch || proposal.revision!==state.revision) throw new Error('The case changed. Review a new preview.');
  if (state.segments.some(s=>s.id===proposal.segment.id)) throw new Error('This section was already applied.');
  const ops=proposalSchema.parse(proposal).operations;
  if (!proposal.segment.text.trim()) throw new Error('Invalid source section.');
  const next=structuredClone(state);
  next.revision++;
  next.segments.push(proposal.segment);
  const ref=proposal.segment.id;
  const fact=<T,>(value:T, originalText:string|null=null):Field<T>=>({value,status:'confirmed',sourceRefs:[ref],originalText,confirmedAtRevision:next.revision});
  const newPerson=(name:string, age?:number, approximate=false):Person=>({
    id:makeId(),name:fact(name),ageYears:age===undefined?unknownField():fact(age),
    ageApproximate:age!==undefined&&approximate,dob:unknownField(),
  });
  for (const op of ops) {
    switch(op.kind) {
      case 'person': {
        const currentId=op.role==='applicant'?next.applicantId:next.deceased.personId;
        const person=currentId?next.people[currentId]:newPerson(op.name,op.age,op.approximate);
        person.name=fact(op.name);
        if(op.age!==undefined){person.ageYears=fact(op.age);person.ageApproximate=!!op.approximate;}
        if(op.dob)person.dob=fact(op.dob);
        next.people[person.id]=person;
        if(op.role==='applicant') next.applicantId=person.id;
        else {
          next.deceased.personId=person.id;
          if(op.date) {
            if(op.date>dayStamp()) throw new Error('Death date is after the displayed local date.');
            next.deceased.deathDate=fact(op.date);
          }
        }
        break;
      }
      case 'member': {
        if(!next.deceased.personId) throw new Error('Record the deceased before adding survivors.');
        if(next.survivingMembers.length>=20) throw new Error('The prototype supports up to 20 survivors.');
        if(op.applicant && !next.applicantId) throw new Error('Record the applicant before linking them.');
        const person=op.applicant?next.people[next.applicantId!]:newPerson(op.name,op.age,op.approximate);
        if(next.survivingMembers.some(m=>m.personId===person.id)) throw new Error('This person is already linked as a survivor.');
        if(op.dob&&!op.applicant)person.dob=fact(op.dob);
        next.people[person.id]=person;
        next.survivingMembers.push({personId:person.id,deceasedId:next.deceased.personId,relationship:fact(op.relationship),relationshipOther:unknownField(),inclusion:op.disputed?'disputed':'reported'});
        next.familyAcknowledged=false;
        break;
      }
      case 'relationship': {
        const member=next.survivingMembers.find(m=>m.personId===op.personId);
        if(!member) throw new Error('Select an existing survivor.');
        member.relationship=fact(op.relationship);
        break;
      }
      case 'details':
        if(op.purpose) next.purpose=fact(op.purpose);
        if(op.presentAddress) next.presentAddress=fact(op.presentAddress);
        if(op.permanentAddress) next.permanentAddress=fact(op.permanentAddress);
        if(op.citizenship) next.citizenship=fact(op.citizenship);
        if(op.delhiResidence) next.delhiResidence=fact(op.delhiResidence);
        break;
      case 'document': {
        if(!next.people[op.personId]) throw new Error('Select the person the document concerns.');
        if(!!op.observedField!==!!op.observedValue) throw new Error('Provide both the observed field and its exact value.');
        if(op.observedField && next.documents.filter(d=>d.observedField).length>=40) throw new Error('The prototype supports up to 40 document observations.');
        if((op.observedField==='dob'||op.observedField==='deathDate') && !dates.safeParse(op.observedValue).success) throw new Error('Document dates must be valid YYYY-MM-DD dates.');
        const {kind:_kind,...document}=op;
        next.documents.push({...document,id:makeId(),sourceRef:ref,previousValues:[],
          reviewedAtRevision:op.status==='operator_reviewed'?next.revision:null});
        break;
      }
      case 'remove': {
        if(!next.survivingMembers.some(m=>m.personId===op.personId)) throw new Error('Select a recorded survivor.');
        next.survivingMembers=next.survivingMembers.filter(m=>m.personId!==op.personId);
        // Keep evidence linked to its original subject, even after membership changes.
        next.familyAcknowledged=false;
        break;
      }
      case 'amend': {
        const document=next.documents.find(d=>d.id===op.documentId);
        if(!document?.observedValue) throw new Error('Select a document observation to correct.');
        if((document.observedField==='dob'||document.observedField==='deathDate') && !dates.safeParse(op.value).success) throw new Error('Document dates must be valid YYYY-MM-DD dates.');
        document.previousValues.push({value:document.observedValue,sourceRef:document.sourceRef});
        document.observedValue=op.value;
        document.sourceRef=ref;
        document.status='reported_available';
        document.reviewedAtRevision=null;
        break;
      }
      case 'document-status': {
        const document=next.documents.find(d=>d.id===op.documentId);
        if(!document) throw new Error('Select a recorded document.');
        document.status=op.status;
        document.reviewedAtRevision=op.status==='operator_reviewed'?next.revision:null;
        break;
      }
      case 'rule-review':
        next.ruleReviews[op.check]={outcome:op.outcome,reason:op.reason,sourceRef:ref};
        break;
    }
  }
  next.readBack={};
  next.changes.push({revision:next.revision,description:ops.map(op=>describeOperation(state,op)).join('; ')});
  const errors=validateIntakeState(next);
  if(errors.length) throw new Error(errors.join(' '));
  return next;
}

export function undoCase(current:Case, previous:Case):Case {
  if(current.sessionEpoch!==previous.sessionEpoch) throw new Error('Cannot undo a different case.');
  const revision=current.revision+1;
  return {...previous,revision,readBack:{},familyAcknowledged:false,
    changes:[...current.changes,{revision,description:'Undid last applied change'}]};
}
