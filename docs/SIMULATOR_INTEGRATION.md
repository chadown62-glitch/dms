# Stationary simulator integrated engineering preview — 16 Dec 2026

**Not a qualified automotive system. Stationary demonstration only.** PR #30 remains stacked on RC1 PR #29.
This revision adds an original software-rendered 3D vehicle mesh, a separate lane supervision policy, visual alerts,
opt-in synthesized audio with bounded gain, a same-origin camera/replay bridge, a restricted localhost launcher,
and source-tagged JSON export. Existing attention logic remains independent and retains its critical/closure priorities.
Camera gaze is still a relative geometric proxy; the operator must commission direction mapping and obtain independent labels.
No default camera startup, frame or audio export, public-road claim, or mirror-clearance claim.

| Jira | Implementation / evidence | Remaining gate |
|---|---|---|
| 111–114 / TC-24–25 | Endless road, bounded core, software 3D vehicle mesh, intent/crossing clock; original 11 tests pass. | Inspect visual continuity and frame cadence with actual camera over 30 wall-clock minutes. |
| 115–116 / TC-26–27 | directionalProxy + LaneSupervisor; stable direction check, wrong-side/stale/unknown rejection; 100 scripted crossings. | Physical directional labels, timing policy approval, nuisance and ergonomic review. No normal-glance suppression of critical or baseline distraction. |
| 117–119 / TC-28 | Dashboard text with priority, optional Web Audio and bounded gain, debounce; deterministic sound-policy test. | Actual acoustic audibility, usability, human-factor approval. |
| 120–121 / TC-29 | same-origin provenance bridge, measured presentation/callback clock mapping, simulated speed freshness, JSON evidence. Unit tests and browser regression in CI. | Real camera/replay pairing and target performance. |
| 122 / TC-30 | Stationary bench procedure below. | Physical camera, independent labels, operator and supervisor review. |

## Local evidence and release gates
The native Node run executed 24 tests (11 foundation + 13 supervision) with no failures, including 90,000 updates over 30 simulated minutes and 100 alternating correctly checked/missed crossings.
This is logic evidence, not 30 minutes of wall-clock camera/render endurance. Browser CI must pass on the final head.
The local environment lacks a runnable Chromium binary; the candidate a79cb7d6 passed the deterministic and Chromium simulator jobs in GitHub run 49744932770. Local baseline + simulator regression: 138/138. The evidence-review harness initially failed because it did not provide the new bridge callback; the patched harness verifies invalidation and all 10 tests passed locally. The subsequent head must rerun CI. Browser bridge fixture tests are not actual camera acquisition.
Existing baseline gates, approved real speed source, independently labelled recordings and actual Femto Bolt validation remain open.

## One stationary acceptance sequence
1. Download/extract the whole branch ZIP, run Launch_Simulator.command or the localhost command in README. Confirm paused, 3 lanes, no camera/network request in synthetic mode.
2. Start, select left gaze for at least 0.3 s, click Left; repeat right with forward gaze and confirm directional alert; check boundary/cancel/pause/reset and export.
3. Enable sound deliberately at low volume; confirm short single warning and mute. Test prolonged closure and critical as separate scenarios.
4. Choose Live camera, consent to download, select camera, start, forward calibrate. Establish raw direction mapping with observed left and right head/gaze movement before testing.
5. Collect independent event labels for both sides, correct/missed/wrong/stale/unknown and closures. Record host, camera, codec/clock, FPS and callback p95, false warnings/hour, availability and event metrics.
6. Stop or disconnect camera and confirm no valid directional check; respect explicit consent and keep any raw recordings private. Export logs and inspect source and event IDs. No public-road use.

## Exact-code candidate ddc4f52 — CI and disposition
- GitHub simulator run 49745214175: deterministic and Chromium PASS, including injected same-origin camera fixture.
- DMS verification run 49745214172: Ubuntu, macOS, Windows, browser and mutation verification PASS.
- Evidence review 49745214062, labelled evaluation 49745214171, pipeline metrics 49745214169 and stage documentation 49745214026: PASS.
- Real inference bench 49745214167: backend comparison failed in experimental AUTO/GPU (2/3 static portrait controls; median 3.57 FPS and 228.85 ms p95 on successful controls); CPU passed 3/3 controls (median 14.78 FPS, 38.9 ms callback p95). Do not represent the partial report as a target-camera benchmark, full CI pass or approved requirement. Keep CPU as reference and retain this failure.
- SCRUM-113 (controls) and SCRUM-117 (dashboard software) moved to Done with exact-code simulator CI evidence. Draft R25–R29, physical TC-30 and remaining acceptance gates remain open.
