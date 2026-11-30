import { normalizeName, hindiRelation, referenceDate, documentBinding } from './workflow.ts';
import type { Case } from './workflow.ts';
import { recognizedIdentity, spellingClass } from './evidence.ts';

export const guidance = 'https://dmnorthwest.delhi.gov.in/service/legal-heir-certificate/';
export const revenue = 'https://revenue.delhi.gov.in/revenue/surviving-member';
export const ruleVersion = 'delhi-smc-2026-11-30-prototype';
export type Check = { id:string; rule:string; label:string; status:'reviewed'|'missing'|'unknown'|'conflicted'|'confirm at desk'|'manual'; question:string; source:string };
export const manualChecklist:Check[] = [
  'Citizenship and residence', 'Identity for each applicable person', 'Present and permanent address proof', 'Death certificate',
  'Additional list when more than four survivors are recorded', 'Declaration and signatory', 'Photographs', 'Desk submission formalities',
].map((label,i)=>({id:'manual-'+i,rule:'R0'+(i+1),label,status:'manual',question:'Review manually against the source guidance.',source:guidance}));
export const displayName=(c:Case,id:string|null)=>id?c.people[id]?.name.value??'Name not recorded':'Name not recorded';

export function checksFor(c:Case):Check[] {
  const all:Check[]=[];
  const check=(rule:string,id:string,label:string,status:Check['status'],question:string,source=guidance)=>{
    all.push({id:rule+':'+id,rule,label,status,question,source});
  };
  const document=(rule:string,id:string,kind:Case['documents'][number]['document'],label:string)=>{
    const linked=c.documents.filter(d=>d.personId===id&&d.document===kind);
    const records=linked.filter(d=>kind!=='identity'||recognizedIdentity(d.label)||!!d.acceptanceReason);
    const status=records.some(d=>d.status==='operator_reviewed'&&d.reviewedFacts===documentBinding(c,d))?'reviewed':
      records.some(d=>d.status==='reported_available')?'unknown':records.some(d=>d.status==='missing')?'missing':'unknown';
    check(rule,id+':'+kind,label,status,linked.length&&!records.length?'This identity category is not listed. Record specific desk acceptance or supply a listed alternative; inspection alone does not establish acceptance.':records.some(d=>d.status==='reported_available')?
      'This was reported available. Can the operator inspect it?':'What '+kind+' evidence is available for '+displayName(c,id)+'?');
  };
  for(const [i,p] of c.familyContext.entries())check('Family','context-'+i,'Predeceased relative · '+p.name,'confirm at desk','Context only: '+p.relationship+' died '+p.deathDate+'. Confirm the family snapshot and any further descendants at the service desk; do not count this person as living.');
  for(const [label,field] of [['Applicant',c.applicantId],['Deceased',c.deceased.personId],['Death date',c.deceased.deathDate.value],
    ['Purpose',c.purpose.value],['Present address',c.presentAddress.value],['Permanent address',c.permanentAddress.value]] as const) {
    check('Intake',label,label,field?'reviewed':'unknown','Can you confirm the '+label.toLowerCase()+'?');
  }
  if(c.deceased.deathDate.value && c.deceased.deathDate.value>referenceDate()){
    check('Intake','future-date','Death date needs review','confirm at desk','Check the entered death date and the displayed device date.');
  }
  const jurisdiction=c.citizenship.value==='indian'&&c.delhiResidence.value==='yes'?'reviewed':
    !c.citizenship.value||!c.delhiResidence.value?'unknown':'confirm at desk';
  check('R01','jurisdiction','Citizenship and Delhi residence',jurisdiction,'What citizenship and residence were stated? Confirm jurisdiction at the desk when unclear.');
  const members=new Set(c.survivingMembers.map(m=>m.personId));
  if(!members.size)check('Family','empty','No surviving member recorded','unknown','Who are the surviving family members?');
  if(c.applicantId) {
    members.add(c.applicantId);
    document('R03',c.applicantId,'present address','Present address proof');
    document('R03',c.applicantId,'permanent address','Permanent address proof');
    document('R06',c.applicantId,'declaration','Signed declaration evidence');
    if(c.survivingMembers.length>4) document('R05',c.applicantId,'additional list','Additional list for more than four survivors');
  }
  for(const id of members) document('R02',id,'identity','Identity proof · '+displayName(c,id));
  if(c.deceased.personId) {
    document('R04',c.deceased.personId,'death certificate','Death certificate');
    members.add(c.deceased.personId);
  }
  for(const id of members) document('R07',id,'photo','Photograph · '+displayName(c,id));
  for(const id of members){
    const person=c.people[id];
    const dob=person.dob.value;
    const age=person.ageYears.value;
    const cutoff=id===c.deceased.personId?c.deceased.deathDate.value:referenceDate();
    if(!dob||!cutoff)continue;
    const years=Number(cutoff.slice(0,4))-Number(dob.slice(0,4))-Number(cutoff.slice(5)<dob.slice(5));
    if(years<0 || (age!==null && !person.ageApproximate && age!==years)){
      check('Intake',id+':age','Age and birth date · '+displayName(c,id),'confirm at desk',
        'The recorded birth date and age or death date do not agree. Confirm the dates and the age reference point.');
    }
  }
  for(const member of c.survivingMembers) {
    const p=c.people[member.personId];
    const dob=p.dob.value;
    const age=dob?Number(referenceDate().slice(0,4))-Number(dob.slice(0,4))-Number(referenceDate().slice(5)<dob.slice(5)):p.ageYears.value;
    if(age===null)check('Age',member.personId,'Age · '+displayName(c,member.personId),'unknown','Confirm age or date of birth; do not assume this member is an adult.');
    if(age!==null&&(age<18||(p.ageApproximate&&age===18))){
      const r=c.representatives[member.personId];
      check('Minor',member.personId,'Minor representative · '+displayName(c,member.personId),r?.reviewed?'reviewed':'confirm at desk',
        r?'Representative: '+r.name+' ('+r.relationship+'). Authority/signature review: '+r.authority:'Record this minor’s representative and confirm authority/signature requirements at the desk.');
    }
    if(member.inclusion==='disputed' || !member.relationship.value || member.relationship.value==='other') {
      check('Relationship',member.personId,displayName(c,member.personId)+' · relationship',
        member.inclusion==='disputed'?'confirm at desk':'unknown','What is their exact relationship to the deceased?');
    }
  }
  for(const key of ['declaration template','signatory','signature','desk formalities'] as const) {
    const review=c.ruleReviews[key];
    check(key==='desk formalities'?'R08':'R06',key,key,review?.outcome==='confirmed'?'reviewed':'confirm at desk',
      review?.reason??'Confirm '+key+' and the applicable requirements with the service desk.',revenue);
  }
  const groups=new Map<string,Case['documents']>();
  for(const d of c.documents) {
    if(!d.observedField||!d.observedValue||d.status==='unknown'||d.status==='missing') continue;
    const key=d.personId+':'+d.observedField;
    const group=groups.get(key)??[];
    group.push(d);
    groups.set(key,group);
  }
  for(const [key,docs] of groups) {
    const {observedField:field,personId}=docs[0];
    const person=c.people[personId];
    const entered=field==='name'?person.name.value:field==='dob'?person.dob.value:
      field==='deathDate'&&personId===c.deceased.personId?c.deceased.deathDate.value:
      field==='presentAddress'&&personId===c.applicantId?c.presentAddress.value:
      field==='permanentAddress'&&personId===c.applicantId?c.permanentAddress.value:null;
    const sources=docs.map(d=>d.label+': '+d.observedValue);
    const values=docs.map(d=>d.observedValue!);
    if(entered){values.push(entered);sources.push('Recorded case: '+entered);}
    const normalized=values.map(x=>field==='name'?normalizeName(x):x.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' '));
    if(new Set(normalized).size>1) {
      check('Conflict',key,displayName(c,personId)+' · '+field,'conflicted',
        (field==='name'?spellingClass(values[0],values.find(v=>normalizeName(v)!==normalizeName(values[0]))??values[0])+': ':'')+sources.join(' • ')+'. If the documents really differ, retain both and confirm at the desk.');
    }
  }
  check('Family','ack','Family list completeness',c.familyAcknowledged?'reviewed':'unknown','Are any other surviving family members missing from this list?');
  return all;
}

const shown=(value:string|null)=>value??'अभी दर्ज नहीं है';
const spokenDate=(value:string|null)=>value?new Intl.DateTimeFormat('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z')):'अभी दर्ज नहीं है';
function hindiPending(c:Case,x:Check){
  const person=Object.keys(c.people).find(id=>x.id.includes(id));
  const who=person?displayName(c,person)+' के लिए ':'';
  if(x.rule==='Conflict'){
    const docs=c.documents.filter(d=>d.personId===person&&d.observedValue);
    return who+'कागज़ और दर्ज जानकारी में अंतर है। '+docs.map(d=>'कागज़ में '+d.observedValue+' लिखा है').join('। ')+'। दोनों को देखकर सेवा डेस्क पर पुष्टि करें।';
  }
  const prompts:Record<string,string>={R01:'नागरिकता और दिल्ली में निवास की पुष्टि बाकी है।',R02:'पहचान का मान्य कागज़ दिखाकर जाँच करवानी है।',R03:'वर्तमान या स्थायी पते का कागज़ जाँचना बाकी है।',R04:'मृत्यु प्रमाण पत्र की जाँच बाकी है।',R05:'चार से अधिक सदस्यों के लिए पूरी अलग सूची की जाँच बाकी है।',R06:'घोषणा का सही प्रारूप, हस्ताक्षर करने वाला व्यक्ति और हस्ताक्षर की पुष्टि सेवा डेस्क पर करनी है।',R07:'फोटो की जाँच बाकी है।',R08:'जमा करने की प्रक्रिया सेवा डेस्क पर पूछनी है।',Family:'क्या परिवार की सूची में कोई और सदस्य छूट गया है?',Age:'उम्र या जन्म की तारीख की पुष्टि करें।',Minor:'नाबालिग की ओर से कौन कार्य करेगा? उसके अधिकार और हस्ताक्षर की जाँच करवाएँ।',Relationship:'मृतक से सही रिश्ता क्या है? कृपया पुष्टि करें।',Intake:'नाम, तारीख, उद्देश्य और पते की अधूरी जानकारी पूरी करें।'};
  return who+(prompts[x.rule]??'यह जानकारी सेवा डेस्क पर जाँचना बाकी है।');
}
export function readbackFor(c:Case,checks=checksFor(c)) {
  return [
    {id:'deceased',title:'Deceased',text:'मृतक का नाम: '+shown(c.deceased.personId?c.people[c.deceased.personId].name.value:null)+'। मृत्यु की तारीख: '+spokenDate(c.deceased.deathDate.value)+'। क्या यह सही है?'},
    {id:'applicant',title:'Applicant',text:'आवेदक का नाम: '+shown(c.applicantId?c.people[c.applicantId].name.value:null)+'। क्या यह सही है?'},
    {id:'family',title:'Surviving family',text:(c.survivingMembers.length?c.survivingMembers.map(m=>{
      const p=c.people[m.personId];
      return shown(p.name.value)+' — मृतक से संबंध: '+(m.relationship.value?hindiRelation[m.relationship.value]:'स्पष्ट नहीं')+
        (p.ageYears.value===null?'':', उम्र '+(p.ageApproximate?'लगभग ':'')+p.ageYears.value+' साल')+
        (m.inclusion==='disputed'?'; सदस्यता पर असहमति है':'')+'।';
    }).join(' '):'परिवार के सदस्य अभी दर्ज नहीं हैं।')+' क्या किसी और का नाम जोड़ना है?'},
    {id:'purpose',title:'Purpose and addresses',text:'उद्देश्य: '+shown(c.purpose.value)+'। वर्तमान पता: '+shown(c.presentAddress.value)+'। स्थायी पता: '+shown(c.permanentAddress.value)+'। क्या यह सही है?'},
    {id:'pending',title:'Pending checks',text:checks.some(x=>x.status!=='reviewed')?
      'कुछ जानकारी या कागज़ की जाँच बाकी है। '+checks.filter(x=>x.status!=='reviewed').map(x=>hindiPending(c,x)).join(' '):
      'तैयारी की सूची पूरी है। अंतिम जाँच सेवा डेस्क पर होगी।'},
  ];
}

export function readiness(c:Case,checks=checksFor(c)) {
  if(checks.some(x=>x.status==='conflicted'||x.status==='confirm at desk')) return 'Draft — needs desk review';
  if(checks.some(x=>x.status!=='reviewed')||readbackFor(c,checks).some(s=>!c.readBack[s.id])) return 'Draft — needs information';
  return 'Prepared for operator review';
}

export function packetFor(c:Case,checks=checksFor(c)) {
  const value=(v:string|null)=>v??'[not recorded]';
  const fields=['Surviving Member Certificate preparation',c.synthetic?'SYNTHETIC DEMO CASE':'New case',
    'Revision '+c.revision+' · '+readiness(c,checks),'Applicant: '+displayName(c,c.applicantId),
    'Deceased: '+displayName(c,c.deceased.personId),'Death date: '+value(c.deceased.deathDate.value),
    'Purpose: '+value(c.purpose.value),'Present address: '+value(c.presentAddress.value),'Permanent address: '+value(c.permanentAddress.value),
    'Citizenship: '+value(c.citizenship.value),'Delhi residence: '+value(c.delhiResidence.value),
    ...c.familyContext.map(p=>'Context only (not a survivor): '+p.name+' · '+p.relationship+' · died '+p.deathDate),
    ...Object.entries(c.representatives).map(([id,r])=>'Representative for '+displayName(c,id)+': '+r.name+' · '+r.relationship+' · '+r.authority+' · '+(r.reviewed?'desk reviewed':'review pending')),
    'Surviving members ('+c.survivingMembers.length+'):',...c.survivingMembers.map(m=>{
      const person=c.people[m.personId];
      return '• '+displayName(c,m.personId)+' · '+value(m.relationship.value)+' of the deceased'+
        (person.ageYears.value===null?' · age unrecorded':' · age '+(person.ageApproximate?'about ':'')+person.ageYears.value)+
        (m.inclusion==='disputed'?' · disputed membership':'');
    }),...(c.survivingMembers.length>4?['Additional member list: use the full roster above. Confirm format and review status at the desk.']:[])].join('\n');
  const declaration=['PREPARATION DRAFT ONLY — not an official prescribed declaration; verify applicable official format before signing.',
    'Applicant: '+displayName(c,c.applicantId),'Regarding: '+displayName(c,c.deceased.personId),
    'I, '+displayName(c,c.applicantId)+', residing at '+value(c.presentAddress.value)+', request preparation of a Surviving Member Certificate concerning '+displayName(c,c.deceased.personId)+', whose recorded date of death is '+value(c.deceased.deathDate.value)+'.',
    'The family details supplied for verification are: '+c.survivingMembers.map(m=>displayName(c,m.personId)+' ('+value(m.relationship.value)+')').join('; ')+'.',
    'I request that the unresolved items in the attached next-steps list be checked before submission. This draft does not establish inheritance rights or certify completeness.',
    'मैं, '+displayName(c,c.applicantId)+', ऊपर दर्ज परिवार की जानकारी जाँच के लिए दे रहा/रही हूँ। बाकी प्रश्न और कागज़ की जाँच आवेदन जमा करने से पहले करवाई जाए। यह केवल तैयारी का मसौदा है।',
    'Place: [complete]   Date: [complete]   Signature / thumb impression: [after desk verification]',
    c.familyAcknowledged?'The operator recorded a family-list acknowledgement for this case.':'[Family list acknowledgement pending]',
    'Confirm the applicable format, signatory and signature requirements with the service desk.'].join('\n');
  const nextSteps=['Outstanding checks',...checks.filter(x=>x.status!=='reviewed').map(x=>'• '+x.rule+' '+x.label+' ['+x.status+'] — '+x.question),
    ...(readbackFor(c,checks).some(s=>!c.readBack[s.id])?['• Read back and acknowledge the current record.']:[]),
    'Preparation assistance only. Confirm current requirements with the responsible service desk.',guidance,revenue].join('\n');
  return {fields,declaration,nextSteps,full:[fields,declaration,nextSteps].join('\n\n')};
}
