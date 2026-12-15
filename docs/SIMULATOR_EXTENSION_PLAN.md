# DMS Studio — stationary driving simulator extension

15 December 2026. **Planning baseline only.** User-requested extension: original generic 3D vehicle, endless three-lane road, lane-change warning for missing directional check, visual/audio dashboard. Keep RC1 acceptance separate; no real-road use or vehicle actuation. Relative gaze does not prove a blind spot is clear.

## Delivery sequence and dependencies
1. EP-09 / SCRUM-107: lightweight browser 3D cockpit and original car, recycled road; keyboard controls first, optional wheel support later. Keep rendering separate from inference and profile with camera active.
2. EP-10 / SCRUM-108: actual lateral motion and lane boundary crossing, event clock, calibrated directional gaze and context-aware warning. R19/R20 review; no credit for wrong-side, stale or UNKNOWN. Preserve closure and critical priorities.
3. EP-11 / SCRUM-109: dashboard speed/lane/indicator, text/icon/visual warning, opt-in sound, mute/volume, priority and debounce; R22 approval pending.
4. EP-12 / SCRUM-110: source-separated integration, deterministic regression, independent stationary physical validation and release review.

## Proposed maneuver policy — review required
Use intent or lateral motion to identify maneuver; indicator alone is not proof of crossing. Initial bench hypothesis: relevant-side gaze within preceding 2 seconds and at least 200 ms stable evidence. Warn when maneuver is detected without a qualifying check, before crossing if context available, otherwise at detection. These are engineering proposals, not validated human-factor thresholds. Wrong-side, expired, ambiguous or stale evidence cannot clear a warning. A completed crossing has one event ID; canceled maneuver is not a completed crossing. A mirror check is not proof of road safety. Retain normal distraction logic outside explicitly approved context.

## Requirement → implementation → verification
| ID | Jira | Need | Requirement | Development | Verification |
|---|---|---|---|---|---|
| R25 | SCRUM-123 | N08 | Three-lane infinite road, original generic car/cockpit and bounded recycled scene resources. | SCRUM-111, SCRUM-112 | TC-24 |
| R26 | SCRUM-124 | N08 N09 | Publish lane, direction, intent, lateral movement, crossing/cancellation, event ID and monotonic time; stale context invalid. | SCRUM-113, SCRUM-114 | TC-25 |
| R27 | SCRUM-125 | N09 | Warn for simulated lane crossing without fresh calibrated correct-side gaze evidence; wrong-side, stale and UNKNOWN do not qualify; preserve closure/critical priority. | SCRUM-115, SCRUM-116 | TC-26, TC-27 |
| R28 | SCRUM-126 | N10 | Distinct directional visual and opt-in audible warnings, priority, mute, bounded volume, text/icon and no repeated tone flood. | SCRUM-117, SCRUM-118, SCRUM-119 | TC-28 |
| R29 | SCRUM-127 | N08 N09 N10 | Separate simulated context from real/replay/synthetic perception, synchronize clocks and export versioned evidence without raw images/audio. | SCRUM-120, SCRUM-121, SCRUM-122 | TC-29, TC-30 |

## Planned verification (not executed)
| Test | Jira | Requirements | Procedure / criteria |
|---|---|---|---|
| TC-24 | SCRUM-128 | R25 | Draft verification case R25. Run 30 min simulated travel and resets; inspect three lanes and markings, segment recycling, object count/memory trend, visible cockpit and mirrors, frame cadence with DMS active. Expected bounded resources, no discontinuity, stable lane coordinates. Not executed; thresholds review pending. |
| TC-25 | SCRUM-129 | R26 | Draft verification R26. Script left/right crossings, no movement with indicator, canceled maneuver, boundary attempts, pause/reset, stale/backward clock. Expected one event per actual crossing, correct direction/lane, no duplicate event, explicit invalid context. Not executed. |
| TC-26 | SCRUM-130 | R27 | Draft verification R27. Independently define timed gaze-zone sequences, left/right, correct-side fresh check, missing, wrong-side, stale and unknown. Expected only fresh verified correct side qualifies; warning on missing check at prescribed decision point. Proposed window/dwell and latency to approve before qualification. Not executed. |
| TC-27 | SCRUM-131 | R20 R27 | Draft verification R20/R27. Test bounded mirror check, sustained off-center, instrument glance, closure and tracking loss during lane change, canceled maneuver. Expected no suppression of critical/closure warning, context-based allowance limited to approved evidence and duration. No unlabelled physical accuracy claim. Not executed. |
| TC-28 | SCRUM-132 | R22 R28 | Draft verification R22/R28. Trigger visual directional warning, closure, distraction and fault; verify readable text/icon, priority, sound opt-in, mute, volume bounds, no repeated audio flood, reset/recovery and accessibility. Human-factor/audibility review separate. Not executed. |
| TC-29 | SCRUM-133 | R29 | Draft verification R29. Inject simulator context plus real/replay/synthetic observations independently, clock faults and reset; verify source tags, event IDs, timestamp mapping, retained alerts, no image/audio export and existing RC1 regressions. Not executed. |
| TC-30 | SCRUM-134 | R29 | Draft verification R29, supports R27/R28. Approved Mac camera, independent timed labels, repeated scripted left/right valid/invalid checks, separate nominal and fault sessions. Measure warning recall/precision, false warnings/hour, UNKNOWN, FPS, callback p95 and separately sensor latency where available. Acceptance thresholds and participant scope require review. Not executed. |

## Jira backlog
| Work item | Parent | Summary | Status at creation |
|---|---|---|---|
| SCRUM-107 | — | EP-09 — DMS 3D driving simulator | À faire |
| SCRUM-108 | — | EP-10 — Lane-change context and gaze supervision | À faire |
| SCRUM-109 | — | EP-11 — Dashboard visual and audible alerts | À faire |
| SCRUM-110 | — | EP-12 — Simulator integration, IVV and release | À faire |
| SCRUM-111 | SCRUM-107 | US-09.1 — Procedural infinite three-lane road | À faire |
| SCRUM-112 | SCRUM-107 | US-09.2 — 3D vehicle and cockpit | À faire |
| SCRUM-113 | SCRUM-107 | US-09.3 — Steering, speed and lane simulation | À faire |
| SCRUM-114 | SCRUM-108 | US-10.1 — Maneuver context and event clock | À faire |
| SCRUM-115 | SCRUM-108 | US-10.2 — Directional gaze and mirror checks | À faire |
| SCRUM-116 | SCRUM-108 | US-10.3 — Context-aware lane-change warning policy | À faire |
| SCRUM-117 | SCRUM-109 | US-11.1 — Integrated digital dashboard | À faire |
| SCRUM-118 | SCRUM-109 | US-11.2 — Audible alerts and sound controls | À faire |
| SCRUM-119 | SCRUM-109 | US-11.3 — HMI escalation, recovery and accessibility | À faire |
| SCRUM-120 | SCRUM-110 | US-12.1 — Simulator and DMS integration/provenance | À faire |
| SCRUM-121 | SCRUM-110 | US-12.2 — Automated scenario and regression campaign | À faire |
| SCRUM-122 | SCRUM-110 | US-12.3 — Stationary physical validation and release | À faire |
| SCRUM-123 | SCRUM-107 | R25 — DRAFT — Three-lane infinite driving environment | À faire |
| SCRUM-124 | SCRUM-108 | R26 — DRAFT — Time-synchronized lane maneuver context | À faire |
| SCRUM-125 | SCRUM-108 | R27 — DRAFT — Directional check before lane crossing | À faire |
| SCRUM-126 | SCRUM-109 | R28 — DRAFT — Visual and audible cockpit warnings | À faire |
| SCRUM-127 | SCRUM-110 | R29 — DRAFT — Simulator integration and evidence provenance | À faire |
| SCRUM-128 | SCRUM-110 | TC-24 — Three-lane scene continuity and resource endurance | À faire |
| SCRUM-129 | SCRUM-110 | TC-25 — Maneuver detection and synchronized context | À faire |
| SCRUM-130 | SCRUM-110 | TC-26 — Correct-side check versus missed check | À faire |
| SCRUM-131 | SCRUM-110 | TC-27 — Maneuver context and legitimate glance policy | À faire |
| SCRUM-132 | SCRUM-110 | TC-28 — Dashboard and sound priority/recovery | À faire |
| SCRUM-133 | SCRUM-110 | TC-29 — Simulator/DMS integration, timing and export | À faire |
| SCRUM-134 | SCRUM-110 | TC-30 — Stationary physical simulator validation | À faire |

## Acceptance gates
G1 approve draft requirements, R20/R22 disposition and timing/alert policy; review R19 limitations. G2 implement scene, integration and deterministic regressions. G3 approved stationary camera trials, performance and faults. G4 independent labels, directional warning recall/precision, false warnings/hour, UNKNOWN and latency; approve numeric targets. G5 privacy, audio/usability and release review. Preserve all failures. The 24 original requirements and 23 original tests remain in their catalogues, five draft requirements and seven planned tests in extension tabs and the master lifecycle. No runtime source change or test execution in this planning revision.


## Sprint organization — Jira board 1 (15 December 2026)

Sprint B remains active for RC1 perception and robustness. Sprint C remains reserved for RC1 integration. Simulator development is a separate extension; its three future sprints have no fabricated start/end dates. Entry and exit gates govern activation.

| Sprint | Jira ID | Planned work | Exit gate |
|---|---:|---|---|
| D — 3D simulator foundation | 7 | SCRUM-111–114, 128–129 (6 tickets) | Repeatable road/cockpit/controls and synchronized maneuver context; TC-24/25 evidence |
| E — Directional DMS & cockpit alerts | 8 | SCRUM-115–119, 130–132 (8 tickets) | Directional checks, warning priorities, visual and opt-in sound; TC-26/27/28 evidence |
| F — Simulator IVV & release | 9 | SCRUM-120–122, 133–134 (5 tickets) | Integrated regression, independent stationary camera validation and reviewed traceability |

All 19 delivery/verification work items are assigned to those sprints. Epics and draft requirements stay at portfolio/backlog level; none is declared accepted. Native Jira Relates links connect R25–R29 to their implementation and verification items and applicable prior R19/R20/R22 drafts. Native Blocks links define the following delivery dependencies: 113→114; 114→116; 115→116; 116→120; 117→120; 118→120; 120→121; 121→122. All references are SCRUM keys. This is planning, not implementation or test execution.

Decision: use keyboard steering first; an optional wheel interface is a later enhancement. Use a lightweight original generic 3D cockpit with a bounded recycled road and independent camera inference; keep vehicle controls simulated. Candidate check policy (2 s pre-crossing window, 200 ms stable correct-side evidence) is provisional and must be reviewed, not presented as an automotive standard. A mirror-direction check never establishes actual blind-spot clearance.
