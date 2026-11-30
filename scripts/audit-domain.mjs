// Regression probes for the audited failures. Tests never mutate application source.
// Run with Node 24: node scripts/audit-domain.mjs
import assert from 'node:assert/strict';
import { auditVersion } from './audit-version.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { newCase, manualProposal, parseSection, applyProposal, undoCase } from '../src/domain/workflow.ts';
import { checksFor, readiness, readbackFor, packetFor } from '../src/domain/review.ts';
import { loadFixture } from '../src/domain/fixtures.ts';

const results = [];
function probe(id, requirement, test) {
  try { const detail = test(); results.push({ id, requirement, result: 'PASS', detail }); }
  catch (error) { results.push({ id, requirement, result: 'FAIL', detail: error.message }); }
}
function put(c, op) { return applyProposal(c, manualProposal(c, 'documents', op, JSON.stringify(op))); }
function completeCase(memberAge = 24) {
  let c = newCase(true);
  c = put(c, {kind:'person',role:'applicant',name:'Asha Sen',age:46});
  c = put(c, {kind:'person',role:'deceased',name:'Arun Sen',age:53,date:'2025-10-12'});
  c = put(c, {kind:'member',name:'Asha Sen',relationship:'wife',applicant:true});
  c = put(c, {kind:'member',name:'Kavya Sen',relationship:'daughter', ...(memberAge === null ? {} : {age:memberAge})});
  c = put(c, {kind:'details',purpose:'Synthetic review',presentAddress:'DEMO House 18, Delhi',permanentAddress:'DEMO House 18, Delhi',citizenship:'indian',delhiResidence:'yes'});
  for (const member of c.survivingMembers) {
    c = put(c, {kind:'document',personId:member.personId,document:'identity',label:'Voter ID',status:'operator_reviewed'});
    c = put(c, {kind:'document',personId:member.personId,document:'photo',label:'Photo',status:'operator_reviewed'});
  }
  for (const document of ['present address','permanent address','declaration']) {
    c = put(c, {kind:'document',personId:c.applicantId,document,label:'Synthetic reviewed evidence',status:'operator_reviewed'});
  }
  for (const document of ['death certificate','photo']) {
    c = put(c, {kind:'document',personId:c.deceased.personId,document,label:'Synthetic reviewed evidence',status:'operator_reviewed'});
  }
  for (const check of ['declaration template','signatory','signature','desk formalities']) {
    c = put(c, {kind:'rule-review',check,outcome:'confirmed',reason:'Synthetic desk review'});
  }
  c.familyAcknowledged = true;
  for (const s of readbackFor(c)) c.readBack[s.id] = 'operator_read';
  return c;
}

probe('A01','A complete adult case can reach prepared status',()=>assert.equal(readiness(completeCase()),'Prepared for operator review'));
probe('A02','Material name conflict remains visible in packet',()=>{
  const c=loadFixture('A'); assert.ok(checksFor(c).some(x=>x.status==='conflicted')); assert.match(packetFor(c).full,/Mahesh Chand/);
});
probe('A03','Scoped relationship correction preserves documents and other members',()=>{
  const c=loadFixture('B'); const n=applyProposal(c,parseSection(c,'members',"Pooja is Mahesh's sister, not daughter",'typed'));
  assert.deepEqual(n.documents,c.documents); assert.equal(n.survivingMembers.length,5); assert.equal(n.survivingMembers.at(-1).relationship.value,'sister');
});
probe('A04','Old revision proposal is rejected',()=>{
  const c=loadFixture('B'); const p=parseSection(c,'members',"Pooja is Mahesh's sister, not daughter",'typed'); const n=applyProposal(c,p); assert.throws(()=>applyProposal(n,p));
});
probe('A05','Undo does not restore read-back approval',()=>{
  const c=loadFixture('B'); c.readBack.family='operator_read'; const n=applyProposal(c,parseSection(c,'members',"Pooja is Mahesh's sister, not daughter",'typed')); const u=undoCase(n,c); assert.deepEqual(u.readBack,{}); assert.ok(u.revision>n.revision);
});
probe('A06','Compound input with unresolved content must not silently partially commit',()=>{
  const c=loadFixture('B'); const p=parseSection(c,'members',"Pooja is Mahesh's sister, not daughter\nRemove the other child whose name I forgot",'typed');
  assert.equal(p.clarifications.length,1); assert.throws(()=>applyProposal(c,p),'Observed: valid operation commits while unresolved instruction is skipped');
});
probe('A07','Explicit deceased label must not update applicant when wrong tab is selected',()=>{
  const c=completeCase(); const p=parseSection(c,'applicant','Deceased: Different Person','typed'); assert.equal(p.operations.length,0,'Observed: Deceased label becomes an applicant update');
});
probe('A08','Negative age must not be incorporated into a confirmed name',()=>{
  const p=parseSection(newCase(),'applicant','Applicant: Asha Sen, age: -5','typed'); assert.equal(p.operations.length,0,JSON.stringify(p.operations));
});
probe('A09','Unrecognized trailing content must not become part of a confirmed name',()=>{
  const p=parseSection(newCase(),'applicant','Applicant: Asha Sen, age: 46, do not include her son','typed'); assert.equal(p.operations.length,0,JSON.stringify(p.operations));
});
probe('A10','Changing relationship invalidates family-list completeness',()=>{
  const c=completeCase(); const id=c.survivingMembers[1].personId; const n=put(c,{kind:'relationship',personId:id,relationship:'sister'}); assert.equal(n.familyAcknowledged,false);
});
probe('A11','Minor requires a specific representative/signatory review beyond generic confirmations',()=>{
  const c=completeCase(16); assert.notEqual(readiness(c),'Prepared for operator review','Observed: 16-year-old has no representative data, but case is prepared');
});
probe('A12','Missing survivor age must appear as an unresolved required detail',()=>{
  const c=completeCase(null); assert.notEqual(readiness(c),'Prepared for operator review','Observed: unknown member age does not block or create a question');
});
probe('A13','Changing current address invalidates previously reviewed address evidence',()=>{
  const c=completeCase(); const n=put(c,{kind:'details',presentAddress:'DEMO House 999, Different Colony, Delhi'}); n.familyAcknowledged=true; for(const s of readbackFor(n)) n.readBack[s.id]='operator_read';
  assert.notEqual(readiness(n),'Prepared for operator review','Observed: address evidence with no observation remains reviewed for changed address');
});
probe('A14','Changing applicant identity invalidates prior identity and signatory reviews',()=>{
  const c=completeCase(); const n=put(c,{kind:'person',role:'applicant',name:'Different Applicant'}); n.familyAcknowledged=true; for(const s of readbackFor(n)) n.readBack[s.id]='operator_read';
  assert.notEqual(readiness(n),'Prepared for operator review','Observed: old ID and desk reviews survive applicant replacement');
});
probe('A15','Unknown identity-document categories require acceptance review',()=>{
  const c=completeCase(); c.documents.filter(x=>x.document==='identity').forEach(d=>d.label='Lunch receipt');
  assert.notEqual(readiness(c),'Prepared for operator review','Observed: arbitrary label marked identity satisfies R02');
});
probe('A16','Pending read-back questions are understandable Hindi, not English text under lang=hi',()=>{
  const text=readbackFor(loadFixture('C')).find(s=>s.id==='pending').text; assert.doesNotMatch(text,/What identity evidence|Confirm declaration|Permanent address proof/);
});
probe('A17','Document availability promise does not mark reviewed',()=>{
  assert.equal(parseSection(loadFixture('C'),'documents','Aman will bring ID tomorrow','typed').operations.length,0);
});
probe('A18','Two same-first-name survivors require clarification',()=>{
  let c=loadFixture('B'); c=put(c,{kind:'member',name:'Pooja Singh',relationship:'sister',age:42}); assert.equal(parseSection(c,'members',"Pooja is Mahesh's sister, not daughter",'typed').operations.length,0);
});
probe('A19','Impossible calendar date does not apply',()=>{
  const p=parseSection(newCase(),'deceased','Deceased: Arun Sen, death date: 2025-02-30','typed'); assert.equal(p.operations.length,0);
});
probe('A20','Oversized section produces no operations',()=>assert.equal(parseSection(newCase(),'applicant','x'.repeat(4001),'typed').operations.length,0));
probe('A21','Required Hindi relation correction resolves Devanagari input against Latin fixture names',()=>{
  const p=parseSection(loadFixture('B'),'members','पूजा महेश की बेटी नहीं, बहन है।','typed'); assert.equal(p.operations.length,1,JSON.stringify(p.clarifications));
});
probe('A22','Age correction for an existing survivor is supported without adding a duplicate',()=>{
  const p=parseSection(loadFixture('B'),'members','Change Pooja age to 33','typed'); assert.equal(p.operations.length,1,JSON.stringify(p.clarifications));
});
probe('A23','Fuzzy spelling variants are distinguished from substantive name conflict',()=>{
  let c=completeCase(); c=put(c,{kind:'document',personId:c.applicantId,document:'identity',label:'Second identity',observedField:'name',observedValue:'Aasha Sen',status:'operator_reviewed'});
  const conflict=checksFor(c).find(x=>x.status==='conflicted'); assert.ok(conflict); assert.match(JSON.stringify(conflict),/variant|similarity|spelling_warning/i);
});
probe('A24','Predeceased contextual relative is representable without becoming a survivor',()=>{
  const c=loadFixture('B'); assert.ok('familyContext' in c,'Observed: no contextual/deceased-relative model');
});

const summary={...auditVersion(),runAt:new Date().toISOString(),passed:results.filter(r=>r.result==='PASS').length,failed:results.filter(r=>r.result==='FAIL').length,results};
mkdirSync(new URL('../test-results/audits/',import.meta.url),{recursive:true});
writeFileSync(new URL('../test-results/audits/AUDIT_DOMAIN_RESULTS.json',import.meta.url),JSON.stringify(summary,null,2)+'\n');
for(const r of results) console.log(`${r.result} ${r.id} ${r.requirement}${r.result==='FAIL'?' — '+r.detail:''}`);
console.log(`SUMMARY: ${summary.passed} passed, ${summary.failed} failed expectations`);
process.exitCode=summary.failed?1:0;
