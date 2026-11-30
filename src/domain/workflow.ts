import { z } from 'zod';
import { createIntakeState, unknownField, validateIntakeState } from './caseState.ts';
import type { Field, IntakeState, Person, Relation, SourceSegment } from './caseState.ts';

export const relations = ['wife','husband','son','daughter','mother','father','brother','sister','other'] as const;
export const sections = ['applicant','deceased','members','documents','purpose_address'] as const;
export const documentKinds = ['identity','present address','permanent address','death certificate','photo','declaration','additional list'] as const;
const statuses = ['unknown','missing','reported_available','operator_reviewed'] as const;
const nonblank = z.string().trim().min(1).max(500);
const dates = z.iso.date();
const personFields = { name: nonblank, age: z.number().int().min(0).max(130).nullable().optional(), approximate: z.boolean().optional(), dob: dates.nullable().optional() };
export const operationSchema = z.discriminatedUnion('kind', [
  z.strictObject({kind:z.literal('edit-person'),personId:nonblank,name:nonblank.optional(),age:z.number().int().min(0).max(130).nullable().optional(),dob:dates.nullable().optional()}),
  z.strictObject({kind:z.literal('representative'),personId:nonblank,name:nonblank,relationship:nonblank,authority:nonblank,reviewed:z.boolean()}),
  z.strictObject({kind:z.literal('context'),name:nonblank,relationship:nonblank,deathDate:dates}),
  z.strictObject({kind:z.literal('person'), role:z.enum(['applicant','deceased']), ...personFields, date:dates.nullable().optional()}),
  z.strictObject({kind:z.literal('member'), ...personFields, relationship:z.enum(relations), applicant:z.boolean().optional(), disputed:z.boolean().optional()}),
  z.strictObject({kind:z.literal('relationship'), personId:nonblank, relationship:z.enum(relations)}),
  z.strictObject({kind:z.literal('details'), purpose:nonblank.nullable().optional(), presentAddress:nonblank.nullable().optional(), permanentAddress:nonblank.nullable().optional(),
    citizenship:z.enum(['indian','other','uncertain']).optional(), delhiResidence:z.enum(['yes','no','uncertain']).optional()}),
  z.strictObject({kind:z.literal('document'), personId:nonblank, document:z.enum(documentKinds), label:nonblank,
    observedField:z.enum(['name','dob','deathDate','presentAddress','permanentAddress']).optional(), observedValue:nonblank.optional(),
    status:z.enum(statuses),acceptanceReason:nonblank.optional()}),
  z.strictObject({kind:z.literal('remove'), personId:nonblank}),
  z.strictObject({kind:z.literal('amend'), documentId:nonblank, value:nonblank}),
  z.strictObject({kind:z.literal('document-status'), documentId:nonblank, status:z.enum(statuses)}),
  z.strictObject({kind:z.literal('rule-review'), check:z.enum(['declaration template','signatory','signature','desk formalities']),
    outcome:z.enum(['confirmed','uncertain']), reason:nonblank}),
]);
export type Operation = z.infer<typeof operationSchema>;
type Document = Omit<Extract<Operation, {kind:'document'}>,'kind'> & {
  id:string; sourceRef:string; reviewedAtRevision:number | null;
  reviewedFacts?:string;
  previousValues:{value:string; sourceRef:string}[];
};
export type Case = IntakeState & {
  representatives:Record<string,{name:string;relationship:string;authority:string;reviewed:boolean}>;
  familyContext:{name:string;relationship:string;deathDate:string}[];
  documents:Document[];
  ruleReviews: Partial<Record<Extract<Operation,{kind:'rule-review'}>['check'],{outcome:'confirmed'|'uncertain';reason:string;sourceRef:string}>>;
  familyAcknowledged:boolean;
  readBack:Record<string,'tts'|'operator_read'>;
  changes:{revision:number;description:string;correction?:boolean}[];
};
export const proposalSchema = z.strictObject({
  id:nonblank,epoch:nonblank,revision:z.number().int().nonnegative(),
  segment:z.strictObject({id:nonblank,section:z.enum(sections),
    inputMethod:z.enum(['typed','browser_voice','external_dictation','mixed','fixture']),
    text:z.string().min(1).max(4000),capturedAt:z.iso.datetime()}),
  operations:z.array(operationSchema).min(1).max(40),
  clarifications:z.array(z.string().max(4000)),
});
export type Proposal = {
  id:string; epoch:string; revision:number; segment:SourceSegment;
  operations:Operation[]; clarifications:string[];
};

export function newCase(synthetic=false): Case {
  return {...createIntakeState({synthetic}),representatives:{},familyContext:[],documents:[],ruleReviews:{},familyAcknowledged:false,readBack:{},changes:[]};
}

const aliases: Record<Relation,string[]> = {
  wife:['wife','patni','पत्नी'], husband:['husband','pati','पति'],
  son:['son','beta','बेटा','पुत्र'], daughter:['daughter','beti','बेटी','पुत्री'],
  mother:['mother','maa','माँ','माता'], father:['father','pita','पिता'],
  brother:['brother','bhai','भाई'], sister:['sister','behan','behen','bahen','बहन'], other:['other','अन्य'],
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
  const name=parts?.[1]?.trim() ?? text;
  return {name:/[,;:\d]|\b(?:age|umar)\b|उम्र|आयु/iu.test(name)?'':name, age:parts?.[3]===undefined?undefined:Number(parts[3]), approximate:!!parts?.[2]};
}

// Conservative aliases only resolve a unique existing entity; never merge documents.
const nameHints:Record<string,string>={'पूजा':'pooja','महेश':'mahesh','सुनीता':'sunita','कमला':'kamla','अमन':'aman','रमेश':'ramesh'};
const identityKey=(s:string)=>normalizeName(s).split(' ').map(t=>nameHints[t]??t).join(' ');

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
  for (const line of digits(original).replace(/[’‘]/g,"'").split(/[\n।]+/u).map(s=>s.trim().replace(/[.!?]+$/u,'')).filter(Boolean)) {
    let result:Operation|undefined;
    if (section==='applicant' || section==='deceased') {
      const match=line.match(/^(applicant|deceased|आवेदक|मृतक)(?:\s*:\s*|\s+(?:is\s+)?)(.+)$/iu);
      if (match) {
        const role=/^(applicant|आवेदक)$/iu.test(match[1])?'applicant':'deceased';
        if(role!==section){proposal.clarifications.push('Select the '+role+' section for: '+line);continue;}
        const parts=match[2].split(/[,;]\s*(?:death date|died|मृत्यु तिथि)\s*:\s*/iu);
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
      const correction=line.match(/^(?:correct\s+)?(.+?)\s+(?:is|का रिश्ता)\s+(?:deceased(?:'s)?\s+|(?:[^ ]+)'s\s+|मृतक की\s+)?([^,]+?)(?:,?\s+not\s+([^,]+))?$/iu);
      const hindiReverse=line.match(/^([^ ]+)\s+([^ ]+)\s+(?:की|का|के|ki|ka|ke)\s+(.+?)\s+(?:नहीं|nahin|nahi)\s*[,،]?\s+([^ ]+)\s+(?:है|हैं|hai|hain)$/iu);
      const hindiForward=line.match(/^([^ ]+)\s+([^ ]+)\s+(?:की|का|के|ki|ka|ke)\s+([^ ,،]+)\s+(?:है|हैं|hai|hain)\s*[,،]?\s*([^ ,،]+)\s+(?:नहीं|nahin|nahi)(?:\s+(?:है|हैं|hai|hain))?$/iu);
      // Normalize both natural orders to [subject, owner, rejected relation, desired relation].
      const hindi=hindiReverse??(hindiForward?[line,hindiForward[1],hindiForward[2],hindiForward[4],hindiForward[3]]:null);
      if (correction || hindi) {
        if(!state.deceased.personId||!state.survivingMembers.length){
          proposal.clarifications.push('पहले केस लोड करें या मृतक और परिवार के सदस्य दर्ज करें। अभी बदलने के लिए कोई सदस्य नहीं है। Load a case first (for this demo, B · Family correction); there is no existing family member to correct.');
          continue;
        }
        const desired=relationEnding(hindi?.[4] ?? correction![2]);
        const rejectedText=hindi?.[3] ?? correction?.[3];
        const rejected=rejectedText?relationEnding(rejectedText):undefined;
        const name=identityKey(hindi?.[1] ?? correction![1]);
        const matches=state.survivingMembers.filter(m=>{
          const actual=identityKey(state.people[m.personId]?.name.value ?? '');
          return name && (actual===name || actual.split(' ')[0]===name);
        });
        const owner=hindi?.[2] ?? line.match(/\bis\s+([^ ]+)'s\s+/iu)?.[1];
        const deceased=identityKey(state.deceased.personId?state.people[state.deceased.personId]?.name.value ?? '':'');
        if (desired && (!rejectedText||(rejected&&rejected!==desired)) && matches.length===1 && (!owner || owner.toLowerCase()==='deceased' || deceased.split(' ')[0]===identityKey(owner))) {
          result={kind:'relationship',personId:matches[0].personId,relationship:desired};
        }
      }
      const edit=line.match(/^change (.+?) (age|name|dob) to (.+?)[.!]?$/iu);
      if(edit){
        const matches=state.survivingMembers.filter(m=>{const n=identityKey(state.people[m.personId].name.value??'');return n===identityKey(edit[1])||n.split(' ')[0]===identityKey(edit[1]);});
        if(matches.length===1)result={kind:'edit-person',personId:matches[0].personId,...(edit[2].toLowerCase()==='age'?{age:edit[3]==='unknown'?null:Number(edit[3])}:edit[2].toLowerCase()==='dob'?{dob:edit[3]==='unknown'?null:edit[3]}:{name:edit[3]})};
      }
      const relEdit=line.match(/^change (.+?)(?:'s)? (?:relation|relationship) to (.+?)[.!]?$/iu);
      if(relEdit){
        const desired=relationEnding(relEdit[2]);const name=identityKey(relEdit[1]);
        const matches=state.survivingMembers.filter(m=>{const n=identityKey(state.people[m.personId].name.value??'');return n===name||n.split(' ')[0]===name;});
        if(desired&&matches.length===1)result={kind:'relationship',personId:matches[0].personId,relationship:desired};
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
    case 'edit-person':return 'Correct '+name(op.personId)+': '+JSON.stringify(op);
    case 'representative':return 'Representative for '+name(op.personId)+': '+op.name+'; authority '+op.authority;
    case 'context':return 'Predeceased family context only: '+op.name+' ('+op.relationship+')';
    case 'person': return [op.role+': '+name(op.role==='applicant'?state.applicantId:state.deceased.personId)+' → '+op.name,
      op.age===undefined?'':'Age: '+(op.age===null?'clear to unknown':op.age)+(op.approximate?' (approximate)':''),op.date===null?'Clear death date':op.date?'Death date: '+op.date:'',op.dob===null?'Clear date of birth':op.dob?'Date of birth: '+op.dob:''].filter(Boolean).join(' · ');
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
  if(proposal.clarifications.length)throw new Error('Resolve every clarification before applying this section.');
  const ops=proposalSchema.parse(proposal).operations;
  if (!proposal.segment.text.trim()) throw new Error('Invalid source section.');
  const next=structuredClone(state);
  next.revision++;
  next.segments.push(proposal.segment);
  const ref=proposal.segment.id;
  const fact=<T,>(value:T, originalText:string|null=null):Field<T>=>({value,status:'confirmed',sourceRefs:[ref],originalText,confirmedAtRevision:next.revision});
  const newPerson=(name:string, age?:number|null, approximate=false):Person=>({
    id:makeId(),name:fact(name),ageYears:age==null?unknownField():fact(age),
    ageApproximate:age!==undefined&&approximate,dob:unknownField(),
  });
  for (const op of ops) {
    switch(op.kind) {
      case 'edit-person': {
        const p=next.people[op.personId];if(!p)throw new Error('Select an existing person.');
        if(op.name!==undefined)p.name=fact(op.name);
        if(op.age!==undefined){p.ageYears=op.age===null?unknownField():fact(op.age);p.ageApproximate=false;}
        if(op.dob!==undefined)p.dob=op.dob===null?unknownField():fact(op.dob);
        break;
      }
      case 'representative':
        if(!next.survivingMembers.some(m=>m.personId===op.personId))throw new Error('Select a surviving member.');
        next.representatives[op.personId]={name:op.name,relationship:op.relationship,authority:op.authority,reviewed:op.reviewed};break;
      case 'context':
        if(op.deathDate>referenceDate())throw new Error('Context death date cannot be in the future.');
        next.familyContext.push({name:op.name,relationship:op.relationship,deathDate:op.deathDate});break;
      case 'person': {
        const currentId=op.role==='applicant'?next.applicantId:next.deceased.personId;
        const person=currentId?next.people[currentId]:newPerson(op.name,op.age,op.approximate);
        person.name=fact(op.name);
        if(op.age!==undefined){person.ageYears=op.age===null?unknownField():fact(op.age);person.ageApproximate=op.age!==null&&!!op.approximate;}
        if(op.dob!==undefined)person.dob=op.dob===null?unknownField():fact(op.dob);
        next.people[person.id]=person;
        if(op.role==='applicant') next.applicantId=person.id;
        else {
          next.deceased.personId=person.id;
          if(op.date!==undefined) {
            if(op.date&&op.date>dayStamp()) throw new Error('Death date is after the displayed local date.');
            next.deceased.deathDate=op.date===null?unknownField():fact(op.date);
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
        if(op.purpose!==undefined) next.purpose=op.purpose===null?unknownField():fact(op.purpose);
        if(op.presentAddress!==undefined) next.presentAddress=op.presentAddress===null?unknownField():fact(op.presentAddress);
        if(op.permanentAddress!==undefined) next.permanentAddress=op.permanentAddress===null?unknownField():fact(op.permanentAddress);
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
          reviewedAtRevision:op.status==='operator_reviewed'?next.revision:null,
          reviewedFacts:op.status==='operator_reviewed'?documentBinding(next,document):undefined});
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
        document.reviewedFacts=op.status==='operator_reviewed'?documentBinding(next,document):undefined;
        break;
      }
      case 'rule-review':
        next.ruleReviews[op.check]={outcome:op.outcome,reason:op.reason,sourceRef:ref};
        break;
    }
  }
  // Invalidate only evidence bound to changed facts; never silently rewrite observations.
  const changedPeople=new Set(Object.keys(state.people).filter(id=>JSON.stringify(state.people[id])!==JSON.stringify(next.people[id]) &&
    ['name','ageYears','dob'].some(k=>state.people[id][k as keyof Person] && JSON.stringify((state.people[id][k as keyof Person] as Field<unknown>).value)!==JSON.stringify((next.people[id][k as keyof Person] as Field<unknown>).value))));
  const addressChanged=(kind:string)=>kind==='present address'?state.presentAddress.value!==next.presentAddress.value:kind==='permanent address'?state.permanentAddress.value!==next.permanentAddress.value:false;
  for(const d of next.documents){
    if(state.documents.some(old=>old.id===d.id) && (addressChanged(d.document)||(changedPeople.has(d.personId)&&d.document!=='photo')||(d.document==='death certificate'&&state.deceased.deathDate.value!==next.deceased.deathDate.value))){d.status='reported_available';d.reviewedAtRevision=null;d.reviewedFacts=undefined;}
  }
  const familyChanged=changedPeople.size>0||ops.some(o=>['member','remove','relationship','context','representative'].includes(o.kind));
  if(familyChanged)next.familyAcknowledged=false;
  if(familyChanged||state.presentAddress.value!==next.presentAddress.value||state.permanentAddress.value!==next.permanentAddress.value){
    next.ruleReviews={};
    for(const [id,r] of Object.entries(next.representatives))if(changedPeople.size||ops.some(o=>o.kind==='relationship'&&o.personId===id))r.reviewed=false;
  }
  next.readBack={};
  next.changes.push({revision:next.revision,description:ops.map(op=>describeOperation(state,op)).join('; '),correction:ops.some(o=>['relationship','edit-person','amend','remove'].includes(o.kind)||(o.kind==='person'&&!!(o.role==='applicant'?state.applicantId:state.deceased.personId)))});
  const errors=validateIntakeState(next);
  if(errors.length) throw new Error(errors.join(' '));
  return next;
}

export function documentBinding(c:Case,d:Pick<Document,'personId'|'document'|'label'|'observedField'|'observedValue'>){
  const person=c.people[d.personId];
  return JSON.stringify({personId:d.personId,kind:d.document,label:d.label,observation:[d.observedField,d.observedValue],
    name:person?.name.value,age:d.document==='identity'?person?.ageYears.value:undefined,dob:d.document==='identity'?person?.dob.value:undefined,
    address:d.document==='present address'?c.presentAddress.value:d.document==='permanent address'?c.permanentAddress.value:undefined,
    deathDate:d.document==='death certificate'?c.deceased.deathDate.value:undefined});
}

export function undoCase(current:Case, previous:Case):Case {
  if(current.sessionEpoch!==previous.sessionEpoch) throw new Error('Cannot undo a different case.');
  const revision=current.revision+1;
  return {...previous,revision,readBack:{},familyAcknowledged:false,
    changes:[...current.changes,{revision,description:'Undid last applied change'}]};
}
