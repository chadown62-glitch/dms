# DMS — Internship demonstration pack
Engineering prototype, stationary only. No public-road operation or automotive safety qualification.

## Demonstration objective
Show the system engineering chain from input and perception to deterministic decisions, diagnostics, evidence and traceability. The audience should be able to reproduce the offline demonstration without a camera or network. Live perception is an optional authorized bench exercise, not a condition for the offline presentation.

## Reproduction
Baseline commit: 413a95cd7d3bc59ea55eb2aa04708b085018fc33. Download the pinned ZIP and extract. Open DMS.html in a supported browser for the offline synthetic scenarios. For the live camera, follow MAC_LAUNCH.md with approved local Python 3 and loopback server, obtain explicit consent for the model downloads and remain stationary. Do not select a synthetic scenario during live acquisition; the modes are exclusive. Stop before changing tabs. Do not circumvent Gatekeeper or organizational permissions.

## Five-minute presentation
1. Explain scope, sources, face-landmark relative geometry, calibration and simulated speed; show ARCHITECTURE_SCOPE.md.
2. In Synthetic test mode, run Forward, Sustained off-center gaze, Prolonged eye closure, Warning recovery and High speed at 130 km/h. Each expected state is displayed by the scenario runner. No camera used in these steps.
3. Run manual synthetic off-center observation with simulated 30 km/h; switch to 130 km/h and show the threshold change. Explain that the speed is not measured vehicle data.
4. Export JSON and show source, warning, reason, timestamp and timer snapshots. Do not upload private logs or footage. A transition export is bounded and not an independent accuracy dataset.
5. If authorized and hardware is available, start Femto Bolt RGB, wait for the presentation clock diagnostic, calibrate facing the intended forward reference and show live visual proxy states. If unavailable, explicitly say so and keep the offline demonstration. Stop/release camera afterwards.

## Actual executed engineering evidence
All 15 scripted scenarios were replayed against the exact production Engine from the baseline with 100 ms timestamps and the same scenario loop as the app. Results below are synthetic core replay, not real perception.

| Scenario | Expected | Observed | Result |
|---|---|---|---|
| Forward | FORWARD | FORWARD | PASS |
| Brief mirror glance (simulated context) | FORWARD | FORWARD | PASS |
| Sustained off-center gaze | DISTRACTED | DISTRACTED | PASS |
| Prolonged off-center gaze | CRITICAL | CRITICAL | PASS |
| Repeated short glances | DISTRACTED | DISTRACTED | PASS |
| Brief blink | FORWARD | FORWARD | PASS |
| Prolonged eye closure | EYE_CLOSURE | EYE_CLOSURE | PASS |
| Face lost during warning | UNKNOWN | UNKNOWN | PASS |
| Camera failure | FAULT | FAULT | PASS |
| Warning recovery | FORWARD | FORWARD | PASS |
| Low speed: 30 km/h, 3 seconds away | POTENTIAL | POTENTIAL | PASS |
| High speed: 130 km/h, 2 seconds away | DISTRACTED | DISTRACTED | PASS |
| Acceleration during distraction: 30 to 130 km/h | DISTRACTED | DISTRACTED | PASS |
| Deceleration cannot relax ongoing distraction | DISTRACTED | DISTRACTED | PASS |
| Missing speed: strict fallback | DISTRACTED | DISTRACTED | PASS |

Previously recorded 14 Dec operator smoke: Femto Bolt RGB on Safari; approximate displayed inference rates 25.6–30.3 FPS; calibration 51 accepted samples over 2021 ms; forward, distraction, critical and recovery states observed. One retained export covered 24.79 s, about 14.95% UNKNOWN duration estimate; speed unavailable and no independent ground truth. These are earlier bench observations, not a repeat test of the current commit. See VERIFICATION_REVIEW_2026-12-14.md.

## What the internship project demonstrates
Requirements traceability, architecture and interface definitions, state machine, timing/fault handling, simulated speed policy, reproducible tests, CI and evidence discipline. Outstanding: actual gaze and eye closure accuracy, independently labelled recordings, controlled throughput and capture latency, supported hardware qualification, live dependency/privacy review and supervisor dispositions. Do not claim a certified system or actual attention inference.
