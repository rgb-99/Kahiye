import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hindiAudio, localHindiAvailable } from './tts.mjs';

const app = express();
const assets = new URL('./dist/', import.meta.url);
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'no-referrer');
  next();
});
app.get(['/healthz','/api/health'], (_req, res) => {
  const ready = existsSync(new URL('index.html', assets));
  res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'starting', app: 'kahiye' });
});
app.get('/api/capabilities', (_req, res) => res.set('Cache-Control', 'no-store').json({ local: true, live: false,
  keyConfigured:!!(process.env.OPENAI_API_KEY?.trim()||process.env.GEMINI_API_KEY?.trim()),
  reason:'live_adapter_not_enabled',wispr:'external_desktop_dictation',localHindiTts:localHindiAvailable }));
app.post('/api/tts',express.json({limit:'12kb'}),hindiAudio);
app.use((err,_req,res,next)=>{if(err?.type==='entity.too.large'||err instanceof SyntaxError)return res.status(400).json({error:'invalid_speech_request'});next(err);});
app.post('/api/extract', (_req, res) => res.set('Cache-Control', 'no-store').status(503).json({ error: 'live_mode_disabled' }));
app.use('/api', (_req,res)=>res.status(404).json({error:'unknown_endpoint'}));
app.use(express.static(fileURLToPath(assets)));
app.listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0');
