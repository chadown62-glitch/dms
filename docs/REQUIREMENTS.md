# DMS-REQ-0.3 — Provisional requirements

Pending review. Experimental thresholds, not certified safety limits. This public snapshot contains only prototype requirements. No confidential design material or participant data.

| ID | Shall | Verification |
|---|---|---|
| R01 | Separate synthetic, local video and camera sources; identify source in logs | UI simulation/export; physical camera/video integration |
| R02 | Warn after speed-adaptive thresholds (3 s warning, 2 s potential, 5 s critical at 50 km/h) | Exact boundary tests across sample rates |
| R03 | Warn on speed-adaptive cumulative off-center evidence within 10 s (5 s at 50 km/h) | Repeated glances, window expiry |
| R04 | Detect prolonged eye closure proxy after 1.5 s; ignore ordinary short blinks as distraction | Synthetic scenarios; real perception evaluation pending |
| R05 | Unknown on missing/ambiguous observation; reset continuous evidence only, retain verified rolling evidence and unresolved warning; fault on nonmonotonic timestamps | Core and UI tests |
| R06 | Do not count frame gaps >350 ms; detect stream stalls; use video timestamps and frame callbacks | Core gap test; hardware disconnect/stall scenarios |
| R07 | Retain warning until 0.5 s consecutive forward evidence; tracking loss/fault supersedes observation state but does not erase unresolved warning within session | Recovery tests |
| R08 | Require stable 20+ samples over >=2 s of actual video time for calibration in UI; reject outliers | Synthetic feature unit tests; real camera calibration |
| R09 | Do not intentionally upload/store images; require explicit external download consent | UI network request test offline; review external code |
| R10 | Provide readable state, timers, event reasons and JSON export | Chromium harness |
| R11 | 30 FPS and <=100 ms per-frame pipeline latency proposed | Hardware benchmark |
| R12 | Measure event recall, precision, false alerts/hour, unknown time, detection delay | Independent annotated dataset + real stationary participants |
| R13 | Warning, potential, critical and cumulative time limits shall be non-increasing with speed, with specified profile anchors | Speed profile and boundary tests |
| R14 | Speed changes shall not reset continuous evidence; retain strictest continuous-episode limit during deceleration | Acceleration, deceleration and randomized tests |
| R15 | Missing, invalid or stale speed shall be flagged and use strictest profile | Invalid and stale input tests |
| R16 | Clearly label simulated speed, show effective limits and export speed evidence with state changes | Speed UI and JSON export tests |
| R17 | Real speed input shall be sourced from authorized vehicle or simulator interface with validated units, freshness and synchronization before deployment | Hardware integration, timestamp and fault tests |

R18–R24 are proposed gaps, not baseline requirements. No formal acceptance is asserted.
