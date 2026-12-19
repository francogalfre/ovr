# Gemini Live options for Ovr (free fallback: cost, limits, quality, latency, privacy)

All sources accessed **2026-12-19**. Ovr context (from repo README): real-time visual copilot, camera + voice, GPT-Live-1.2 over WebRTC is primary; Gemini is the free fallback behind the same interface. Implications below are written for that fallback role (browser WebRTC, 1 FPS camera, voice, pointing/guide steps).

## Which Gemini Live models exist, and which are eligible on the free tier?

### Takeaway
As of 2026-12-19 the Live family is: `gemini-live-1` (GA, turn-based), `gemini-live-duplex-1` (v1beta, full-duplex), `gemini-4-live` (GA, legacy Bidi), `gemini-4-live-translate`, `gemini-transcribe-live-1`, plus older `gemini-3.8-live`, `gemini-3.8-live-extended-thinking`, `gemini-3.1-flash-live-preview` and `gemini-2.5-flash-native-audio-preview-12-2025`. Every Live model relevant to Ovr is explicitly available on the **Free** tier.

### Cited Findings
- `gemini-live-1`: Stable/GA, "Free and Paid tiers", turn-based dialogue with barge-in, WebRTC + WebSocket via Live Interactions and `BidiGenerateContent`; 70+ languages, 2,000+ preset voices; latest update December 2026 - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- `gemini-live-duplex-1`: released on `v1beta`, Free and Paid tiers, concurrent caps "1/10/25/50", "not intended for always-on applications", English-optimized - [Live API overview](https://ai.google.dev/gemini-api/docs/live)
- `gemini-4-live` (GA, `BidiGenerateContent` only), `gemini-4-live-translate`, `gemini-transcribe-live-1` all list Free and Paid tiers - [Live API overview](https://ai.google.dev/gemini-api/docs/live)
- Legacy `gemini-3.8-live`, `gemini-3.8-live-extended-thinking`, `gemini-3.1-flash-live-preview`, `gemini-2.5-flash-native-audio-preview-12-2025` remain documented with Free Tier pricing "Free of charge" - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- Google recommends `gemini-live-1` as the production upgrade from `gemini-4-live` and `gemini-3.8-live`; same paid list prices, adds cached-input discount - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- `gemini-live-1` requires `"store": false` on Live Interactions sessions - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)

### Inferences
- For Ovr the realistic free-fallback candidates are `gemini-live-1` (WebRTC, turn-based, GA, 5 concurrent free) and `gemini-live-duplex-1` (full-duplex, 1 concurrent free, explicitly not for always-on). `gemini-4-live` only works over `BidiGenerateContent` WebSocket, so it cannot reuse Ovr's WebRTC transport.
- Duplex 1 is a poor fallback for an always-on camera assistant: 1 concurrent session on free, 60-second idle timeout, per-minute billing even in silence, English-only optimization.

### Gaps
- No source states whether free-tier Live Interactions WebRTC has a different concurrency ceiling than the documented 5; docs say "check live per-project limits in AI Studio" and that "specified rate limits are not guaranteed".

## What does Gemini Live cost on the paid tier, and what would a free-fallback session cost if it overflowed to paid?

### Takeaway
`gemini-live-1` is token-billed at $3.00/1M audio input (~$0.005/min), $1.00/1M image/video (~$0.015/min at 1 FPS) and $12.00/1M audio output (~$0.018/min): roughly **$1.38/hour audio-only, ~$2.28/hour with 1 FPS video**, before thinking tokens. `gemini-live-duplex-1` is duration-billed at **$0.09/min audio ($5.40/hour) and $0.105/min with video ($6.30/hour)**. Free tier is $0.

### Cited Findings
- `gemini-live-1` paid: input $0.75 text / $3.00 or $0.005/min audio / $1.00 or ~$0.015/min image+video at 1 FPS; output $4.50 text / $12.00 or $0.018/min audio; implicit caching only, 95% discount on cached input - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1); [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- `gemini-live-duplex-1` paid: $0.09/min session audio, $0.105/min audio+video, billed per second from connect to disconnect including silence; thinking tokens $1.50/1M in, $7.50/1M out; standby $0.02/min "coming soon"; WebRTC session ending with no conversation bills a 15-second minimum; 10-minute audio call example = $0.90 - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- `gemini-4-live` paid: same token rates as Live 1 but image/video listed at $0.002/min (vs $0.015/min on the Live 1 page) - [Pricing](https://ai.google.dev/gemini-api/docs/pricing); [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- `gemini-transcribe-live-1`: $2.50/1M audio in (~$0.0038/min), $15/1M text out (~$0.0026/min), blended ~$0.0064/min (~$0.38/hour) - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- `gemini-2.5-flash-native-audio` paid: $0.50 text in, $3.00 audio/video in, $2.00 text out, $12.00 audio out - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- Third-party measured cost per hour of input audio (Big Bench Audio subset, includes audio in/out, text and thinking tokens): Gemini Live 1 (High) $3.59, Duplex 1 (Medium) $8.12, Gemini 4 Live (High) $4.15, Gemini 3.8 Live $0.84 - [Artificial Analysis Speech-to-Speech](https://artificialanalysis.ai/speech-to-speech)
- Google search grounding on Live: 5,000 free search requests/month shared across Gemini 3+ models, then $14/1,000, daily cap 1,500 RPD - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)

### Inferences
- Measured (AA) cost per hour is 1.5–2.6x the naive per-minute arithmetic because thinking tokens and output audio dominate. Budget on measured, not on $0.005/min input.
- For Ovr, `gemini-live-1` at ~$2.28/hour with camera is the cheapest Gemini option that keeps a live 1 FPS video stream; duplex 1 costs ~2.8x more per hour and bills silence.
- The $0.015/min vs $0.002/min image/video discrepancy between the Live 1 and Gemini 4 Live pricing rows is probably a docs inconsistency; treat video pricing for `gemini-live-1` as unverified until invoiced.

### Gaps
- No published price for Live Interactions WebRTC transport itself; docs imply transport is free and only tokens are billed, but this is not stated explicitly.
- No source quantifies how much thinking (`low`/`medium`/`high`) adds to a typical camera-guided turn.

## Rate, concurrency and session limits (what breaks first on the free tier)

### Takeaway
Free tier is tight: `gemini-live-1` allows **5 RPM, 65k TPM, 20 requests/day and 5 concurrent sessions**; `gemini-live-duplex-1` allows **1 concurrent session, 5 RPM, 5 RPD**. `BidiGenerateContent` sessions are capped at **15 min audio-only / 2 min audio+video**, but **Live Interactions (WebRTC) has no such cutoff** - only periodic connection drains.

### Cited Findings
- `gemini-live-1` rate limits - Free: 5 RPM, 65,000 TPM, 20 RPD; Tier 1: 150 RPM / 250k TPM / 5,000 RPD; shared concurrent-session caps 5 free, 100/250/1,000 paid - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits#gemini-live-1)
- `gemini-live-duplex-1` - Free: 1 concurrent, 5 RPM, 65k TPM, 5 RPD; Tier 1: 10 concurrent / 10 RPM / 200k TPM / 500 RPD; overflow returns `RESOURCE_EXHAUSTED` (HTTP 429, WS close 1011, or `rate_limit_exceeded`/`quota_exceeded`/`too_many_requests`) - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits#gemini-live-duplex-1)
- `gemini-4-live` - Free: RPM and RPD "not set", 65,000 TPM - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits#gemini-4-live)
- `gemini-transcribe-live-1` - Free: 50,000 TPM, RPM/RPD not set - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- Rate limits are per project, not per API key; RPD resets midnight Pacific; "specified rate limits are not guaranteed and actual capacity may vary" - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- `BidiGenerateContent`: "Audio-only sessions are limited to 15 minutes, and audio plus video sessions are limited to 2 minutes"; extendable via session management - [Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities#maximum-session-duration)
- Live Interactions: "no 15-minute audio or 2-minute audio-video session cutoff"; server-side context compaction; connections drain periodically (up to 60 min per leg); in-memory state up to 24 h while active; detached `gemini-live-1` state kept 1 h; duplex idle/detached sessions end after 60 s - [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- Context window: 128k tokens for native-audio models, 32k for other Live models; `gemini-live-1` input limit 131,072 / output 65,536 - [Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities#context-window); [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- Video: max 1 FPS, frames faster than 1 FPS are dropped silently; 640x360 recommended for camera, up to 720p for screen share; WebRTC DataChannel JSON payloads rejected above `sctp.maxMessageSize` (~48 KiB raw JPEG after base64) - [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)

### Inferences
- 20 RPD on free `gemini-live-1` is the binding constraint for Ovr, not concurrency: at most 20 sessions per day per project. A single user testing the app can exhaust it.
- A 2-minute audio+video cap on `BidiGenerateContent` makes WebSocket unusable for a guided repair task; WebRTC Live Interactions is the only viable transport for camera sessions beyond 2 minutes.
- 5 concurrent free sessions means the fallback can serve roughly 5 simultaneous users before queueing; acceptable for a demo, not for production.

### Gaps
- No published limit on total session duration for WebRTC beyond the 60-minute connection-drain guidance and 24-hour in-memory state; long-session behavior under free tier is unmeasured.
- No official statement on whether 20 RPD counts each reconnect of the same `interaction.id` as a new request.

## Response quality: what is vendor claim vs independently measured?

### Takeaway
Google claims Duplex 1 is #1 and Live 1 #3 on Artificial Analysis's Speech-to-Speech Index, plus Tau-Bench 3.0 Voice 88.0% for Live 1. Artificial Analysis's own published table (third-party measured) shows Duplex 1 (Medium) **91**, Live 1 (High) **90**, Gemini 4 Live (High) **87**, Gemini 3.8 Live **76** index, with task success 94.7% / 95.8% / 90.7% / 94.9% respectively. Both agree the current generation is strong; neither covers camera-guided visual tasks.

### Cited Findings
- Google: "Gemini Live Duplex 1 debuts at #1 overall while Gemini Live 1 climbs to #3" on the AA Speech-to-Speech Index; Live 1 lifts Tau-Bench 3.0 Voice task completion to 88.0% from 79.2%; Duplex 1 leads Full-Duplex-Bench v1.5 at 88.4%; both lead Hume Real World VoiceEQ - [Google blog, 2026-12-16](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/)
- AA measured (accessed 2026-12-19): Speech-to-Speech Index - Duplex 1 (Medium) 91, Live 1 (High) 90, Gemini 4 Live (High) 87, 3.8 Live Extended Thinking (High) 79, 3.8 Live 76, 3.1 Flash Live High 71, 3.1 Flash Live Minimal 63 - [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)
- AA measured: Task Success Rate - Live 1 95.8%, Duplex 1 94.7%, 3.8 Live 94.9%, Gemini 4 Live 90.7%, 3.1 Flash Live High 73.1%; Speech Reasoning (Big Bench Audio) - Duplex 98.3%, Live 1 96.9%, 4 Live 97.9%, 3.8 Live 91.7% - [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)
- AA measured: Arena Preference Elo - Duplex 1 1106, Gemini 4 Live 1014, Live 1 1022, 3.8 Live 1052, GPT-Live-1.2 (Astra, high) 995 - [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)
- AA measured: Conversational Dynamics - Live 1 96.2%, Duplex 1 95.2%, 3.8 Live 96.1%, 3.1 Flash Live High 74.3%; Gemini 2.5 Flash Native Audio Preview (Dec 2025) 44.0% - [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)
- Google's own comparison notes Live 1 improves "multi-step tool completion and voice consistency in long sessions compared with Gemini 4 Live" (vendor claim, no numbers) - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- Google's quality claim for 2.5 Flash Native Audio ("better pacing, voice naturalness, verbosity, mood") is vendor framing; AA measured its older preview at 44.0% conversational dynamics and 22.8% agentic - [Pricing](https://ai.google.dev/gemini-api/docs/pricing); [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)

### Inferences
- Live 1 (High) and Duplex 1 are within noise of each other on task success; Live 1 actually scores higher on task success and near-equal on dynamics, so the cheaper, GA, 5-concurrent model is the defensible default for Ovr.
- Third-party indices are audio-only dialogue benchmarks. None measures "point at the right screw from 1 FPS camera" - the Ovr core loop - so quality on Ovr's actual task is **unverified**.
- The `thinking_level` choice matters more than the model choice for cheap fallback: 3.1 Flash Live Minimal scored 63 vs High 71 on the same index.

### Gaps
- No public benchmark for live camera-guided procedural assistance (step checking, pointing accuracy) on any Gemini Live model.
- AA does not publish a per-model breakdown of how much of the index comes from tool calling vs pure dialogue; Live 1's "Agentic Performance" cell is empty in the published table while Duplex 1's is also empty (only 4 Live and 3.8 Live ET show agentic scores), so cross-model agentic comparisons are incomplete.

## Latency: vendor claims vs measured

### Takeaway
Google's headline is 0.39 s time-to-first-audio for Gemini 4 Live ("3x faster than 3.8 Live"). Independent measurement (Artificial Analysis, same harness) gives **0.41 s for Gemini 4 Live (High), 0.55 s for Live 1 (High), 0.58 s for Duplex 1 (Medium), 1.18 s for 3.8 Live**. These are harness TTFA, not end-to-end WebRTC latency on a phone.

### Cited Findings
- Google claim (via press coverage): Gemini 4 Live "more than three times faster than Gemini 3.8 Live, dropping the latency for first reply to just 0.39 seconds" - [Ars Technica, 2026-12](https://arstechnica.com/google/2026/12/google-reveals-gemini-4-live-and-gemini-4-live-translate-with-a-major-speed-boost) (vendor claim, not independently reproduced)
- AA measured Time to First Audio (Big Bench Audio): Gemini 4 Live (High) 0.41 s; Live 1 (High) 0.55 s; Duplex 1 (Medium) 0.58 s; 3.8 Live 1.18 s; 3.8 Live ET (High) 1.35 s; 3.1 Flash Live High 2.99 s; 3.1 Flash Live Minimal 0.96 s; 2.5 Flash Native Audio Dialog 0.63 s - [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)
- AA FAQ: "Which speech to speech model is the fastest? … Gemini 4 Live (High) (0.41s)" ranked second overall behind Raon SpeechChat (0.04 s) - [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)
- Google docs recommend 500–800 ms `silenceDurationMs` for automatic VAD (server default ~800 ms); lower values fragment turns and degrade quality, higher values add perceived latency - [Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities#vad-quality-best-practices)
- Coval's independent S2S leaderboard has **no measurements in the last 30 days** for Gemini 3.1 Flash Live, 3.8 Live, or 3.8 Live Extended Thinking; Google STT best is Gemini 3.5 Transcribe Live at 306 ms TTFS / 3.1% WER; Google TTS best is Chirp 3 at 555 ms TTFA - [Coval benchmarks, last measured 2026-12-19](https://benchmarks.coval.ai/providers/google)
- Google describes Live models as "low-latency" and recommends client-to-server WebRTC with ephemeral tokens to "lower latency" by avoiding a backend media proxy - [Live API overview](https://ai.google.dev/gemini-api/docs/live)

### Inferences
- Realistic floor for Ovr's Gemini fallback is ~0.5–0.6 s TTFA plus VAD silence detection (~0.5–0.8 s) plus network, i.e. roughly 1.0–1.4 s to first audio - noticeably slower than the "0.39 s" headline, which excludes VAD wait.
- Because Ovr already routes WebRTC through an edge Worker only for SDP exchange (not media), the architecture matches Google's low-latency recommendation.
- Duplex 1's latency advantage over Live 1 is negligible (0.58 vs 0.55 s) and does not justify 2.8x cost or 1-concurrent free limit.

### Gaps
- No published end-to-end (browser WebRTC, real network, real microphone) latency measurement for `gemini-live-1`; all numbers above are provider-harness measurements.
- No measurement of latency with 1 FPS video streaming active, which is Ovr's actual mode; AA benchmarks are audio-only.

## Transcripts, function calling and vision: are Ovr's required features supported?

### Takeaway
Yes, with caveats. Live models output **audio only**; text comes from `input_audio_transcription` / `output_audio_transcription` (Bidi) or `output.transcript.*` events with `source: user|model` and `interim|final` (Live Interactions). Async function calling is default (`NON_BLOCKING`) on Live 1, Google Search grounding is supported, and 1 FPS JPEG vision works over both transports - but structured outputs, code execution, file search and URL context are **not supported** on `gemini-live-1`.

### Cited Findings
- Native audio models "only support the `AUDIO` response modality. If you need the model response as text, use the output audio transcription feature" - [Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities#response-modalities)
- Transcription config: `output_audio_transcription` and `input_audio_transcription` in setup; transcription language inferred from the response - [Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities#audio-transcription)
- Live Interactions emits `output.transcript.start/delta/stop` keyed by `transcript_id`, with `source` (`user`/`model`) and `transcription_type` (`interim`/`final`) - [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- Async function calling: `NON_BLOCKING` default on Live 1 (both APIs); explicit `BLOCKING` supported only in default/`minimal` thinking; on duplex, tools taking >~20 s can cause repeated filler or invented results - [Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities); [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- Mid-session `interaction.update` can replace `system_instruction` or `tools` on `gemini-live-1` **API-key sessions only**; rejected (`PERMISSION_DENIED`) on ephemeral `auth_tokens/...` sessions - [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- `gemini-live-1` capability flags: function calling supported, Google Search grounding supported, context caching implicit only; structured outputs, code execution, file search, URL context, image generation, batch/flex/priority **not supported** - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- Vision: 1 FPS JPEG over `input.video.append`, 640x360 camera guidance, native WebRTC video track preferred for screen share; muting a track with `track.enabled=false` keeps sending black frames and keeps the audio+video billing rate on duplex - [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- Inline media only: File API URIs are not supported on `gemini-live-1`; audio/video/images must be base64 inline - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- Interruption handling: VAD interruption cancels generation and **discards pending function calls** (IDs of canceled calls are reported) - [Live API capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities#interruptions)

### Inferences
- Ovr's guide/step-checking loop can be implemented as custom functions returning step status, but under `low`/`medium`/`high` thinking the session must declare at least one custom function at creation if tools will be added mid-session; and since Ovr would use ephemeral `auth_tokens`, mid-session tool updates are unavailable - tools and system instruction must be fixed at session creation by the Worker.
- Discarded function calls on interruption mean step-advance logic must be idempotent and re-drivable from transcript state.
- Transcripts arrive as interim/final deltas; Ovr can persist final user/model turns without an extra STT call.

### Gaps
- No documentation of transcript accuracy or word error rate for Live 1's built-in transcription (Coval measures only the dedicated `gemini-3.5-transcribe-live`, 3.1% WER).
- No public statement on whether `output.transcript` events are billed (transcription tokens are presumably output text tokens, but this is not stated).

## Data usage and privacy (critical for camera + microphone)

### Takeaway
On the **free tier Google uses prompts and responses to improve its products**; on paid tier it does not. Live Interactions sessions must set `"store": false`, and Live API sessions retain conversation state for up to 24 hours **if** session resumption handles are generated. Google Search grounding forces 30-day storage that cannot be disabled. Zero data retention is a paid-tier property only.

### Cited Findings
- Free tier: "Used to improve our products - Yes"; Paid tier: "No" - stated for `gemini-live-1`, `gemini-live-duplex-1`, `gemini-4-live`, `gemini-transcribe-live-1` and legacy Live models - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- Free plan description: "Content used to improve our products"; Paid: "Content **not** used to improve our products" - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- Training restriction applies to Paid Services only - [Zero data retention](https://ai.google.dev/gemini-api/docs/zdr)
- Paid tier still logs prompts/responses for a limited period solely for abuse monitoring; guaranteed ZDR requires Vertex AI - [Zero data retention](https://ai.google.dev/gemini-api/docs/zdr)
- Grounding with Google Search: prompts, context and output stored 30 days for grounded results and search suggestions, usable for debugging/testing; "There is no way to disable the storage of this information if you use Grounding with Google Search" - [Zero data retention](https://ai.google.dev/gemini-api/docs/zdr)
- Interactions API enables state storage **by default**; must set `store: false` to opt out; Live Interactions requires `store: false` anyway - [Zero data retention](https://ai.google.dev/gemini-api/docs/zdr); [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- Live API (Bidi): to keep zero retention, **do not configure `SessionResumptionConfig`**; if a session handle is generated, conversation state including text, audio and video is retained up to 24 hours - [Zero data retention](https://ai.google.dev/gemini-api/docs/zdr)
- Live Interactions state: in-memory up to 24 hours from creation while active; detached `gemini-live-1` state up to 1 hour; state does not survive host task restarts - [Gemini Live 1 model page](https://ai.google.dev/gemini-api/docs/models/gemini-live-1)
- Implicit caching: Gemini 3 and earlier cached data stays in RAM, project-scoped, 24 h TTL (does not violate ZDR); Gemini 4 models may store evicted prefixes at rest up to 12 hours - [Zero data retention](https://ai.google.dev/gemini-api/docs/zdr)
- Logging is on by default for Interactions API calls and for Generate Content in projects created on/after 2026-10-26; logs are developer-owned, retained max 55 days by default (configurable 7/14/28/55), only for billing-enabled projects - [Data logging and sharing](https://ai.google.dev/gemini-api/docs/logs-policy)
- Sharing logs as datasets with Google is opt-in and processed under Unpaid Services terms; "Do not donate data from API clients available to users in the EEA, Switzerland, or the UK, and do not donate data that is personal, sensitive, or confidential" - [Data logging and sharing](https://ai.google.dev/gemini-api/docs/logs-policy)

### Inferences
- Ovr's fallback would send camera frames and microphone audio of users' homes and devices. On the free tier that content is used for product improvement, so the free fallback is a privacy downgrade that must be disclosed or gated (e.g. explicit opt-in, no recording of identifiable content).
- Because `store: false` is mandatory on Live Interactions and no session-resumption handle is created, Ovr's WebRTC path has no 24-hour server-side conversation retention by default - better than the Bidi path.
- Enabling Google Search grounding inside a camera session would silently add 30-day storage of prompts and frames' context; avoid grounding in the free fallback if privacy matters.

### Gaps
- The exact free-tier human-review wording was not re-read from the Terms page on this pass; the pricing page only says content is used to improve products. Treat "human reviewers may read free-tier prompts" as unconfirmed here.
- No source describes retention for ephemeral `auth_tokens` or for inline base64 video frames beyond the general state-retention rules.

## What do these findings imply for Ovr's Gemini free fallback?

### Takeaway
`gemini-live-1` over Live Interactions WebRTC is the only Gemini option that fits Ovr's shape (browser WebRTC, 1 FPS camera, GA, free tier), but the free tier is a **demo-grade** fallback: 20 sessions/day, 5 concurrent, training-on-data, and ~1 s realistic first-audio.

### Cited Findings
- Free `gemini-live-1`: 5 concurrent sessions, 20 RPD, 5 RPM, 65k TPM - [Rate limits](https://ai.google.dev/gemini-api/docs/rate-limits#gemini-live-1)
- Live Interactions: WebRTC recommended for browsers, ephemeral interaction-scoped `auth_tokens` (30 min default TTL, 20 h max), `store: false` required - [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- Live Interactions has no 15-min/2-min session cutoff, unlike `BidiGenerateContent` - [Live Interactions API](https://ai.google.dev/gemini-api/docs/live-api/live-interactions)
- Free tier content is used to improve Google products - [Pricing](https://ai.google.dev/gemini-api/docs/pricing)
- Measured quality (AA index 90 for Live 1 High) and TTFA (0.55 s) put it near the top of the field, behind only Duplex 1 and Phonic-class models on preference - [Artificial Analysis](https://artificialanalysis.ai/speech-to-speech)

### Inferences
- Keep OpenAI as primary. Use `gemini-live-1` free only as an explicit fallback/demo mode with a visible data-use notice, and cap or queue users to stay under 20 sessions/day.
- Reuse Ovr's existing Worker pattern: mint Gemini `auth_tokens` in the edge Worker, exchange SDP at `POST /v1beta/interactions/{id}:webrtc`, never expose the API key - mirrors the current OpenAI SDP-proxy design.
- Do not use `gemini-live-duplex-1` for the fallback (1 concurrent free, bills silence, 60 s idle timeout, English-only), and do not use `BidiGenerateContent` (2-minute camera cap).
- Pointing/step logic should be custom functions declared at session creation (ephemeral tokens block `interaction.update`), with idempotent step advance because interruptions discard pending calls.

### Gaps
- Unverified: whether Ovr's pointing model can be replaced by Live 1's native visual grounding at 640x360/1 FPS; no benchmark exists for coordinate accuracy on live video.
- Unverified: actual free-tier behavior when 20 RPD is exhausted mid-demo (error surface and whether the client can detect it before the WebRTC handshake).
