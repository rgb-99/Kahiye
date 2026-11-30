import { useEffect, useRef, useState } from 'react';

type SpeechResult = { isFinal:boolean; 0:{transcript:string} };
type Recognition = {
  lang:string; interimResults:boolean; continuous:boolean;
  onresult:((event:{resultIndex:number;results:ArrayLike<SpeechResult>})=>void)|null;
  onerror:((event:{error:string})=>void)|null; onend:(()=>void)|null;
  start():void; stop():void; abort():void;
};
const speechWindow = window as Window & {
  SpeechRecognition?:new()=>Recognition;
  webkitSpeechRecognition?:new()=>Recognition;
};
const BrowserRecognition=speechWindow.SpeechRecognition??speechWindow.webkitSpeechRecognition;

export function useVoice(setText:(updater:(previous:string)=>string)=>void,onFinal:()=>void) {
  const finalCallback=useRef(onFinal);finalCallback.current=onFinal;
  const active=useRef<Recognition|null>(null);
  const timer=useRef<number|undefined>(undefined);
  const finalTimer=useRef<number|undefined>(undefined);
  const ttsTimer=useRef<number|undefined>(undefined);
  const utterance=useRef<SpeechSynthesisUtterance|null>(null);
  const audio=useRef<HTMLAudioElement|null>(null);
  const audioUrl=useRef<string|null>(null);
  const audioRequest=useRef<AbortController|null>(null);
  const playbackGeneration=useRef(0);
  const localPause=useRef(false);
  const [localHindi,setLocalHindi]=useState(false);
  const [listening,setListening]=useState(false);
  const [interim,setInterim]=useState('');
  const [status,setStatus]=useState('');
  const [playing,setPlaying]=useState('');
  const [paused,setPaused]=useState(false);
  const [sentence,setSentence]=useState(-1);
  const [voices,setVoices]=useState(()=>window.speechSynthesis?.getVoices()??[]);
  const hindi=voices.find(v=>/^hi(?:-|$)/i.test(v.lang));
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/capabilities',{signal:controller.signal}).then(r=>r.json()).then(c=>setLocalHindi(c.localHindiTts===true)).catch(()=>{});
    const synth=window.speechSynthesis;
    const refresh=()=>setVoices(synth.getVoices());
    synth?.addEventListener('voiceschanged',refresh);
    return ()=>{
      controller.abort();playbackGeneration.current++;audioRequest.current?.abort();audio.current?.pause();
      if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);
      synth?.removeEventListener('voiceschanged',refresh);
      window.clearTimeout(timer.current);
      window.clearTimeout(finalTimer.current);
      window.clearTimeout(ttsTimer.current);
      const instance=active.current;
      active.current=null;
      instance?.abort();
      utterance.current=null;
      synth?.cancel();
    };
  },[]);
  function stopPlayback(){
    localPause.current=false;
    playbackGeneration.current++;
    audioRequest.current?.abort();audioRequest.current=null;
    if(audio.current){audio.current.onended=null;audio.current.onerror=null;audio.current.pause();audio.current.removeAttribute('src');audio.current.load();audio.current=null;}
    if(audioUrl.current){URL.revokeObjectURL(audioUrl.current);audioUrl.current=null;}
    window.clearTimeout(ttsTimer.current);
    utterance.current=null;
    window.speechSynthesis?.cancel();
    setPlaying('');
    setSentence(-1);
    setPaused(false);
  }
  function cancelCapture(){
    window.clearTimeout(timer.current);
    window.clearTimeout(finalTimer.current);
    const selected=active.current;
    active.current=null;
    selected?.abort();
    setListening(false);
    setInterim('');
  }
  function stopCapture(){
    const selected=active.current;
    if(!selected)return;
    setStatus('Finishing dictation…');
    selected.stop();
    window.clearTimeout(timer.current);
    finalTimer.current=window.setTimeout(()=>{
      if(active.current===selected){
        cancelCapture();
        setStatus('Dictation did not finish. You can edit the existing transcript or try again.');
      }
    },12000);
  }
  function startCapture(language:string){
    if(!BrowserRecognition||active.current)return false;
    stopPlayback();
    const instance=new BrowserRecognition();
    active.current=instance;
    instance.lang=language;
    instance.interimResults=true;
    instance.continuous=true;
    const completed=new Set<number>();
    let failed=false;
    instance.onresult=e=>{
      if(active.current!==instance)return;
      const draft:string[]=[];
      const finals:string[]=[];
      for(let i=e.resultIndex;i<e.results.length;i++){
        const r=e.results[i];
        if(!r.isFinal)draft.push(r[0].transcript);
        else if(!completed.has(i)){
          completed.add(i);
          finals.push(r[0].transcript.trim());
        }
      }
      const text=finals.filter(Boolean).join(' ');
      if(text){setText(previous=>previous.trimEnd()+(previous.trim()?'\n':'')+text);finalCallback.current();}
      setInterim(draft.join(' '));
    };
    instance.onerror=e=>{
      if(active.current!==instance)return;
      failed=true;
      cancelCapture();
      setStatus('Microphone: '+e.error+'. Existing text is still available. You can type or try again.');
    };
    instance.onend=()=>{
      if(active.current!==instance)return;
      active.current=null;
      window.clearTimeout(timer.current);
      window.clearTimeout(finalTimer.current);
      setListening(false);
      setInterim('');
      if(!failed)setStatus(completed.size?'Review the transcript before applying.':'No speech was captured. Try again or type.');
    };
    try {
      instance.start();
      setListening(true);
      setStatus('Listening. You can stop at any time.');
      timer.current=window.setTimeout(stopCapture,60000);
      return true;
    } catch {
      cancelCapture();
      setStatus('The microphone could not start. Type or use external dictation.');
      return false;
    }
  }
  function play(id:string,text:string,forceLocal=false){
    if(!hindi&&!localHindi){setStatus('Hindi audio is unavailable. Read this section aloud.');return;}
    cancelCapture();
    stopPlayback();
    const sentences=text.split(/(?<=।)\s*/u).filter(Boolean);
    if((forceLocal||!hindi)&&localHindi){
      const generation=playbackGeneration.current;
      const player=new Audio();audio.current=player;
      setPlaying(id);setStatus('Preparing local Hindi audio…');
      async function speakLocal(index:number){
        if(generation!==playbackGeneration.current)return;
        const controller=new AbortController();audioRequest.current=controller;
        const timeout=window.setTimeout(()=>controller.abort(),12000);
        try{
          const response=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:sentences[index]}),signal:controller.signal});
          if(!response.ok)throw new Error('Audio service returned '+response.status);
          const blob=await response.blob();
          if(generation!==playbackGeneration.current)return;
          if(audioUrl.current)URL.revokeObjectURL(audioUrl.current);
          audioUrl.current=URL.createObjectURL(blob);player.src=audioUrl.current;
          player.onended=()=>{if(generation!==playbackGeneration.current)return;if(index+1<sentences.length)void speakLocal(index+1);else stopPlayback();};
          player.onerror=()=>{if(generation===playbackGeneration.current){stopPlayback();setStatus('Audio could not play. Check browser sound permissions or read aloud.');}};
          if(!localPause.current)await player.play();
          if(generation===playbackGeneration.current){setSentence(index);setStatus('Playing local Hindi audio (synthetic voice).');}
        }catch{
          if(generation===playbackGeneration.current){stopPlayback();setStatus('Hindi audio could not play. Check site sound permissions and try Play in Hindi again, or read aloud.');}
        }finally{window.clearTimeout(timeout);}
      }
      if(sentences.length)void speakLocal(0);else stopPlayback();
      return;
    }
    function speak(index:number){
    const request=new SpeechSynthesisUtterance(sentences[index]);
    utterance.current=request;
    request.voice=hindi!;
    request.lang=hindi!.lang;
    request.rate=0.92;
    request.onstart=()=>{
      if(utterance.current!==request)return;
      window.clearTimeout(ttsTimer.current);
      setPlaying(id);
      setSentence(index);
    };
    request.onend=()=>{if(utterance.current===request){if(index+1<sentences.length)speak(index+1);else stopPlayback();}};
    request.onerror=()=>{
      if(utterance.current!==request)return;
      if(localHindi){play(id,text,true);return;}
      stopPlayback();
      setStatus('Hindi audio could not start. You can read the section aloud.');
    };
    ttsTimer.current=window.setTimeout(()=>request.onerror?.({} as SpeechSynthesisErrorEvent),4500);
    setStatus('Starting Hindi audio…');
    window.speechSynthesis.speak(request);
    }
    if(sentences.length)speak(0);
  }
  function pause(){
    if(!playing)return;
    if(audio.current){
      const player=audio.current;
      localPause.current=!localPause.current;
      if(!localPause.current){
        setPaused(false);
        if(player.src)void player.play().catch(()=>setStatus('Resume was blocked. Click Play in Hindi again.'));
      }else{player.pause();setPaused(true);}return;
    }
    if(paused)window.speechSynthesis.resume();
    else window.speechSynthesis.pause();
    setPaused(!paused);
  }
  function clear(){
    cancelCapture();
    stopPlayback();
    setStatus('');
  }
  return {supportsCapture:!!BrowserRecognition,hindi:!!hindi||localHindi,localHindi,browserHindi:!!hindi,listening,interim,status,playing,sentence,paused,startCapture,stopCapture,stopPlayback,play,pause,clear};
}
