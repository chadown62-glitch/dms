# DMS Studio 0.4.0 RC1 — consolidated delivery candidate
15 December 2026. **Stationary internship demonstration only.** Consolidates all changes on PRs #27–29. This is a release candidate, not a production or safety-qualified release. Main remains unchanged until exact-head CI and review gates are met. Preserve historical failure evidence. Build fingerprint: `ea5920e180bd9a0aa724967e7b26e3e94d574a4a` (Git blob SHA-1 of generated HTML with fingerprint marker before substitution; deterministic source identifier, not a cryptographic signature or exact Git commit).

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

## Local launch
```sh
cd ~/Downloads/DMS-V2
git pull --ff-only
python3 -m http.server 8001 --bind 127.0.0.1
```
If DMS-V2 is the earlier audit branch, switch to `perception/tracking-reliability-20261215` first using `git fetch origin && git switch --track origin/perception/tracking-reliability-20261215` (or switch to existing local branch). Use http://localhost:8001/DMS.html. Do not overwrite local edits. Select CPU and native or 480 before starting. Export per run. Do not upload personal footage to public GitHub.
