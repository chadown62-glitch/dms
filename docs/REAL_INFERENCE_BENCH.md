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
