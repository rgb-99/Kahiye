import { describe,it,expect } from 'vitest';
import { loadFixture } from '../src/domain/fixtures.ts';
import { loadDomainFixture } from '../src/domain/domainFixtures.ts';
import { applyProposal,manualProposal,newCase,parseSection } from '../src/domain/workflow.ts';
import type { Case,Operation } from '../src/domain/workflow.ts';
import { checksFor,packetFor,readbackFor } from '../src/domain/review.ts';
import { spellingClass } from '../src/domain/evidence.ts';
const put=(c:Case,op:Operation)=>applyProposal(c,manualProposal(c,'members',op,JSON.stringify(op)));

describe('audited mutation regressions',()=>{
  it.each(['पूजा महेश की बहन है, बेटी नहीं।','पूजा महेश की बहन है बेटी नहीं।','पूजा महेश की बहन हैं, बेटी नहीं हैं।','Pooja Mahesh ki behen hai, beti nahin.'])('supports the Hindi desired-first correction: %s',text=>{
    const c=loadFixture('B');const p=parseSection(c,'members',text,'external_dictation');expect(p.clarifications).toEqual([]);
    const n=applyProposal(c,p);expect(n.survivingMembers.at(-1)?.relationship.value).toBe('sister');expect(n.documents).toEqual(c.documents);expect(n.survivingMembers).toHaveLength(5);
  });
  it('explains missing case context for the reported Hindi input without inventing people',()=>{
    const c=newCase();const p=parseSection(c,'members','पूजा महेश की बहन है, बेटी नहीं।','typed');
    expect(p.operations).toHaveLength(0);expect(p.clarifications.join(' ')).toContain('Load a case first');expect(c.people).toEqual({});
  });
  it.each(['पूजा महेश की बहन है, बहन नहीं।','पूजा महेश की बहन है, बेटी नहीं और अमन हटाओ।','पूजा रमेश की बहन है, बेटी नहीं।'])('rejects unsafe Hindi correction: %s',text=>{
    expect(parseSection(loadFixture('B'),'members',text,'typed').operations).toHaveLength(0);
  });
  it.each(["Pooja is Mahesh's sister not daughter.","Pooja is Mahesh’s sister, not daughter."])('accepts the reported Wispr correction without depending on punctuation: %s',text=>{
    const c=loadFixture('B');const p=parseSection(c,'members',text,'external_dictation');
    expect(p.clarifications).toEqual([]);const n=applyProposal(c,p);
    expect(n.survivingMembers.at(-1)?.relationship.value).toBe('sister');expect(n.survivingMembers).toHaveLength(5);expect(n.documents).toEqual(c.documents);
  });
  it.each(["Pooja is Mahesh's not daughter.","Pooja is Mahesh's sister not sister.","Pooja is Mahesh's sister not daughter and remove Aman."])('does not infer from invalid or compound negation: %s',text=>{
    const p=parseSection(loadFixture('B'),'members',text,'external_dictation');expect(p.operations).toHaveLength(0);expect(p.clarifications).toHaveLength(1);
  });
  it('accepts dictation punctuation and spoken role labels without weakening age validation',()=>{
    const c=newCase();const p=parseSection(c,'applicant','Applicant is Sunita, age 48.','external_dictation');
    expect(p.clarifications).toEqual([]);expect(p.operations[0]).toMatchObject({role:'applicant',name:'Sunita',age:48});
    expect(parseSection(c,'applicant','Applicant is Sunita, age -48.','external_dictation').operations).toHaveLength(0);
  });
  it.each(['Applicant: Asha Sen, age: -5','Applicant: Asha Sen, age: 131','Applicant: Asha Sen, age: 46, exclude son','Deceased: Asha Sen'])('rejects unsafe applicant input: %s',text=>{
    const c=newCase();const p=parseSection(c,'applicant',text,'typed');expect(p.operations).toHaveLength(0);expect(c.people).toEqual({});
  });
  it('rejects the entire compound proposal when any instruction is unresolved',()=>{
    const c=loadFixture('B');const before=structuredClone(c);const p=parseSection(c,'members',"Pooja is Mahesh's sister\nRemove the forgotten child",'typed');
    expect(()=>applyProposal(c,p)).toThrow('clarification');expect(c).toEqual(before);
  });
  it.each(['पूजा महेश की बेटी नहीं, बहन है।','Pooja is Mahesh’s sister, not daughter','Pooja Mahesh ki beti nahin, behan hai.'])('resolves a unique supported correction: %s',text=>{
    const c=loadFixture('B');const next=applyProposal(c,parseSection(c,'members',text,'external_dictation'));
    expect(next.survivingMembers.at(-1)?.relationship.value).toBe('sister');expect(next.documents).toEqual(c.documents);expect(next.familyAcknowledged).toBe(false);
  });
  it('never selects between duplicate first names',()=>{
    const c=put(loadFixture('B'),{kind:'member',name:'Pooja Singh',age:32,relationship:'sister'});
    expect(parseSection(c,'members',"Pooja is Mahesh's sister",'typed').operations).toHaveLength(0);
  });
  it('updates survivor age without changing identity and explicitly clears it',()=>{
    const c=loadFixture('B');const id=c.survivingMembers.at(-1)!.personId;
    const n=applyProposal(c,parseSection(c,'members','Change Pooja age to 33','typed'));
    expect(n.people[id].ageYears.value).toBe(33);expect(n.survivingMembers).toHaveLength(5);
    const cleared=put(n,{kind:'edit-person',personId:id,age:null});expect(cleared.people[id].ageYears.value).toBeNull();expect(checksFor(cleared).some(x=>x.rule==='Age')).toBe(true);
  });
  it('invalidates only the changed address evidence and rejects tampered review bindings',()=>{
    const c=loadFixture('B');const n=put(c,{kind:'details',presentAddress:'Different current address'});
    expect(n.documents.find(d=>d.document==='present address')?.status).toBe('reported_available');
    expect(n.documents.find(d=>d.document==='permanent address')?.status).toBe('operator_reviewed');
    expect(n.documents.filter(d=>d.document==='photo')).toEqual(c.documents.filter(d=>d.document==='photo'));
    const corrupt=structuredClone(c);corrupt.presentAddress.value='Tampered';expect(checksFor(corrupt).find(x=>x.label==='Present address proof')?.status).not.toBe('reviewed');
  });
  it('invalidates ID and signatory reviews on identity change',()=>{
    let c=loadFixture('B');c=put(c,{kind:'rule-review',check:'signatory',outcome:'confirmed',reason:'Evidence reviewed'});
    const n=put(c,{kind:'person',role:'applicant',name:'Different Person'});expect(n.ruleReviews).toEqual({});expect(n.documents.find(d=>d.personId===n.applicantId&&d.document==='identity')?.status).toBe('reported_available');
  });
  it('does not treat arbitrary identity labels as accepted without a desk reason',()=>{
    let c=loadFixture('C');const id=c.survivingMembers.at(-1)!.personId;
    c=put(c,{kind:'document',personId:id,document:'identity',label:'Unlisted certificate',status:'operator_reviewed'});
    expect(checksFor(c).find(x=>x.rule==='R02'&&x.id.includes(id))?.status).not.toBe('reviewed');
    c=put(c,{kind:'document',personId:id,document:'identity',label:'Unlisted certificate',status:'operator_reviewed',acceptanceReason:'Desk specifically accepted this synthetic category'});
    expect(checksFor(c).find(x=>x.rule==='R02'&&x.id.includes(id))?.status).toBe('reviewed');
  });
  it('requires a specific minor authority review and reopens it after age changes',()=>{
    let c=loadFixture('C');const id=c.survivingMembers.at(-1)!.personId;
    expect(checksFor(c).find(x=>x.rule==='Minor')?.status).toBe('confirm at desk');
    c=put(c,{kind:'representative',personId:id,name:'Reena Devi',relationship:'reported relative',authority:'Synthetic desk verification',reviewed:true});
    expect(checksFor(c).find(x=>x.rule==='Minor')?.status).toBe('reviewed');
    c=put(c,{kind:'edit-person',personId:id,age:15});expect(checksFor(c).find(x=>x.rule==='Minor')?.status).toBe('confirm at desk');
  });
  it('distinguishes possible spelling variants without resolving either class automatically',()=>{
    expect(spellingClass('Sunita Kumar','Suneeta Kumar')).toBe('spelling_warning');
    expect(spellingClass('Mahesh Kumar','Mahesh Chand')).toBe('material_name_conflict');
    expect(packetFor(loadFixture('A')).full).toContain('Mahesh Chand');
  });
  it('speaks pending prompts in Hindi and formats the death date as spoken text',()=>{
    const script=readbackFor(loadFixture('C'));expect(script.find(s=>s.id==='pending')!.text).not.toMatch(/What identity|Confirm declaration|Permanent address proof/);
    expect(script[0].text).toContain('नवंबर');
  });
});

describe('documented domain fixtures',()=>{
  it('retains missing Pooja ID and both Mahesh names',()=>{
    const c=loadDomainFixture('domain-01');expect(c.survivingMembers).toHaveLength(2);
    expect(checksFor(c).find(x=>x.rule==='R02'&&x.label.includes('Pooja'))?.status).toBe('missing');
    expect(packetFor(c).full).toContain('Mahesh Chand');
  });
  it('corrects Pooja while preserving Aman and his unresolved representative',()=>{
    const c=loadDomainFixture('domain-02');const n=applyProposal(c,parseSection(c,'members','Pooja Ramesh ki beti nahin, behan hai.','typed'));
    expect(n.survivingMembers).toHaveLength(3);expect(n.documents).toEqual(c.documents);
    expect(checksFor(n).find(x=>x.rule==='Minor')?.status).toBe('confirm at desk');
  });
  it('keeps Ravi contextual, five living members, and the address conflict',()=>{
    const c=loadDomainFixture('domain-03');expect(c.survivingMembers).toHaveLength(5);expect(c.familyContext[0].name).toBe('Ravi Sharma');
    expect(checksFor(c).some(x=>x.rule==='Conflict'&&x.id.includes('presentAddress'))).toBe(true);
    expect(checksFor(c).find(x=>x.rule==='R05')?.status).toBe('missing');expect(packetFor(c).fields).toContain('Context only (not a survivor): Ravi');
  });
});
