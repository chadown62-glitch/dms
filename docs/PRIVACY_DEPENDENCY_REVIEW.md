# External dependencies and privacy review — 15 December 2026
Scope: R09 / SCRUM-46, SCRUM-47, TC-22 (SCRUM-94). Static application review of 433ca9ebab7c46b6ef7c0606c42f9b971aa122d4; prototype only. No live external traffic captured and no legal/organizational approval asserted.

## Inventory and acquisition
| Component | Pinned source / version | Purpose | Status |
|---|---|---|---|
| MediaPipe Tasks Vision JS | https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs | Face landmark API | Upstream project Apache-2.0; exact distributed artifact and notices to verify |
| MediaPipe WASM | https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm/ | Browser execution | Exact selected binary/glue and license notices to verify |
| Face Landmarker task | https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task | Face geometry model | Exact bundle license/redistribution and hash not confirmed |
| Playwright | 1.57.0 (requirements-dev.txt) | Development verification only | Not part of runtime |
| Node/Python/Chromium/ffmpeg | CI workflow versions/configuration | Build/test only | Not shipped in DMS.html |

References checked 15 Dec 2026:
- https://developers.google.com/edge/mediapipe/solutions/tasks — vendor describes local input processing and transmission of API performance/usage metrics; informed consent required where applicable. This is general vendor guidance, not an observed network trace for version 0.10.21.
- https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js — documented acquisition through package/CDN plus compatible model.
- https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE — upstream Apache-2.0 text; does not by itself establish the specific model artifact's terms.
- https://www.npmjs.com/package/@mediapipe/tasks-vision — package listing; exact version metadata/notice still to be checked.

## Static data-flow review
- Simulation/manual and camera probe do not load external model/runtime. Camera probe requests video only, releases the stream on completion/failure. CI uses offline mocks.
- Vision start checks consent before loading the SDK, WASM and model. The candidate UI explicitly describes possible vendor metrics. Withdrawal stops the current vision attempt or session, invalidates the epoch and releases tracks/model; an already initiated download or external telemetry request cannot be recalled.
- Application processes a video element synchronously through detectForVideo, draws landmarks to an in-memory canvas and exports diagnostic JSON (state, timing, aggregate counters, no raw image/landmark coordinates/device identifier). Browser cache, external code behavior and live network payloads not independently inspected. JSON is potentially sensitive behavioral data; keep it private.
- No intentional image upload, analytics endpoint or persistent image storage in the reviewed application source. This does not establish zero traffic from the imported third-party runtime.
- Proposed acquisition path: versioned vendor URLs only after explicit authorization and consent; no model redistribution pending artifact license review. No bypass of corporate network policies.

## Remaining TC-22 checks (authorized stationary setup, no confidential footage)
1. Record exact application commit, browser/version and runtime/model version; use an authorized fresh browser profile.
2. With developer-tools Network logging, verify offline simulation and probe; then exercise denied consent and authorized vision startup. Record request destinations, methods, types and whether any image/video/landmark payload is present. Distinguish vendor metrics, downloads and browser-generated requests. Inspect storage/cache and exported JSON without sharing private payloads.
3. Withdraw consent while loading/active; confirm local camera access ends and no further inference. Record outstanding external requests separately.
4. Obtain exact SDK/WASM and model hashes and applicable license/notice terms from approved artifacts; document approved acquisition, handling and update procedure.
5. Record reviewer decision, consent/authorization and approved retention scope privately. Keep only redacted result summaries in public GitHub.
Verdict: PARTIAL STATIC REVIEW / live TC-22 NOT RUN / approval pending. No claim of zero telemetry, full licensing clearance or completed participant consent.
