# Deep regression audit — 15 December 2026
Baseline 8d19d775ba8746765d325a5bf68f6d50e8ac6a16. Stationary internship prototype only.
## Reproduced defects
- D1: features() returned derived ratios outside the already defined validity domain; classify() rejected them but FaceContinuity saw a truthy object and could keep an obsolete calibration. Reject invalid geometry at the feature boundary. Existing numeric acceptance thresholds are unchanged.
- D2: the previous continuity guard cancelled an in-progress calibration after sustained loss, instead of allowing CalibrationWindow to restart and collect fresh observations. Invalidate completed references only; the strict window already resets on missing/invalid geometry. No invalid time is counted.
- D3: live start did not check track count, initial readyState or initial muted flag; preflight checked only count. Both now require one live unmuted video track and clean up on failure.
## Tests
Exact baseline vs candidate: 5 existing geometry stress tests pass on both; one new test with four impossible derived geometries fails on baseline and passes on candidate. Direct calibration-window replay after 800 ms absence confirms fresh >=2000 ms evidence. Browser regressions cover derived geometry continuity, ongoing calibration retry, and four invalid startup cases; CI required before integration. Actual device behavior needs stationary retest.
## Scope and known remaining limits
Does not detect frozen content with advancing timestamps, does not certify identity or absolute gaze direction, does not add real speed. Physical accuracy, latency and external runtime review remain open.

## Follow-up audit — D4/D5
Baseline 86eb023b3c69d58aba1254cde4ef5dd3c09614c7. D4: individually impossible iris coordinates can be hidden by averaging. D5: opposite vertical iris displacements average to zero, allowing FORWARD and calibration despite inconsistent eyes. Reject each iris outside the existing coordinate domain before aggregation. Define eyeDiff as the maximum absolute difference across horizontal and vertical normalized coordinates; apply the existing provisional disagreement thresholds on both axes. This is a conservative prototype policy choice, not a measured physical gaze threshold. Two new synthetic regressions fail on baseline and pass on candidate; 76 synchronous existing/new test cases passed using a V8 assertion harness (not native Node CI). Physical retest and native CI required; no acceptance claimed.

## PR #24 integration and follow-up
Merged 433ca9ebab7c46b6ef7c0606c42f9b971aa122d4. All five PR workflows passed; one parallel push vision mock failed at the expected POTENTIAL state (actual FAULT), then passed on rerun at the same SHA. Cause is suspected timing sensitivity, not proven. Candidate controls only mock wall time and explicitly injects stalls. D6: withdrawing external consent did not stop active/loading vision; candidate stops the session and rejects late permissions. Native browser CI pending; no claim about external requests already started.

## UNKNOWN availability follow-up
Operator reports excessive UNKNOWN. Diagnostic/performance candidate; no decision-threshold relaxation or root-cause claim. See OBSERVATION_QUALITY.md.
