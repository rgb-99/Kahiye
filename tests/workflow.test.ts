import { describe, expect, it } from 'vitest';
import { loadFixture } from '../src/domain/fixtures.ts';
import { applyProposal, manualProposal, newCase, parseSection, undoCase } from '../src/domain/workflow.ts';
import { checksFor, packetFor, readbackFor, readiness } from '../src/domain/review.ts';

describe('local case workflow',()=>{
  it('retains both source spellings after an applicant preference',()=>{
    const c=loadFixture('A');
    expect(checksFor(c).filter(x=>x.status==='conflicted')).toHaveLength(1);
    const next=applyProposal(c,parseSection(c,'deceased','Deceased: Mahesh Kumar','typed'));
    expect(readiness(next)).toBe('Draft — needs desk review');
    expect(packetFor(next).full).toContain('Mahesh Chand');
  });
  it('corrects exactly one relationship and invalidates read-back and stale previews',()=>{
    const c=loadFixture('B');
    c.readBack.family='operator_read';
    const proposal=parseSection(c,'members',"Pooja is Mahesh's sister, not daughter.",'typed');
    expect(proposal.operations).toHaveLength(1);
    const next=applyProposal(c,proposal);
    expect(next.survivingMembers).toHaveLength(5);
    expect(c.survivingMembers.at(-1)?.relationship.value).toBe('daughter');
    expect(next.survivingMembers.at(-1)?.relationship.value).toBe('sister');
    expect(next.readBack).toEqual({});
    expect(checksFor(next).some(x=>x.rule==='R05')).toBe(true);
    expect(readbackFor(next).find(x=>x.id==='family')?.text).toContain('Pooja Verma — मृतक से संबंध: बहन');
    expect(packetFor(next).fields).toContain('Pooja Verma · sister');
    expect(()=>applyProposal(next,proposal)).toThrow('case changed');
    expect(()=>applyProposal(newCase(),proposal)).toThrow('case changed');
    expect(undoCase(next,c).survivingMembers.at(-1)?.relationship.value).toBe('daughter');
  });
  it('preserves a minor with missing proof and leaves declaration unchecked',()=>{
    const c=loadFixture('C');
    const checks=checksFor(c);
    expect(checks.find(x=>x.label.includes('Aman Kumar')&&x.rule==='R02')?.status).toBe('missing');
    expect(checks.find(x=>x.label==='Permanent address proof')?.status).toBe('unknown');
    expect(c.survivingMembers).toHaveLength(3);
    const output=packetFor(c);
    expect(output.declaration).not.toMatch(/widow|wife/i);
    expect(output.nextSteps).toContain('Aman Kumar');
    expect(parseSection(c,'documents','Aman will bring his voter ID tomorrow','typed').operations).toHaveLength(0);
    const now=applyProposal(c,parseSection(c,'documents','Document: Aman Kumar, Voter ID, available now','typed'));
    expect(now.documents.find(d=>d.personId===c.survivingMembers.at(-1)?.personId&&d.document==='identity')?.status).toBe('reported_available');
    expect(checksFor(now).find(x=>x.label.includes('Aman Kumar')&&x.rule==='R02')?.status).toBe('unknown');
  });
  it('parses unseen intake and never commits it until explicitly applied',()=>{
    const blank=newCase();
    const proposal=parseSection(blank,'deceased','Deceased: Arun Sen, age: 53, death date: 2025-10-12','typed');
    expect(blank.deceased.personId).toBeNull();
    let c=applyProposal(blank,proposal);
    c=applyProposal(c,parseSection(c,'members','Member: Kavya Sen, daughter, age: 24','typed'));
    expect(c.survivingMembers).toHaveLength(1);
    expect(c.people[c.survivingMembers[0].personId].ageYears.value).toBe(24);
    expect(parseSection(c,'members','My sister Kavya','typed').operations).toHaveLength(0);
    expect(parseSection(c,'members','No, not daughter','typed').operations).toHaveLength(0);
    expect(parseSection(c,'deceased','Deceased: Arun Sen, death date: 03/04/2025','typed').operations).toHaveLength(0);
  });
  it('rejects an invalid transaction without retaining its valid first operation',()=>{
    const blank=newCase();
    const proposal=manualProposal(blank,'members',{kind:'member',name:'New Person',relationship:'son'},'Record member');
    proposal.operations.unshift({kind:'person',role:'applicant',name:'New Applicant'});
    expect(()=>applyProposal(blank,proposal)).toThrow('Record the deceased');
    expect(blank.applicantId).toBeNull();
    expect(blank.segments).toHaveLength(0);
  });
});
