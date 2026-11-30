import seeds from './domainSeeds.json';
import { applyProposal, manualProposal, newCase } from './workflow.ts';
import type { Operation } from './workflow.ts';
import type { Relation } from './caseState.ts';

export const domainCards=seeds.map(s=>({id:s.id,title:s.title}));
/** Expand explicit document observations, not the fixture answer key, into real reducer actions. */
export function loadDomainFixture(id:string){
  const seed=seeds.find(s=>s.id===id);if(!seed)throw new Error('Unknown synthetic case');
  let c=newCase(true);let sequence=0;
  const ids:Record<string,string>={};
  const put=(op:Operation)=>{
    const p=manualProposal(c,'documents',op,'Synthetic seed '+id);
    c=applyProposal(c,{...p,segment:{...p.segment,inputMethod:'fixture'}},()=>id+'-'+(++sequence));
  };
  for(const [role,key] of [['applicant',seed.applicantId],['deceased',seed.deceasedId]] as const){
    const p=seed.people.find(p=>p.id===key)!;
    put({kind:'person',role,name:p.name,age:p.ageYears,dob:p.dob,...(role==='deceased'?{date:seed.deceased.deathDate}:{})});
    ids[key]=(role==='applicant'?c.applicantId:c.deceased.personId)!;
  }
  put({kind:'details',purpose:seed.purpose,presentAddress:seed.presentAddress,permanentAddress:seed.permanentAddress,citizenship:'indian',delhiResidence:'yes'});
  for(const m of seed.members){
    const p=seed.people.find(p=>p.id===m.personId)!;
    put({kind:'member',name:p.name,age:p.ageYears,dob:p.dob,relationship:m.relationship as Relation,applicant:m.personId===seed.applicantId});
    ids[m.personId]=c.survivingMembers.at(-1)!.personId;
  }
  for(const f of seed.familyContext){const p=seed.people.find(p=>p.id===f.personId)!;put({kind:'context',name:p.name,relationship:f.relationshipToDeceased,deathDate:f.deathDate});}
  for(const r of seed.minorRepresentations)put({kind:'representative',personId:ids[r.minorPersonId],name:seed.people.find(p=>p.id===r.representativePersonId)!.name,relationship:r.relationshipToMinor,authority:'Desk confirmation pending',reviewed:false});
  for(const d of seed.documents)for(const o of d.observations){
    const kind=d.kind==='death_certificate'?'death certificate':d.kind==='address'?(o.field==='permanentAddress'?'permanent address':'present address'):'identity';
    put({kind:'document',personId:ids[o.subject],document:kind,label:d.label,status:'operator_reviewed',observedField:o.field as 'name'|'dob'|'deathDate'|'presentAddress'|'permanentAddress',observedValue:o.value});
  }
  for(const check of seed.checks){
    if(check.rule==='R07')put({kind:'document',personId:ids[check.target],document:'photo',label:'Synthetic photograph',status:'operator_reviewed'});
    if(check.rule==='R02'&&check.status==='missing')put({kind:'document',personId:ids[check.target],document:'identity',label:'Voter ID',status:'missing'});
    if(check.rule==='R05'&&check.status==='missing')put({kind:'document',personId:c.applicantId!,document:'additional list',label:'Additional family list',status:'missing'});
    if(check.rule==='R06'&&check.status==='reviewed'){
      put({kind:'document',personId:c.applicantId!,document:'declaration',label:'Synthetic signed declaration',status:'operator_reviewed'});
      for(const key of ['declaration template','signatory','signature'] as const)put({kind:'rule-review',check:key,outcome:'confirmed',reason:check.decision??'Synthetic review'});
    }
    if(check.rule==='R08')put({kind:'rule-review',check:'desk formalities',outcome:'confirmed',reason:check.decision??'Synthetic review'});
  }
  return c;
}
