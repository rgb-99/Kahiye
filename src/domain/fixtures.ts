import { applyProposal, manualProposal, newCase } from './workflow.ts';
import type { Case, Operation } from './workflow.ts';
import type { Relation } from './caseState.ts';

export const fixtureCards = [
  {id:'A',title:'A · Name mismatch',detail:'Two documents record different names.'},
  {id:'B',title:'B · Family correction',detail:'Five survivors and a relationship to correct.'},
  {id:'C',title:'C · Missing documents',detail:'A minor’s ID and a permanent address proof.'},
] as const;
export type FixtureId=typeof fixtureCards[number]['id'];

export function loadFixture(id:FixtureId):Case {
  let c=newCase(true);
  let sequence=0;
  const nextId=()=>id+'-fixture-'+(++sequence);
  const put=(op:Operation)=>{
    const proposal=manualProposal(c,'documents',op,'Synthetic case '+id);
    c=applyProposal(c,{...proposal,segment:{...proposal.segment,id:nextId(),inputMethod:'fixture'}},nextId);
  };
  const info={
    A:{applicant:'Sunita Kumar',deceased:'Mahesh Kumar',age:48,deceasedAge:52,date:'2026-10-12',purpose:'Employer benefit paperwork',locality:'Sample Lane, Rohini'},
    B:{applicant:'Sunita Verma',deceased:'Mahesh Verma',age:49,deceasedAge:54,date:'2026-09-05',purpose:'Service-benefit paperwork',locality:'Sample Colony, Kanjhawala'},
    C:{applicant:'Reena Devi',deceased:'Shanti Devi',age:35,deceasedAge:67,date:'2026-11-18',purpose:'Pension-related paperwork',locality:'Sample Road, Pitampura'},
  }[id];
  put({kind:'person',role:'applicant',name:info.applicant,age:info.age});
  // Fixture deaths use the supplied case chronology, even on machines with an earlier clock.
  const fixed=info.date;
  put({kind:'person',role:'deceased',name:info.deceased,age:info.deceasedAge});
  c.deceased.deathDate={value:fixed,status:'confirmed',sourceRefs:[c.segments.at(-1)!.id],confirmedAtRevision:c.revision,originalText:fixed};
  const applicant=c.applicantId!, deceased=c.deceased.personId!;
  const address='Demo House '+id+', '+info.locality+', Delhi';
  put({kind:'details',purpose:info.purpose,presentAddress:address,permanentAddress:address,citizenship:'indian',delhiResidence:'yes'});
  put({kind:'member',name:info.applicant,relationship:id==='C'?'daughter':'wife',applicant:true});
  const roster:Record<FixtureId,[string,Relation,number][]>={
    A:[['Ankit Kumar','son',23]],
    B:[['Ankit Verma','son',24],['Riya Verma','daughter',20],['Kamla Verma','mother',76],['Pooja Verma','daughter',32]],
    C:[['Suresh Kumar','husband',70],['Aman Kumar','son',16]],
  };
  for(const [name,relationship,age] of roster[id]) put({kind:'member',name,relationship,age});
  for(const {personId} of c.survivingMembers) {
    const person=c.people[personId];
    const missing=id==='C'&&person.name.value==='Aman Kumar';
    put({kind:'document',personId,document:'identity',label:'Voter ID',observedField:missing?undefined:'name',
      observedValue:missing?undefined:person.name.value!,status:missing?'missing':'operator_reviewed'});
    put({kind:'document',personId,document:'photo',label:'Photograph',status:'operator_reviewed'});
  }
  put({kind:'document',personId:applicant,document:'present address',label:'Utility statement',status:'operator_reviewed'});
  put({kind:'document',personId:applicant,document:'permanent address',label:'Permanent address proof',status:id==='C'?'unknown':'operator_reviewed'});
  put({kind:'document',personId:deceased,document:'death certificate',label:'Death certificate',observedField:'name',
    observedValue:id==='A'?'Mahesh Chand':info.deceased,status:'operator_reviewed'});
  put({kind:'document',personId:deceased,document:'photo',label:'Photograph',status:'operator_reviewed'});
  if(id==='A') {
    put({kind:'document',personId:deceased,document:'identity',label:'Separate identity observation',observedField:'name',observedValue:'Mahesh Kumar',status:'operator_reviewed'});
    put({kind:'document',personId:applicant,document:'declaration',label:'Signed declaration reported',status:'reported_available'});
  }
  return {...c,familyAcknowledged:id!=='B'};
}
