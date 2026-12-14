# DMS stationary camera bench protocol — TC-18 / SCRUM-90

Status: proposed procedure, not an executed test report. Applies to the V0.3 prototype with camera preflight. Related work: SCRUM-18, SCRUM-19, SCRUM-21, SCRUM-90 (physical acquisition), SCRUM-102 (mocked preflight). R01 and R06 remain subject to review. Subsequent physical tests: SCRUM-91, SCRUM-92, SCRUM-93.

## 1. Preconditions

- Stationary desktop or simulator only. Never test while driving or connect to a real vehicle control system.
- Authorized camera and host; consenting participants; non-confidential surroundings.
- Use the actual camera's supported power/data connection. Record host OS, browser version, camera model, firmware and SDK version if available. Do not invent unavailable values.
- Record the exact Git commit of the tested application, and use an approved browser and secure context. Do not bypass OS/browser security or device policies.
- Keep device serial numbers, participant details, recordings and private workspace records out of the public repository.

## 2. Local camera acquisition (no model download)

1. Obtain the current main checkout; serve its directory locally with `python3 -m http.server 8000 --bind 127.0.0.1` (or `py -m http.server 8000 --bind 127.0.0.1` on Windows if configured).
2. Open http://localhost:8000/DMS.html in a supported browser.
3. Leave external runtime consent unchecked. Press **List cameras**.
4. Select the intended camera. Device labels may be unavailable until permission is granted; if the physical camera cannot be identified, record this limitation rather than assuming a webcam is the intended device.
5. Press **Probe camera**, grant camera permission if authorized, and record the displayed result. A successful probe requires three distinct decoded frames from the selected device and releases the stream. Repeat three times.
6. Confirm no audio permission was requested and the probe releases the camera. Record observed failures, permission errors, absent device or timeout without trying to bypass permissions.
7. For TC-18 sustained acquisition, continue with an approved local acquisition interface or the application vision mode below. A three-frame probe alone is insufficient to pass physical TC-18.

## 3. Experimental perception smoke test

Perform only with explicit permission for external model/runtime downloads and consented test imagery. The external runtime has not been independently audited. If this permission is absent, mark vision testing BLOCKED; camera preflight can still be tested.

1. Select the physical camera, allow the downloads, press **Start camera**, and confirm the live preview comes from the intended camera.
2. Keep the participant seated, face illuminated and visible, and press **Calibrate forward**. Record any calibration error and the actual time required.
3. Run a 60-second stationary acquisition observation. Note visible stalls, image loss, reconnects and any diagnostics. This is a proposed smoke-test duration, not a validated production limit.
4. Explicitly enable simulated speed at 50 km/h. The speed is synthetic, never vehicle telemetry.
5. Execute the following controlled observations; allow at least one second of verified forward recovery between events. Repeat each three times, logging observed output, not merely expected output.

| Case | Stimulus | Expected prototype behavior | Related test |
|---|---|---|---|
| B01 | Forward gaze for 5 s | FORWARD following successful calibration | SCRUM-93 |
| B02 | Brief blink | No new prolonged-eye-closure warning | SCRUM-91 |
| B03 | Eyes closed for about 2 s | EYE_CLOSURE if the proxy correctly detects closure | SCRUM-91 |
| B04 | Clearly look off-center for about 4 s at simulated 50 km/h | DISTRACTED if off-center evidence is continuous and valid | SCRUM-74 |
| B05 | Return to forward gaze for 1 s | Warning clears after verified forward recovery | SCRUM-79 |
| B06 | Temporarily obscure face, without touching camera | UNKNOWN or appropriate fault state; no fabricated forward observation | SCRUM-77 |
| B07 | With warning active, interrupt tracking | Active warning remains unresolved until verified recovery; record actual observation state separately | SCRUM-79 |
| B08 | Stop/reset | Stream released and session reset | SCRUM-21 |

If perception does not detect the intended stimulus, report a perception failure, not a timer failure. Do not infer recall, precision or hardware throughput from these smoke observations.

## 4. Fault and cleanup checks

After a normal run, optionally disconnect/reconnect the camera in accordance with equipment instructions and authorization (SCRUM-92). Record whether stream loss is reported, whether an unresolved warning is retained within the same session, and whether a fresh session can start. Do not count unobserved frames as valid distraction evidence. Stop/reset and close the tab; confirm camera access ends. Export event JSON locally only if authorized; review/redact it before sharing.

## 5. Result record (copy for each run)

- Date/time (with zone):
- Application commit:
- Host OS/browser/version:
- Camera model / firmware / SDK (if known):
- Connection and permission status:
- Camera explicitly identified? yes/no/unknown:
- Probe results (three attempts):
- Sustained acquisition duration and observed interruptions:
- Source shown in diagnostics/export:
- Calibration result:
- B01–B08 observed states, warning states, repeat outcomes and notes:
- Fault/recovery result:
- Local evidence location (private; no participant imagery in GitHub):
- Operator/reviewer (internal reference only):
- Verdict: PASS / FAIL / BLOCKED / NOT RUN:
- Open defects / Jira IDs:

PASS for TC-18 requires actual identified hardware, stable timestamped acquisition and correct source identification under recorded conditions with reviewed evidence. If only a browser probe succeeds, record partial connectivity evidence; do not mark TC-18 passed. Do not promote results to formal automotive acceptance. Report failures in SCRUM-90 or the relevant perception/fault issue, with a reproducible procedure and redacted diagnostics.
