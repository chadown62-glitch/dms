# Physical functional smoke test — Mac / Femto Bolt — 15 December 2026

**Evidence type:** operator self-report supplied in project conversation. Not independent validation. Exact application SHA, macOS/browser versions, camera firmware/SDK, simulated speed setting and raw JSON export not provided. Previous instructions directed testing main and simulated 50 km/h; actual settings not confirmed. No recordings or participant identifiers included.

| ID | Operator-reported stimulus | Reported result | Jira references |
|---|---|---|---|
| MAC-01 | Forward gaze 10 s | PASS | SCRUM-93, SCRUM-24 |
| MAC-02 | Left gaze 4 s | PASS | SCRUM-24 |
| MAC-03 | Right gaze 4 s | PASS | SCRUM-24 |
| MAC-04 | Downward gaze 6 s | PASS | SCRUM-24 |
| MAC-05 | Natural blink | PASS | SCRUM-91 |
| MAC-06 | Eyes closed 2 s | PASS | SCRUM-91 |
| MAC-07 | Forward gaze recovery 1 s | PASS | SCRUM-79 |
| MAC-08 | Face covered by hand | PASS | SCRUM-22, SCRUM-92 |
| MAC-09 | Out of camera field 3 s | PASS | SCRUM-92, SCRUM-93 |
| MAC-10 | Camera unplugged | PASS | SCRUM-21, SCRUM-92 |
| MAC-11 | Reconnected and restarted | PASS | SCRUM-90, SCRUM-92 |
| MAC-12 | Continuous operation 60 s | PASS | SCRUM-90, SCRUM-43 |

12/12 reported passes; no failures reported. No actual state-transition timestamps, per-case repeats, accuracy, FPS, latency or independent annotations supplied. Do not equate this with TC-18–21 complete acceptance, R01/R04/R06/R08 approval or safety certification. Stationary prototype only.

## Remaining evidence
- Confirm tested commit, platform/browser and actual selected camera; collect approved local JSON for acquisition/calibration/metrics, with private data excluded from public repository.
- Repeat labelled blink, gaze and closure stimuli across authorized environmental conditions; quantify recall/precision and false alerts per hour using independently annotated sessions.
- Test frozen content with advancing timestamps separately; unplug/reconnect does not establish this diagnostic.
- Verify calibration samples/duration and off-center reference rejection limitations. Record observed states and unresolved warning after recovery.
- Benchmark three 60 s runs; processing latency is not capture-to-result latency.

PR #25 was merged separately after all five PR and push workflows passed. It is not claimed to have been physically tested in this session.
