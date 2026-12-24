# Costs and limits

What a session costs on the user's own key. Every price and limit on this page was read on 2026-12-22 from the linked official page. Session totals are estimates from list prices, not bills: no paid session was measured. Ovr charges nothing and pays nothing.

## Models Ovr calls

| job | Gemini | OpenAI |
| --- | --- | --- |
| Live voice and video | `gemini-live-1` | `gpt-live-1.2`, which delegates tool work to `gpt-6-luna` |
| Pointing and step checks | `gemini-robotics-er-2-preview`, plus `gemini-3.5-flash-lite` when it is slow or fails | `gpt-6-luna` |
| Sketches with no ready drawing | `gemini-helium`, then `gemini-3.5-flash-lite` as rescue | `gpt-6-luna` |

The ids are in `packages/gemini/src/limits.ts` and `packages/openai/src/limits.ts`. Ready drawings and diagrams make no model request.

## Prices

USD. "1M" means one million tokens.

| model | input | output | free tier | source (2026-12-22) |
| --- | --- | --- | --- | --- |
| `gemini-live-1` | text $0.75 / 1M. Audio $3.00 / 1M or $0.005 / min. Image or video $1.00 / 1M or about $0.015 / min at 1 frame per second | text $4.50 / 1M. Audio $12.00 / 1M or $0.018 / min | yes | [Gemini pricing](https://aistudio.google.com/docs/pricing) |
| `gemini-helium` | $1.50 / 1M | $7.50 / 1M, thinking included | yes | [Gemini pricing](https://aistudio.google.com/docs/pricing) |
| `gemini-robotics-er-2-preview` | $1.00 / 1M through 2026-12-31, then $2.00 | $5.00 / 1M, thinking included, then $10.00 from 2027-01-01 | yes | [Gemini pricing](https://aistudio.google.com/docs/pricing), read 2026-12-24 |
| `gemini-3.5-flash-lite` | $0.30 / 1M | $2.50 / 1M, thinking included | yes | [Gemini pricing](https://aistudio.google.com/docs/pricing) |
| `gpt-live-1.2` | $0.05 per active minute, $0.07 while sharing video, $0.02 on standby | included | not found | [model page](https://developers.openai.com/api/docs/models/gpt-live-1.2) |
| `gpt-6-luna` | $0.10 / 1M, cached $0.01 / 1M | $0.50 / 1M | no | [model page](https://developers.openai.com/api/docs/models/gpt-6-luna) |

Billing rules that change the total:

- **Gemini Live charges the whole context again on every turn.** A turn is one user input and its answer. Old audio and video stay in the context and are billed again, up to the configured context size ([Live API best practices](https://aistudio.google.com/docs/live-api/best-practices)). The per minute prices above count each minute once.
- **Gemini Live bills input audio the whole time it listens** (same source).
- **Live Interactions compacts the context on the server** and has no 15 minute or 2 minute cutoff ([Live Interactions](https://aistudio.google.com/docs/live-api/live-interactions)). The size at which it compacts: not found.
- **GPT-Live bills per second of session**, silence included. Creating a WebRTC session bills 15 seconds up front, credited against the session ([cost guide](https://developers.openai.com/api/docs/guides/voice-latency-cost)). Ovr does not configure standby, so a quiet session bills as active.
- **Delegation frames.** GPT-Live can send up to eight camera frames per delegation to `gpt-6-luna`, billed as input tokens ([delegation guide](https://developers.openai.com/api/docs/guides/live-delegation)).

## Rate limits

| model | free tier | paid tier 1 | source (2026-12-22) |
| --- | --- | --- | --- |
| `gemini-live-1` | 5 requests per minute, 65,000 tokens per minute, 20 requests per day, 5 sessions at once | 150 requests per minute, 250,000 tokens per minute, 5,000 requests per day, 100 sessions at once | [Gemini rate limits](https://aistudio.google.com/docs/rate-limits) |
| `gemini-helium` | not found | not found | shown per project in [AI Studio](https://aistudio.google.com/rate-limit) |
| `gemini-robotics-er-2-preview` | not found | not found | same, preview |
| `gemini-3.5-flash-lite` | not found | not found | same |
| `gpt-live-1.2` | not found | not found | [model page](https://developers.openai.com/api/docs/models/gpt-live-1.2) |
| `gpt-6-luna` | not supported | "Build" tier: 5,000 requests per minute, 2,000,000 tokens per minute | [model page](https://developers.openai.com/api/docs/models/gpt-6-luna) |

Gemini limits apply per project, not per key ([rate limits](https://aistudio.google.com/docs/rate-limits)).

## Assumptions

All of these are estimates, chosen to make the arithmetic repeatable.

- The microphone is on for the whole session. Ovr speaks 25% of the time.
- The camera is either on for the whole session or off.
- 3 turns per minute.
- With the camera on: 0.5 pointing calls per minute. With or without it: 1 sketch call every 10 minutes.
- OpenAI: 0.5 delegations per minute, 6,000 input tokens with the camera and 2,000 without, 300 output tokens.
- Pointing: Gemini 1,620 input tokens (1,120 for the image, the default in [media resolution](https://aistudio.google.com/docs/media-resolution), plus 500 of prompt) and 200 output. OpenAI 1,500 input and 200 output; the image token rule for `gpt-6-luna` was not found.
- Sketch: 1,000 input and 2,000 output tokens on both.
- System instructions, tool definitions, transcripts, retries, the sketch rescue call and Luna reasoning above the output figure are not counted.

## One step check

Estimates, not measured. One `check_step` is one request to the pointing model with one frame: about 1,620 input tokens on Gemini and 1,500 on OpenAI (the frame plus the prompt) and 200 output.

- Gemini: 1,620 x $1.00 / 1M + 200 x $5.00 / 1M = $0.0026, plus $0.0010 when the second model also runs.
- OpenAI: 1,500 x $0.10 / 1M + 200 x $0.50 / 1M = $0.00025, plus the delegation that calls the tool, $0.00075 with the camera.

Ten checks cost about $0.03 on Gemini and $0.003 on OpenAI. The session totals below do not include checks, and the live turn that reads the result is billed as any other turn.

## One object search

Estimates from list prices, not measured. One `find` call makes at most 6 pointing requests, and no more than 15 are made in any 30 seconds, so a session that keeps searching can reach 30 a minute. A still camera makes 2 in a full call.

- Gemini: 1 to 6 requests, $0.0026 each, or $0.0036 when the second model also runs for one (it counts against the 6): at most $0.016 per call and $0.047 for 3 calls.
- OpenAI: 1 to 6 x $0.00025 = $0.00025 to $0.0015 per call, at most $0.0045 for 3 calls, plus one delegation per call, $0.00075 with the camera.

A request still in flight when the call ends is billed. Free tier limits for the pointing models were not found, so how soon a search meets them is unknown. The session totals below do not include searches.

## One photo read

Estimates from list prices, not measured. One `read_photo` is one request to the reading model with one frame of up to 1920 pixels wide.

- Gemini, `gemini-helium`: about 1,800 input tokens (1,120 for the image plus the prompt) and 1,500 output with thinking. 1,800 x $1.50 / 1M + 1,500 x $7.50 / 1M = about $0.014. A failed first attempt adds one `gemini-3.5-flash-lite` request, about $0.004.
- OpenAI, `gpt-6-luna`: assuming 2,500 input tokens and 800 output, 2,500 x $0.10 / 1M + 800 x $0.50 / 1M = about $0.001. The image token rule was not found. A failed first attempt is sent once more.

Drawing step 1 may add one pointing call. The session totals below do not include photo reads.

## Gemini, paid tier

Per minute, counting each minute once:

- Camera off: $0.005 audio in + 25% x $0.018 audio out = $0.0095.
- Camera on: $0.0095 + $0.015 video = $0.0245.

Calls outside the live session:

- Pointing: 1,620 x $1.00 / 1M + 200 x $5.00 / 1M = $0.0026. The second model, when it also runs, adds $0.0010 and is not counted below.
- Sketch: 1,000 x $1.50 / 1M + 2,000 x $7.50 / 1M = $0.0165.

The **low** figure counts each minute once. The **high** figure bills the whole history again on each of the 3 turns per minute, with no caching and no compaction, capped at the 131,072 input tokens of the [model](https://aistudio.google.com/docs/models/gemini-live-1). A real bill should fall between them. Where is not known: cached tokens are discounted 95% and the compaction size is not published.

Tokens per minute, from the prices above: 1,667 of input audio, 375 of Ovr's own audio kept as history (25% x 1,500) and 15,000 of video. Turn `k` happens at minute `k / 3` and bills that much history as input: `min(k / 3 x tokens per minute, 131,072)`, at $3.00 / 1M for audio and $1.00 / 1M for video. The high figure is the sum over all turns plus $0.0045 per minute of audio out.

| session | live, low to high | calls | total estimate |
| --- | --- | --- | --- |
| 5 min, camera off | $0.05 to $0.27 | $0.01 | $0.06 to $0.28 |
| 5 min, camera on | $0.12 to $0.87 | $0.01 | $0.14 to $0.88 |
| 10 min, camera off | $0.10 to $0.99 | $0.02 | $0.11 to $1.01 |
| 10 min, camera on | $0.25 to $3.13 | $0.03 | $0.27 to $3.16 |
| 30 min, camera off | $0.29 to $8.50 | $0.05 | $0.33 to $8.55 |
| 30 min, camera on | $0.74 to $12.96 | $0.09 | $0.82 to $13.05 |

Totals are added before rounding. Calls: minutes / 10 sketches x $0.0165, plus minutes x 0.5 x $0.0026 with the camera on, at the price through 2026-12-31.

## Gemini, free tier

$0. The limit is quota, not money: 20 live requests per day and 65,000 tokens per minute. With full history, a long camera session can pass 65,000 tokens in one turn, so it may be throttled. That is a calculation, not observed. Free tier content is used to improve Google's products, see [security.md](./security.md).

## OpenAI

Live session: minutes x $0.05, or x $0.07 with the camera. Backend calls:

- Delegation with camera: 6,000 x $0.10 / 1M + 300 x $0.50 / 1M = $0.00075. Without: $0.00035.
- Pointing: 1,500 x $0.10 / 1M + 200 x $0.50 / 1M = $0.00025.
- Sketch: 1,000 x $0.10 / 1M + 2,000 x $0.50 / 1M = $0.0011.

| session | live | calls (estimate) | total estimate |
| --- | --- | --- | --- |
| 5 min, camera off | 5 x $0.05 = $0.25 | under $0.01 | $0.25 |
| 5 min, camera on | 5 x $0.07 = $0.35 | under $0.01 | $0.35 |
| 10 min, camera off | 10 x $0.05 = $0.50 | under $0.01 | $0.50 |
| 10 min, camera on | 10 x $0.07 = $0.70 | $0.01 | $0.71 |
| 30 min, camera off | 30 x $0.05 = $1.50 | $0.01 | $1.51 |
| 30 min, camera on | 30 x $0.07 = $2.10 | $0.02 | $2.12 |

## Defaults and labels

Recommendation: keep Gemini as the preselected provider, because it has a free tier, and say what that tier does with the data before the first session.

| provider | label, Spanish | label, English |
| --- | --- | --- |
| Gemini | Gemini (tiene plan gratuito) | Gemini (has a free tier) |
| OpenAI | OpenAI (se paga por minuto) | OpenAI (paid per minute) |

The notice the home screen and options sheet show is described in [security.md](./security.md#notice-before-the-first-session).

## Not verified

- No session total was compared with a provider bill.
- How often Gemini Live compacts, and how much a real session re-bills.
- Token counts of real pointing, sketch and delegation calls.
