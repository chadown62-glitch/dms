# RC1 closure dossier — 15 December 2026
Candidate: 18176ed93081dcc4e4bb55a51543f182b99b6b8e; fingerprint ea5920e180bd9a0aa724967e7b26e3e94d574a4a. Objective: 100% legitimately resolved work, not an administrative green dashboard. All 59 open issues categorized once below; this is a work plan and review packet, not approval. No scope or acceptance criteria are silently removed.

Exact candidate CI at inspection: four document/metric workflows PASS; Windows/Linux and browser/mutation PASS, macOS queued (49557010706); real-model functional and resolution jobs PASS, backend dependency install failed HTTP 403 (49557010693), failed-job retry requested. No merge or release approval yet.

## Software evidence ready for supervisor review — 9 tickets
Gate G1/G2. Review provisional policy and exact-version automated evidence. Approve only after full CI disposition; no physical perception claim.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-57 | En cours | R02 — Sustained distraction warning |
| SCRUM-58 | En cours | R03 — Cumulative distraction warning |
| SCRUM-60 | En cours | R05 — Unknown observation and timestamp faults |
| SCRUM-62 | En cours | R07 — Warning retention and recovery |
| SCRUM-65 | En cours | R10 — Readable state and export |
| SCRUM-68 | En cours | R13 — Non-increasing speed-dependent thresholds |
| SCRUM-69 | En cours | R14 — Preserve distraction evidence during speed changes |
| SCRUM-70 | En cours | R15 — Invalid or stale vehicle speed |
| SCRUM-71 | En cours | R16 — Speed provenance and effective limits |

## Architecture and acceptance decisions — 4 tickets
Gate G1. Supervisor disposition of baseline requirements and fault/recovery policies. Decision engine verification available; approval not recorded.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-5 | En cours | EP-01 — DMS System requirements and architecture |
| SCRUM-8 | En cours | EP-04 — DMS Distraction decision engine |
| SCRUM-14 | En cours | US-01.2 — Review and approve requirements baseline |
| SCRUM-16 | En cours | US-01.4 — Approve fault and degraded-mode policies |

## Physical acquisition, calibration and performance — 13 tickets
Gate G3. Authorized stationary Mac/Femto Bolt campaign; TC-11/18–21; independently timed blinks/closures, incorrect calibration, disconnects, stalls; three paired native/480 runs with actual camera metadata and fingerprint.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-6 | En cours | EP-02 — DMS Camera and hardware integration |
| SCRUM-21 | En cours | US-02.4 — Camera diagnostics |
| SCRUM-43 | En cours | US-07.3 — Performance testing |
| SCRUM-56 | En cours | R01 — Interchangeable input sources |
| SCRUM-59 | En cours | R04 — Prolonged eye closure |
| SCRUM-61 | En cours | R06 — Frame timing and stream stalls |
| SCRUM-63 | En cours | R08 — Stable calibration |
| SCRUM-66 | En cours | R11 — Pipeline performance |
| SCRUM-83 | En cours | TC-11 — Target-platform throughput and latency benchmark |
| SCRUM-90 | En cours | TC-18 — Femto Bolt RGB acquisition on supported host |
| SCRUM-91 | En cours | TC-19 — Real blink and closure perception |
| SCRUM-92 | En cours | TC-20 — Physical stream fault injection |
| SCRUM-93 | En cours | TC-21 — Real forward-gaze calibration |

## Independent perception and environment evaluation — 10 tickets
Gate G4. Authorized, independently labelled held-out participants; true pose angles require reference apparatus; measure recall/precision, false alerts/hour, unknown and delay. No fabricated ground truth.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-7 | En cours | EP-03 — DMS Driver perception |
| SCRUM-22 | En cours | US-03.1 — Facial tracking |
| SCRUM-23 | À faire | US-03.2 — Head orientation |
| SCRUM-24 | En cours | US-03.3 — Eye gaze estimation |
| SCRUM-27 | En cours | US-03.6 — Environmental robustness |
| SCRUM-44 | En cours | US-07.4 — Detection accuracy |
| SCRUM-53 | En cours | Prepare independent labelled video test set |
| SCRUM-54 | En cours | Measure event-level detection metrics |
| SCRUM-67 | En cours | R12 — Detection quality metrics |
| SCRUM-84 | À faire | TC-12 — Independent event-level accuracy evaluation |

## Actual speed interface — 4 tickets
Gate G1/G3. Recommend explicit deferral from stationary prototype or provide authorized simulator/vehicle interface and validate TC-17. Simulated speed is not measured speed.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-9 | En cours | EP-05 — DMS Speed-adaptive monitoring |
| SCRUM-36 | À faire | US-05.4 — Real speed acquisition |
| SCRUM-72 | À faire | R17 — Authorized real speed acquisition |
| SCRUM-89 | À faire | TC-17 — Authorized measured-speed interface validation |

## HMI and system release — 4 tickets
Gate G2–G5. Exact candidate full CI, target usability and physical acceptance, independent review, dependency/privacy review and release decision.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-10 | En cours | EP-06 — DMS Human-machine interface |
| SCRUM-11 | En cours | EP-07 — DMS Verification and validation |
| SCRUM-12 | En cours | EP-08 — DMS Privacy, deployment and documentation |
| SCRUM-45 | En cours | US-07.5 — Physical validation |

## Privacy and dependencies — 4 tickets
Gate G5. Inspect actual approved network/storage behavior, exact dependency licenses and acquisition path; obtain participant consent and reviewer disposition.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-46 | En cours | US-08.1 — Data privacy |
| SCRUM-47 | En cours | US-08.2 — External dependencies |
| SCRUM-64 | En cours | R09 — Local privacy and download consent |
| SCRUM-94 | En cours | TC-22 — External runtime privacy and dependency review |

## Proposed scope extensions — 7 tickets
Gate G1. Review separately; recommend deferral of claims/features not verified in stationary RC1. Record ACCEPT/REVISE/DEFER/REJECT by supervisor with date. Deferred is not passed.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-95 | À faire | R18 — PROPOSED — Head-pose estimation accuracy |
| SCRUM-96 | À faire | R19 — PROPOSED — Eye-gaze estimation accuracy |
| SCRUM-97 | À faire | R20 — PROPOSED — Normal driving glance classification |
| SCRUM-98 | À faire | R21 — PROPOSED — Environmental operating conditions |
| SCRUM-99 | À faire | R22 — PROPOSED — Audible warning behavior |
| SCRUM-100 | À faire | R23 — PROPOSED — Independent system watchdog |
| SCRUM-101 | À faire | R24 — PROPOSED — Target hardware and OS compatibility |

## Generic issues outside defined DMS backlog — 4 tickets
Gate Owner. Confirm actual scope or explicitly authorize cancellation/archive; do not pretend completed.

| Ticket | Current status | Acceptance subject |
|---|---|---|
| SCRUM-1 | À faire | Task 1 |
| SCRUM-2 | En cours | Task 2 |
| SCRUM-3 | En cours | Task 3 |
| SCRUM-4 | À faire | Subtask 2.1 |

## Approval decisions required
- Supervisor: accept/revise provisional R01–R17 individually. See ASPICE_REQUIREMENTS_PLAN.md and RC1_FAULT_POLICY_REVIEW.md. For R17 recommend defer from this stationary prototype, not claim tested.
- Proposed R18–R24: record explicit scope decision per item, not automatic acceptance. See PROPOSED_GAPS_REVIEW.md.
- Owner: determine scope or cancellation of four generic tasks.
- Bench operator and independent reviewer: run approved physical/labelled campaigns, review actual metrics and correlation. A failed gate stays open.
- Privacy reviewer: approve runtime and authorized data use.

## Closure order
1. Resolve exact candidate CI and review software-only evidence; supervisor approves relevant requirements/policies.
2. Perform paired physical runs, physical fault and closure tests; record exact fingerprint and conditions.
3. Independently evaluate labelled data and correlation; correct defects.
4. Review privacy, remaining scope and release; close only supported issues or explicitly approved cancellations/deferments with truthful disposition. Update tracker; do not convert unresolved tests into PASS.
