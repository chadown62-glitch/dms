# Independent stationary evidence review (SCRUM-44 / SCRUM-45)
Use this tool offline after an authorized bench session:
`node tools/evidence_review.cjs /path/to/dms-events.json`
Self-test: `node --test tools/evidence_review.test.cjs`
No network or dependencies. The event export retains up to 100 transitions, not every frame. This tool reports represented intervals, source boundaries, warning onsets and observed recovery transitions; it never certifies perception accuracy. Do not compare transition counts to frame rates. The last event has no measured end. Clock time is approximate; it is not the camera exposure clock.

## Proposed repeatable acceptance evidence
Follow CAMERA_BENCH_PROTOCOL.md; stationary only, explicit permission, exact commit and camera, no private footage in repository. For each run, record the independent operator's stimulus, start/end timestamps, simulated speed, actual displayed state, active warning, and result. Use separate clean sessions for each stimulus to avoid cumulative-history contamination. Record at least three repeats of each. Test forward for 10 s; brief blink; prolonged closure ~2 s; off-center left/right ~4 s at simulated 50 km/h; recovery; face occlusion; 60 s continuous acquisition. Repeat speed-adaptive cases at 30 and 130 km/h (synthetic only). Do not test on road. The expected thresholds are experimental. A discrepancy is a FAIL or BLOCKED, never automatic acceptance. For real recall, precision and false alerts/hour, obtain independently labeled observations and agreed evaluation criteria; this transition-only summary is not sufficient. Record results in Jira SCRUM-44/45, link TC records; do not close requirements automatically.

Suggested record: case ID | run | exact commit | start/end UTC | independent stimulus | speed/source | expected state | observed state/warning | PASS/FAIL/BLOCKED/NOT RUN | note.
