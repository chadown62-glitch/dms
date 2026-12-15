# Autonomous real-inference bench — SCRUM-43/44/45/53/54/83/84
15 December 2026. Candidate stacked on PR #27. No dataset or participant footage committed. This bench executes DMS.html with the actual pinned web MediaPipe model and browser frame callbacks, unlike recorded_video_test.py which intentionally stubs inference. It supports approved local videos and Chromium virtual camera (FFmpeg conversion to 640×480 30 FPS with aspect-ratio-preserving padding). The latter exercises real camera adapter APIs, not real hardware. No road usage.

## Setup
Python 3.12, FFmpeg/ffprobe, Playwright 1.51.0, installed Chromium, approved internet access to pinned JS/WASM/model. Install in isolated environment:
```sh
python -m pip install playwright==1.51.0
python -m playwright install chromium
python -m unittest discover -s tools -p real_video_bench_test.py
```
For a rights-cleared local video with an independently annotated stable forward segment starting at 0 seconds, run:
```sh
python tools/real_video_bench.py --video /approved/local/clip.mp4 --mode replay --backend CPU --seconds 60 --calibrate-at 0 --authorized-input --allow-external-runtime --output /tmp/replay-cpu.json
```
Repeat with GPU and overlay on/off; record exact clip checksum and platform locally; randomize order and repeat 3 times on the target. For a virtual camera, choose a clip at least 2 seconds longer than the run; time offset/loop and conversion mean it is not event ground truth. Use replay for independently labelled time-based evaluation, and keep physical TC-18/20 separate. Do not select forward reference by optimizing predicted DMS output. Record calibration window and failures; no autonomous silent recalibration of an accepted reference. Test data and any identifying labels stay in an approved environment outside public GitHub.

## Corpus candidates and constraints
- Simuletic free synthetic driver drowsiness sample, CC BY 4.0: https://huggingface.co/datasets/Simuletic/Driver_Drowsiness_Monitoring_Detection_Dataset ; sample images/labels and vendor advertises annotated videos on Kaggle. Confirm actual download, timing and labels; synthetic domain gap, no real-world accuracy claim.
- DrivFace (Hernández-Sabat, López, Díaz-Chito, 2016, DOI 10.24432/C5XC7Q), CC BY 4.0: https://archive.ics.uci.edu/dataset/378/drivface ; 606 labelled real images, 4 drivers. Useful per-image gaze classification, not a time-contiguous event corpus. Review participant-data handling before use.
- Vicomtech DMD: https://dmd.vicomtech.org/ ; 2026 revision only available RGB real-car material according to official repo, CC BY-NC-ND 4.0; obtain project approval and permitted-use clarification first. No downloading or transforms under unverified terms.
- NTHU-DDD: https://cv.cs.nthu.edu.tw/php/callforpaper/datasets/DDD/ ; license agreement required; IR, not directly equivalent to Femto Bolt RGB.
- Drive&Act: https://www.driveandact.com/ ; activity annotations, not automatically gaze ground truth; verify terms and modality.

## Independent accuracy protocol
Define calibration and evaluation windows before inference; split by participant/clip; use labelled intervals for forward, off-center, closure, occlusion and multi-face. Use real observations and complete timeline (including unknown, dropped/gap time) to build the existing dms-labelled-bench-1 schema; use tools/labelled_review.cjs for event scoring only after independent labels and observed onsets are reviewed. Current runner outputs aggregates; a full per-frame independently aligned event export adapter remains to implement. Never feed truncated 100-event DMS export into the labelled evaluator or infer ground truth from predictions. Measure recall, precision, false alerts/hour, detection delay, availability, calibrated and all UNKNOWN, processing FPS/p95 and separate target capture latency. Provisional nominal 0% avoidable UNKNOWN is evaluated only in matched unobstructed forward runs. Do not mask valid UNKNOWN. Compare CPU/GPU and overlay under matched conditions. Actual platform and source version must be recorded.

## Automated smoke
New workflow runs the Python helper tests and attempts two real MediaPipe no-face negative controls using generated gray WebM, first decoded video then virtual camera. A pass requires actual processed frames and no false classified observations. This is not a face-accuracy benchmark. External model fetch and Chromium availability are execution dependencies; report failures explicitly. Public workflow outputs only aggregate synthetic-control diagnostics. No real person video is downloaded by CI. No hosted results claimed until workflow execution verified.

Initial workflow 49545516256: five helper tests passed, blocked before model execution by Playwright 1.51.0 not supporting Ubuntu 26.04. Pin runner to Ubuntu 24.04; rerun required.

## Owner acceptance directive
Physical performance is authoritative. Follow [physical correlation gate](PHYSICAL_CORRELATION_GATE.md); replay and live matched evidence must be correlated before claiming real-world improvement. Lab-only CI is not acceptance.

## First real-model execution and follow-up
Workflow 49545685423, tested merge SHA 35fe2f43b1839035dd4c1d8b83d7eabf359c6fa4: real pinned model ran on 207 decoded face-free frames, all no_face/UNKNOWN, no calibration; 29.29 processed FPS, callback p95 18.3 ms. This is a negative control and not representative of a detected driver. Virtual camera startup failed; generic error hid the cause. Candidate uses full Chromium headless mode for virtual camera, explicit fake-device UI acceptance in isolated test browser, and precise startup diagnostic; no modification of production device checks. Positive control generates a static video from the pinned scikit-image 0.26.0 astronaut photograph (NASA, public domain; https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.astronaut). Source SHA256 verified; cropped for framing. Requires actual calibration and forward observations; does not establish true gaze direction, motion tracking or driver accuracy. Aggregate reports include input and application SHA256, browser and OS. Actual runtime digests and physical paired capture remain to be implemented/verified.

## Local timeline and independent scoring
Opt in with --trace-output /private/path/trace.json (recorded replay only). The instrumented browser wraps the original observation recorder and decision step, does not substitute inputs, and rejects overflow/incomplete traces. No image or landmarks in trace; still private, do not commit. Capture input/application SHA and exact checked-out commit. Run a separate non-instrumented performance benchmark. Use node tools/score_video_trace.cjs trace.json independent-labels.json. Label schema dms-independent-video-labels-1: groundTruth independent, inputSha256, condition, speedKmh, zone, startMs/endMs, maxObservationHoldMs (0<hold<=350; agree before testing), complete segments {startMs,endMs,state: forward/away/closed/unobservable}, expectedEvents {type,startMs,expectedWarningAtMs,endMs} in absolute clip media milliseconds. The evaluator counts unknown, uncalibrated, missing initial/trailing/gap/interruption time; computes duration-weighted confusion and false forward while unobservable; counts unresolved-warning episode onsets using existing labelled evaluator. Outputs REVIEW_REQUIRED only. Labels, acceptance thresholds, frame matching to physical capture and approval remain independent. Trace mode affects timing; cannot be used to claim physical performance. No personal footage in CI.

## Verified cloud control results — run 49546613499
Tested merge commit 3d2f8bcd285b3d881f0a20cb80f3d00eb85e848c (candidate head 15f508b56409814b671f755720012cf1fdbd3e22), Ubuntu 24.04 Chromium CPU, application SHA256 80e5f3c3c03b9a1af0c7c2a3d484357cfacd350669ddf90e79726e2288c78166. All three real-model controls passed.
| Control | Frames | FPS | Callback-to-decision p95 | Result |
|---|---:|---:|---:|---|
| Face-free video | 161 | 22.54 | 18.2 ms | All no_face; no calibration |
| Static public-domain portrait | 124 | 16.97 | 37.1 ms | 31 valid calibration samples / 2 s; 93 forward; 0% calibrated UNKNOWN over 5.067 s |
| Face-free virtual camera | 206 | 29.01 | 24.2 ms | All no_face; no calibration |
The virtual-camera change fixed startup in this run. Different run loads mean throughput figures are not controlled comparisons. Static portrait misses 30 FPS target and <33 ms p95 proposal; cannot extrapolate to Mac. Not natural motion, independent driver accuracy, capture latency or correlation evidence. Latest trace and gate changes await CI. Next: matched face-present CPU/GPU matrix and authorized dynamic driver clips; keep input and configuration fixed.
