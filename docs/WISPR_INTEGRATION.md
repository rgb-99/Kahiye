# Wispr Flow integration decision

Verified 30 November 2026. Kahiye supports **external desktop dictation today**. Native API capture is a separate, access-gated integration; it is not enabled in this build.

## Shipped path: focused text input

1. Install Wispr Flow on the demonstration computer, sign in and complete microphone/OS permissions.
2. Open Kahiye, select the section, and click **Wispr Flow / External dictation**. The button focuses the transcript textarea. It does not launch Flow, emulate its shortcut or detect whether it is installed.
3. Use the configured Flow shortcut. The documented Windows default is **Ctrl + Win**; hold to talk, release to insert. Check Flow settings if customized.
4. Dictate a bounded section such as `Applicant: Sunita, age: 48`. Review the inserted text, then **Preview transcript → Apply changes**.
5. Load fixture B, open **Read back**, dictate `Pooja is Mahesh's sister, not daughter`, and inspect the proposed change before applying. Curly apostrophes are supported. Guided relationship selection handles unresolved names.
6. Play Hindi if the browser exposes a Hindi voice; otherwise use the clearly labeled operator-read fallback.

Flow inserts text into the focused field. Its app handles audio/transcription; Kahiye receives text. Flow requires internet. The browser cannot reliably distinguish a paste, keyboard input and external dictation, so external provenance is **operator-declared**, not independently measured. Select “mark as typed” when appropriate. Browser voice provenance is set only after a final transcript arrives; manual edits are recorded as mixed voice/text.

Sources: [Official first-dictation instructions](https://docs.wisprflow.ai/articles/6409258247-starting-your-first-dictation), [internet requirement and limitations](https://docs.wisprflow.ai/articles/4048537120), [supported devices](https://docs.wisprflow.ai/articles/1036674442-Supported-devices-and-system-requirements).

## Native API feasibility

**Yes, an official Voice Interface API exists.** It offers WebSocket streaming and REST transcription, with server-held API keys or generated client access tokens. This is distinct from the meeting-notes MCP connector. [Official API introduction](https://api-docs.wisprflow.ai/introduction)

The quickstart explicitly says access is exclusive and the organization must be approved before using the developer dashboard. It specifies 16 kHz PCM WAV audio; browser MediaRecorder commonly emits WebM, so simply forwarding that recording is insufficient. No approved account/key was provided for this build. [Official quickstart](https://api-docs.wisprflow.ai/quickstart)

After approval, implement an optional provider behind the existing transcript boundary:

- Server-only key → authenticated, rate-limited token issuance; never bundle keys in Vite or expose an unrestricted paid proxy.
- Browser capture with validated 16 kHz PCM WAV conversion or approved streaming format → provider transcript → existing preview/patch pipeline.
- Explicit audio consent, bounded recording size/duration, cancellation on Clear Case, request generation IDs, timeout and keyboard/browser-speech fallback.
- Test audio codecs, Hindi/Hinglish names, correction negation, token expiry, duplicate finals, provider outages and billing limits with an actual approved account.

Flow may clean up or rewrite dictation. Treat its output as an unverified statement, not document evidence; never auto-confirm a name, relationship, guardianship or missing-document status.

## Privacy and verification boundary

Kahiye's local processing does not make external speech services offline or local. Flow's account, audio handling and history settings are separate; clearing Kahiye does not erase Flow history or the system clipboard. Use synthetic data for the hackathon and inspect those settings before real appointments.

Automated tests verify textarea focus/insertion, preview confirmation and source labeling. They **do not prove physical microphone recognition, actual Flow insertion or audible Hindi output**. The user is performing that device check; results belong in VERIFICATION.md when reported.
