# Proposed gaps R18–R24 — engineering review for supervisor (SCRUM-55)
No proposed gap is promoted or approved in this review. A threshold without approved use-case definition and validation is not a safety requirement.
| ID | Engineering recommendation | Verification to agree | Current blocker |
|---|---|---|---|
| R18 / SCRUM-95 | Defer calibrated yaw/pitch/roll accuracy claim; current 2D ratios only. Define pose range, angular error limits, confidence and reference equipment. | Labelled pose fixture/independent ground truth, error distribution by pose. | No angular reference or approved target. |
| R19 / SCRUM-96 | Define forward and off-center gaze zones and tolerated errors before claiming gaze accuracy. | Independent gaze targets, held-out participants, eyewear and angle strata; recall/precision/availability. | No approved dataset or target. |
| R20 / SCRUM-97 | Keep mirror/instrument context synthetic-only until authorized driving context exists; avoid calling off-center gaze unsafe automatically. | Labelled glance context and false-warning rate by maneuver. | No context interface or approved policy. |
| R21 / SCRUM-98 | Define operating envelope: illumination, eyewear, seating, camera location and occlusion. | Condition-stratified tests with supported/excluded cases. | Representative authorized test setup required. |
| R22 / SCRUM-99 | Review opt-in audible warning design separately; visual alerts exist. Do not claim automotive audibility or human-factor validation. | Distinct warning/fault signals, escalation, mute, nuisance and operator consent checks. | Supervisor needs to specify intended behavior. |
| R23 / SCRUM-100 | Independent watchdog separate from main-thread JS; include frozen content diagnostics with explicit uncertainty. | Inject blocked model/UI, stale frames and device loss; independently measure fault latency. | Architecture and timing targets not agreed. |
| R24 / SCRUM-101 | Qualify exact host/OS/browser/firmware, RGB stream and clock; IR/depth only if actually available and required. | Sustained acquisition, fault handling, performance, permissions, approved fallback. | Only one RGB commissioning session, no verified sensor clock. |
Approval decisions: ACCEPT / REVISE / DEFER / REJECT, named supervisor, date and approved shall statement plus test ID. Keep R01–R17 provisional until disposition recorded in SCRUM-14/16.
