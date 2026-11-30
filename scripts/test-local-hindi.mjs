// Requires the Docker app (with eSpeak NG) running. Audio generation/decoding is real.
import assert from 'node:assert/strict';
import { chromium,expect } from '@playwright/test';
const base=process.env.AUDIT_BASE_URL||'http://127.0.0.1:3000';
const capabilities=await (await fetch(base+'/api/capabilities')).json();
assert.equal(capabilities.localHindiTts,true);
const response=await fetch(base+'/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'पूजा महेश की बहन है, बेटी नहीं।'})});
assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
const wav=Buffer.from(await response.arrayBuffer());
assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.readUInt32LE(4),wav.length-8);assert.ok(wav.length>10000);
for(const body of [{text:''},{text:'x'.repeat(1801)},{text:'नमस्ते',command:'ignored'}]){
  const r=await fetch(base+'/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,400);
}
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
  const page=await browser.newPage();
  await page.addInitScript(()=>{
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],addEventListener(){},removeEventListener(){},cancel(){}}});
    const OriginalAudio=window.Audio;
    window.Audio=class extends OriginalAudio {constructor(...args){super(...args);window.__localAudio=this;}};
  });
  await page.goto(base);
  const decoded=await page.evaluate(async base=>{
    const r=await fetch(base+'/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'पूजा महेश की बहन है।'})});
    const context=new AudioContext();const b=await context.decodeAudioData(await r.arrayBuffer());
    const result={duration:b.duration,nonzero:b.getChannelData(0).some(x=>Math.abs(x)>0.01)};await context.close();return result;
  },base);
  assert.ok(decoded.duration>1&&decoded.nonzero);
  await page.getByRole('button',{name:/B · Family correction/}).click();
  await page.getByRole('button',{name:/^Read back/}).click();
  await page.getByRole('button',{name:'Read aloud by operator',exact:true}).first().click();
  await expect(page.locator('.readback article').first().getByText('Acknowledged',{exact:true})).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>window.__localAudio?.currentTime??0)).toBeGreaterThan(0.1);
  await expect(page.locator('.readback article.speaking')).toHaveCount(1);
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.__localAudio.paused),true);
  await page.getByRole('button',{name:'Resume',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>window.__localAudio.paused)).toBe(false);
  await page.getByRole('button',{name:'Stop playback',exact:true}).click();
  await expect(page.locator('.readback article.speaking')).toHaveCount(0);
  assert.equal(await page.evaluate(()=>window.__localAudio.getAttribute('src')),null);
  // No outside speech calls: only our Docker server and temporary in-memory blobs.
  await page.route('**/api/tts',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"test_outage"}'}));
  await page.getByRole('button',{name:'Play Hindi',exact:true}).first().click();
  await expect(page.getByRole('status')).toContainText('Hindi audio could not play');
  console.log(JSON.stringify({realWavBytes:wav.length,decoded,noBrowserHindiVoice:true,playbackClockAdvanced:true,pauseResume:true,stopReleasesAudio:true,serviceFailureHandled:true,physicalAudibilityNotVerified:true}));
}finally{await browser.close();}
