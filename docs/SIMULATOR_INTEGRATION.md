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

## Candidate 8b019e2 — visual review and deep bug hunt
- Simulator verification 49746096028 passed its deterministic and Chromium jobs, including opt-in audio controls, source control visibility, clock and bridge fixture. Synthetic warning screenshot artifact 16973718316 visually reviewed after fixing the elevated vehicle camera. Generic low-poly vehicle and schematic cockpit, not a production visual model.
- Local native suite 150/150 (140 core + simulator, 10 evidence review). Independent seeded simulation: 100,000 observations, 3,542 crossings, 513 verified checks and 3,029 missed checks, zero oracle divergences and 128 bounded event records. No physical gaze accuracy claim.
- SCRUM-112 software story closed after visual inspection and simulator CI. 112, 113 and 117 are software-closed; TC-24 physical rendering endurance, all draft requirement approvals and TC-30 remain open.
- Runtime candidate for operator stationary test: 8b019e2f8b4b8038d1ae79f2c966178caa8f7f62. Use CPU reference; earlier experimental AUTO/GPU failure remains unresolved. Current full DMS/real inference CI results tracked on PR #30.


## Camera setup usability correction (operator feedback, 16 Dec 2026)
The original perception source dropdown was below the road and the real camera controls were buried inside a nested full DMS page. The operator could not find a camera connection control. This is a usability defect, not evidence of physical camera incompatibility.
- Dedicated top-level Connect camera button; compact, side-by-side camera/control panel with direct native device listing, probe, explicit external-model consent, Start camera, Calibrate forward, Stop/reset, status, preview and report export.
- Synthetic remains the no-camera default. Selecting camera opens setup only, not hardware. Switching to replay/synthetic replaces the embedded session and resets direction commissioning. Hardware access still needs localhost/HTTPS and browser permission.
- Standalone DMS layout and inference/rule engine are unchanged; embedded layout reuses the actual controls.
- Verification: the 26 local simulator tests and loopback delivery check passed; browser coverage now includes first-screen discoverability, source switches, consent gate and emulated-device probe. Physical Femto Bolt and live model calibration remain separate gates; do not mark them passed from emulated video.

## Warning HMI and audio usability refinement
- The main warning, priority label, recommended action, observation availability, and independently labelled left/right recent-check status are now above the road. Controls (start/pause, lane changes, cancel, reset/export) are positioned before the scene, with clear disabled states. Camera mapping is visible on the adjacent driving dashboard without pushing the native connection controls down; the raw image-direction proxy is shown separately from the mapped direction and is not evidence of blind-spot clearance.
- The existing provisional attention and lane thresholds and relative alert priority are unchanged. The presentation distinguishes lane preview from a missed check at crossing; a concurrent directional warning stays visible even when the primary warning is a higher-priority fault or distraction. Pause has an explicit inactive presentation and never generates a warning tone.
- Distinct synthesized tone patterns for lane preview, missed lane check, attention, distraction, critical, closure and unavailable; higher-priority escalation or transition from preview to missed check can interrupt debounce. Otherwise transitions are debounced and identical alerts do not repeat; repeated tracking-loss sounds across flickering observations have an additional 3-second cooldown without suppressing their visual warnings. Visual alerts remain active when sound is off, blocked or muted. Opt-in bounded volume (software amplitude only, not a sound-level guarantee); a labelled sound preview is allowed only while paused.
- Export remains backward compatible with the context-2 schema; additive bounded alertTimeline and audioEvidence record presentation changes and tone scheduling (not audibility), with test versus alert source distinguished. No raw image/audio data.
- Verification: 30/30 local simulator tests, including prior seeded oracle and new distinct tone/priority, paused/reset, debounce and transition history tests; loopback launcher check passed. Chromium checks expanded for first-screen controls, phase history, camera raw direction, opt-in Web Audio scheduling and emulated camera preflight. Physical audibility, ergonomics and gaze-direction accuracy remain open.

### Exact-code verification — 97691fb (16 Dec 2026)
- The initial browser run caught a discoverability regression (Start camera moved below the first screen); the corrected revision moved direction mapping to the adjacent driver dashboard. Simulator verification [49768578497](https://github.com/chadown62-glitch/dms/actions/runs/49768578497) passed both jobs; evidence artifact 16983917067 was visually reviewed (warning, camera layout, camera setup).
- Baseline DMS verification 49768578371, labelled evidence evaluation 49768578617, pipeline metrics 49768578416, stage documentation 49768578678, and offline evidence review 49768578403 passed. Real inference bench 49768578450 was still running when recorded. Keep the prior experimental AUTO/GPU failure visible.
- TC-28/29 obtain partial software evidence, not proof of actual speaker sound, usability or independent gaze direction. TC-30 remains not executed. The fault-tone recurrence cooldown of 3 seconds is a provisional HMI choice, not a validated acoustic threshold. The standalone perception engine and bundled DMS page were unchanged by this HMI iteration.

## 16 Dec 2026 — final stationary commissioning and validation sprint
- Each accepted camera/replay bridge observation carries the current camera epoch and successful forward-calibration ID. A changed epoch, calibration ID, stale or invalid stream clears the operator's direction mapping and prior directional evidence. Two complete self-reported left/right guided samples from the same calibration can recommend an image-coordinate mapping only when they show opposite directions for at least 2.4 of 3 measured seconds each. The operator must explicitly confirm; no automatic credit or independent accuracy claim.
- The standalone vision adapter renders frame results and sends exactly one bridge observation for each processed frame, including UNKNOWN while still calibrated; asynchronous faults publish unavailable. The 350 ms stream freshness gate and original gaze/distraction thresholds remain unchanged.
- The stationary validation panel includes an isolated eight-case offline self-check (correct/wrong side, UNKNOWN, closure, expiry, priority, sound-disabled and calibration change) plus a single physical-session checklist. Context export includes self-check and direction-commissioning provenance; no raw data.
- The previous exact-head suite 97693fc had six successful workflows (DMS, simulator, documentation, metrics, labelled evaluation, offline evidence review). Real inference bench 49771689577 failed the experimental AUTO/GPU comparison (CPU 3/3 controls; AUTO 0/3) and one 480 px stress coverage gate (>2% unobserved scale duration). Native CPU positive, negative, occlusion, stress and multi-face controls passed on that run. Preserve these failures; do not lower or bypass comparison criteria. Native CPU is the stationary release reference; alternative profiles remain experimental.
- Local candidate native regression 206/206; loopback launcher and compiled page checks pass. Browser tests include new calibrated-session mapping, reset, invalidation and offline check display/export. Physical usability, audio, independently labelled direction, 30 wall-clock minutes and supervisor disposition remain open.

### Exact-code verification — 783fb414 (16 Dec 2026)
- Six workflows PASS, including [DMS verification 49797223977](https://github.com/chadown62-glitch/dms/actions/runs/49797223977) (three OS cores, browser and mutation), [Simulator verification 49797223706](https://github.com/chadown62-glitch/dms/actions/runs/49797223706) (deterministic and Chromium) and four documentation/evidence/metric workflows.
- [Real inference 49797223601](https://github.com/chadown62-glitch/dms/actions/runs/49797223601) FAIL: CPU/native portrait backend comparison 3/3, AUTO 0/3; static input resolution comparison PASS, native negative, portrait, occlusion and multiface controls PASS, but 480 px brightness stress exceeded 2% unobserved duration. Native CPU remains the reference, not a physical validation. Do not waive failed gates.
- Software stories SCRUM-118 and SCRUM-120 closed with evidence; TC-28/29/30 and automotive qualification are not closed. Project snapshot: 52/130 DMS work items Done; 59 In Progress, 19 To Do (four generic items excluded).

## 16 Dec 2026 — lightweight visual and menu refinement
- New original procedural Mediterranean-inspired ridges, distant buildings, cached tree sprites, shoulders, pavement wear, lane markings and guardrail; all moving roadside positions are recycled from the existing 1,200 m phase. Lane geometry and vehicle maneuver logic are unchanged.
- Original left-hand drive cockpit, layered dashboard, steering wheel, large speed gauge, indicator/mirror cues, lane screen and cached 3D vehicle thumbnails. Mirrors are illustrative only. No external images, network requests, web fonts or rendering packages added to the application.
- Simplified navigation to drive, audio, validation and standalone diagnostics; explicit camera connection remains at the top. Auto graphics uses 960 × 540 / 30 FPS visual cap for synthetic mode and 768 × 432 / 20 FPS for camera or replay; manual Balanced/Eco override does not reset perception or simulation. Seven bounded canvas caches, unchanged paused scene skipped; warning/observation processing stays on its existing clock. Avoid unnecessary DOM mutations; telemetry refresh remains 100 ms.
- Local runtime Canvas timing proxy (240 measured draws per profile, 30 warmup, no camera or browser compositor): Balanced median 3.70 ms / p95 20.09 ms; Eco median 3.27 ms / p95 4.82 ms. These are not measured Mac FPS or real camera performance. Visual raster area is 36% smaller in Eco; cap is 20 instead of 30 draws/s. Actual target endurance remains required.
- 210/210 local native regressions, including four added visual profile / scheduler / phase / bounded cache checks; loopback launcher PASS. Chromium suite expanded for mode switch, camera-friendly default and preservation of directional commissioning. Exact-head browser CI is required; physical verification remains open.

### Exact-code verification — cc295fc (16 Dec 2026)
- [Simulator verification 49801017731](https://github.com/chadown62-glitch/dms/actions/runs/49801017731) PASS, deterministic and Chromium jobs. [Screenshot artifact 17001665158](https://github.com/chadown62-glitch/dms/actions/runs/49801017731/artifacts/17001665158) verified and desktop dashboard, camera layout and mobile layout visually inspected.
- Stage documentation 49801017620, labelled evaluation 49801017744, pipeline metrics 49801017603 and offline evidence review 49801017573 PASS; DMS 49801017732 and real inference 49801017572 were pending at recording. Earlier failed alternative inference gates remain open.
- No new physical camera, 30-minute endurance or human-factors qualification performed. Jira SCRUM-111/112/119/128 updated with software evidence, no acceptance status change.

## 16 Dec 2026 — cockpit, road material and driving-first layout pass
- Original dashboard refinements: layered instrument hood, leather/satin material grain, wiper/bonnet detail, sculpted steering wheel, vent louvers, mirrors with illustrative views, and higher-contrast instrumentation. All fixed details are baked into the existing cockpit canvas.
- Cached landscape: atmospheric sky/clouds, layered shaded ridges, terraced meadows, textured ground, stones/vegetation and detailed village clusters. World-space road shoulders, rail highlights and seams remain projected from the existing lane geometry. Balanced-only decorative verge strokes follow the recycled 1,200 m phase; Eco omits these strokes. No assets, network dependencies or additional cached canvases.
- Compact camera bar, grouped driving/session controls, active menu anchor, lower visual chrome, and clear stationary/illustrative-mirror label. No camera, warning, clock or calibration policy change; Auto remains Balanced 960×540 / 30 draw/s for synthetic and Eco 768×432 / 20 draw/s for camera/replay.
- 210/210 native tests, loopback launcher PASS. Local Canvas raster timing proxy (240 measured draws, 30 warmup): Balanced median 2.42 ms / p95 15.02 ms; Eco median 1.71 ms / p95 4.51 ms. Seven cached surfaces, no additional cache allocation. Timing is local, not a physical Mac FPS or real camera measurement. Browser test extended for menu anchors, viewport fit and horizontal overflow; exact-head CI pending.

## 16 Dec 2026 — simulated high-speed handling and aircraft pass
- Simulator-only speed model: 50 km/h start, 400 km/h ceiling, tapered throttle response, speed-squared aerodynamic drag while coasting, and stronger bounded braking at higher speeds. No vehicle actuation or camera-policy code change.
- Lane-change progress uses a smooth ease curve and a duration fixed when the maneuver begins: 1.2 seconds at or below 50 km/h, scaling to 2.0 seconds at 400 km/h. The crossing event includes duration and a timestamp estimate using that duration.
- At the first simulated arrival at 400 km/h, one session-scoped, 6.2-second aircraft overtake starts. It moves through approach, overtaking and receding phases, then appears smaller in the right illustrative mirror. Reset permits a new run. Overtake events are exported additively in the existing simulator context schema.
- The speed gauge and HUD show the 400 km/h ceiling. During the sequence, the HUD and scene label it as simulation. The DMS speed bridge receives the existing simulated speed value; no real road-speed claim is made.
- Added deterministic checks for tapered acceleration, drag, braking, ceiling, maneuver duration, crossing timing, cinematic phase/event uniqueness and reset. Browser smoke now exercises holding throttle through 400 km/h and verifies the aircraft pass and exported events. Local browser binary unavailable; exact-head Chromium workflow required before closing.


### Exact-head verification — fb0dae6 (16 Dec 2026)
- Simulator verification [49813496014](https://github.com/chadown62-glitch/dms/actions/runs/49813496014) passed deterministic and Chromium jobs. Browser coverage held throttle through 400 km/h, verified the aircraft pass phase and event export, then verified the completed pass and exactly one pass event. Native core/supervision suite passed 40/40 locally.
- Physical Femto Bolt commissioning, actual road-speed input, vehicle dynamics, human-factors review and real aircraft-relative performance remain outside this stationary illustrative simulation and are not claimed as validated.


## 16 Dec 2026 — 500 km/h stunt sequence and third-person view
- Simulation cap raised to 500 km/h, with the same bounded acceleration model and lane policy timing derived from the configured ceiling.
- At 500 km/h, one resettable cinematic plays: the car passes a stylized train, drifts, unfolds visual wings, takes off and stays in an airborne scene state. Each phase is exported as bounded simulator events. Reset rearms the sequence.
- Added a cockpit / third-person view toggle button and V shortcut. The stunt automatically enters third-person for visibility; resetting returns the camera to cockpit.
- This is an illustrative stationary-game animation only. Wings are visual, with no aerodynamic, flight, vehicle-control or real train interaction model. No DMS camera policy changes.
- Added deterministic phase, uniqueness and reset coverage plus browser checks for the view toggle, top-speed trigger, train pass and persistent airborne state.


## Garage customization
- Added a Garage menu and interactive preview with four procedural body presets, paint and wheel colors, multi-spoke/aero/rally wheel styles, ride-height adjustment, rear spoiler/track wing, stripe liveries and underbody lighting.
- Build settings persist in local browser storage, restore across reloads, can be reset, and feed the third-person rendered vehicle. No external models or assets were added.
- Browser checks cover each control, persistence state, preview rendering and reset. Presets are visual only and do not claim changes to vehicle handling or real automotive fitment.


## 17 Dec 2026 — unlimited high-power simulated acceleration
- Removed the simulator's hard speed clamp. Virtual throttle now applies 240,000 km/h per second (10,000× the prior 24 km/h/s base acceleration); the independent 500 km/h stunt trigger remains a one-shot threshold crossing.
- Simulator snapshots label the top speed as unlimited. The HUD groups large speed values and the canvas gauge saturates visually without affecting the reported number. Unthrottled drag remains bounded; braking is increased correspondingly.
- Deterministic and browser tests verify unbounded increase past 6,000,000 km/h, no configured maximum, and that the 500 km/h stunt still runs once and ends airborne. DMS validation deliberately rejects such unrealistic values as vehicle speed; this feature is confined to the virtual visualization.
- No physical vehicle or flight behavior is represented.


## 17 Dec 2026 — sports-car acceleration and automatic transmission
- Replaced the prior exaggerated throttle with a progressive response, a seven-speed automatic dual-clutch sport gearbox, short shift interruptions, a torque curve, engine RPM, braking and speed-dependent aerodynamic drag.
- Added a digital dashboard with gear, tachometer and redline cues to both the page telemetry and cockpit display. Gear-shift events and current gear/RPM are included in simulator context exports.
- There is no programmed speed limiter or hard upper-speed clamp. The speed curve follows the simulated engine, gearing and aerodynamic drag; the 500 km/h train/drift/flight trigger remains in place for this fictional high-performance vehicle.
- Added deterministic checks for throttle ramp, seven-gear progression, RPM and the absence of a configured speed ceiling; browser smoke checks the dashboard and 500 km/h cinematic. The feature remains a stationary visual simulator, not measured vehicle dynamics.
