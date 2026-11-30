import { spawn, spawnSync } from 'node:child_process';

const probe=spawnSync('espeak-ng',['--voices=hi'],{encoding:'utf8',timeout:3000,windowsHide:true});
export const localHindiAvailable=probe.status===0&&/\bhi\b/.test(probe.stdout||'');
let active=0;

/** Bounded, in-memory synthesis. No shell, files, transcript logging or remote provider. */
export function hindiAudio(req,res){
  res.set('Cache-Control','no-store');
  if(req.get('sec-fetch-site')==='cross-site')return res.status(403).json({error:'same_origin_only'});
  if(!localHindiAvailable)return res.status(503).json({error:'local_hindi_unavailable'});
  const text=req.body?.text;
  if(typeof text!=='string'||!text.trim()||text.length>1800||Object.keys(req.body).some(k=>k!=='text'))return res.status(400).json({error:'invalid_text',maxCharacters:1800});
  if(active>=2)return res.status(429).json({error:'speech_busy'});
  active++;
  const child=spawn('espeak-ng',['-v','hi','-s','145','--stdout','--stdin'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
  let size=0,done=false;const chunks=[];
  const finish=(code,error)=>{
    if(done)return;done=true;active--;clearTimeout(timer);res.off('close',cancel);
    if(error){child.kill();if(!res.destroyed)res.status(code).json({error});return;}
    const wav=Buffer.concat(chunks);
    if(wav.length<44||wav.toString('ascii',0,4)!=='RIFF')return res.status(502).json({error:'invalid_audio'});
    // Streaming eSpeak WAV headers use placeholder lengths; finalize them for browser decoding.
    wav.writeUInt32LE(wav.length-8,4);
    for(let pos=12;pos+8<=wav.length;){
      const length=wav.readUInt32LE(pos+4);
      if(wav.toString('ascii',pos,pos+4)==='data'){wav.writeUInt32LE(wav.length-pos-8,pos+4);break;}
      pos+=8+length+(length%2);
    }
    if(!res.destroyed)res.type('audio/wav').send(wav);
  };
  const cancel=()=>finish(499,'cancelled');
  const timer=setTimeout(()=>finish(504,'speech_timeout'),8000);
  res.on('close',cancel);
  child.on('error',()=>finish(503,'speech_unavailable'));
  child.stdin.on('error',()=>finish(502,'speech_input_failed'));
  child.stdout.on('data',chunk=>{size+=chunk.length;if(size>4*1024*1024)finish(413,'audio_too_large');else chunks.push(chunk);});
  child.on('close',code=>{if(code===0)finish(200);else finish(502,'speech_failed');});
  child.stdin.end(text,'utf8');
}
