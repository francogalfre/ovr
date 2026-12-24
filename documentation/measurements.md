# Measurements

What was measured, how and with which result. The decisions taken from these numbers live in [engineering.md](./engineering.md) under locked decisions.

## Outlines cut on the device

Measured on 2026-12-23 on a 12 core computer, not a phone. The tuning and held out sets now have 17 public domain photos each, with reference polygons and real pointing boxes (`boxes.json`), and each point request asks for one object. The score is intersection over union (IoU) with the reference, higher is better. The parameters below were frozen on the tuning set; the held out set was run afterwards.

With the real pointing boxes:

| | tuning, color cut | tuning, color plus model | held out, color cut | held out, color plus model |
| --- | --- | --- | --- | --- |
| mean IoU of the box alone | 0.550 | 0.550 | 0.620 | 0.620 |
| mean IoU of the outlines drawn | 0.821 | 0.888 | 0.791 | 0.848 |
| runs drawn as a box (of 17) | 0 | 0 | 0 | 0 |
| outlines under 0.6 | 1 | 0 | 2 | 2 |

The color cut takes a GrabCut style single round: color mixtures inside and outside the box, neighbor contrast links and a max flow. A second round with mixtures refitted on the first cut was measured earlier and dropped. The mask is closed (radius 2) and opened (radius 1) at working scale. MediaPipe MagicTouch v1 runs on the device as a prior in the same cut, weighted by 0.5 log odds and clamped between 0.02 and 0.98 (`contour/prior.ts`, `contour/limits.ts`). The color cut alone stood at 0.821 and 0.791; adding the model prior raised them to 0.888 and 0.848, with no boxes in either set. The model is Apache 2.0 (`applications/web/public/segmentation/magic_touch.tflite`, unchanged). The worker starts the model fetch with the first cut and never awaits it: in headless Chrome with the production build and CSP, the first outline answered 177 to 188 ms after the worker command both normally and with the model delayed 8 seconds or blocked with a 404. No key or frame leaves the device.

Self correction cuts again from the tracked ring (or from a doubtful box) on a steady frame, with the same model prior and a trimap band of 0.06 of the object side (at least 2 pixels). It scores the old and new rings with the edge share and model agreement and takes the new outline only when the score is higher by 0.02. The tuning set had 62 starting views and the held out set 64 (real, loose, shifted and tight boxes); all are in the table below, measured with `recut-eval.ts` on the saved masks.

| | tuning | held out |
| --- | --- | --- |
| mean IoU before recut | 0.845 | 0.822 |
| mean IoU after recut, margin 0.02 | 0.857 | 0.830 |
| recuts taken (of starting views) | 21 of 62 | 20 of 64 |
| better by more than 0.02 | 17 | 15 |
| worse by more than 0.02 | 1 | 2 |
| worst change | -0.04 | -0.05 |

Scoring without the model (edge share only, same 0.02 margin) gave 0.852 and 0.828: the model agreement is what makes the comparison useful. Before the model is ready a correction answers that it is pending: that does not count as an attempt and is asked again after a 1000 ms pause, not every 150 ms. A model that fails to load, errors or takes over 700 ms to read reports itself stopped; the client remembers that for the rest of the conversation, so corrections end, sampling stops and new workers run the color cut with no model. A first outline cut has a 1500 ms deadline. A first cut that late kills its worker, turns the model and corrections off for the rest of the conversation, and the following workers cut in color only and ask for no corrections. A correction has its own 5000 ms deadline: one that takes over 1500 ms is still applied if it wins, then ends corrections for the conversation; one that passes 5000 ms is dropped, its worker terminated and corrections end. A new outline asked while a correction has not started goes before it in the worker queue. The controller (`contour/controller.ts`, `contour/attempt.ts`) samples a 64 px wide gray view every 150 ms, asks after 600 ms steady, one request at a time, at most 3 counted attempts per mark, only after the view moves again between failed attempts, and stops once the mark is good, gone, the model stopped, or the camera or conversation ends. A new outline replaces the drawing under the same id, keeps its ink and lifetime, stores a new gray reference from the same frame so tracking registers again, and ignores late tracking answers from the old registration. The renderer eases from the old ring to the new one in 300 ms (`overlay/morph.ts`), resampling both to the same point count; reduced motion jumps. A doubtful box can take the same path (`correctBox`): it is cut again from the box and point with the model prior and scored against the box ring, and becomes an outline only when it wins by the same margin.

A cut is drawn as a box when there is no piece at the point, the main piece has under 75 percent of the mask area, the piece has under 15 percent of the box area, or it spans under 70 percent of the box width or height (`contour/doubt.ts`). A cut with the model prior is also drawn as a box when under 60 percent of its outline has a color edge across it and either its agreement with the prior is under 0.5 or its area is over twice the prior area (`isDoubtfulOutline`). Measured on the tuning set only, this boxed no good outline there; on the held out set run once it boxed 1 of 17 and moved mean IoU from 0.848 to 0.836. On 10 new thin and open photos (polygons drawn before any cut, sources in `~/.cache/ovr/holding/held/sources.tsv`) the first cut was never a blob: 6 became boxes, 4 outlines, mean IoU 0.487 with the prior and 0.428 without it. The old edge check (`contour/support.ts`) was removed in 0eb8a7a: it had turned good held out outlines into boxes, and its own numbers did not justify it.

Earlier on 2026-12-23, on an 11 object subset and the first version of the cut, browser models were compared with the color cut. These are the numbers written before the current sets were completed; keep them separate from the 17 object tables above:

| method | mean IoU | time per object | download | license | needs |
| --- | --- | --- | --- | --- | --- |
| the box alone | 0.51 | none | 0 | | |
| color cut in TypeScript (`applications/web/src/contour`) | 0.65, 0.67 with the box fallback | median 70 ms, max 236 ms | 10 kB | ours | no change |
| EdgeTAM, fp16 encoder | 0.63 | 1.7 s | 44 MB | Apache 2.0 | `wasm-unsafe-eval` |
| MediaPipe MagicTouch v1, cropped to the box | 0.63 | 0.12 s | 18 MB | Apache 2.0 | `wasm-unsafe-eval` |
| MediaPipe MagicTouch v2, cropped to the box | 0.56 | 5.5 s | 45 MB, one file over 25 MiB | Apache 2.0 | `wasm-unsafe-eval` |
| SlimSAM 77, quantized, box as two points | 0.49 | 6 s | 27 MB | Apache 2.0 | `wasm-unsafe-eval` |

Not measured: EdgeSAM (its license does not allow commercial use) and SAM 2.1 tiny (encoder over the 25 MiB asset limit). The download for the chosen model and its runtime is: model `magic_touch.tflite` 6.23 MB raw (5.78 MB gzip -9); MediaPipe wasm runtime 11.15 MB raw (3.28 MB gzip -9, 3.33 MB in the Vite build); loader JS 322 kB raw (77 kB gzip); segmenter worker chunk 149 kB raw (45 kB gzip). None of these are precached by the service worker.

It is not good everywhere: on the earlier tool case subset the hammer and parts of the screwdriver and red pliers become a box because black tools on a black case have no color edge, and some outlines that pass are still wrong (a brass padlock takes in part of the dark background; fork tines merge). The drawn outline keeps the 8 smoothing passes and 3 px gap of `overlay/smooth.ts`.

Speed measured now on the same 12 core computer (Bun, saved model masks, so model inference and worker transfer are excluded): cut from a real box, cut with the model prior, and recut from a tracked ring with scoring, median and maximum in milliseconds:

| set | work | this computer | 25 percent CPU quota (4x) | 17 percent CPU quota (6x) |
| --- | --- | --- | --- | --- |
| tuning | cut, color | 83 / 344 | 319 / 1889 | 586 / 2707 |
| tuning | cut, color plus model | 69 / 177 | 311 / 1091 | 499 / 1604 |
| tuning | recut, color plus model | 180 / 277 | 800 / 1292 | 1199 / 1809 |
| held out | cut, color | 82 / 237 | 314 / 994 | 587 / 1402 |
| held out | cut, color plus model | 72 / 139 | 385 / 781 | 588 / 996 |
| held out | recut, color plus model | 173 / 247 | 793 / 1190 | 1203 / 1697 |

The 4x and 6x rows were taken under a Linux CPU quota with `systemd-run --user --scope -p CPUQuota=25%` and `CPUQuota=17%`, as before; Chrome's CPU throttling does not reach a worker. The 5000 ms correction deadline covers those slow recuts, while a first cut still has 1500 ms. A first cut that is late, failed or doubtful is drawn as a box; a correction that passes its deadline is dropped and leaves the mark as it was.

## Room mode on iPhone

Measured on 2026-12-23. Safari on iPhone has no WebXR. The 8th Wall engine binary 1.0.0 ([docs](https://8thwall.org/docs/engine/overview), [license](https://8thwall.org/docs/engine/license)) tracks the world in the page. Only its public API and what it does from outside were used: the files were not read.

| file | size | gzip | needed |
| --- | --- | --- | --- |
| `xr.js` | 1,036,695 B | 348,341 B | yes |
| `xr-slam.js` | 5,538,007 B | 1,861,458 B | yes |
| `xr-face.js` and `resources/` | over 17 MB together | | no |

Both needed files are under the 25 MiB asset limit. In headless Chrome under our content security policy:

- The only change the policy needs is `'wasm-unsafe-eval'` in `script-src`. Full `'unsafe-eval'` is not needed. The engine also tries to fetch its WebAssembly from `data:` URLs, which `connect-src` refuses; it works anyway, so `data:` is not allowed. It starts no workers.
- With every other host blocked, it requested nothing outside our origin.
- The engine opens the camera itself and there is no documented way to hand it a stream. It opens twice and stops the first, so one stream is live. The app takes that stream from `onCameraStatusChange` and uses it for the preview, the live session and captures. It asks for at least 640 px of width.
- World tracking needs motion events. Without them the pose did not follow a synthetic camera path. With synthetic events the error was 2 to 5 cm over a 1.7 m path in good runs and up to 26 cm in others.
- Main thread time was 6.5 to 12.4 ms per frame on a 12 core computer with a GPU.
- A covered camera reports limited tracking after about 2 s, holds the position and recovers about 1.5 s after.
- The engine's `hitTest` returns feature points with wrong depth. Over 81 placements on a flat table the drift on screen was 12 px median (75th percentile 43 px) with `hitTest` and 5 px (11 px) with a horizontal plane fitted to the world points near the target, which is what the app does.
- `scale: "absolute"` with calm movement never left LIMITED/INITIALIZING in 60 s. With shaken movement it became NORMAL after about 17 s and read 1.91 for a real camera height of 1.35 m, about 1.4 times too large.
- `scale: "responsive"` with the origin height set to the real camera height (1.35 m) read the camera height and motion at about 1.0 (motion ratio 1.00 to 1.05, floor at y = 0, table at y = 0.70 for 0.75 m). Units are meters in a room where the floor is visible. In the desk scene (camera 0.5 m over a 3 m table that fills the view, no floor visible) the engine took the table as ground at y = 0 and stretched units to 2.7 per meter. `absolute` there became NORMAL after about 17 s and read 0.66 m for 0.5 m above the table, about 1.3 times too large.
- The app now sets the responsive origin to 1.35 m and treats units as meters. When the placed surface is within 0.25 units of y = 0 and the view has no raised plane (fewer than 10 points above 35 percent of the camera height), it assumes a phone about 0.5 m over a table and multiplies by 1.35 / 0.5 = 2.7. The size error at placement, relative to the real size, is:

| scene | old rule (first surface at 0.6 m) | new rule |
| --- | --- | --- |
| room, camera 1.35 m over floor, table at 0.75 m, table 1.0 to 1.1 m away | 1.65 to 1.82 times too large (about +80 percent) | about 0 to 5 percent |
| desk, camera 0.5 m over table, 0.55 to 0.63 m away | 0.91 to 1.04 times (about -9 to +4 percent) | about 2.68 measured against 2.70 assumed (within 5 percent) |

The 60 cm assumption is gone. A placed object keeps its `widthInUnits` when the scene scale changes; only the `room` tool `resize` action changes it. `centimeters` is approximate and defaults to 15 cm when missing. The 0.5 m correction makes objects 2.7 times too large on a floor that is the only visible plane, which is the known limit of this rule.

The contact shadow in room screenshots comes from `applications/web/src/solid/node.ts` (`buildContactShadow`), called by `room/node.ts` through `buildSolidNode`; `room/` has no shadow code of its own.

In the whole app, with a simulated provider, a placed object stayed at the same screen position across four loops of the camera path (64 s), also with the camera covered for 6 s in each loop. None of this was run on a phone: tracking with real sensors and a real camera, frame rate, heat, the motion permission prompt and the true size of things are not measured.

## Borders cut on every frame

Measured on 2026-12-23 on the 12 core computer with an AMD Radeon RX 6600, Chrome 148.0.7778.96 headless (`--enable-unsafe-webgpu --enable-features=Vulkan --use-angle=vulkan`), onnxruntime-web 1.31.1. Both the page adapter and `ort.env.webgpu.device` report vendor `amd`, architecture `rdna-2`, `isFallbackAdapter: false`, with `shader-f16` and max buffer 4 GiB. No iPhone or Android was measured.

Eight synthetic clips of 72 to 84 frames (588 frames) were built from public domain or CC0 photos with hand reference polygons: pan 80 px, zoom up to 1.45x, synthetic perspective turn up to 24 degrees, a cut out phone covering up to 40 percent of a mug, a second cut out apple as a look-alike next to the target apple, exposure, contrast, colour, vignette and a moving shadow, horizontal motion blur up to 19 px with gaussian blur, and a synthetic hand holding and covering about half of a pair of keys. The reference mask of every frame is known; occluder and hand are subtracted so the truth is the visible part. These are warps of still photos, not real camera motion. DAVIS is CC BY-NC 4.0, so no recorded clips with masks were added. Baseline is the outline cut plus 2D patch tracker at be73725 (`feature/fitting-outlines` merged in #81): a cut on frame 0 with the MagicTouch prior, then the tracker moves the whole ring; a lost mark is hidden and scores 0.

The verdict is **no go**. EdgeTAM video tracking improved overlap over the current tracker and outline cut (mean IoU 0.850 against 0.732, frames under 0.6 from 145 of 588 to 0 of 588 raw masks, and 71 of 588 after the drawn outline conversion), but it is not correct everywhere (synthetic light clip: raw mask mean 0.628, drawn ring mean 0.576 with 71 frames under 0.6; worst raw frame 0.625, worst drawn ring 0.560) and it cannot replace the on-device cut today: 183 ms median and 201 ms p95 per frame on a desktop RX 6600 is about 5.5 fps before a phone, the WASM fallback is 5046 ms per frame, the Chrome process tree grew to 1.85 GB PSS after session creation (renderer alone 1661 MB), and the 58 MB gzip download includes a 27.42 MiB ORT WebGPU wasm over the 25 MiB Cloudflare asset limit.

| method | IoU mean / worst (all frames) | under 0.6 | time per frame median / p95 | first frame | download raw / gzip -9 | process memory | license and source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| outline cut + 2D tracker, be73725 | 0.732 / 0.000 | 145 of 588 | 0.7 / 4.4 ms | 107 ms median for frame 0 (25 to 133 ms), prior read about 120 ms not included | cut code about 10 kB; MagicTouch 6.2 MB model, 11.2 MB wasm runtime, see above | not measured | ours; MagicTouch Apache-2.0 |
| EdgeTAM video, WebGPU | 0.850 / 0.625; drawn ring 0.864 / 0.560 | 0 of 588; ring 71 of 588 | 182.7 / 201.0 ms | 2.96 s sessions plus frame 0 (3.18 s with 0.22 s local fetch) | 94.16 MB / 60.84 MB (89.8 / 58.0 MiB); models 65.23 MB / 53.68 MB, ORT 28.92 MB / 7.16 MB, glue 5 kB | Chrome tree PSS 192 MB before, 1853 MB after sessions, 1914 MB after all clips; renderer 1661 MB after vision encoder session; GPU memory not readable | EdgeTAM Apache-2.0 (`facebookresearch/EdgeTAM`), ONNX export Apache-2.0 (`jax-image-tools/edgetam-video-onnx` commit 8ca3d3e), glue MIT (`jutsuhq/edgetam-onnx`), onnxruntime-web MIT |
| EdgeTAM video, WASM fallback (pan only) | 0.900 / 0.894 | 0 of 72 | 5046 / 5342 ms | 3.93 s sessions plus frame 0 (4.18 s with 0.25 s local fetch) | 80.17 MB / 57.50 MB (76.45 / 54.84 MiB); runtime wasm 14.16 MiB | Chrome tree PSS 1473 MB after init | same as WebGPU |
| CoWTracker2 | not run | not run | not run | not run | weights 3.9 GB, about 20 GB GPU memory for 100 frames | not run | FAIR Noncommercial Research License: no commercial use of materials or outputs (`facebookresearch/cowtracker2` LICENSE, read 2026-12-23); tracks points, not borders, on recorded clips, README calls release research |

| clip (frames) | baseline IoU mean / worst | baseline under 0.6 | baseline ms median / p95 | EdgeTAM mask IoU mean / worst | mask under 0.6 | EdgeTAM ring IoU mean / worst | ring under 0.6 | EdgeTAM ms median / p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pan (72) | 0.879 / 0.879 | 0 | 0.7 / 1.1 | 0.900 / 0.894 | 0 | 0.898 / 0.891 | 0 | 180.4 / 201.2 |
| zoom (72) | 0.939 / 0.934 | 0 | 0.9 / 1.1 | 0.831 / 0.828 | 0 | 0.941 / 0.938 | 0 | 178.7 / 188.3 |
| turn (72) | 0.922 / 0.843 | 0 | 0.9 / 1.1 | 0.979 / 0.974 | 0 | 0.978 / 0.972 | 0 | 183.8 / 192.4 |
| cover (84) | 0.807 / 0.538 | 10 | 0.7 / 0.9 | 0.847 / 0.830 | 0 | 0.904 / 0.888 | 0 | 184.2 / 196.8 |
| lookalike (72) | 0.928 / 0.921 | 0 | 0.7 / 1.0 | 0.952 / 0.950 | 0 | 0.953 / 0.950 | 0 | 182.9 / 198.2 |
| light (72) | 0.388 / 0.388 | 72 | 0.7 / 1.2 | 0.628 / 0.625 | 0 | 0.576 / 0.560 | 71 | 180.4 / 195.5 |
| blur (72) | 0.706 / 0.000 | 15 | 1.1 / 4.6 | 0.908 / 0.887 | 0 | 0.907 / 0.884 | 0 | 185.5 / 206.7 |
| hand (72) | 0.289 / 0.000 | 48 | 4.4 / 4.7 | 0.757 / 0.732 | 0 | 0.754 / 0.727 | 0 | 187.1 / 214.3 |
| all (588) | 0.732 / 0.000 | 145 | 0.7 / 4.4 | 0.850 / 0.625 | 0 | 0.864 / 0.560 | 71 | 182.7 / 201.0 |

The drawn ring is the EdgeTAM mask traced and simplified to at most 40 points with `contour/trace.ts` and `contour/simplify.ts` (0.1 to 5.4 ms per frame); smoothing the noisy light mask merged with the moving shadow and dropped 71 frames under 0.6, while the same simplification filled inner holes and raised zoom from 0.831 to 0.941 and cover from 0.847 to 0.904. Both raw mask and drawn ring are listed; the model output is the raw mask.

Other candidates, licenses read at source on 2026-12-23: EfficientTAM (Apache-2.0, `yformer/EfficientTAM` LICENSE; `egordm/efficienttam-ti-512` fp32 ONNX is Apache-2.0, total about 76.6 MB, but `memory_attention.onnx` is 27.18 MB = 25.92 MiB over the 25 MiB asset limit) and SAM 2.1 tiny (Apache-2.0, `facebookresearch/sam2` LICENSE; `square-zero-labs/sam2.1-tiny-video-onnx` is Apache-2.0, total about 190 MB, `vision_encoder.onnx` 134.3 MB = 128.1 MiB and `memory_attention.onnx` 32.3 MB = 30.8 MiB over the limit) were not run. Cutie (MIT, `hkchengrex/Cutie` LICENSE) and XMem (MIT, `hkchengrex/XMem` LICENSE) allow commercial use but have no ready browser ONNX video export found and were not run. EdgeSAM is out (license). SAM 3 (`facebookresearch/sam3`, SAM License, 848M parameters, weights 1.7 to 3.2 GB) is too large for a phone; `Rushour0/websam` (MIT code, 2026) uses EdgeTAM Apache-2.0 weights as its default browser tier and lists SAM 3 tracker as opt-in, not run here.

CSP and assets: the current `_headers` (`script-src 'self' 'wasm-unsafe-eval'`) already allows both the WebGPU and WASM pages; the test page ran under the same policy with no other directive and no CSP error, no worker or `'unsafe-eval'` was needed. All four EdgeTAM ONNX files stay under the Cloudflare Workers 25 MiB per-file limit (largest `memory_attention.onnx` 19.95 MiB), but onnxruntime-web 1.31.1's WebGPU runtime `ort-wasm-simd-threaded.asyncify.wasm` is 28.75 MB (27.42 MiB) raw and cannot be uploaded as a static asset; the WASM runtime is 14.16 MiB and fits. Serving a compressed or older runtime or splitting it through a Worker was not measured. The Resize antialias attribute in the export's preprocess graph is not implemented by the WebGPU EP, so the measured page used `preprocess_fast.onnx` (same bilinear resize without antialias; frames upscale 640x480 to 1024, difference not measured) and a small `gate_mask.onnx` to gate the mask by the object score as the model does. The published `mask_decoder.onnx` always picks the best of three masks, even for a box prompt; a single-mask export like transformers uses was not exported or measured.

iPhone, documented only, no speed claimed: WebGPU is enabled by default in Safari 26 on iOS 26 ([WebKit blog](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/), 2025-09-15), and `shader-f16` is supported on Safari 26 ([caniuse](https://caniuse.com/mdn-api_gpusupportedfeatures_feature_shader-f16), [WWDC25](https://developer.apple.com/videos/play/wwdc2025/236/), read 2026-12-23). WebKit bug [301627](https://bugs.webkit.org/show_bug.cgi?id=301627) (WebGPU canvas flicker on iOS 26) was a duplicate of [302711](https://bugs.webkit.org/show_bug.cgi?id=302711), fixed in WebKit and confirmed working in Safari 26.4 on 2026-03-26. WebKit memory reports: WebContent soft limit around 1.5 GB ([277848](https://bugs.webkit.org/show_bug.cgi?id=277848)), iOS often reports 256 MB max buffer ([297475](https://bugs.webkit.org/show_bug.cgi?id=297475)), and `createBuffer` could kill the tab before raising an OOM error ([333438](https://bugs.webkit.org/show_bug.cgi?id=333438), fix landed 2026-12-12). A small test page on the maintainer's phone must measure adapter info and `shader-f16`, first frame including compile, median and p95 per frame on WebGPU, memory or jetsam, and mask IoU on phone camera frames. Not measured here: a real iPhone or Android, a real camera, real model pointing boxes, real hand motion, EfficientTAM, SAM 2.1 tiny, Cutie, XMem, an exact PyTorch parity decoder, GPU VRAM, battery and heat. Raw results and contact sheets every tenth frame are in `~/.cache/ovr/borders/results` and `~/.cache/ovr/borders/shots`; repeat with `bash ~/.cache/ovr/borders/run.sh` (add `fast` to skip the 6 minute WASM pan clip).

## Marks under cover, blur and thin tools

Measured on 2026-12-23 with the eight clips and reference masks in `~/.cache/ovr/borders/clips` (mean IoU with the reference and frames under 0.6):

| clips | before mean / under 0.6 | after mean / under 0.6 |
| --- | --- | --- |
| pan, zoom, turn | 0.879 / 0, 0.939 / 0, 0.922 / 0 | 0.879 / 0, 0.939 / 0, 0.924 / 0 |
| cover, lookalike | 0.807 / 10, 0.928 / 0 | 0.807 / 10, 0.928 / 0 |
| light | 0.388 / 72 | 0.286 / 72 (box) |
| blur, hand | 0.706 / 15, 0.289 / 48 | 0.902 / 0, 0.542 / 48 (visible on all 72) |

The hand clip is visible on all 72 frames after the change (before, it was hidden from frame 30). Its under 0.6 count stays 48 because the reference is the visible part of the object and a rigid whole-object ring covers the hand; even a perfect whole ring scores about 0.55 there. Cover is already at the ceiling of a rigid ring cut at frame 0 (0.807 with 10 under 0.6). Light no longer shows a blob: it falls back to the pointing box, which overlaps less than the blob. A single local main-patch match at 0.9 confidence or more, non-wide and with the previous turn and scale (translation only), keeps the mark, while 0.85 alone does not. Self correction is not requested while fewer than 70 percent of a mark's patches match; skipped checks do not count as attempts and it resumes when matches return. Tracking median per frame with 1, 3 and 6 marks was 0.82, 2.22 and 4.48 ms after the change (0.76, 2.14 and 4.32 ms with the same script before; 0.68, 2.04 and 4.63 ms in the issue).
