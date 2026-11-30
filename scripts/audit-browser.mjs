// Browser probes against a running production build. Uses mocked speech only where stated.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { auditVersion } from './audit-version.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
const base=process.env.AUDIT_BASE_URL || 'http://127.0.0.1:3000';
let server;
if(process.env.AUDIT_START_SERVER==='1'){
  server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:new URL(base).port,HOST:'127.0.0.1'},stdio:'ignore'});
  process.on('exit',()=>server?.kill());
  let ready=false;
  for(let i=0;i<50;i++){try{ready=(await fetch(base+'/healthz')).ok;}catch{}if(ready)break;await new Promise(r=>setTimeout(r,100));}
  if(!ready)throw new Error('Audit server did not become healthy');
}
const browser=await chromium.launch({channel:'msedge',headless:true});
const context=await browser.newContext();
const page=await context.newPage();
const results=[];
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
async function probe(id,requirement,fn){
  try{await page.goto(base); await fn(); results.push({id,requirement,result:'PASS'});}
  catch(e){results.push({id,requirement,result:'FAIL',detail:e.message});}
}
page.setDefaultTimeout(5000);
await probe('B01','Production root serves interactive Kahiye workspace',async()=>{
  assert.ok(await page.getByRole('heading',{name:'Surviving Member Certificate',exact:true}).isVisible());
  assert.ok(await page.locator('#transcript').isEditable());
});
await probe('B02','Wrong-tab deceased label cannot overwrite applicant in actual UI',async()=>{
  await page.locator('#transcript').fill('Deceased: Wrong Role Person');
  await page.getByRole('button',{name:'Preview transcript',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Apply changes',exact:true}).count(),0,'UI offers applicant mutation from explicitly deceased input');
});
await probe('B03','Direct Read back navigation prepares relationship correction context',async()=>{
  await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.locator('#transcript').fill("Pooja is Mahesh's sister, not daughter");
  await page.getByRole('button',{name:'Preview transcript',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Apply changes',exact:true}).count(),1,'Read back retains Applicant section; valid correction is rejected');
});
await probe('B04','An empty benchmark trial cannot be recorded as a completed preparation',async()=>{
  await page.getByRole('button',{name:'Compare modes',exact:true}).click();
  await page.getByText('B · Family correction',{exact:true}).last().click();
  await page.locator('.trial-fixtures details').nth(1).getByRole('button',{name:'Start this trial',exact:true}).click();
  await page.getByRole('button',{name:/^Prepare/}).click();
  assert.ok(await page.getByRole('button',{name:'Finish trial',exact:true}).isDisabled(),'Finish is enabled for a completely empty case');
});
await probe('B05','Benchmark source includes the correct relationship needed to score Case B',async()=>{
  await page.getByRole('button',{name:'Compare modes',exact:true}).click();
  await page.locator('.trial-fixtures details').nth(1).locator('summary').click();
  assert.equal(await page.getByRole('link',{name:'Open fact packet',exact:true}).count(),0,'Packet must not be exposed before timer starts');
  await page.locator('.trial-fixtures details').nth(1).getByRole('button',{name:'Start this trial',exact:true}).click();
  const href=await page.getByRole('link',{name:'Open fact packet',exact:true}).getAttribute('href');
  const body=decodeURIComponent(href.split(',').slice(1).join(','));
  assert.match(body,/Pooja[^\n]*sister/,'Packet only gives the intentionally wrong daughter relationship, with no separate truth for scoring');
});
await probe('B06','Guided entry can explicitly clear a previously recorded optional age',async()=>{
  await page.locator('#transcript').fill('Applicant: Asha Sen, age: 46');
  await page.getByRole('button',{name:'Preview transcript',exact:true}).click();
  await page.getByRole('button',{name:'Apply changes',exact:true}).click();
  await page.getByRole('button',{name:'Guided entry',exact:true}).click();
  await page.getByLabel('Age in years',{exact:true}).fill('');
  await page.getByRole('button',{name:'Preview change',exact:false}).click();
  await page.getByRole('button',{name:'Apply changes',exact:true}).click();
  assert.equal(await page.getByLabel('Age in years',{exact:true}).inputValue(),'','Clearing the input silently restores old age 46');
});
await probe('B07','Local fixture flow needs no external network',async()=>{
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await page.getByRole('button',{name:/C · Missing documents/}).click();
  await page.getByRole('button',{name:/^Prepare/}).click();
  await page.getByRole('button',{name:'Next steps',exact:true}).click();
  assert.match(await page.locator('main pre').first().innerText(),/Aman Kumar/);
  await page.unroute('**/*');
});
await probe('B08','Case does not persist in browser web storage and refresh clears it',async()=>{
  await page.getByRole('button',{name:/B · Family correction/}).click();
  assert.deepEqual(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length})),{local:0,session:0});
  await page.reload();
  assert.match(await page.locator('.summary').innerText(),/0 recorded/);
});
await probe('B09','Print packet retains missing evidence and draft warning',async()=>{
  await page.getByRole('button',{name:/C · Missing documents/}).click();
  await page.emulateMedia({media:'print'});
  assert.ok(await page.locator('.print-only').isVisible());
  const output=await page.locator('.print-only').innerText();
  assert.match(output,/Aman Kumar \[missing\]/); assert.match(output,/verify applicable official format/);
  await page.emulateMedia({media:'screen'});
});
await probe('B10','Small screen stays within viewport',async()=>{
  await page.setViewportSize({width:360,height:900});
  await page.getByRole('button',{name:/B · Family correction/}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  mkdirSync('test-results/audit',{recursive:true});
  await page.screenshot({path:'test-results/audit/mobile.png',fullPage:true});
  await page.setViewportSize({width:1280,height:900});
});

// Explicitly mocked ASR tests: these do not establish real mic or Hindi recognition accuracy.
await context.addInitScript(()=>{
  class MockRecognition {
    static instances=[];
    constructor(){MockRecognition.instances.push(this);}
    start(){}
    stop(){this.onend?.();}
    abort(){}
  }
  window.SpeechRecognition=MockRecognition;
  window.__asr=MockRecognition;
});
page.on('dialog',dialog=>dialog.accept());
await probe('B11','Mock ASR duplicate finals are deduplicated',async()=>{
  await page.getByRole('button',{name:'Microphone',exact:true}).click();
  await page.evaluate(()=>{
    const r=window.__asr.instances.at(-1);
    const e={resultIndex:0,results:[{isFinal:true,0:{transcript:'Applicant: Asha Sen'}}]};
    r.onresult(e);r.onresult(e);r.onend();
  });
  assert.equal(await page.locator('#transcript').inputValue(),'Applicant: Asha Sen');
});
await probe('B12','Mock stale ASR callback after clear cannot leak previous case text',async()=>{
  await page.getByRole('button',{name:'Microphone',exact:true}).click();
  await page.getByRole('button',{name:'Clear case',exact:true}).click();
  await page.evaluate(()=>window.__asr.instances.at(-1).onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'Old family details'}}]}));
  assert.equal(await page.locator('#transcript').inputValue(),'');
});
await probe('B13','Manual typing after voice capture is tracked as typed fallback',async()=>{
  await page.getByRole('button',{name:'Microphone',exact:true}).click();
  await page.evaluate(()=>window.__asr.instances.at(-1).onend());
  await page.locator('#transcript').fill('Applicant: Entirely Typed Person');
  const text=await page.locator('.transcript-pane').innerText();
  assert.match(text,/Input: Typed text/,'Manual typing remains labeled Browser voice after empty capture');
});
await context.addInitScript(()=>{
  Object.defineProperty(window,'SpeechRecognition',{value:undefined,configurable:true});
  Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined,configurable:true});
});
await probe('B15','Unsupported browser recognition leaves working typed intake',async()=>{
  assert.ok(await page.getByRole('button',{name:'Microphone',exact:true}).isDisabled());
  await page.locator('#transcript').fill('Applicant: New Synthetic Person, age: 42');
  await page.getByRole('button',{name:'Preview transcript',exact:true}).click();
  await page.getByRole('button',{name:'Apply changes',exact:true}).click();
  assert.match(await page.locator('.summary').innerText(),/New Synthetic Person/);
});
await probe('B16','HTML-like input is rendered as text and does not execute',async()=>{
  await page.locator('#transcript').fill('Applicant: <img src=x onerror=window.auditInjected=1>');
  await page.getByRole('button',{name:'Preview transcript',exact:true}).click();
  const apply=page.getByRole('button',{name:'Apply changes',exact:true});
  if(await apply.count())await apply.click();
  assert.equal(await page.evaluate(()=>window.auditInjected),undefined);
  assert.equal(await page.locator('img[onerror]').count(),0);
});
await context.addInitScript(()=>{
  const synth={getVoices:()=>[{lang:'hi-IN',name:'MOCK Hindi voice'}],addEventListener(){},removeEventListener(){},speak(u){window.__spoken=u;u.onstart?.();},cancel(){window.__cancelled=(window.__cancelled||0)+1;},pause(){},resume(){}};
  Object.defineProperty(window,'speechSynthesis',{value:synth,configurable:true});
  window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
});
await probe('B17','Mock Hindi playback selects Hindi and stops before a correction preview',async()=>{
  await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.getByRole('button',{name:'Play in Hindi',exact:true}).first().click();
  assert.equal(await page.evaluate(()=>window.__spoken.lang),'hi-IN');
  assert.equal(await page.locator('.readback article.speaking').count(),1);
  const before=await page.evaluate(()=>window.__cancelled);
  await page.getByLabel('Relationship for Pooja Verma').selectOption('sister');
  assert.ok(await page.evaluate(()=>window.__cancelled)>before);
  assert.equal(await page.locator('.readback article.speaking').count(),0);
});
await page.goto(base);
mkdirSync('test-results/audit',{recursive:true});
await page.screenshot({path:'test-results/audit/desktop.png',fullPage:true});
results.push({id:'B14',requirement:'No uncaught browser exceptions in exercised flows',result:errors.length?'FAIL':'PASS',detail:errors});
const summary={...auditVersion(),base,runAt:new Date().toISOString(),passed:results.filter(r=>r.result==='PASS').length,failed:results.filter(r=>r.result==='FAIL').length,realMicrophoneTested:false,results};
mkdirSync(new URL('../test-results/audits/',import.meta.url),{recursive:true});
writeFileSync(new URL('../test-results/audits/AUDIT_BROWSER_RESULTS.json',import.meta.url),JSON.stringify(summary,null,2)+'\n');
await browser.close();
server?.kill();
results.forEach(r=>console.log(`${r.result} ${r.id} ${r.requirement}${r.result==='FAIL'?' — '+r.detail:''}`));
console.log(`SUMMARY: ${summary.passed} passed, ${summary.failed} failed expectations`);
process.exitCode=summary.failed?1:0;
