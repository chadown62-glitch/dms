# DMS — Requirements and Automotive SPICE 4.1 work plan
Date: 15 December 2026. Stationary internship prototype only. This is a project-specific alignment with the VDA QMC Automotive SPICE PRM/PAM 4.1 (24 August 2026; https://vda-qmc.de/en/automotive-spice/automotive-spice-veroeffentlichungen/), not an assessment, certificate, or claim of process capability. The V-cycle is a chosen lifecycle, not prescribed by the PAM.

**Jira snapshot:** 47/106 Done, 40 In progress, 19 To do; four generic issues outside DMS. 16 provisional baseline requirements in progress, R17 to do, seven additional proposals to do. No formal requirement approval established. Done tickets do not establish formal acceptance. Main code 8fd603362ce98ebe4e7d9a679a0b1c4417076f79; candidate PR #27 c1c9e8878066bd70eb85477f9559f159c8a9beb2 passed all five PR and push workflows, not merged at snapshot. Latest physical evidence is from a candidate without embedded exact SHA. 

## SYS.2 and SWE.1: requirement catalogue
System shall statements retain R01–R17 identifiers and source wording from REQUIREMENTS.md. SW-01–SW-17 are draft software allocations, not approved new baseline items. Test references retain the existing mapping. No additional Jira IDs are invented.

| System requirement / Jira | System shall | Derived software requirement (draft) | Verification cases | Jira status |
|---|---|---|---|---|
| R01 / SCRUM-56 | Separate synthetic, local video and camera sources; identify source in logs | SW-01 (draft): Select source, control acquisition lifecycle, export provenance. | TC-01 / SCRUM-73; TC-18 / SCRUM-90; TC-23 / SCRUM-102 | En cours |
| R02 / SCRUM-57 | Warn after speed-adaptive thresholds (3 s warning, 2 s potential, 5 s critical at 50 km/h) | SW-02 (draft): Accumulate continuous verified evidence and apply effective speed thresholds. | TC-02 / SCRUM-74 | En cours |
| R03 / SCRUM-58 | Warn on speed-adaptive cumulative off-center evidence within 10 s (5 s at 50 km/h) | SW-03 (draft): Maintain rolling evidence intervals and exact window expiry. | TC-03 / SCRUM-75 | En cours |
| R04 / SCRUM-59 | Detect prolonged eye closure proxy after 1.5 s; ignore ordinary short blinks as distraction | SW-04 (draft): Classify bilateral closure and distinguish brief blink from prolonged closure. | TC-04 / SCRUM-76; TC-19 / SCRUM-91 | En cours |
| R05 / SCRUM-60 | Unknown on missing/ambiguous observation; reset continuous evidence only, retain verified rolling evidence and unresolved warning; fault on nonmonotonic timestamps | SW-05 (draft): Reject missing/ambiguous observations, never credit missing intervals; retain verified cumulative evidence and warnings. | TC-05 / SCRUM-77 | En cours |
| R06 / SCRUM-61 | Do not count frame gaps >350 ms; detect stream stalls; use video timestamps and frame callbacks | SW-06 (draft): Validate media timestamps and detect gaps or stalled callbacks. | TC-06 / SCRUM-78; TC-20 / SCRUM-92; TC-23 / SCRUM-102 | En cours |
| R07 / SCRUM-62 | Retain warning until 0.5 s consecutive forward evidence; tracking loss/fault supersedes observation state but does not erase unresolved warning within session | SW-07 (draft): Latch unresolved warning until verified consecutive forward recovery. | TC-07 / SCRUM-79 | En cours |
| R08 / SCRUM-63 | Require stable 20+ samples over >=2 s of actual video time for calibration in UI; reject outliers | SW-08 (draft): Collect stable calibration samples and invalidate reference explicitly. | TC-08 / SCRUM-80; TC-21 / SCRUM-93 | En cours |
| R09 / SCRUM-64 | Do not intentionally upload/store images; require explicit external download consent | SW-09 (draft): Gate external runtime downloads by consent; stop vision on consent withdrawal; export diagnostics only. | TC-09 / SCRUM-81; TC-22 / SCRUM-94 | En cours |
| R10 / SCRUM-65 | Provide readable state, timers, event reasons and JSON export | SW-10 (draft): Render states, timers, reasons and timestamped JSON export. | TC-10 / SCRUM-82 | En cours |
| R11 / SCRUM-66 | 30 FPS and <=100 ms per-frame pipeline latency proposed | SW-11 (draft): Measure processed throughput and latency, explicitly separate capture-to-result latency. | TC-11 / SCRUM-83 | En cours |
| R12 / SCRUM-67 | Measure event recall, precision, false alerts/hour, unknown time, detection delay | SW-12 (draft): Compute event-level metrics against independently labelled evidence. | TC-12 / SCRUM-84 | En cours |
| R13 / SCRUM-68 | Warning, potential, critical and cumulative time limits shall be non-increasing with speed, with specified profile anchors | SW-13 (draft): Apply non-increasing speed policy at specified anchors. | TC-13 / SCRUM-85 | En cours |
| R14 / SCRUM-69 | Speed changes shall not reset continuous evidence; retain strictest continuous-episode limit during deceleration | SW-14 (draft): Retain episode evidence and strictest limit during deceleration. | TC-14 / SCRUM-86 | En cours |
| R15 / SCRUM-70 | Missing, invalid or stale speed shall be flagged and use strictest profile | SW-15 (draft): Validate speed freshness and value; flag strict fallback. | TC-15 / SCRUM-87 | En cours |
| R16 / SCRUM-71 | Clearly label simulated speed, show effective limits and export speed evidence with state changes | SW-16 (draft): Display simulated provenance and effective thresholds; export them. | TC-16 / SCRUM-88 | En cours |
| R17 / SCRUM-72 | Real speed input shall be sourced from authorized vehicle or simulator interface with validated units, freshness and synchronization before deployment | SW-17 (draft): Design an authorized measured-speed interface with units and timestamp validation; not implemented. | TC-17 / SCRUM-89 | À faire |

R01/R04/R06/R08/R09/R11/R12 need bench or external evidence. R02/R03/R05/R07/R10/R13–R16 have software test evidence but approval remains open. R17 lacks authorized measured-speed input. Review through SCRUM-14 and SCRUM-16. See [traceability](TRACEABILITY.md), [responsibilities](stage/VERIFICATION_RESPONSIBILITIES.md).

## Proposed gaps
| ID | Topic | Jira status |
|---|---|---|
| R18 / SCRUM-95 | R18 — PROPOSED — Head-pose estimation accuracy | À faire |
| R19 / SCRUM-96 | R19 — PROPOSED — Eye-gaze estimation accuracy | À faire |
| R20 / SCRUM-97 | R20 — PROPOSED — Normal driving glance classification | À faire |
| R21 / SCRUM-98 | R21 — PROPOSED — Environmental operating conditions | À faire |
| R22 / SCRUM-99 | R22 — PROPOSED — Audible warning behavior | À faire |
| R23 / SCRUM-100 | R23 — PROPOSED — Independent system watchdog | À faire |
| R24 / SCRUM-101 | R24 — PROPOSED — Target hardware and OS compatibility | À faire |
Do not promote without supervisor disposition, measurable shall statement and planned verification.

## Candidate user acceptance targets (not baseline)
| Target | Proposed verification | Jira |
|---|---|---|
| 0% avoidable UNKNOWN in nominal calibrated tracking | Controlled 60 s forward-only session, zero avoidable UNKNOWN frames/duration, no masking of faults/gaps; genuine loss/ambiguity remains UNKNOWN | SCRUM-22/24/45/93 |
| Responsive processing | >=30 processed FPS, callback-to-decision p95 <33 ms, three matched CPU/GPU runs; separately measure capture-to-result | SCRUM-43/83/66 |
| Multi-face zone | Outside bystander ignored only when zone unambiguous; in-zone multiple faces/driver loss remain UNKNOWN; no identity claim | SCRUM-22/24/77/93 |
| Menu usability | Dashboard/camera/calibration/diagnostics/validation/settings; preserve consent, status and diagnostics | SCRUM-10/37/38/40 |

## V-cycle process mapping
| Process | Project work product / activity | Jira | Disposition |
|---|---|---|---|
| SYS.1 | Needs, stationary scope, user acceptance targets | 5,13,14 | In progress |
| SYS.2 | System requirements and review | 14,16,55,56–72,95–101 | In progress |
| SYS.3 | System architecture, interfaces | 15,17,18–20 | In progress |
| SWE.1 | Draft SW requirements derived from R01–R17 | 14,17,56–72 | In progress |
| SWE.2 | Software architecture and component allocation | 15,17,20,32 | In progress |
| SWE.3 | Detailed implementation and regression fixes | 21–40 | In progress |
| SWE.4 | Unit verification and CI | 41,42,74–80,85–87 | In progress |
| SWE.5 | Component/integration verification, browser mocks | 18–21,41,42,102 | In progress |
| SWE.6 | Software verification cases and evidence | 73–94,102 | In progress |
| SYS.4 | Real camera integration and fault tests | 6,21,90,92 | In progress |
| SYS.5 | System verification and measured performance | 11,43–45,83–94 | In progress |
| VAL.1 | Intended stationary use validation | 44,45,53,54,84 | In progress |
| SUP.1 | Quality/evidence review | 14,16,41,45 | In progress |
| SUP.8 | Configuration baselines, commits, PR, build | 17,48,49 | In progress |
| SUP.9 | Problem resolution and bug regression | 21,22,42 | In progress |
| SUP.10 | Change request disposition, impact, traceability | 14,55 | In progress |
| MAN.3 / MAN.5 / MAN.6 | Planning, risks and metrics | 5,11,43,44 | In progress |
| MLE/HWE/ACQ/SPL | Applicability and supplier/release scope to agree; no internal ML training or hardware design demonstrated | 47,48,101 | To do |

Bidirectional chain: stakeholder need -> Rxx -> draft SW-xx -> component -> TC -> evidence -> review decision. R-to-TC mapping exists; SW allocation and review need consolidation. 
Gates: G1 requirements/policies approval; G2 integrated software CI plus reviewed tests; G3 controlled bench (TC-11/18–21); G4 independent labelled validation (TC-12); G5 privacy/release review. No safety qualification.

## Physical evidence and limits
12/12 operator-reported smoke tests. Subsequent export: 1663 observations; UNKNOWN total 31.22%, calibrated 6.29%, 18.99 processed FPS, 63 ms callback-to-decision p95; invalid calibration at session end. No independent accuracy or capture latency measurement; sessions not matched; no measured GPU benefit yet. No raw export or participant data committed.

## Workflow
1. Elicit and review needs; version requirement, impact and acceptance criteria.
2. Allocate software and interfaces, implement on branch, link source and tests.
3. Execute unit, integration, software and system verification separately.
4. Record evidence with exact tested version, condition, result and limitations; review independent data where needed.
5. Approve/defer/reject each requirement explicitly; update Jira, regenerate XLSX and retain evidence. Never infer acceptance from ticket closure.
