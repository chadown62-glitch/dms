# RC1 fault-policy review addendum — proposed disposition, not approval
15 December 2026. Based on exact RC1 source fingerprint ea5920e180bd9a0aa724967e7b26e3e94d574a4a and the existing architecture scope. This review is a prepared engineering work product for SCRUM-16. Supervisor signature and physical evidence are still required.

| Condition | Required prototype response / recovery | Evidence and remaining gap |
|---|---|---|
| Missing, ambiguous or multiple in-zone faces | UNKNOWN; no fabricated FORWARD; retain unresolved warning; sustained loss invalidates calibration. | Real-model portrait occlusion/multi-face controls and unit tests; genuine drivers and zone ambiguity still need validation. |
| Brief face loss and discontinuous return | Invalidate old reference; require explicit recalibration. | Unit/browser tests; no identity verification, rapid genuine repositioning not independently validated. |
| Invalid or repeated timestamp | Fault/stop for invalid or backwards time; skip duplicates. | Browser adapter tests; Safari fallback is presentation time, not sensor exposure. |
| Gap >350 ms or no fresh callback >500 ms | Reset continuous evidence and reference; retain warning within session; pending calibration restarts with fresh evidence only. | Mocked browser and core tests; physical stall/frozen-content checks pending. |
| Synchronous inference >350 ms | Discard output; record fault/unknown; retain warning, invalidate reference. | Browser injected-delay regressions; main-thread freeze still blocks watchdog until return. No independent watchdog. |
| Missing or stale speed | Strictest threshold, clearly labelled unavailable. | Deterministic tests; real speed source absent. |
| Consent withdrawal/device disconnect/page hidden | Stop acquisition; explicit restart. | Browser tests, physical and network verification pending. |
| Recovery | Verified consecutive forward evidence >=500 ms clears unresolved warning in a running session; explicit stop/reset ends session. | Deterministic and browser tests; no safety certification. |

Recommendation: approve these rules only as provisional stationary demonstration policy after reviewing evidence; retain the unresolved limitations as explicit release exclusions. No approval is implied by this document.

Approver: pending. Date: pending. Decision: pending.
