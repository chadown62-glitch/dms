# Driver Monitoring System — V0.3.0
Experimental, stationary desk/simulator demonstration only. **Not a validated automotive safety system. Never use while driving.** No vehicle control or assertion of cognitive attention.

## Run
Open DMS.html in a compatible browser. Offline simulation needs no account, camera, administrator rights or network. Select a scenario and run it, or use manual observations and simulated speed.
For camera testing, use a supported secure browser context and authorized hardware with consenting participants. The runtime and model downloads require explicit consent. Real vision accuracy, Femto Bolt compatibility and Safari compatibility have not been established. If available, serve locally using `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://localhost:8000/DMS.html. No security bypasses.

## Develop
- `src/core.js`: deterministic rule engine, geometric proxies, calibration and simulated scenarios.
- `src/app.js`: input adapters, UI, lifecycle.
- `src/template.html`: dashboard.
- `python build.py`: regenerate DMS.html.
- `node --test tests/*.test.cjs`: core regression tests.
- `docs/REQUIREMENTS.md`: provisional requirements; `docs/TRACEABILITY.md`: work-item mapping.

## Boundaries
Live vision uses MediaPipe Tasks Vision 0.10.21 via jsDelivr and Face Landmarker via Google storage. External runtime is not audited; no intentional image upload or storage. Simulated speed only. No real gaze ground truth, real vehicle speed, measured performance, mirror context, acoustic warnings or safety compliance demonstrated. Forward gaze does not establish attention. Keep private records, personal data and recordings out of the public repository.

## Change control
Use Jira work-item keys in branches and PRs. Record affected requirements, verification evidence and limitations. Do not mark requirements accepted without review. Core tests and build reproducibility are checked by CI; hardware and vision tests require independent evidence.
