# OpenAI GPT-Live for Ovr - evidence notes

*Research cut-off and access date for every URL below: **2026-12-19**. Scope: OpenAI GPT-Live API (not ChatGPT consumer voice), with comparisons to GPT-Realtime where useful for Ovr. Ovr context from the repo README: browser webcam + mic → WebRTC to GPT-Live-1.2, edge Worker exchanges the SDP offer so the OpenAI key never reaches the browser, Gemini as free fallback, separate pointing model for coordinates.*

## What GPT-Live models and exact prices are available?

### Takeaway
GPT-Live is priced by session duration, not tokens: **$0.05/min active audio, $0.07/min active audio+video, $0.02/min standby**, billed per second. `gpt-live-1.2` is the current model (released 2026-12-18) and the only one with video input. Backend reasoning and tools are billed separately, so total cost is voice minutes + backend tokens/tools.

### Cited Findings
- Official price table lists `gpt-live-1.2` at **$0.05/min active audio**, **$0.07/min active audio and video**, **$0.02/min standby**; `gpt-live-1.1` and `gpt-live-1` at $0.05 active / $0.02 standby with no video rate - [OpenAI API pricing](https://developers.openai.com/api/docs/pricing).
- GPT-Live bills **per second**, and sessions are **not rounded up** to the next minute - [GPT-Live-1 model page](https://developers.openai.com/api/docs/models/gpt-live-1).
- For `gpt-live-1.2`, the $0.07 video rate **includes** $0.05 audio + $0.02 video; the extra $0.02 applies only while the caller shares video. Example: a 2-minute active call with 1 minute of video costs **$0.12** before backend charges ($0.10 audio + $0.02 video) - [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost).
- Creating a WebRTC session with `POST /v1/live/sessions` bills **15 seconds of voice duration during initialization**; that amount is credited against duration once the session runs, not added on top. Preparing/refreshing an Instant Connect ticket does **not** incur voice duration - [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost).
- Active time includes speech, silence before the idle timeout, and time waiting for backend work while inference is running. Muting the mic leaves the session **active**. Standby applies only to WebRTC sessions configured for standby - [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost).
- `gpt-live-1` is deprecated and **shuts down 2027-06-01**; OpenAI directs new sessions to `gpt-live-1.1` or later - [GPT-Live-1 model page](https://developers.openai.com/api/docs/models/gpt-live-1).
- Backend model prices are ordinary token prices. Examples from the same pricing page: `gpt-6-luna` **$0.10 input / $0.50 output per 1M**; `gpt-6.1-terra` **$1.00 / $5.00**; `gpt-6.3-astra` **$8.00 / $40.00**; web search **$10 per 1,000 calls** plus search-content tokens - [OpenAI API pricing](https://developers.openai.com/api/docs/pricing).
- Realtime API alternative is token-priced: `gpt-realtime-2.1` audio **$32 input / $64 output per 1M**, cached audio $0.40; text $4/$24; image $5 input. `gpt-realtime-2.1-mini` audio **$10/$20**, text $0.60/$2.40, image $0.80 - [OpenAI API pricing](https://developers.openai.com/api/docs/pricing).
- OpenAI states audio tokens are **1 token per 100 ms of user audio** and **1 token per 50 ms of assistant audio**. A third-party calculator derives roughly **$0.0192/min** for caller speech, **$0.0768/min** for agent speech, **~$0.048/min** at half-and-half on `gpt-realtime-2.1`; mini is ~$0.015/min half-and-half. OpenAI does not publish a per-minute conversion - [OpenAI cost guide](https://developers.openai.com/api/docs/guides/voice-latency-cost); [Cost Per Output](https://costperoutput.com/openai-realtime-api-pricing).
- Independent tracker checked 2026-12-13 found the same GPT-Live rates and noted the model had moved from `gpt-live-1` to `gpt-live-1.1` - [TradesWithAI](https://tradeswithai.com/guides/openai-realtime-api-pricing/).

### Inferences
- For Ovr, the voice layer is cheap relative to backend reasoning: a 10-minute audio-only session is **$0.50**, a 10-minute session with 5 minutes of camera is **$0.60**. A 30-minute always-on standby session is **$0.60**.
- Because standby is $0.02/min and active is $0.05/min, keeping a WebRTC session warm during pauses is cheaper than closing/reopening, but the **15-second initialization charge** on every new session makes frequent reconnects costly. For a 10-minute conversation with many short reconnects, the init charge can approach one active minute per reconnect.
- If Ovr uses `gpt-6-luna` as the delegated backend, backend cost is likely a small fraction of voice cost for short answers; if it uses `gpt-6.3-astra` with web search, backend can dominate.
- The Realtime token model can be cheaper or more expensive depending on talk ratio; at half-and-half, `gpt-realtime-2.1` (~$0.048/min) is slightly cheaper than GPT-Live audio ($0.05/min), but GPT-Live includes full-duplex behavior and a separate backend, so the comparison is not apples-to-apples.

### Gaps
- No official per-minute estimate for GPT-Live backend work; it depends entirely on the delegated model, prompt size, tool calls, and conversation length.
- No published price for custom voices or premium voices; the pricing page lists the same session rates.
- No official statement on whether video minutes are billed when the camera track is connected but no frames are being sent (e.g., camera muted at the track level). The docs only say the extra $0.02 applies “while the caller shares video.”

## What real-time modalities and session controls does GPT-Live-1.2 expose?

### Takeaway
GPT-Live-1.2 is **audio in/out, video in, text in/out**, full-duplex (listen while speaking), over WebRTC or WebSocket, with only one endpoint: `v1/live/sessions`. Video travels on the same WebRTC connection as a send-only track; the caller can turn the camera on/off mid-session. There is no image/video output and no Chat Completions/Responses/Realtime endpoint support.

### Cited Findings
- Model details: input modalities **audio, text, video**; output modalities **audio, text**; endpoint only `v1/live/sessions`; supported features **streaming** and **function_calling** - [GPT-Live-1.2 model page](https://developers.openai.com/api/docs/models/gpt-live-1.2).
- “GPT-Live-1.2 can listen while it speaks and respond to what a caller shows on camera. Send microphone audio and video over the same WebRTC connection. The caller can turn the camera on and off during the conversation.” - [GPT-Live-1.2 model page](https://developers.openai.com/api/docs/models/gpt-live-1.2).
- The model page explicitly says **Video: input only** - [GPT-Live-1.2 model page](https://developers.openai.com/api/docs/models/gpt-live-1.2).
- WebRTC setup: browser creates an SDP offer, adds a **send-only video transceiver** if video is possible, creates the `oai-events` data channel, and sends the offer to the app server. The server posts `session` + `transport: { type: "webrtc", sdp }` to OpenAI and returns the SDP answer. Wait for `session.started` before sending commands - [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).
- With `POST /v1/live/sessions`, the HTTP request starts the session; **do not send `session.start`** on the data channel - [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).
- `speech_eagerness` is set at startup to `low`, `medium` (default), or `high`; it controls how readily the model starts a reply during a pause. It cannot be changed mid-session - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations).
- `audio.output.voice` is set at startup; default is `marin`. The API lists **40 voices across 11 languages**, including Spanish variants: `calandria`/`compas`/`hornero` (Argentine), `luciernaga`/`destello` (Mexican), `senda`/`lino` (Spain) - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations); [GPT-Live-1.2 launch](https://openai.com/index/introducing-gpt-live-1-2/).
- GPT-Live natively provides **ASR transcripts and response text**, strong alphanumeric understanding, and keyword biasing - [GPT-Live-1 launch](https://openai.com/index/introducing-gpt-live-1-in-the-api/).
- Transcript events `session.input_transcript.delta` and `session.output_transcript.delta` carry text fragments with `start_ms`/`end_ms`; there is no item ID or completed-turn event, so the app groups them - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations).
- Standby: set `session.wake_policy.type` to `speech` and `session.idle_timeout_s` to 5–60 seconds. Only microphone speech wakes the session; with video, the first frame after wake can be the last one received during standby. The first response after standby may take longer - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations).
- Session close is graceful: install `session.closed` listener, send `session.close`, keep transport alive until `session.closed`, then read final `usage.seconds`, `reason`, and snapshot - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations).
- SIP is supported through the same create-session endpoint; ringing is limited to **3 minutes** and connected calls to **2 hours**, not configurable in the request - [Create session reference](https://developers.openai.com/api/reference/resources/live/methods/create/).
- Data residency: GPT-Live supports **US and Europe (EEA + Switzerland)** for `/v1/live/sessions`; the table lists `gpt-live-1` and `gpt-live-1.1`, **not yet `gpt-live-1.2`** as of access date. GPT-Live is eligible for **Zero Data Retention**; `store` defaults to false, and `store: true` keeps a recording for 30 days - [Data residency](https://developers.openai.com/api/docs/guides/data-residency).
- OpenAI’s own 1.2 launch gives Ovr-like examples: furniture assembly with live updates, translating signage, screen sharing - [GPT-Live-1.2 launch](https://openai.com/index/introducing-gpt-live-1-2/).
- OpenAI acknowledges 1.2 video limitations: “may make mistakes, such as **missing quick movements, misreading small text, or claiming you completed a step you actually skipped**” - [GPT-Live-1.2 launch](https://openai.com/index/introducing-gpt-live-1-2/).

### Inferences
- Ovr’s architecture (browser camera + mic, WebRTC, edge Worker SDP exchange) matches OpenAI’s recommended GPT-Live WebRTC flow almost exactly. No media relay is required; only the SDP/control-plane exchange goes through the Worker.
- The `send-only` video transceiver and camera on/off behavior map cleanly to Ovr’s “point your camera” UX. Ovr should send a `session.instructions.append` when the camera stops/starts so the model knows earlier frames may be stale - OpenAI’s own sample does this.
- `speech_eagerness: low` may help Ovr users who pause while manipulating objects; `high` suits short yes/no confirmation loops. Because it is immutable per session, Ovr must choose at session creation or restart.
- Spanish voices are available, which matters for Ovr’s likely Spanish-speaking users. `calandria`/`compas`/`hornero` are Argentine; `luciernaga`/`destello` Mexican; `senda`/`lino` Spain.
- The lack of `gpt-live-1.2` in the data-residency table is a real procurement issue for EU users; if Ovr promises EU-only processing, it may need `gpt-live-1.1` (no video) or a different architecture until 1.2 is listed.
- Session storage is off by default, which is good for privacy, but Ovr cannot rely on server-side recordings for debugging unless it enables `store: true` and accepts 30-day retention.

### Gaps
- No published **frame rate, resolution, bitrate, or codec requirements** for video input. The docs only say WebRTC negotiates media.
- No published **maximum WebRTC session duration**. The 2-hour limit is stated for SIP; it is not confirmed for WebRTC.
- No official statement on whether **screen sharing** is supported through the API as a distinct mode; the API describes a video track, while ChatGPT’s screen share is a consumer feature.
- Pydantic’s GPT-Live integration says Live has “no text input,” which conflicts with OpenAI’s model page listing text input/output. The likely distinction is no mid-session free-text input, but this is unresolved. - [Pydantic docs](https://pydantic.dev/docs/ai/realtime/openai/)
- No official details on how video frames are sampled or whether the model sees frames while it is speaking vs only between turns.

## How do function tools and delegation work?

### Takeaway
GPT-Live separates the **voice frontend** from a **reasoning/tool backend**. Two modes: **Responses delegation** (OpenAI runs the backend Responses model and tool loop) or **client delegation** (your app runs any model/agent/service and returns results). GPT-Live itself supports function calling, but the recommended pattern is delegation: the live model decides when to ask the backend, keeps talking, and the backend does the tool work.

### Cited Findings
- “GPT-Live handles conversation… The backend handles delegated tasks. With Responses delegation, use a supported Responses model… With client delegation, connect any model, agent harness, or service your application runs. The backend reasons, uses tools, and returns results for GPT-Live to communicate.” - [Getting started with GPT-Live](https://developers.openai.com/api/docs/guides/live).
- Delegation mode is chosen at session creation; to change modes, start a new session. `delegation: null` selects client mode. Updating `delegation` to `null` on a running Responses session fails with `immutable_field_update` - [Delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation).
- Responses delegation config includes `model`, `instructions`, and tools; the Live `response.create` command uses that configuration and **does not accept a standalone Responses request body** - [Delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation).
- Client delegation: the app maintains conversation context. `session.delegation.created` contains `offset_ms` and metadata (`delegation.id`, `delegation.target`) but **not the user’s utterance or task text**; use transcript events + app state to determine intent - [Delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation).
- Context injection during a live session: `session.instructions.append` (behavior), `session.thinking.append` (factual context, not necessarily spoken), `session.commentary.append` (information for the model to say). Each takes plain-string content up to **500 tokens** and a required `delegation_id` (`null` for session-wide) - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations).
- Backend can receive the caller’s latest-turn audio with `include_input_audio` (WebSocket/WebRTC behavior varies); the docs also describe analyzing a short clip of caller audio without waiting for delegation - [Delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation).
- Realtime API (not Live) supports direct `function` tools and remote `mcp` tools; function tools are executed by the client, MCP tools by the Realtime API. This is a separate protocol from GPT-Live - [Realtime with tools](https://developers.openai.com/api/docs/guides/realtime-mcp).
- OpenAI’s launch example pairs GPT-Live-1 with **GPT-6 Astra at medium reasoning** for complex tasks and **Luna** for high-volume tasks, and shows Codex as a client-delegation backend - [GPT-Live-1 launch](https://openai.com/index/introducing-gpt-live-1-in-the-api/).
- Tool-calling quality on OpenAI’s own benchmark: **87%** Full Duplex Bench v3 tool-calling Pass@1 for GPT-Live-1 vs **60%** for GPT-Realtime-2.1; response quality **90% vs 88%** - [OpenAI community launch post](https://community.openai.com/t/introducing-gpt-live-1-in-the-api/1396471); [BenchLM summary](https://benchlm.ai/voice-benchmarks/gpt-live-1-launch-evaluation).

### Inferences
- For Ovr, **client delegation is the natural fit** if Ovr wants to keep its guide state, pointing model, step verification, and permissions in its own backend. Responses delegation is simpler if Ovr only needs a text model + web search and does not need to inspect results before they are spoken.
- The fact that `session.delegation.created` does not include task text is important: Ovr must buffer transcript deltas and maintain its own conversation/task state. It cannot treat the delegation event as a self-contained request.
- `session.thinking.append` is a good channel for “the user has already completed step 2” or “the camera is now pointed at the back panel,” without forcing the model to say it. `session.commentary.append` is better for verified results the model should speak.
- Because Live’s `response.create` is not a full Responses request, Ovr cannot simply reuse a standalone Responses payload. It must configure the backend at session creation or use client delegation.
- For Ovr’s “point at the screw” feature, the pointing model should remain a separate tool/backend, not a GPT-Live function call, because Live’s function calling is mediated by delegation and the live model may not return coordinates reliably. Ovr’s README already describes a separate pointing model.

### Gaps
- No official benchmark of GPT-Live’s **direct function calling** (as opposed to delegated backend tool use). The 87% figure is for delegated tool use with a Terra backend.
- No official limit on the number or size of tools in Responses delegation; the docs say “a subset of the standalone Responses API” but do not enumerate all unsupported fields.
- No official latency breakdown for delegation round-trips by backend model; OpenAI only says backend work adds time and recommends measuring.
- No confirmation that Live supports MCP tools directly; the MCP documentation is under Realtime, and Live’s model page only lists `function_calling`.

## What relay/server architecture does BYOK require?

### Takeaway
GPT-Live has **no browser client secrets**. The OpenAI project API key must stay on a trusted server, and that server must create every session by exchanging the browser’s SDP offer at `POST /v1/live/sessions`. Media then flows **browser ↔ OpenAI directly** over WebRTC; the server is control-plane only. For Ovr BYOK, each user’s key must be used server-side per session, never shipped to the browser.

### Cited Findings
- OpenAI’s WebRTC guide: “Your browser creates an SDP offer. In this quickstart, your application server exchanges it for an answer with `POST /v1/live/sessions`, using the project API key. **Keep the key and session configuration on your trusted server.**” - [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).
- The guide’s server example requires `OPENAI_API_KEY` in the server environment and warns: “Before making the server accessible to other users, protect `/api/session` with your application’s authentication, authorization, request limits, and HTTPS. The origin check in this local example does not authenticate users.” - [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).
- Pydantic’s GPT-Live integration states: “GPT-Live has **no ephemeral client secrets**, so this always raises. Negotiate the call from your server with `answer_webrtc_offer` instead, so the browser never needs a token.” - [Pydantic docs](https://pydantic.dev/docs/ai/realtime/openai/)
- TrueFoundry’s gateway docs similarly distinguish GPT-Live from Realtime: “For GPT-Live models (`gpt-live-1`), which have **no ephemeral client keys**…” - [TrueFoundry docs](https://www.truefoundry.com/docs/ai-gateway/live-api-webrtc)
- WebSocket alternative: connect to `wss://api.openai.com/v1/live/sessions` with `Authorization: Bearer $OPENAI_API_KEY`, send `session.start` first, wait for `session.started`. OpenAI recommends WebRTC for GPT-Live audio, including server-to-server - [WebSockets guide](https://developers.openai.com/api/docs/guides/voice-websockets).
- The server can attach a **sideband WebSocket** to an existing session for observation/control; the sideband belongs to a running session and can send `session.thinking.append`, guardrails, playback controls, etc. - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations); [Delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation).
- Rate limits for GPT-Live are measured in **concurrent sessions**. `gpt-live-1` published tiers: Free **not supported**, Build **50**, Launch **300**, Grow **500**. `gpt-live-1.1` has a separate pool; `gpt-live-1.2` limits are in the org’s limits page, not published as a table - [GPT-Live-1 model page](https://developers.openai.com/api/docs/models/gpt-live-1); [Rate limits](https://developers.openai.com/api/docs/guides/rate-limits).
- OpenAI advises ramping Live traffic no faster than **+50% every 15 minutes** once at 100 concurrent sessions or 1M input TPM, and handling `slow_down` / `server_is_overloaded` with `Retry-After` - [Rate limits](https://developers.openai.com/api/docs/guides/rate-limits).
- Data residency: US and Europe only for GPT-Live; `gpt-live-1.2` not yet listed; ZDR eligible; `store` default false; 30-day recording retention if `store: true`; no public stored-session deletion endpoint - [Data residency](https://developers.openai.com/api/docs/guides/data-residency).
- Session creation limits: SIP ringing 3 minutes, connected calls 2 hours - [Create session reference](https://developers.openai.com/api/reference/resources/live/methods/create/).
- Moderation can end a session or cut off assistant audio for the current speech; the app must keep handling `error` events while audio plays - [Managing sessions](https://developers.openai.com/api/docs/guides/live-conversations).

### Inferences
- Ovr’s README architecture is correct for GPT-Live: edge Worker holds the key, exchanges SDP, browser connects directly. There is **no way to avoid a server-side relay for session creation** with GPT-Live, unlike Realtime’s ephemeral `ek_...` client secrets.
- For BYOK, the Worker becomes a multi-tenant key custodian: it must authenticate the Ovr user, retrieve/decrypt that user’s OpenAI key, create the session, and never log the key or return it to the browser. This is a higher security bar than a single shared key.
- Because media is direct, Ovr’s Worker does not need to proxy audio/video, which keeps bandwidth and CPU low. It does need to handle SDP offer/answer, session lifecycle, and optional sideband control.
- Free-tier OpenAI accounts cannot use GPT-Live at all (Free = not supported). BYOK onboarding must require a paid OpenAI tier, or Ovr must supply its own key/credits.
- Concurrent-session limits are per OpenAI org/project, so each BYOK user’s own limits apply. Ovr’s shared key would hit Ovr’s org limits; BYOK distributes that risk.
- The 15-second initialization charge is a per-session fixed cost. For BYOK users who start/stop frequently, Ovr should use **standby** (WebRTC only) rather than creating a new session for every pause, or use Instant Connect to pre-negotiate.
- If Ovr promises EU data residency, `gpt-live-1.2` is not yet listed; this is a blocker to verify with OpenAI before launch.

### Gaps
- No official OpenAI page explicitly says “GPT-Live has no client secrets”; this is inferred from the Live WebRTC flow (server key required), the absence of a Live client-secret endpoint, and third-party integrations. Treat as **strong but not primary-source-confirmed**.
- No official guidance on **BYOK key storage** (encryption at rest, key rotation, per-user project keys). OpenAI’s API supports project-scoped keys, but the docs do not prescribe a multi-tenant BYOK pattern.
- No published per-tier concurrency limits for `gpt-live-1.2`; only the org limits page.
- No official statement on whether `OpenAI-Safety-Identifier` is supported for Live sessions. The WebRTC guide documents it for Realtime, not Live.
- No official TURN/relay requirements for restrictive networks. OpenAI recommends WebRTC and mentions WARP for connection latency, but does not publish NAT/TURN guidance.
- No public session-deletion endpoint for stored recordings; privacy operations rely on retention expiry or ZDR.

## What latency does OpenAI claim, and what do independent measurements show?

### Takeaway
OpenAI claims **0.798 s turn-taking latency** for GPT-Live-1 (vs 1.41 s for GPT-Realtime-2.1), measured from end of user speech to start of reply. Independent measurements of the full audible path are higher: roughly **1.2–1.4 s** in API harnesses, **~2.1–2.4 s** to first sound/content in a phone-style harness, and the model’s own segment is only ~0.8 s while ~1.3–1.5 s is service/network/playback. GPT-Live’s advantage is **consistency/jitter**, not raw median speed.

### Cited Findings
- OpenAI’s launch post: “**0.798-second turn-taking latency**, compared with 1.41 seconds for GPT-Realtime-2.1” and 1.63 s for GPT-Realtime-2 - [OpenAI community launch post](https://community.openai.com/t/introducing-gpt-live-1-in-the-api/1396471); [GPT-Live-1 launch](https://openai.com/index/introducing-gpt-live-1-in-the-api/).
- OpenAI describes the metric as “time from when the user finishes speaking to when the agent starts its reply” - [Fullduplex analysis](https://www.fullduplex.ai/blog/v15-openai).
- Agora measured the ChatGPT app (not the API) on iPhone 13, July 2026, n=30 per condition: GPT-Live’s median response was only **205 ms faster** than Advanced Voice Mode, but its **P90 was 104 ms above its median** vs Advanced’s P90 2,318 ms; jitter (σ) fell from **489 ms to 104 ms** (~5×). Barge-in stop latency was **498 ms worse** than Advanced. Under 10% uplink loss, GPT-Live P90 was **1,836 ms**, still better than Advanced’s clean-network P90 - [Agora](https://www.agora.io/en/blog/openai-didnt-publish-gpt-lives-latency-so-we-measured-it/).
- Spanish phone-negotiation study (arXiv, 2026-11-14, 77 calls/563 responses): GPT-Live median **2,444.8 ms to content response**, **2,125.8 ms to first sound**, p95 **4,813.8 ms**. GPT-Live’s own timestamps showed **800 ms** from end of last word to start of answer (600 ms without tool, 1,400 ms with tool). **1,367 ms** was service/network outside the model timestamps; **171 ms** playback queue. A tool call added **0.9–1.1 s** in every architecture - [arXiv 2611.19118](https://arxiv.org/abs/2611.19118).
- rteval benchmark (GitHub, 2026-09/11): GPT-Live API response latency **1,180–1,365 ms** across runs; barge-in latency median **1,504 ms** vs Zoom Voice Agent **304 ms**; connect **632 ms** vs Zoom 1,297 ms - [rteval results](https://github.com/tendant/rteval/blob/v0.1.1/results/README.md).
- InteractionBench (arXiv, 2026-11-02, via Fullduplex): when the authors removed ~1.5 s of network delay from GPT-Live’s server-reported clock, its timing score fell from **86% to 56%** - [Fullduplex analysis](https://www.fullduplex.ai/blog/v15-openai).
- OpenAI’s own training example reports **1.72 s average response latency** and **4 of 6** requests answered within 5 s for an illustrative delivery agent - [Evaluating GPT-Live](https://developers.openai.com/api/training/gpt-live/8-evaluating-gpt-live). This is an example, not a benchmark.
- OpenAI recommends measuring **P50 and P90** response latency and task completion time, and warns response times vary between runs - [Evaluating GPT-Live](https://developers.openai.com/api/training/gpt-live/8-evaluating-gpt-live).

### Inferences
- The 0.798 s claim is **not** the user-perceived wait. It measures a segment inside the service. For Ovr, budget **1.5–2.5 s** from user stopping speech to hearing a substantive answer in typical WebRTC conditions, and more when a backend tool runs.
- GPT-Live’s real strength for Ovr is **predictable turn-taking**: fewer long stalls, better handling of pauses/interruptions. That matters more for a hands-busy user than shaving 200 ms off the median.
- Barge-in stop latency is a weakness: if the user says “stop” while the model is speaking, GPT-Live may take ~0.5 s longer to go silent than older modes. Ovr should provide a local mute/stop control, not rely solely on voice barge-in.
- Tool calls add ~1 s. Ovr’s pointing/guide backend should run speculative lookups from transcript fragments (OpenAI explicitly recommends this) and return short results, or the user will feel a pause.
- The Agora data is consumer ChatGPT, not API; the API harness numbers (1.2–1.4 s) are more relevant to Ovr, but the phone study (2.4 s) shows how much network/playback can add.

### Gaps
- No independent, peer-reviewed benchmark of **GPT-Live-1.2** latency (with video) as of 2026-12-19. Agora tested GPT-Live-1 in the ChatGPT app; the Spanish study tested GPT-Live-1; rteval tested GPT-Live-1/1.1.
- No official latency breakdown for **video frame processing** or camera-on vs camera-off.
- No official definition of where the 0.798 s clock starts/stops on the audio path; the Spanish study explicitly says OpenAI does not specify this.
- No published latency for WebRTC vs WebSocket vs SIP in the same conditions.
- InteractionBench primary paper was not fetched; the 86%→56% figure is from a secondary analysis.

## What quality evidence exists for voice and camera guidance?

### Takeaway
OpenAI’s own benchmarks show large gains over GPT-Realtime on turn-taking, interactivity, and tool use, and GPT-Live-1.2 leads most of OpenAI’s video benchmarks. But the evidence is **vendor-run**, often with a strong delegated backend (GPT-6 Astra / GPT-6.3 Astra), and independent work shows current full-duplex audio-visual systems are still weak at **acting on positive visual cues**. OpenAI itself warns 1.2 can miss quick movements, misread small text, and falsely claim a step was completed - directly relevant to Ovr’s step-checking promise.

### Cited Findings
**Vendor-reported, GPT-Live-1 (Sept 2026):**
- Full Duplex Bench v1.5 interactivity: **80.1%** vs **45.4%** GPT-Realtime-2.1 and **47.8%** GPT-Realtime-2 - [OpenAI community launch post](https://community.openai.com/t/introducing-gpt-live-1-in-the-api/1396471); [BenchLM](https://benchlm.ai/voice-benchmarks/gpt-live-1-launch-evaluation).
- Full Duplex Bench v1 turn-taking latency: **0.798 s** vs **1.41 s** vs **1.63 s** - same sources.
- Full Duplex Bench v3 tool-calling Pass@1: **87%** vs **60%** vs **58%**; response quality **90%** vs **88%** vs **81%** - same sources.
- Tau3 Voice (airline/retail/telecom, Pass@1, Astra medium backend): **83.6%** vs **45.7%** GPT-Realtime-2.1 per OpenAI’s community post; **86.2%** vs **45.7%** per BenchLM’s reading of the launch chart. **Conflict noted.** - [OpenAI community post](https://community.openai.com/t/introducing-gpt-live-1-in-the-api/1396471); [BenchLM](https://benchlm.ai/voice-benchmarks/gpt-live-1-launch-evaluation).
- TauBanking Voice (97 tasks, Astra medium): **38.1%** per OpenAI community post; **32.0%** per BenchLM. **Conflict noted.** - same sources.
- Artificial Analysis Conversational Dynamics: **97.3%** vs **95.7%** vs **95.3%** - [OpenAI community post](https://community.openai.com/t/introducing-gpt-live-1-in-the-api/1396471); [Coursiv](https://coursiv.io/blog/gpt-live-1-api).
- OpenAI says GPT-Live-1 improves Full Duplex Bench by **30 percentage points** over GPT-Realtime-2.1 and ranks **#1 on Tau3** with Astra medium - [GPT-Live-1 launch](https://openai.com/index/introducing-gpt-live-1-in-the-api/).
- Fin testimonial: GPT-Live-1.2 “reduced hallucinations in voice generation by an order of magnitude and improved answer reliability by about 20% compared to GPT-Live-1.1” - [GPT-Live-1.2 launch](https://openai.com/index/introducing-gpt-live-1-2/). Vendor testimonial, not a controlled study.
- Speak testimonial: GPT-Live-1 cut interruptions by almost 80% vs previous turn-based systems - [GPT-Live-1 launch](https://openai.com/index/introducing-gpt-live-1-in-the-api/). Vendor testimonial.

**Vendor-reported, GPT-Live-1.2 video (Dec 2026):**
- OpenAI: 1.2 “scored higher than or tied every other model we evaluated on **4 out of 5 video benchmarks**” and “higher than every other model on **4 out of 5 voice benchmarks**” - [GPT-Live-1.2 launch](https://openai.com/index/introducing-gpt-live-1-2/).
- Video table (OpenAI’s numbers, reproduced by The Decoder):
  - ProactiveVideoQA PAUC@0.5: **52.3** GPT-Live-1.2 vs **37.7** Gemini Live Duplex 1 (medium), **49.8** Gemini 4 Live (high, WEB+EGO only), **52.3** Inkling Interaction, **33.5** TML-Interaction-Small.
  - Charades mean temporal IoU: **37.7** vs **17.8** vs **32.4**.
  - RepCount-A accuracy within ±1: **44.7** vs **12.5** vs **35.4**.
  - OmniInteract global IA-QTF1: **61.5** vs **57.8** Gemini Duplex 1, **62.0** Gemini 4 Live (the one loss), **61.2** Inkling.
  - AV-SpeakerBench streaming MCQ: **80.0** vs **54.4** Gemini Duplex 1.
  - [The Decoder](https://the-decoder.com/gpt-live-1-2-lets-chatgpt-see-hear-and-speak-at-the-same-time/); [AgentsPulse](https://agentspulse.github.io/tutorials/gpt-live-1-2/).
- Subset caveat: Gemini 4 Live’s 49.8 is WEB+EGO only; GPT-Live-1.2 scores **50.6** on the same subset, not 52.3 - [GPT-Live-1.2 launch footnote 3](https://openai.com/index/introducing-gpt-live-1-2/); [ZharfAI](https://zharf.ai/en/blog/gpt-live-1-2-openai-live-video-voice-model).
- OpenAI’s video safety table: overall safe responses **93.4%** frontend-only and **93.8%** with delegation vs **76.5%** Advanced Voice Mode; eating-disorder subset was lower than AVM and statistically significant - [GPT-Live-1.2 system card](https://deploymentsafety.openai.com/gpt-live-1-2).
- OpenAI’s own limitations: “may make mistakes, such as missing quick movements, misreading small text, or claiming you completed a step you actually skipped” - [GPT-Live-1.2 launch](https://openai.com/index/introducing-gpt-live-1-2/).
- OpenAI’s system card: “may misinterpret what it sees, miss changes in its surroundings, or fail to recognize a dangerous situation in time to warn the user. Users should not rely on the model to continuously monitor their surroundings or alert them to an emergency.” - [System card](https://deploymentsafety.openai.com/gpt-live-1-2).

**Independent evidence:**
- DuplexWorld-Omni (arXiv, 2026-12-09): GPT Live 1 + GPT-6 Astra backend scored **30.1%** on 3-stage task completion (S≥3), **47.2%** p@3, **44.8%** visual-cue handling, **1.43 s** latency, UTMOSv2 **3.04**. The paper’s broader finding: the strongest audio-visual speech systems handle only **15.1–32.6%** of positive visual cues, vs 33.3–49.0% of user audio cues; they “bias towards inaction.” - [arXiv 2612.14354](https://arxiv.org/abs/2612.14354).
- VideoFDB (arXiv, 2026-07-28): “no model achieves simultaneous AV2A gains over its audio-only counterpart on all perception axes… current systems primarily use visual input for explicit visual question answering rather than for robust joint audiovisual…” - [arXiv 2605.30256](https://arxiv.org/html/2605.30256).
- Agora’s independent lab test found GPT-Live’s advantage is jitter reduction, not raw speed; barge-in stop latency regressed ~498 ms - [Agora](https://www.agora.io/en/blog/openai-didnt-publish-gpt-lives-latency-so-we-measured-it/).
- Spanish phone study found GPT-Live’s median advantage over Pipecat (171 ms) had a confidence interval including zero; tool calls added more latency than architecture differences - [arXiv 2611.19118](https://arxiv.org/abs/2611.19118).
- AgentsPulse (2026-12-18) notes **Artificial Analysis had not yet published independent GPT-Live-1.2 scores, TTFA, or hourly cost** - [AgentsPulse](https://agentspulse.github.io/tutorials/gpt-live-1-2/).

### Inferences
- The voice-quality evidence is credible for **turn-taking and interruption handling**: multiple independent harnesses agree GPT-Live is more consistent, even if the median gain is modest. For Ovr, that is a real UX benefit.
- The video-quality evidence is **not yet sufficient** to trust GPT-Live-1.2 alone for Ovr’s core promise (“checks each step before it moves on”). OpenAI’s own admission of false step-completion claims is a direct product risk.
- DuplexWorld-Omni’s low positive-visual-cue handling suggests Ovr should not rely on the live model to proactively notice that a step is done. A separate verification path (pointing model, frame classifier, or explicit user confirmation) is safer.
- The benchmark configurations matter enormously: GPT-Live-1.2’s video scores are with **GPT-6.3 Astra** delegation. Ovr using a smaller backend (e.g., Luna) should expect lower task success.
- The Tau3/TauBanking discrepancies (83.6 vs 86.2; 38.1 vs 32.0) mean the report should cite a range or attribute each figure, not present a single number as definitive.
- Fin’s “order of magnitude fewer hallucinations” is a vendor testimonial and should be labeled as such; it is not independently replicated.

### Gaps
- No independent replication of GPT-Live-1.2’s video benchmarks as of 2026-12-19.
- No benchmark specifically for **step-by-step physical task guidance** (furniture assembly, repairs) with error detection; OpenAI’s examples are qualitative.
- No published **false-completion rate** for video step checking; only the qualitative warning.
- No independent measurement of GPT-Live-1.2’s **visual grounding / coordinate accuracy**; Ovr’s pointing model is separate, but the live model’s ability to say “that’s the right screw” is unquantified.
- No data on performance with **small text, glare, motion blur, low light, or occluded hands** - exactly Ovr’s conditions.
- No independent safety/quality data for the Spanish voices or Spanish-language guidance.

## What are the practical implications for Ovr?

### Takeaway
GPT-Live-1.2 is the best-fit OpenAI model for Ovr’s camera+voice UX, and the pricing is predictable. The architecture is a control-plane relay, not a media relay, and BYOK is possible only with a server-side key. The main risks are **latency expectations**, **video reliability for step checking**, **no ephemeral keys**, and **data-residency gaps for 1.2**.

### Cited Findings
- Ovr’s README already describes the correct GPT-Live WebRTC flow: browser ↔ GPT-Live-1.2 over WebRTC, edge Worker exchanges SDP, key never reaches browser - [Ovr README](/home/francogalfre/Documentos/dev/ovr/README.md).
- OpenAI’s WebRTC guide matches: server exchanges SDP with `POST /v1/live/sessions` using the project key; media travels on negotiated tracks; data channel carries JSON events - [WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).
- GPT-Live has no ephemeral client secrets, so the server must create each session - [Pydantic docs](https://pydantic.dev/docs/ai/realtime/openai/); [TrueFoundry docs](https://www.truefoundry.com/docs/ai-gateway/live-api-webrtc).
- Free-tier OpenAI accounts cannot use GPT-Live (Free = not supported) - [GPT-Live-1 model page](https://developers.openai.com/api/docs/models/gpt-live-1).
- 15-second initialization charge per WebRTC session; standby is $0.02/min - [Cost optimization](https://developers.openai.com/api/docs/guides/voice-latency-cost).
- Data residency lists `gpt-live-1` and `gpt-live-1.1` for US/EU, not `gpt-live-1.2` - [Data residency](https://developers.openai.com/api/docs/guides/data-residency).
- OpenAI warns 1.2 can miss quick movements, misread small text, and falsely claim a step was completed - [GPT-Live-1.2 launch](https://openai.com/index/introducing-gpt-live-1-2/).
- Independent DuplexWorld-Omni finds weak positive-visual-cue handling in current full-duplex systems - [arXiv 2612.14354](https://arxiv.org/abs/2612.14354).

### Inferences
- **Architecture:** keep Ovr’s edge Worker as the session-creation relay. Do not attempt to use Realtime-style ephemeral tokens for GPT-Live. For BYOK, store each user’s key encrypted, decrypt only in the Worker, and never log it. Add per-user auth and rate limits before exposing `/session`.
- **Cost:** budget $0.05/min audio + $0.02/min video + backend tokens. A 10-minute guided repair with 5 minutes of camera is ~$0.60 in voice cost before backend. Use standby for pauses, but close sessions for long idle periods to avoid $0.02/min.
- **Latency:** design the UX for ~1.5–2.5 s to a substantive answer, with immediate acknowledgments (“let me look”) while the backend works. Run speculative lookups from transcript fragments. Provide a local stop/mute button because barge-in stop latency is ~0.5 s worse than older modes.
- **Quality:** use GPT-Live for conversation and camera-aware commentary, but keep step verification separate. Do not let the live model alone declare a step complete; require a pointing/verification model or explicit user confirmation. This aligns with Ovr’s existing “guide checks each step” design, but the check should not be solely GPT-Live’s visual judgment.
- **BYOK:** require a paid OpenAI tier; Free-tier keys will fail. Surface OpenAI org/project key setup clearly. Consider allowing users to choose backend model (Luna for cost, Astra for quality) because video benchmark scores assume Astra.
- **Privacy:** default `store: false`; if Ovr needs recordings for debugging, make it opt-in and disclose 30-day retention. For EU users, verify `gpt-live-1.2` residency before claiming EU-only processing; otherwise use 1.1 (no video) or a non-OpenAI fallback.
- **Model choice:** `gpt-live-1.2` is the only GPT-Live with video. `gpt-live-1.1` is audio-only but may have broader residency coverage. `gpt-live-1` is deprecated (shutdown 2027-06-01) and should not be used for new sessions.

### Gaps
- No official OpenAI statement on **BYOK multi-tenant key handling**; Ovr must design this itself.
- No published **video frame requirements** (resolution/fps) to validate Ovr’s webcam pipeline.
- No independent **GPT-Live-1.2 + Ovr-like task** benchmark; Ovr should run its own evaluation with recorded assembly/repair sessions.
- No official **EU residency for 1.2**; confirm with OpenAI before making contractual claims.
- No published **WebRTC session max duration**; plan for reconnects and test long sessions.
- No official **rate limits for 1.2**; check the org limits page and design queueing/backoff.
- No public **session deletion** endpoint for stored recordings; rely on ZDR or retention expiry.
