#!/usr/bin/env python3
"""Stationary DMS bench. Real application, real MediaPipe; no mock inference.
Replay a local approved video or feed it through Chromium's virtual camera.
Outputs aggregate diagnostics only. A replay is not physical hardware qualification.
"""
import argparse
import contextlib
import functools
import hashlib
import http.server
import json
import math
import os
import platform
from pathlib import Path
import subprocess
import tempfile
import threading
import time

ROOT = Path(__file__).resolve().parents[1]
MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
SDK = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/"
STATES = ("forward", "away", "closed", "unknown")


# Instrument observations only after production code has evaluated them.
# Opt-in, local-only diagnostic; no camera/ML substitutions or image data.
TRACE_HOOK = """() => {
 const rows=[], interruptions=[];
 const originalRecord=DMS.ObservationMetrics.prototype.record;
 const originalStep=DMS.Engine.prototype.step;
 const originalInterrupt=DMS.ObservationMetrics.prototype.interrupt;
 let pending=null, overflow=false;
 const limit=15000;
 DMS.ObservationMetrics.prototype.record=function(t,obs,reason,calibrated){
   const accepted=originalRecord.apply(this,arguments);
   if(accepted){pending={t,obs,reason,calibrated:calibrated===true};}
   return accepted;
 };
 DMS.Engine.prototype.step=function(obs,t){
   const result=originalStep.apply(this,arguments);
   if(pending&&pending.t===t){
     if(rows.length>=limit)overflow=true;
     else rows.push({...pending,state:result.state,activeWarning:result.activeWarning});
     pending=null;
   }
   return result;
 };
 DMS.ObservationMetrics.prototype.interrupt=function(reason){
   if(interruptions.length>=limit)overflow=true;
   else interruptions.push({afterMs:this.last,reason:String(reason)});
   pending=null;
   return originalInterrupt.apply(this,arguments);
 };
 window.__dmsLabReadTrace=()=>({rows,interruptions,overflow,pending:pending!==null});
}"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


@contextlib.contextmanager
def serve():
    # Serve only the application's generated HTML, not the repository or footage.
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / "DMS.html").write_bytes((ROOT / "DMS.html").read_bytes())
        handler = functools.partial(QuietHandler, directory=d)
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


def video_duration(path):
    p = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        capture_output=True, text=True, check=True, timeout=30
    )
    duration = float(p.stdout.strip())
    if not math.isfinite(duration) or duration <= 0 or duration > 180:
        raise ValueError("Video must have a finite duration in (0, 180] seconds")
    return duration


def allowed_request(url, method, origin):
    # Limit the external requests to the pinned runtime and model. This is a
    # network allowlist for this harness, not a general application privacy audit.
    if url.startswith(origin + "/"):
        return method == "GET"
    return method == "GET" and (url == MODEL or url.startswith(SDK))


def summarize(raw, mode, backend, source_sha, duration):
    evidence = raw.get("visionEvidence") or {}
    obs = raw.get("observationMetrics") or {}
    pipe = raw.get("pipelineMetrics") or {}
    if obs.get("frames", 0) <= 0 or pipe.get("processedFrames", 0) <= 0:
        raise ValueError("No processed observations; do not report a passing run")
    if evidence.get("source") != ("camera" if mode == "virtual-camera" else "video"):
        raise ValueError("Unexpected acquisition source")
    if evidence.get("inferenceDelegate") not in ("CPU", "GPU"):
        raise ValueError("Backend not recorded by this application version")
    durations = obs.get("durationMs") or {}
    if any(k not in STATES or not isinstance(v, (int, float))
           or not math.isfinite(v) or v < 0 for k, v in durations.items()):
        raise ValueError("Invalid observation durations")
    total = sum(durations.values())
    unknown = durations.get("unknown", 0)
    if total <= 0:
        raise ValueError("No represented observation duration")
    return {
        "schema": "dms-real-inference-bench-1",
        "sourceCommit": source_sha,
        "mode": mode,
        "inputDurationSeconds": duration,
        "requestedBackend": backend,
        "initializedBackend": evidence["inferenceDelegate"],
        "fallbackReason": evidence.get("fallbackReason"),
        "driverZone": evidence.get("driverZone"),
        "inputProfile": evidence.get("inputProfile"),
        "decodedSize": evidence.get("decodedSize"),
        "inferenceInputSize": evidence.get("inferenceInputSize"),
        "overlayEnabled": evidence.get("overlayAtExport", evidence.get("overlayInitiallyEnabled")),
        "calibrationValidAtEnd": evidence.get("calibrationValidAtEnd"),
        "calibration": raw.get("calibration"),
        "observations": obs,
        "observedUnknownFraction": unknown / total,
        "pipeline": pipe,
        "verdict": "REVIEW_REQUIRED",
        "groundTruth": False,
        "limitations": [
            "Actual MediaPipe inference, no substituted landmarks.",
            "Replay/virtual camera is not a physical sensor or Safari qualification.",
            "No independent accuracy conclusion without separately approved labels.",
            "Processing latency is not capture-to-result latency.",
            "Virtual camera starts at acquisition and may loop; do not use looped runs as event ground truth."
        ]
    }


def sha256_file(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def positive_control(report):
    # A static portrait is a detector/geometry/calibration control, not a
    # labelled gaze or natural movement benchmark. Require actual forward
    # observations after calibration; do not lower thresholds for this fixture.
    obs = report["observations"]
    if not report["calibrationValidAtEnd"]:
        raise ValueError("Static portrait calibration failed")
    if obs.get("observations", {}).get("forward", 0) < 20:
        raise ValueError("Insufficient forward observations after calibration")
    if obs.get("calibratedMs", 0) < 1000:
        raise ValueError("Insufficient calibrated duration")
    report["verdict"] = "PASS_STATIC_PORTRAIT_CONTROL_ONLY"


def negative_control(report):
    obs = report["observations"]
    if obs.get("reasons", {}).get("no_face", 0) < 10:
        raise ValueError("Insufficient negative-control observations")
    if any(obs.get("observations", {}).get(k, 0) for k in ("forward", "away", "closed")):
        raise ValueError("Face-free control produced a classified face observation")
    if report["calibrationValidAtEnd"] or (report.get("calibration") or {}).get("validSamples", 0):
        raise ValueError("Face-free control accepted calibration")
    report["verdict"] = "PASS_NO_FACE_CONTROL_ONLY"


def apply_control(report, negative=False, positive=False):
    """Preserve measured data even when a functional control fails."""
    try:
        if negative:
            negative_control(report)
        elif positive:
            positive_control(report)
        elif not report["calibrationValidAtEnd"]:
            report["verdict"] = "CALIBRATION_NOT_VALID_AT_END"
    except ValueError as exc:
        # Only the fixed, non-identifying messages from control validators.
        report["verdict"] = "FAIL_FUNCTIONAL_CONTROL"
        report["controlFailure"] = str(exc)
    return report


def run(args):
    from playwright.sync_api import sync_playwright
    path = args.video.resolve(strict=True)
    duration = video_duration(path)
    if args.seconds <= 0 or args.seconds > 120 or args.calibrate_at < 0:
        raise ValueError("Invalid bench duration or calibration offset")
    if args.mode == "virtual-camera" and args.seconds + 2 >= duration:
        raise ValueError("Virtual camera input must exceed the run by at least 2 seconds")
    if not args.negative_control and args.calibrate_at + 3 >= min(duration, args.seconds):
        raise ValueError("Provide at least 3 seconds after the independently selected calibration offset")
    sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    if subprocess.check_output(["git", "status", "--porcelain", "--", "DMS.html"], cwd=ROOT, text=True).strip():
        raise ValueError("DMS.html differs from the checked-out revision")
    with tempfile.TemporaryDirectory() as d, serve() as origin, sync_playwright() as pw:
        launch_args = []
        if args.mode == "virtual-camera":
            y4m = Path(d) / "camera.y4m"
            subprocess.run(
                ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path),
                 "-map", "0:v:0", "-an", "-vf", "scale=640:480:force_original_aspect_ratio=decrease,pad=640:480:(ow-iw)/2:(oh-ih)/2,fps=30",
                 "-t", str(args.seconds + 2), "-pix_fmt", "yuv420p", "-f", "yuv4mpegpipe", str(y4m)],
                check=True, timeout=120
            )
            launch_args = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
                           "--use-file-for-fake-video-capture=" + str(y4m)]
        # Full Chromium headless mode (rather than the headless shell) for the
        # virtual-device path. No application camera API is substituted.
        executable = os.environ.get("CHROMIUM_PATH") or None
        browser = pw.chromium.launch(headless=not args.headed, args=launch_args,
                                      channel="chromium" if args.mode == "virtual-camera" and not executable else None,
                                      executable_path=executable)
        context = browser.new_context(accept_downloads=True)
        if args.mode == "virtual-camera":
            context.grant_permissions(["camera"], origin=origin)
        page = context.new_page()
        # Do not log request URLs or image contents. Block unrelated external traffic.
        def route_request(route):
            request = route.request
            if allowed_request(request.url, request.method, origin):
                route.continue_()
            else:
                route.abort()
        context.route("**/*", route_request)
        errors = []
        page.on("pageerror", lambda _: errors.append(True))
        try:
            page.goto(origin + "/DMS.html", wait_until="load")
            if args.trace_output:
                page.evaluate(TRACE_HOOK)
            page.locator("#consent").check()
            page.locator("#inferenceDelegate").select_option(args.backend)
            page.locator("#inputProfile").select_option(getattr(args,"input_profile","native"))
            page.locator("#driverZone").select_option(args.zone)
            page.locator("#landmarkOverlay").set_checked(args.overlay)
            page.locator("#speedAvailable").check()
            page.locator("#speed").evaluate("(el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input'))}", args.speed)
            if args.mode == "replay":
                page.locator("#file").set_input_files(path)
            else:
                page.locator("#live").click()
            page.wait_for_function("!document.getElementById('calibrate').disabled || (mode==='idle'&&engine.output.state==='FAULT')", timeout=60000)
            if page.locator("#calibrate").is_disabled():
                raise RuntimeError("Vision startup failed: " + page.locator("#message").inner_text()[:250])
            start = time.monotonic()
            # Calibrate only when the independently chosen forward segment starts.
            # Negative controls deliberately attempt calibration on no-face input.
            if args.mode == "replay":
                page.wait_for_function("video.currentTime >= " + str(args.calibrate_at) + " || mode==='idle'", timeout=1000 * (args.calibrate_at + 10))
            else:
                page.wait_for_timeout(int(args.calibrate_at * 1000))
            if page.locator("#calibrate").is_disabled():
                raise RuntimeError("Input stopped before calibration")
            page.locator("#calibrate").click()
            deadline = start + min(args.seconds, duration)
            while time.monotonic() < deadline:
                if page.evaluate("mode==='idle'"):
                    break
                page.wait_for_timeout(100)
            if page.evaluate("mode!=='idle'"):
                page.locator("#stop").click()
            elif page.locator("#message").inner_text() != "Recording completed.":
                raise RuntimeError("Vision stopped unexpectedly: " + page.locator("#message").inner_text()[:250])
            if errors:
                raise RuntimeError("Uncaught browser errors during inference")
            with page.expect_download() as downloaded:
                page.locator("#export").click()
            raw = json.loads(Path(downloaded.value.path()).read_text())
            report = summarize(raw, args.mode, args.backend, sha, duration)
            if args.trace_output:
                trace = page.evaluate("window.__dmsLabReadTrace()")
                if trace["overflow"] or trace["pending"] or len(trace["rows"]) != report["observations"]["frames"]:
                    raise RuntimeError("Incomplete diagnostic trace; no scoring allowed")
                trace.update({"schema":"dms-replay-trace-1", "sourceCommit":sha,
                              "inputSha256":sha256_file(path), "applicationSha256":sha256_file(ROOT / "DMS.html"),
                              "mode":args.mode, "clock":report["observations"]["clock"],
                              "clockSource":"native media timestamp (recorded video)", "inputDurationMs":round(duration*1000),
                              "backend":report["initializedBackend"], "zone":args.zone, "speedKmh":args.speed,
                              "inputProfile":report["inputProfile"], "inferenceInputSize":report["inferenceInputSize"]})
                args.trace_output.write_text(json.dumps(trace, indent=2)+"\n")
            report["traceInstrumented"] = bool(args.trace_output)
            report["inputSha256"] = sha256_file(path)
            report["applicationSha256"] = sha256_file(ROOT / "DMS.html")
            report["platform"] = {"os": platform.system(), "release": platform.release(), "architecture": platform.machine(), "browser": browser.version}
            return apply_control(report, args.negative_control, args.positive_control)
        finally:
            context.close()
            browser.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--video", type=Path, required=True)
    parser.add_argument("--mode", choices=["replay", "virtual-camera"], default="replay")
    parser.add_argument("--backend", choices=["CPU", "GPU", "AUTO"], default="CPU")
    parser.add_argument("--input-profile", choices=["native","480","360"], default="native")
    parser.add_argument("--zone", choices=["all", "left", "right"], default="all")
    parser.add_argument("--seconds", type=float, default=60)
    parser.add_argument("--calibrate-at", type=float, required=True)
    parser.add_argument("--speed", type=int, choices=range(0, 131), default=50)
    parser.add_argument("--overlay", action="store_true")
    parser.add_argument("--headed", action="store_true")
    controls = parser.add_mutually_exclusive_group()
    controls.add_argument("--negative-control", action="store_true")
    controls.add_argument("--positive-control", action="store_true")
    parser.add_argument("--authorized-input", action="store_true", required=True,
                        help="Confirm rights/consent for this local input and environment")
    parser.add_argument("--allow-external-runtime", action="store_true", required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--trace-output", type=Path, help="Local-only diagnostic timeline; replay mode only")
    args = parser.parse_args()
    if not all(map(math.isfinite, (args.seconds, args.calibrate_at))):
        parser.error("Times must be finite")
    if args.output.exists():
        parser.error("Output already exists; choose a fresh report path")
    if args.trace_output and (args.mode != "replay" or args.trace_output.exists() or args.trace_output.resolve() == args.output.resolve()):
        parser.error("Trace requires replay and a fresh distinct output path")
    report = run(args)
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    if report["verdict"] == "FAIL_FUNCTIONAL_CONTROL":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
