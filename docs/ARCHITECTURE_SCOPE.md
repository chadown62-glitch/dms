# DMS prototype architecture and operating scope
**Engineering reference baseline:** 50989af17e22408014a1e6a20ffd73e2bd451e3e. V0.3.0. This document describes the implementation at this commit, not a certified system. Changes after this baseline require review.
## Intended use and exclusions (SCRUM-13)
Stationary, authorized desk or simulator demonstration with consenting participants. The prototype observes relative face/eye geometry, not cognitive attention. It can issue experimental visual warnings for continuous or cumulative off-center observations and prolonged bilateral eye closure. Simulated vehicle speed changes the off-center timing profile. Synthetic scenarios, local recorded video and live RGB are mutually exclusive sources. It neither controls nor communicates with a vehicle. No road deployment, ADAS integration, physical gaze angle, drowsiness diagnosis, face identification, measured speed, validated mirror context, infrared/depth processing, or acoustic alarm claims. Model/operating-condition approval and privacy review remain external gates.
## Data flow (SCRUM-15)
```mermaid
flowchart LR
 S[Synthetic observations] --> E[Deterministic Engine]
 C[Authorized live RGB] --> A[Frame clock and lifecycle]
 V[Local recorded video] --> A
 A --> M[MediaPipe Face Landmarker]
 M --> F[Geometry / calibration / classification]
 F --> E
 P[Explicit simulated speed] --> E
 E --> H[State, warning, timers, thresholds]
 E --> L[Bounded JSON transition log]
 F --> Q[Aggregate quality counters]
 Q --> L
```
| Component | Source | Interface |
|---|---|---|
| Input lifecycle | src/app.js | Source epoch; stop releases tracks, model, object URL and scheduled callbacks. Native recorded-video frames, live frame callbacks. |
| Effective frame clock | cameraFrameClock(live) | mediaTime in seconds converted to ms; strict monotonic accepted timestamps; live-only fallback requires advancing presentedFrames and compositor presentationTime or currentTime, sticky per session. Not exposure time. |
| Model | Face Landmarker VIDEO mode CPU delegate | Input video + increasing ms timestamp; 0/1/2 faces; only exactly one face can produce valid features. Runtime 0.10.21 via jsDelivr and float16 model via Google storage. |
| Geometry | features(lm,w,h) | Normalized landmark coordinates → dimensionless pixel-equivalent ratios headX/headY/eyeX/eyeY/openA/openB/eyeDiff; rejects invalid geometry. No angular units. |
| Calibration | CalibrationWindow.update(f,t,faceCount) | >=20 valid samples and >=2000 ms adjacent valid evidence; short rejected intervals excluded, long gaps/loss reset; strict median/range acceptance. User-selected reference, not independently verified forward direction. |
| Observation | classify(f,base) | forward/away/closed/unknown; synthetic-only glance and fault additionally supported by Engine. Gray zones return unknown. |
| Speed | speedPolicy({kmh,atMs},t) | km/h, timestamp in same effective clock, age <=500 ms, supported domain 0–350; synthetic or unavailable only. |
| Decision | Engine.step(obs,t,speedSample) | state/reason, awayMs/closureMs/cumulativeMs, activeWarning, speedStatus/value, effective limits. |
| Interface | src/template.html, show() | State and warning separate, input status, calibration, effective thresholds, approximate inference cadence and diagnostic reason. |
| Evidence | export JSON, tools/evidence_review.cjs | Most recent 100 wall-clock transition events, calibration and session quality aggregate counters; no raw frames/landmarks stored by application. Logs not a full timeline or ground truth. |
## Provisional rule configuration
At 50 km/h: potential 2 s, warning 3 s, critical 5 s; rolling 10 s window with 5 s cumulative limit. Off-center factor anchors: 0 km/h 1.5, 30 km/h 7/6, 50 km/h 1, 90 km/h 2/3, 130 km/h and above 0.5. Linear interpolation and round-to-ms. Missing/invalid speed factor 0.5. Closure 1.5 s, verified forward recovery 0.5 s, max valid frame gap 350 ms independent of speed. Active off-center episode retains strictest encountered factor; cumulative window retains strictest factor from current speed and retained intervals. Thresholds remain provisional.
## Fault response (SCRUM-16 proposal, not approval)
| Fault | Current response | Recovery / residual limitation |
|---|---|---|
| Missing/ambiguous/multiple faces | UNKNOWN, reset continuous evidence; retained warning and valid rolling history | Verified forward evidence >=500 ms clears warning; calibration continuity must be considered. |
| Duplicate frame | Skip callback inference | No evidence fabricated. |
| Backwards/invalid timestamps | FAULT; adapter stops stream | Explicit new session; sensor exposure not measured. |
| Gap >350 ms or wall gap >500 ms | Invalidate calibration, reset continuous evidence, FAULT/UNKNOWN; preserve warning in session | Fresh frames and recalibration. |
| No fresh frames >500 ms | Main-thread watchdog checks every 100 ms; clears stale overlay | Recalibrate; independent watchdog and frozen-content detection not implemented. |
| Device disconnect/mute/error | FAULT, release stream/model | Explicit restart. |
| Page hidden | Stop, FAULT, no background monitoring | Explicit restart. |
| Missing/stale/invalid speed | UNAVAILABLE, strictest threshold | Fresh explicitly sourced sample; real source not implemented. |
| Consent denied | No vision runtime startup | Authorize explicitly or use offline mode. |
| Wrong reference held steadily | May calibrate to wrong direction | User guidance; controlled incorrect-reference tests and approved physical reference needed. |
The scope excludes a guarantee that warning retention survives explicit reset/new sessions. Do not equate any engineering test with automotive safety approval.
## Configuration, build and run
Python 3 for reproducible HTML build and local server; Node 22 for core and offline review tests; Python Playwright/Chromium and ffmpeg for browser verification. Run `python build.py`, `node --test tests/*.test.cjs tools/*.test.cjs`. For authorized camera use, serve loopback-only and open DMS.html. See MAC_LAUNCH.md and CAMERA_BENCH_PROTOCOL.md. Do not bypass device security.
