# DMS Studio 0.4.0 RC1 — consolidated delivery candidate
15 December 2026. **Stationary internship demonstration only.** Consolidates all changes on PRs #27–29. This is a release candidate, not a production or safety-qualified release. Main remains unchanged until exact-head CI and review gates are met. Preserve historical failure evidence. Build fingerprint: `0538c0f664f7bee3de4d42f2be8b95de1b2d8cbb` (Git blob SHA-1 of generated HTML with fingerprint marker before substitution; deterministic source identifier, not a cryptographic signature or exact Git commit).

## Delivered
- Diagnostic UNKNOWN reasons and calibrated/full-coverage durations; strict rejection of missing or ambiguous observations.
- Bounded calibration recovery with fresh evidence, bilateral eyelid-only evidence, spatial return check, stale inference guard.
- Full-frame native/480/360 profiles, CPU reference, experimental GPU/AUTO, optional landmarks.
- Real-model replay/virtual-camera bench, independent-labelled replay scorer and physical correlation screen.
- Studio navigation and grouped camera/calibration, performance settings, diagnostic/export and synthetic validation controls.
- Export version/fingerprint, actual input sizes and backend, calibration and pipeline evidence.

## Verified earlier evidence (not RC1 physical acceptance)
Three matched cloud portrait resolution matrices, 27/27 functional controls, zero calibrated UNKNOWN on static portrait. Native -> 480: 20.37 -> 29.66 FPS (37.4 -> 21.4 ms p95), 14.03 -> 25.36 (58.2 -> 28.6), 27.19 -> 29.11 (29.6 -> 19.0). Run 49554057751: 480 transformed-portrait stress, occlusion and multiface controls succeeded; GPU/AUTO 0/3 (two failed calibration, one insufficient forward). Cloud performance is not a Mac result. Latest engine test harness prior to RC1: 112/112; verify native CI on exact RC1.

## Final acceptance checklist
- [ ] Exact candidate CI (build reproduction, Node, browser, mutations, labelled evaluation, metrics, workbook, actual-model controls); experimental backend failures visible and disposition reviewed.
- [ ] Physical Mac/Femto Bolt RGB: approved stationarity, identify source, browser/OS, input settings, candidate fingerprint. Run three 60-second paired native/480 sessions at CPU, same camera position/lighting, overlay off; independently record labels and gaps, include calibration failures and all observed time.
- [ ] Nominal physical tracking: 0% avoidable UNKNOWN in independently labelled unobstructed forward interval, >=30 processed FPS, callback p95 <33 ms proposed; true sensor latency separate.
- [ ] Physical faults, natural closure, gaze, lighting, movement, glasses, multi-person checks and independent labels. No false FORWARD when unobservable, no missed critical event in campaign.
- [ ] Physical/replay correlation from approved same-frame capture and target configuration; use docs/PHYSICAL_CORRELATION_GATE.md.
- [ ] Supervisor disposition of R01–R17, R18–R24, policy and actual speed interface scope; privacy/runtime review, explicit deferred scope if agreed.
- [ ] Record signed-off evidence and update Jira/workbook, then approve release. No automotive or public-road use.

## Local launch (separate checkout; no overwrite of earlier local edits)
```sh
cd ~/Downloads
git clone --single-branch -b perception/tracking-reliability-20261215 https://github.com/chadown62-glitch/dms.git DMS-RC1
cd DMS-RC1
python3 -m http.server 8001 --bind 127.0.0.1
```
Open http://localhost:8001/DMS.html. Use a fresh directory, or update an existing RC1 checkout with git pull --ff-only. Stop any previous server first. Select CPU and native or 480 before starting. Export per run. Do not upload personal footage to public GitHub.

## Consolidation status
PR #29 now targets main and includes the ancestor histories of PRs #27 and #28. Do not merge the earlier PRs separately. Prior head f6d0d3f real-inference workflow 49555637726 completed all three jobs successfully; earlier GPU failures remain documented. RC1 application commit 3eb140d has four PR documentation/metric workflows green and Windows/Linux core checks passed; exact browser, macOS and real-inference checks still pending at inspection. Jira snapshot: 47 done, 44 in progress, 15 to do. Environmental robustness and detection accuracy moved to in progress based on development of bench evidence, not acceptance. No new requirement closed. The code fingerprint is unchanged by documentation updates.

Sprint B: current fingerprint supersedes the earlier candidate fingerprint. Geometry-only dropout now checks spatial consistency on return; prior model and physical evidence is historical and must be repeated for the new build. No new physical results claimed.
