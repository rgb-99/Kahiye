import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { fixtureCards, loadFixture } from './domain/fixtures.ts';
import type { FixtureId } from './domain/fixtures.ts';
import { applyProposal, describeOperation, documentBinding, documentKinds, manualProposal, newCase, parseSection, referenceDate, relations, sections, undoCase } from './domain/workflow.ts';
import type { Case, Operation, Proposal } from './domain/workflow.ts';
import { checksFor, displayName, guidance, manualChecklist, packetFor, readbackFor, readiness, ruleVersion } from './domain/review.ts';
import { useVoice } from './voice.ts';
import { domainCards, loadDomainFixture } from './domain/domainFixtures.ts';

type Capture = 'typed' | 'browser_voice' | 'external_dictation' | 'mixed';
type Section = typeof sections[number];
type Mode = 'Standard' | 'Typed Kahiye' | 'Spoken Kahiye';
type Trial = {start:number;end?:number;fixture:FixtureId;mode:Mode;voice:boolean;fallback:boolean;errors:number;startRevision:number;discoveries:Record<string,string>};
type Session = { current:Case; history:Case[]; error:string };
type Action = {type:'replace'; case:Case}|{type:'apply'; before:Case; after:Case}|{type:'undo'}|
  {type:'ack'; id:string; method:'tts'|'operator_read'}|{type:'family'; value:boolean};
const steps = ['Speak','Check','Read back','Prepare'] as const;
const benchmarkIssues:Record<FixtureId,{id:string;label:string}[]>={
  A:[{id:'name',label:'Mahesh Kumar / Chand conflict'},{id:'declaration',label:'Declaration only reported available'}],
  B:[{id:'relation',label:'Pooja is a sister, not daughter'},{id:'list',label:'Additional list for five survivors'}],
  C:[{id:'id',label:'Aman identity missing'},{id:'address',label:'Permanent address proof unverified'},{id:'minor',label:'Minor representative authority unverified'}],
};
const sectionNames:Record<Section,string> = {applicant:'Applicant',deceased:'Deceased',members:'Surviving family',documents:'Documents',purpose_address:'Purpose & address'};
const examples:Record<Section,string> = {
  applicant:'Applicant: Asha Sen, age: 46',
  deceased:'Deceased: Arun Sen, age: 53, death date: 2026-10-12',
  members:"Member: Kavya Sen, daughter, age: 24\nKavya is Arun's sister, not daughter.",
  documents:'Document: Asha Sen, Voter ID, available now',
  purpose_address:'Purpose: Employer benefit paperwork\nPresent address: …\nPermanent address: …',
};
function reducer(state:Session,action:Action):Session {
  switch(action.type) {
    case 'replace':return {current:action.case,history:[],error:''};
    case 'apply':
      return state.current===action.before
        ? {current:action.after,history:[...state.history,state.current],error:''}
        : {...state,error:'The case changed. Review a new preview.'};
    case 'undo': {
      const previous=state.history.at(-1);
      return previous?{current:undoCase(state.current,previous),history:state.history.slice(0,-1),error:''}:state;
    }
    case 'ack':return {...state,current:{...state.current,readBack:{...state.current.readBack,[action.id]:action.method}}};
    case 'family': {
      const readBack={...state.current.readBack};
      delete readBack.family;
      delete readBack.pending;
      return {...state,current:{...state.current,familyAcknowledged:action.value,readBack}};
    }
  }
}
function Icon({name}:{name:string}) {
  const paths:Record<string,string>={
    speak:'M12 2a3 3 0 0 0-3 3v6a3 3 0 1 0 6 0V5a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
    check:'M9 5h-4v16h14V5h-4m-6 0V3h6v2H9Zm-1 8 3 3 5-5',
    read:'M4 5h5a3 3 0 0 1 3 3v13a4 4 0 0 0-4-3H4Zm16 0h-5a3 3 0 0 0-3 3v13a4 4 0 0 1 4-3h4Z',
    prepare:'M6 3h8l4 4v14H6Zm8 0v5h4M9 12h6m-6 4h6',
    clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    shield:'M12 22s7-4 7-11V5l-7-3-7 3v6c0 7 7 11 7 11Zm-3-11 2 2 4-4',
    arrow:'M4 12h15m-6-6 6 6-6 6',
  };
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
function Card({title,children,tag}:{title:string;children:ReactNode;tag?:ReactNode}) {
  return <section className="card"><header className="card-head"><h2>{title}</h2>{tag}</header>{children}</section>;
}

function Fields({c,section,onProposal}:{c:Case;section:Section;onProposal:(p:Proposal)=>void}) {
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const val=(k:string)=>String(data.get(k)??'').trim();
    const optional=(k:string)=>val(k)||undefined;
    let op:Operation;
    if(section==='applicant'||section==='deceased')op={kind:'person',role:section,name:val('name'),
      age:optional('age')?Number(val('age')):null,approximate:data.has('approximate'),date:section==='deceased'?(optional('date')??null):undefined,dob:optional('dob')??null};
    else if(section==='members')op={kind:'member',name:data.has('link')?displayName(c,c.applicantId):val('name'),relationship:val('relationship') as typeof relations[number],
      age:optional('age')?Number(val('age')):undefined,approximate:data.has('approximate'),applicant:data.has('link'),dob:optional('dob'),disputed:data.has('disputed')};
    else if(section==='documents')op={kind:'document',personId:val('person'),document:val('document') as typeof documentKinds[number],label:val('label'),
      observedField:optional('observedField') as Extract<Operation,{kind:'document'}>['observedField'],observedValue:optional('observedValue'),
      status:val('status') as Extract<Operation,{kind:'document'}>['status'],acceptanceReason:optional('acceptanceReason')};
    else op={kind:'details',purpose:optional('purpose')??null,presentAddress:optional('presentAddress')??null,permanentAddress:optional('permanentAddress')??null,
      citizenship:optional('citizenship') as Extract<Operation,{kind:'details'}>['citizenship'],delhiResidence:optional('residence') as Extract<Operation,{kind:'details'}>['delhiResidence']};
    onProposal(manualProposal(c,section,op,JSON.stringify(op)));
  }
  const currentId=section==='applicant'?c.applicantId:section==='deceased'?c.deceased.personId:null;
  return <form className="form" onSubmit={submit}>
    {(section==='applicant'||section==='deceased'||section==='members')&&<>
      <label>Full name<input maxLength={120} name="name" defaultValue={currentId?c.people[currentId]?.name.value??'':''} required={section!=='members'}/></label>
      <div className="form-row"><label>Age in years<input name="age" type="number" min="0" max="130" defaultValue={currentId?c.people[currentId]?.ageYears.value??'':''}/></label>
      <label className="checkbox"><input type="checkbox" name="approximate" defaultChecked={!!(currentId&&c.people[currentId]?.ageApproximate)}/> Approximate age</label></div>
      <label>Date of birth, if known<input type="date" name="dob" defaultValue={currentId?c.people[currentId]?.dob.value??'':''} max={referenceDate()}/></label>
    </>}
    {section==='deceased'&&<label>Death date<input type="date" name="date" defaultValue={c.deceased.deathDate.value??''} max={referenceDate()}/></label>}
    {section==='members'&&<><label>Relationship to the deceased<select name="relationship">{relations.map(r=><option key={r}>{r}</option>)}</select></label>
      {c.applicantId&&<label className="checkbox"><input name="link" type="checkbox"/> Link the existing applicant as this survivor</label>}
      <label className="checkbox"><input name="disputed" type="checkbox"/> Family disputes this person’s inclusion</label></>}
    {section==='purpose_address'&&<>
      <label>Purpose<input maxLength={500} name="purpose" defaultValue={c.purpose.value??''}/></label>
      <label>Present address<input maxLength={500} name="presentAddress" defaultValue={c.presentAddress.value??''}/></label>
      <label>Permanent address<input maxLength={500} name="permanentAddress" defaultValue={c.permanentAddress.value??''}/></label>
      <div className="form-row"><label>Citizenship<select name="citizenship" defaultValue={c.citizenship.value??''}><option value="">Not stated</option><option value="indian">Indian</option><option value="other">Other</option><option value="uncertain">Uncertain</option></select></label>
      <label>Delhi residence<select name="residence" defaultValue={c.delhiResidence.value??''}><option value="">Not stated</option><option value="yes">Yes</option><option value="no">No</option><option value="uncertain">Uncertain</option></select></label></div>
    </>}
    {section==='documents'&&<>
      <label>Person the observation describes<select name="person" required><option value="">Select a person</option>{Object.values(c.people).map(p=><option key={p.id} value={p.id}>{p.name.value} · {p.id.slice(0,5)}</option>)}</select></label>
      <div className="form-row"><label>Document type<select name="document">{documentKinds.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Document label<input name="label" placeholder="e.g. Voter ID" maxLength={120} required/></label></div>
      <div className="form-row"><label>Observed field<select name="observedField"><option value="">None</option><option value="name">Name</option><option value="dob">Date of birth</option><option value="deathDate">Death date</option><option value="presentAddress">Present address</option><option value="permanentAddress">Permanent address</option></select></label>
      <label>Exact observed value<input name="observedValue" maxLength={500}/></label></div>
      <label>Availability<select name="status"><option value="unknown">Unknown</option><option value="missing">Missing</option><option value="reported_available">Reported available</option><option value="operator_reviewed">Inspected by operator</option></select></label>
      <label>For an unlisted identity category: desk acceptance reason/source<input name="acceptanceReason" maxLength={500} placeholder="Leave blank unless acceptance was specifically confirmed"/></label>
    </>}
    <button className="button primary" type="submit">Preview change <Icon name="arrow"/></button>
  </form>;
}

function Roster({c,propose}:{c:Case;propose:(p:Proposal)=>void}) {
  return <Card title="Surviving family" tag={<span className="count">{c.survivingMembers.length} / 20</span>}>
    {!c.survivingMembers.length?<p className="empty">Family members will appear here after you apply the intake preview.</p>:
      <ul className="roster">{c.survivingMembers.map(m=><li key={m.personId}>
        <span><strong>{displayName(c,m.personId)}</strong><small>{m.personId===c.applicantId?'Applicant · ':''}{c.people[m.personId].ageYears.value??'Age unknown'}{m.inclusion==='disputed'?' · Disputed':''}</small></span>
        <label className="sr-only" htmlFor={'rel-'+m.personId}>Relationship for {displayName(c,m.personId)}</label>
        <select id={'rel-'+m.personId} value={m.relationship.value??''} onChange={e=>propose(manualProposal(c,'members',
          {kind:'relationship',personId:m.personId,relationship:e.target.value as typeof relations[number]},'Operator entered a relationship correction'))}>
          {relations.map(r=><option key={r}>{r}</option>)}
        </select>
        <button className="subtle" onClick={()=>{const age=window.prompt('Age in completed years; leave blank to clear.',String(c.people[m.personId].ageYears.value??''));if(age!==null)propose(manualProposal(c,'members',{kind:'edit-person',personId:m.personId,age:age.trim()?Number(age):null},'Operator corrected survivor age'));}}>Edit age</button>
        <button className="subtle" onClick={()=>{const name=window.prompt('Correct the name of this same person. Do not use this to replace them with somebody else.',displayName(c,m.personId));if(name?.trim())propose(manualProposal(c,'members',{kind:'edit-person',personId:m.personId,name},'Operator corrected name of existing person'));}}>Correct name</button>
        <button className="subtle" onClick={()=>{const dob=window.prompt('Date of birth YYYY-MM-DD; leave blank to clear.',c.people[m.personId].dob.value??'');if(dob!==null)propose(manualProposal(c,'members',{kind:'edit-person',personId:m.personId,dob:dob.trim()||null},'Operator corrected birth date'));}}>Edit DOB</button>
        <button className="subtle" onClick={()=>propose(manualProposal(c,'members',{kind:'remove',personId:m.personId},
          'Operator requested removal from the family list'))}>Remove</button>
      </li>)}</ul>}
  </Card>;
}

export function Workspace(){
  const [state,dispatch]=useReducer(reducer,null,()=>({current:newCase(),history:[],error:''}));
  const c=state.current;
  const [step,setStep]=useState(0);
  const [section,setSection]=useState<Section>('applicant');
  const [text,setText]=useState('');
  const [capture,setCapture]=useState<Capture>('typed');
  const [language,setLanguage]=useState('hi-IN');
  const [guided,setGuided]=useState(false);
  const [proposal,setProposal]=useState<Proposal|null>(null);
  const [message,setMessage]=useState('');
  const [keyConfigured,setKeyConfigured]=useState(false);
  useEffect(()=>{const controller=new AbortController();fetch('/api/capabilities',{signal:controller.signal}).then(r=>r.ok?r.json():null).then(v=>{if(v)setKeyConfigured(v.keyConfigured===true);}).catch(()=>{});return ()=>controller.abort();},[]);
  const [packetTab,setPacketTab]=useState<'fields'|'declaration'|'nextSteps'>('fields');
  const [compare,setCompare]=useState(false);
  const [mode,setMode]=useState<Mode>('Typed Kahiye');
  const [trial,setTrial]=useState<Trial|null>(null);
  const [completedTrials,setCompletedTrials]=useState<{fixture:FixtureId;mode:Mode;seconds:number;errors:number;changes:number;capture:string}[]>([]);
  const [clock,setClock]=useState(Date.now());
  const [confirm,setConfirm]=useState<null|(()=>void)>(null);
  const textarea=useRef<HTMLTextAreaElement>(null);
  const voice=useVoice(setText,()=>setCapture(previous=>text.trim()&&previous!=='browser_voice'?'mixed':'browser_voice'));
  const standard=trial?.mode==='Standard';
  const checks=useMemo(()=>standard?manualChecklist:checksFor(c),[c,standard]);
  const open=checks.filter(x=>x.status!=='reviewed').sort((a,b)=>(a.status==='conflicted'?0:a.status==='confirm at desk'?2:1)-(b.status==='conflicted'?0:b.status==='confirm at desk'?2:1));
  const output=packetFor(c,checks);
  const script=readbackFor(c,checks);
  const canFinish=!!(c.applicantId&&c.deceased.personId&&c.deceased.deathDate.value&&c.survivingMembers.length&&c.familyAcknowledged&&script.every(s=>c.readBack[s.id]));
  useEffect(()=>{
    if(!trial||trial.end)return;
    const id=window.setInterval(()=>setClock(Date.now()),500);
    return ()=>clearInterval(id);
  },[trial]);
  useEffect(()=>{
    if(!c.segments.length&&!text.trim())return;
    function warn(event:BeforeUnloadEvent){event.preventDefault();event.returnValue='';}
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[c.segments.length,text]);

  function replace(next:Case, keepTrials=false){
    voice.clear();dispatch({type:'replace',case:next});setStep(0);setSection('applicant');
    setProposal(null);setText('');setCapture('typed');setMessage('');setTrial(null);setGuided(false);
    if(!keepTrials)setCompletedTrials([]);
  }
  function withDiscard(action:()=>void){
    if(c.segments.length||text.trim())setConfirm(()=>action);
    else action();
  }
  function go(next:number){
    voice.clear();setStep(next);setMessage('');
    if(next===2){setSection('members');setGuided(false);}
  }
  function startVoice(){
    if(!window.confirm('Browser speech recognition may send audio to the browser provider. Use only with consent. Start microphone?'))return;
    voice.startCapture(language);
  }
  function show(p:Proposal){
    voice.clear();setProposal(p);setMessage('');
  }
  function commit(){
    if(!proposal)return;
    setMessage('');
    try {
      // Validate the complete transaction before clearing the operator's draft.
      const next=applyProposal(c,proposal);
      dispatch({type:'apply',before:c,after:next});
      setProposal(null);
      if(proposal.segment.inputMethod!=='typed'||proposal.segment.text===text){setText('');setCapture('typed');}
      if(trial?.mode==='Spoken Kahiye')setTrial(t=>t?{...t,
        voice:t.voice||['browser_voice','external_dictation','mixed'].includes(proposal.segment.inputMethod),
        fallback:t.fallback||['typed','mixed'].includes(proposal.segment.inputMethod)}:t);
      setMessage('Changes applied.');
    } catch(err){setMessage(err instanceof Error?err.message:'Unable to apply this change.');}
  }
  async function copy(){
    try {await navigator.clipboard.writeText(output.full);setMessage('Preparation packet copied.');}
    catch {setMessage('Clipboard unavailable. Select and copy the print packet text.');setPacketTab('nextSteps');}
  }
  function beginTrial(fixture:FixtureId) {
    withDiscard(()=>{
      replace(newCase(true),true);
      setGuided(mode==='Standard');
      setTrial({start:Date.now(),fixture,mode,voice:false,fallback:false,errors:0,startRevision:0,discoveries:{}});
      setClock(Date.now());
      setCompare(false);
    });
  }
  function finishTrial(){
    if(!trial||trial.end||!canFinish)return;
    const end=Date.now();
    const fallback=trial.mode==='Spoken Kahiye'&&(trial.fallback||!trial.voice);
    setTrial({...trial,end,fallback});
    setCompletedTrials(previous=>[...previous,{fixture:trial.fixture,mode:trial.mode,
      seconds:Math.round((end-trial.start)/1000),errors:trial.errors,changes:c.changes.filter(x=>x.correction).length,
      capture:fallback?'Text fallback':trial.voice?'Dictation applied':trial.mode==='Standard'?'Manual':'Typed'}]);
  }
  return <>
    <header className="topbar">
      <div className="top-inner">
        <div className="brand"><div className="brand-icon"><Icon name="speak"/></div><div><strong>Kahiye</strong><span>CASE WORKSPACE</span></div></div>
        <div className="top-tools"><span className="local"><i/> Local processing</span><button className="button quiet" onClick={()=>setCompare(true)}><Icon name="clock"/> Compare modes</button>
          <button className="button outline" onClick={()=>withDiscard(()=>replace(newCase()))}>New case</button></div>
      </div>
    </header>
    <main className="shell">
      <div className="intro"><div><p className="eyebrow">NORTH-WEST DELHI · SERVICE DESK</p><h1>Surviving Member Certificate</h1><p>Record the family’s details, review the evidence, and prepare a draft for the desk.</p></div>
        <div className="case-badge">{c.synthetic?'Synthetic demo case':'New case'} <span>Revision {c.revision}</span></div></div>
      <div className="mode-banner"><Icon name="shield"/><div><strong>{keyConfigured?'Key configured; live integration disabled — Local/Synthetic Mode':'Key not set — Running in Local/Synthetic Mode'}</strong><span>Case records stay in this tab. Local Hindi audio processes read-back text in this server’s memory without saving it. Browser microphone and Wispr Flow may use their providers.</span></div></div>
      <nav className="steps" aria-label="Case workflow">{steps.map((name,i)=><button type="button" key={name} aria-current={step===i?'step':undefined} onClick={()=>go(i)}><span className="step-icon"><Icon name={['speak','check','read','prepare'][i]}/></span><span>{name}<small>{['Capture details','Review evidence','Confirm in Hindi','Export a draft'][i]}</small></span></button>)}</nav>
      <div className="utility"><span>Device date {referenceDate()} · {voice.hindi?'Hindi audio available':'Operator read-aloud available'}</span><span><button className="subtle" disabled={!state.history.length} onClick={()=>{voice.clear();dispatch({type:'undo'});setProposal(null);}}>Undo last change</button><button className="subtle danger" onClick={()=>withDiscard(()=>replace(newCase()))}>Clear case</button></span></div>
      {trial&&<div className="trial"><span><strong>{trial.mode} · Case {trial.fixture}</strong> · {Math.max(0,Math.floor(((trial.end??clock)-trial.start)/1000))} seconds · {c.changes.length} actions · {standard?'Manual review':open.length+' outstanding'}</span>
        <details><summary>Score unique issues against the source packet</summary>{benchmarkIssues[trial.fixture].map(issue=><label key={issue.id}>{issue.label}<select value={trial.discoveries[issue.id]??''} onChange={e=>{const discoveries={...trial.discoveries,[issue.id]:e.target.value};setTrial({...trial,discoveries,errors:Object.values(discoveries).filter(Boolean).length});}}><option value="">Not recorded</option><option value="operator">Operator identified</option><option value="applicant">Applicant identified during read-back</option>{trial.mode!=='Standard'&&<option value="system">System flagged, operator verified</option>}</select></label>)}</details>
        <a href={fixtureBrief(trial.fixture)} download={'kahiye-case-'+trial.fixture+'.txt'}>Open fact packet</a>
        {!trial.end&&<button className="button outline" onClick={finishTrial} disabled={step!==3||!canFinish}>Finish trial</button>}
        {!trial.end&&!canFinish&&<small>Finish requires applicant, deceased/date, survivors, family confirmation and acknowledgement of every current read-back section. Missing evidence can remain pinned.</small>}
        {trial.end&&<span>{trial.fallback?'Text fallback recorded':trial.voice?'Dictation applied':'No dictation applied'}</span>}</div>}
      {!trial&&<section className="fixtures" aria-label="Synthetic demo cases">
        <strong>Try a demo case</strong>
        {fixtureCards.map(f=><button key={f.id} onClick={()=>withDiscard(()=>replace(loadFixture(f.id)))}><span>{f.title}</span><small>{f.detail}</small></button>)}
      </section>}
      {!trial&&<details className="fixtures"><summary>Domain scenarios — full documented cases</summary>{domainCards.map(f=><button key={f.id} onClick={()=>withDiscard(()=>replace(loadDomainFixture(f.id)))}>{f.title}</button>)}</details>}
      {(message||voice.status||state.error)&&<div className="notice" role="status">{message||state.error||voice.status}</div>}
      <div className="layout">
        <div className="main-column">
          {(step===0||step===2)&&<Card title={step===2?'Dictate or type a correction':'Record a section'} tag={<span className="pill">Local parser</span>}>
            <div className="section-tabs">{sections.map(k=><button key={k} className={section===k?'active':''} onClick={()=>{voice.clear();setSection(k);setProposal(null);}}>{sectionNames[k]}</button>)}</div>
            {!standard&&<div className="segmented"><button className={!guided?'active':''} onClick={()=>setGuided(false)}>Transcript</button><button className={guided?'active':''} onClick={()=>{voice.clear();setGuided(true);}}>Guided entry</button></div>}
            {(guided||standard)?<Fields key={section+c.revision+c.sessionEpoch} c={c} section={section} onProposal={show}/>:
              <div className="transcript-pane">
                <label htmlFor="transcript">Transcript <span>{text.length} / 4,000</span></label>
                <textarea id="transcript" ref={textarea} value={text} onChange={e=>{setText(e.target.value);if(!e.target.value)setCapture('typed');else if(capture!=='external_dictation')setCapture(capture==='browser_voice'||capture==='mixed'?'mixed':'typed');}} placeholder={examples[section]} rows={5}/>
                {voice.interim&&<p className="interim" aria-live="polite">{voice.interim}</p>}
                <p className="hint">Use one detail per line. Preview the extracted facts before applying them.</p>
                <div className="action-row">
                  {voice.listening?<button className="button outline" onClick={voice.stopCapture}>Stop microphone</button>:
                    <button className="button outline" onClick={startVoice} disabled={!voice.supportsCapture}><Icon name="speak"/> Microphone</button>}
                  <select value={language} aria-label="Recognition language" onChange={e=>setLanguage(e.target.value)} disabled={voice.listening}><option value="hi-IN">Hindi</option><option value="en-IN">English (India)</option></select>
                  <button className="subtle" onClick={()=>{voice.clear();setCapture('external_dictation');textarea.current?.focus();}}>Wispr Flow / External dictation</button>
                  <button className="button primary push" disabled={!text.trim()||voice.listening} onClick={()=>show(parseSection(c,section,text,capture))}>Preview transcript <Icon name="arrow"/></button>
                </div>
                <small className="hint">Input: {capture==='browser_voice'?'Browser voice':capture==='external_dictation'?'External dictation (operator-declared)':capture==='mixed'?'Mixed voice and text':'Typed text'}{!voice.supportsCapture?' · Browser microphone unavailable':''}{trial?.mode==='Spoken Kahiye'&&<button className="subtle" onClick={()=>setCapture('typed')}>Use text fallback</button>}</small>
                <details><summary>Use Wispr Flow</summary><p>Install and sign in to the Wispr Flow desktop app. Focus this transcript box, use your configured Flow shortcut, dictate a short section, then preview. Start with “Applicant: Sunita, age: 48” or “Pooja is Mahesh’s sister, not daughter”. Flow requires internet. This button focuses the box; it does not start Flow or detect its installation.</p><p>External dictation is operator-declared, not measured. If you type instead, <button className="subtle" onClick={()=>setCapture('typed')}>mark as typed</button>. Check names and relationships before applying.</p><a href="https://docs.wisprflow.ai/articles/6409258247-starting-your-first-dictation" target="_blank" rel="noreferrer">Official setup instructions</a></details>
              </div>}
          </Card>}
          {proposal&&<Card title="Review proposed changes">
            {proposal.operations.length>0&&<ul className="preview">{proposal.operations.map((op,i)=><li key={i}>{describeOperation(c,op)}</li>)}</ul>}
            {proposal.clarifications.length>0&&<div className="clarification"><strong>Needs clarification</strong><ul>{proposal.clarifications.map((q,i)=><li key={i}>{q}</li>)}</ul><p>Use guided entry to record the details you can confirm.</p></div>}
            <div className="action-row"><button className="button outline" onClick={()=>setProposal(null)}>Cancel preview</button>
              {proposal.operations.length>0&&proposal.clarifications.length===0&&<button className="button primary" onClick={commit}>{proposal.operations.some(op=>op.kind==='remove')?'Confirm removal':'Apply changes'}</button>}</div>
          </Card>}
          {step===0&&<Roster c={c} propose={show}/>}
          {(step===0||step===2)&&c.segments.some(s=>s.inputMethod!=='fixture')&&<Card title="Source record"><details>
            <summary>Applied sections and original input</summary>
            <ul className="queue">{c.segments.filter(s=>s.inputMethod!=='fixture').map(s=><li key={s.id}>
              <strong>{sectionNames[s.section]} · {s.inputMethod.replaceAll('_',' ')}</strong><span>{s.text}</span>
            </li>)}</ul>
          </details></Card>}
          {step===1&&<>
            <Card title="Minor representative and family context"><form className="form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);show(manualProposal(c,'members',{kind:'representative',personId:String(f.get('person')),name:String(f.get('name')),relationship:String(f.get('relation')),authority:String(f.get('authority')),reviewed:f.has('reviewed')},'Operator recorded representative review'));}}>
              <label>Member<select name="person" aria-label="Member" required>{c.survivingMembers.map(m=><option key={m.personId} value={m.personId}>{displayName(c,m.personId)}</option>)}</select></label>
              <label>Representative name<input name="name" required maxLength={120}/></label><label>Relationship to member<input name="relation" required maxLength={120}/></label><label>Authority and signature evidence / desk advice<input name="authority" required maxLength={500}/></label><label className="checkbox"><input name="reviewed" type="checkbox"/> Authority/signature requirements verified at desk (not assumed from relationship)</label><button className="button outline">Preview representative</button>
            </form><form className="form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);show(manualProposal(c,'members',{kind:'context',name:String(f.get('name')),relationship:String(f.get('relation')),deathDate:String(f.get('date'))},'Predeceased relative, context only'));}}><h3>Predeceased relative — excluded from surviving roster</h3><label>Name<input name="name" required/></label><label>Relationship to deceased<input name="relation" required/></label><label>Date of death<input name="date" type="date" required max={referenceDate()}/></label><button className="button outline">Preview context</button></form>{c.familyContext.map((p,i)=><p key={i}>{p.name} · {p.relationship} · died {p.deathDate} · context only</p>)}</Card>
            <Card title={standard?'Manual checklist':'Evidence checklist'}>
              <div className="checklist">{checks.map(check=><article key={check.id}><div><strong>{check.label}</strong><p>{standard?'Review this requirement manually.':check.question}</p></div>
                <span className={'status '+(standard?'neutral':check.status.replaceAll(' ','-'))}>{standard?'Manual review':check.status}</span><a href={check.source} target="_blank" rel="noreferrer">{check.rule}</a></article>)}</div>
              <div className="action-row"><button className="button outline" onClick={()=>{setSection('documents');setGuided(true);go(0);}}>Add document observation</button></div>
            </Card>
            <Card title="Recorded documents">
              {c.documents.length===0?<p className="empty">No document observations recorded.</p>:<ul className="roster documents">{c.documents.map(doc=><li key={doc.id}>
                <span><strong>{doc.label}</strong><small>{displayName(c,doc.personId)} · {doc.status.replaceAll('_',' ')}{doc.observedValue?' · '+doc.observedValue:''}</small>{doc.previousValues.length>0&&<small>Prior transcription: {doc.previousValues.map(x=>x.value).join(' · ')}</small>}</span>
                {(doc.status!=='operator_reviewed'||doc.reviewedFacts!==documentBinding(c,doc))&&<button className="subtle" onClick={()=>show(manualProposal(c,'documents',{kind:'document-status',documentId:doc.id,status:'operator_reviewed'},'Operator inspected the document against current facts'))}>Mark inspected</button>}
                {doc.observedValue&&<button className="subtle" onClick={()=>{const value=window.prompt('Correct a transcription error. If the document genuinely differs, cancel and retain its original value.',doc.observedValue);if(value?.trim()&&value!==doc.observedValue)show(manualProposal(c,'documents',{kind:'amend',documentId:doc.id,value},'Operator reported a transcription error'));}}>Correct transcription</button>}
              </li>)}</ul>}
            </Card>
            <Card title="Desk confirmations"><form className="form" onSubmit={e=>{
              e.preventDefault();const form=new FormData(e.currentTarget);
              const op:Operation={kind:'rule-review',check:form.get('check') as Extract<Operation,{kind:'rule-review'}>['check'],outcome:form.get('outcome') as 'confirmed'|'uncertain',reason:String(form.get('reason'))};
              show(manualProposal(c,'documents',op,'Operator recorded a specific desk confirmation'));
            }}><div className="form-row"><label>Check<select name="check">{['declaration template','signatory','signature','desk formalities'].map(k=><option key={k}>{k}</option>)}</select></label>
              <label>Outcome<select name="outcome"><option value="uncertain">Uncertain</option><option value="confirmed">Confirmed with evidence</option></select></label></div>
              <label>Reason or source<input name="reason" required maxLength={500}/></label><button className="button outline">Preview desk confirmation</button>
            </form></Card>
          </>}
          {step===2&&<>
            <Roster c={c} propose={show}/>
            <Card title="Hindi read-back" tag={<span className="pill">Revision {c.revision}</span>}>
              {!voice.hindi&&<p className="hint">Hindi audio unavailable. The operator can read each section aloud.</p>}
              {voice.localHindi&&<p className="hint">Local Hindi audio is available without an API key or installed browser voice. It uses a basic synthetic voice; check names carefully.</p>}
              <div className="readback">{script.map(s=><article key={s.id} className={voice.playing===s.id?'speaking':''}>
                <h3>{s.title}</h3><p lang="hi">{s.text.split(/(?<=।)\s*/u).filter(Boolean).map((sentence,i)=><span key={i} style={voice.playing===s.id&&voice.sentence===i?{background:'#ffecad'}:undefined}>{sentence} </span>)}</p>
                <div className="action-row">
                  <button className="subtle" onClick={()=>{voice.clear();setSection('members');setGuided(false);textarea.current?.focus();}}>Spot an error / Dictate fix</button>
                  {voice.hindi&&<button className="button outline" onClick={()=>voice.play(s.id,s.text)}>{voice.playing===s.id?'Replay':'Play Hindi'}</button>}
                  {voice.browserHindi&&voice.localHindi&&<button className="subtle" onClick={()=>voice.play(s.id,s.text,true)}>Use local Hindi audio</button>}
                  {voice.playing===s.id&&<><button className="subtle" onClick={voice.pause}>{voice.paused?'Resume':'Pause'}</button><button className="subtle" onClick={voice.stopPlayback}>Stop playback</button></>}
                  <button className="button quiet" disabled={!voice.hindi} onClick={()=>voice.play(s.id,s.text)}>Read aloud by operator</button>
                  {!voice.hindi&&<button className="button quiet" onClick={()=>dispatch({type:'ack',id:s.id,method:'operator_read'})}>Confirm I read this aloud manually</button>}
                  {voice.hindi&&<button className="button quiet" onClick={()=>dispatch({type:'ack',id:s.id,method:'tts'})}>Confirm after listening</button>}
                  {c.readBack[s.id]&&<span className="status reviewed">Acknowledged</span>}
                </div>
              </article>)}</div>
              <label className="checkbox"><input type="checkbox" checked={c.familyAcknowledged} onChange={e=>dispatch({type:'family',value:e.target.checked})}/> Family confirms the list is complete for this preparation.</label>
            </Card>
          </>}
          {step===3&&<Card title="Preparation packet" tag={<span className="pill">Revision {c.revision}</span>}>
            <div className="section-tabs">{(['fields','declaration','nextSteps'] as const).map((k,i)=><button className={packetTab===k?'active':''} key={k} onClick={()=>setPacketTab(k)}>{['Structured details','Declaration draft','Next steps'][i]}</button>)}</div>
            <pre className="packet">{output[packetTab]}</pre>
            <details><summary>Show complete selectable packet</summary><pre className="packet">{output.full}</pre></details>
            <div className="action-row"><button className="button primary" onClick={copy}>Copy full packet</button><button className="button outline" onClick={()=>window.print()}>Print packet</button></div>
          </Card>}
          <div className="bottom-nav">{step>0&&<button className="button outline" onClick={()=>go(step-1)}>Back</button>}
            {step<3&&<button className="button primary push" onClick={()=>{if(step===1){setSection('members');setGuided(false);}go(step+1);}}>Continue to {steps[step+1]} <Icon name="arrow"/></button>}</div>
        </div>
        <aside>
          <Card title="Case summary" tag={<span className="pill">{c.synthetic?'Synthetic':'In memory'}</span>}>
            <dl className="summary"><div><dt>Applicant</dt><dd>{displayName(c,c.applicantId)}</dd></div><div><dt>Deceased</dt><dd>{displayName(c,c.deceased.personId)}</dd></div><div><dt>Surviving family</dt><dd>{c.survivingMembers.length} recorded</dd></div></dl>
          </Card>
          <Card title="Review queue" tag={standard?undefined:<span className="count">{open.length}</span>}>
            {standard?<p className="hint">Use the static checklist and record what you discover manually.</p>:<>
              <span className="status neutral">{readiness(c,checks)}</span>
              {open[0]&&<div className="question"><strong>Ask next · {open[0].label}</strong><p>{open[0].question}</p></div>}
              <details><summary>All outstanding checks</summary><ul className="queue">{open.map(q=><li key={q.id}><strong>{q.label}</strong><span>{q.status} · {q.question}</span></li>)}</ul></details>
            </>}
          </Card>
          <p className="guidance">Preparation assistance only. Confirm current requirements at the service desk. <a href={guidance} target="_blank" rel="noreferrer">District guidance</a> · {ruleVersion}</p>
        </aside>
      </div>
    </main>
    <section className="print-only"><pre>{output.full}</pre></section>
    {confirm&&<Modal title="Discard this case?" onClose={()=>setConfirm(null)}><p>This clears the transcript and record in this tab.</p><div className="action-row"><button className="button outline" onClick={()=>setConfirm(null)}>Keep case</button><button className="button primary" onClick={()=>{confirm();setConfirm(null);}}>Discard case</button></div></Modal>}
    {compare&&<Modal title="Compare intake modes" onClose={()=>setCompare(false)}>
      <p>Use the same synthetic fact packet and review opportunity for each trial. Record any errors caught against the fixture answer key.</p>
      <label>Trial mode<select value={mode} onChange={e=>setMode(e.target.value as Mode)}>{['Standard','Typed Kahiye','Spoken Kahiye'].map(m=><option key={m}>{m}</option>)}</select></label>
      <div className="trial-fixtures">{fixtureCards.map(f=><details key={f.id}><summary>{f.title}</summary><p>{f.detail}</p>
        <p>The fact packet opens after the trial timer starts.</p>
        <button className="button outline" onClick={()=>beginTrial(f.id)}>Start this trial</button></details>)}</div>
      <h3>Completed trials</h3>
      {completedTrials.length?<ul className="queue">{completedTrials.map((t,i)=><li key={i}>
        <strong>{t.fixture} · {t.mode}</strong>
        <span>{t.seconds}s · {t.errors} issues scored by operator · {t.changes} corrective actions · {t.capture}</span>
      </li>)}</ul>:<p className="hint">No trial measurements recorded yet.</p>}
    </Modal>}
  </>;
}

function fixtureBrief(id:FixtureId){
  const c=loadFixture(id);
  return 'data:text/plain;charset=utf-8,'+encodeURIComponent((id==='B'?"Source truth: Pooja is Mahesh's sister, not daughter. The initial transcription is deliberately wrong.\n\n":'')+packetFor(c).fields+'\n\nDocument observations\n'+c.documents.map(d=>
    d.label+' · '+displayName(c,d.personId)+' · '+d.status.replaceAll('_',' ')+(d.observedValue?' · '+d.observedValue:'')).join('\n'));
}
function Modal({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog ref={dialog} onCancel={e=>{e.preventDefault();onClose();}} aria-label={title}><header className="card-head"><h2>{title}</h2><button className="subtle" onClick={onClose}>Close</button></header>{children}</dialog>;
}
