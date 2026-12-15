# Physical correlation gate — project owner directive, 15 December 2026

**Priority: best real stationary DMS performance.** Lab improvements are development evidence, not release acceptance. Never accept a change from a lab score alone, substitute mock landmarks for real perception evidence, or average away poor physical results. Keep legitimate UNKNOWN on unobservable/ambiguous frames. This is a prototype validation policy proposal, not an Automotive SPICE assessment or a safety qualification.

## Three distinct evidence levels
1. Lab: real-model replay of rights-cleared videos; virtual camera for adapter tests; mocks for logic only.
2. Reference target: actual Femto Bolt RGB, Mac and supported browser. Benchmark both live input and replay on that same host. Cloud throughput does not predict target throughput.
3. Correlation: authorized simultaneous capture of actual RGB frames and independent stimulus timeline, replay of the same captured frames; compare per-frame/episode results on the same evaluation interval. Exact same evaluated commit, runtime/model digest, input geometry, driver zone, speed policy and calibration protocol. Record backend actually initialized, host, OS/browser, resolution, negotiated cadence, lighting, eyewear, timestamps, dropped frames, overlay. Lossy recording, frame conversion, resampling, virtual-camera looping or clock changes must be documented; unmatched sessions are exploratory only. No raw image or participant information in public GitHub. Capture is a separate opt-in authorized local bench activity, not a change to the default DMS privacy policy.

## Initial correlation acceptance proposal (requires review)
Use at least three paired repeats per scenario, separate development and held-out participants/sessions, independent time-aligned labels; include forward-only, gaze offsets, natural blinks, prolonged closure, second face outside/in zone, occlusion, lighting/pose and distance changes. Separate calibration from evaluation and count failures to calibrate, UNKNOWN and unobserved gaps in full coverage. Do not select or discard inconvenient trials. Baseline and candidate use same corpus; report worst trial, distributions, and paired differences, not just averages.

| Measure | Proposed maximum paired absolute difference | Real-target objective |
|---|---|---|
| UNKNOWN fraction, full evaluated interval | 2 percentage points | 0% avoidable UNKNOWN in nominal calibrated unobstructed scenario |
| Unobserved fraction | 1 percentage point | Report separately; nominal no missing evidence |
| Event recall / precision | 5 percentage points each | Thresholds and minimum sample size to approve; no invented accuracy |
| Matched alert onset error (p95) | 100 ms | Existing warning policy; no missed or wrong critical events |
| Processed FPS (same target hardware/backend only) | 10% relative | >=30 FPS |
| Callback-to-decision p95 (same target hardware/backend only) | 10 ms | <33 ms |
| Capture-to-result latency | Not inferred from replay | Measure independently on physical setup; provisional <=100 ms |

Example: a lab rate of 3% UNKNOWN and physical rate of 50% is a failed correlation, regardless of which is better. A paired difference within tolerance does not itself mean the real-target objectives are achieved. Any missed critical event or incorrect FORWARD when independently labelled unobservable/ambiguous blocks acceptance. For recall/precision, undefined denominators or insufficient event counts cannot pass; forward-only scenarios are scored for coverage and false alarms separately. Thresholds above are proposed engineering screening limits, not statistically demonstrated equivalence. Formal equivalence requires appropriate confidence bounds, sufficient independent samples and approved margins; three repetitions are a minimum engineering check, not statistical proof.

## Gate and escalation
Use tools/correlation_gate.cjs for an initial quantitative check on independently prepared aggregate paired evidence. It validates metadata, real/reference provenance, matched input and configuration declarations, three unique pairs per condition and thresholds per pair. It cannot independently verify truthful metadata, labels, frame correspondence or sample sufficiency; it is not an event alignment adapter. A passing result means SCREEN_PASS_REVIEW_REQUIRED, not acceptance. Missing values are BLOCKED; exceeding a margin or real target is FAIL. No automatic Jira closure. For performance comparisons, use same Mac for live/replay; cloud results are exploratory and cannot close TC-11. Review raw data locally with authorized reviewers; archive aggregate results, version and decision only. For each discrepancy diagnose input/capture, timing, browser/backend, calibration, perception or decision independently. Retest on held-out real data after correction.

Traceability: SCRUM-22/24/43/44/45/53/54/83/84/90/93; R08/R11/R12 and proposed R18–R21/R24. TC-11, TC-12, TC-18 and TC-21 remain open until their actual criteria and review are satisfied. Current evidence: two unmatched Mac exports (93.44% and 31.22% global UNKNOWN; latter 6.29% calibrated, 18.99 FPS, p95 63 ms) cannot establish equivalence or causal improvement. Real inference bench CI is separate.

Follow-up gate hardening: nominal forward-only pairs require total UNKNOWN, avoidable UNKNOWN and unobserved fractions all zero; event scenarios require a separately reviewed absolute recall/precision policy and minimum event count in addition to relative margins. Condition and scenario kind are grouped separately. Synthetic thresholds in the unit tests are fixtures only, not project acceptance targets.

Independent-repeat gate: each condition/kind requires at least three distinct physical capture digests, not merely unique run IDs. Repeated replay of one capture cannot satisfy this count. Physical and replay run IDs must be unique across both roles. The same captures may support distinct explicitly named conditions (for example resolution comparisons), with matched configuration within each pair. The reviewer must still establish that distinct digests are genuinely independent captures, not re-encoded copies.

Replay evidence integrity: the scorer rejects missing/invalid clip duration and malformed, out-of-order or unmatched interruption timestamps instead of silently treating interrupted intervals as observed. Initial pre-frame interruptions and repeated interruptions after the same frame are permitted. These checks protect coverage accounting; they do not prove physical accuracy.
