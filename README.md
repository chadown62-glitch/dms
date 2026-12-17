# DMS Studio — V0.4.0 RC1
Experimental, stationary desk/simulator demonstration only. **Not a validated automotive safety system. Never use while driving.** No vehicle control or assertion of cognitive attention.

## Run
Open DMS.html in a compatible browser. Offline simulation needs no account, camera, administrator rights or network. Select a scenario and run it, or use manual observations and simulated speed.
For camera testing, use a supported secure browser context and authorized hardware with consenting participants. The runtime and model downloads require explicit consent. An operator stationary smoke test demonstrated Femto Bolt RGB acquisition, facial landmark tracking and calibration in Safari using an experimental presentation clock. This is not a hardware qualification or proof of vision accuracy. If available, serve locally using `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://localhost:8000/DMS.html. No security bypasses. See `docs/MAC_LAUNCH.md` for the one-click launcher and approved manual fallback.

## Release candidate and target test
RC1 consolidates the UNKNOWN diagnostics, real-inference bench and tracking reliability changes. It is an integrated stationary prototype candidate, not an accepted automotive release. CPU and native resolution remain reference defaults; the 480 px experimental full-frame profile has demonstrated lower callback latency in three matched cloud portrait matrices and passed controlled stress, occlusion and multi-face tests. Use CPU/480 for the paired target test, without changing speed or camera settings between runs. GPU/AUTO are experimental; repeated cloud failures remain documented. The export includes a deterministic build fingerprint for source-level provenance (not a security signature or commit SHA). See [release checklist](docs/RELEASE_CANDIDATE.md) and [physical correlation gate](docs/PHYSICAL_CORRELATION_GATE.md).

## Develop
- `src/core.js`: deterministic rule engine, geometric proxies, calibration and simulated scenarios.
- `src/app.js`: input adapters, UI, lifecycle.
- `src/template.html`: dashboard.
- `python build.py`: regenerate DMS.html.
- `node --test tests/*.test.cjs`: core regression tests.
- `docs/REQUIREMENTS.md`: provisional requirements; `docs/TRACEABILITY.md`: work-item mapping.

## Boundaries
Live vision uses MediaPipe Tasks Vision 0.10.21 via jsDelivr and Face Landmarker via Google storage. External runtime is not audited; no intentional image upload or storage. Simulated speed only. No real gaze ground truth, real vehicle speed, validated target performance, mirror context, acoustic warnings or safety compliance demonstrated. Forward gaze does not establish attention. Keep private records, personal data and recordings out of the public repository.

## Change control
Use Jira work-item keys in branches and PRs. Record affected requirements, verification evidence and limitations. Do not mark requirements accepted without review. Core tests and build reproducibility are checked by CI; hardware and vision tests require independent evidence.

### Camera preflight (SCRUM-18 / SCRUM-19)
In an approved secure context, use **List cameras**, choose a device, then **Probe camera**. This explicitly requests video access without an external model, checks three distinct decoded frames and releases the stream. Device labels can be withheld before permission; selecting a device requests that exact browser-visible ID, without silently falling back. This is a local connectivity check, not Femto Bolt qualification, latency measurement or vision validation. Device identifiers are not exported. A human must still record the actual hardware/OS/browser configuration and execute TC-18 on the bench.

### External runtime and consent
See [privacy/dependency review](docs/PRIVACY_DEPENDENCY_REVIEW.md). Vendor documents local input processing and possible API metrics; live traffic and exact artifact licenses remain unverified. Withdraw consent by unchecking the checkbox to stop vision; in-flight downloads may finish.

## Integrated simulator preview (SCRUM-111–121)
For a stationary demo, double-click `Launch_Simulator.command` on macOS, or use
`python3 -m http.server 8000 --bind 127.0.0.1` from the extracted project
and open http://localhost:8000/Simulator.html. The Mac launcher serves only the allowlisted UI assets.
The page starts paused, synthetic gaze selected and sound off. The **Connect camera** button is at the top, beside the source selector. It opens the dedicated camera panel next to the road; the camera remains off until you explicitly click Probe camera or Start camera. Choose the device, approve the model download, click Start camera, then Calibrate forward. For offline simulation, select a gaze zone, start, then
use left/right, up/down and Escape. To test real perception choose Live camera, use the embedded
DMS controls to consent, start the camera, calibrate forward, and actively commission the raw left/right
mapping while stationary. Select Local replay for local video. Do not mix simulated and camera evidence.
The provisional 2 s / 200 ms policy checks directional proxies at lane crossing. It does not certify
mirror-check accuracy or blind-spot clearance. Sound and real-camera behavior need physical acceptance.
The warning panel and directional observation cards are above the road. Distinct opt-in synthesized sounds can be previewed while paused; a volume slider limits software gain but does not measure sound level. Export context includes bounded alert transitions and scheduling attempts (not proof of physical audibility). See [integration evidence and remaining gates](docs/SIMULATOR_INTEGRATION.md).

### Stationary validation sequence
Launch the simulator with `bash Launch_Simulator.command`. In **Stationary validation**, run the eight offline checks while paused. Choose **Connect camera**, select the authorized device, approve runtime download, start and calibrate forward. In the camera panel open **Guided gaze / visibility sample**, select Look left, Record sample, settle and hold; repeat Look right. Confirm a suggested mapping on the simulator only if it matches the intended direction (otherwise manually verify it or leave it uncommissioned). Mapping is discarded when the camera epoch/calibration changes or observations become stale. Test audio at low volume while paused, then exercise the simulated maneuvers and fault/recovery cases. Export both camera report and simulator context. See docs/SIMULATOR_INTEGRATION.md. This is a stationary prototype, not a road-safety system.

### Cockpit, landscape and graphics budget
The original procedural cockpit includes speed indicator, illustrative mirrors, steering wheel, lane display and a small cached mesh view. Road markings, shoulders, guardrail, posts and Mediterranean-inspired terrain recycle over the existing 1,200 m phase; there are no external scene assets or new rendering dependencies.

**Graphics → Auto (camera friendly)** is the default: 960 × 540 at a 30 FPS visual cap in synthetic mode, and 768 × 432 at a 20 FPS visual cap for camera or video replay. Balanced and Eco can also be chosen manually. This changes only the simulator visualization, not the camera inference resolution, observation cadence, speed policy or alert thresholds. A paused, unchanged scene is not redrawn. The visual mirrors are illustrative and cannot establish actual blind-spot clearance.

### Unlimited simulated speed, stunt sequence and camera view

The stationary simulator starts at 50 km/h. Hold **↑** for progressive sport-car acceleration; the automatic 7-speed dual-clutch gearbox shifts through the gears, with gear and engine RPM shown on the digital dashboard. Hold **↓** to brake. There is no software speed limiter; engine power, gearing and aerodynamic drag shape the simulated speed. At the first crossing of 500 km/h, the resettable cinematic passes a stylized train, drifts, deploys visual wings and takes off into a persistent airborne scene. Use the **Third-person view** button or press **V** to switch between cockpit and third-person views; the stunt automatically switches to third-person and Reset returns to cockpit view. Speed, train and flight are illustrative stationary-simulation data only, not a physical driving or flight model.


### Garage and car customization
Open **Garage** in the simulator menu to select a coupe, hypercar, grand tourer or rally body and customize paint, wheel color/design, ride height, rear aero, livery and underbody glow. Changes preview live, carry into the third-person driving scene, and save in this browser on this device. **Reset build** restores the default. These are original lightweight procedural visual presets, not licensed car models or mechanical setup claims.
