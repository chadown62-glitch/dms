#!/usr/bin/env python3
"""Matched descriptive CPU/AUTO benchmark. No target hardware equivalence claim."""
import argparse
import json
from pathlib import Path
from statistics import median
from types import SimpleNamespace
from real_video_bench import run

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--video",type=Path,required=True)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--authorized-input",action="store_true",required=True)
    p.add_argument("--allow-external-runtime",action="store_true",required=True)
    p.add_argument("--headed",action="store_true")
    args=p.parse_args()
    if args.output.exists():
        raise ValueError("Choose a fresh output")
    results=[]
    for repeat in range(3):
        for backend in (("CPU","AUTO") if repeat%2==0 else ("AUTO","CPU")):
            opts=SimpleNamespace(video=args.video,mode="replay",backend=backend,zone="all",
                seconds=10,calibrate_at=0,speed=50,overlay=False,headed=args.headed,
                negative_control=False,positive_control=True,trace_output=None)
            try:
                r=run(opts)
                results.append({"repeat":repeat+1,"requested":backend,"initialized":r["initializedBackend"],
                    "fallbackReason":r["fallbackReason"],"inputSha256":r["inputSha256"],"applicationSha256":r["applicationSha256"],
                    "platform":r["platform"],"fps":r["pipeline"]["averageProcessedFps"],
                    "p95Ms":r["pipeline"]["callbackToDecision"]["p95Ms"],
                    "calibratedUnknownFraction":r["observations"]["calibratedUnknownFraction"],
                    "calibrationValidAtEnd":r["calibrationValidAtEnd"],
                    "calibration":r["calibration"],"observations":r["observations"],
                    "pipeline":r["pipeline"],"controlFailure":r.get("controlFailure"),
                    "verdict":r["verdict"]})
            except Exception as exc:
                results.append({"repeat":repeat+1,"requested":backend,"verdict":"BLOCKED_OR_FAILED","errorType":type(exc).__name__})
    usable=[r for r in results if r["verdict"]=="PASS_STATIC_PORTRAIT_CONTROL_ONLY"]
    matched=len(usable)==6 and len({(r["inputSha256"],r["applicationSha256"],json.dumps(r["platform"],sort_keys=True)) for r in usable})==1
    summary={}
    for backend in ("CPU","AUTO"):
        rows=[r for r in usable if r["requested"]==backend]
        summary[backend]={"successfulControls":len(rows),"attemptedControls":3,
            "initialized":list(sorted({r["initialized"] for r in rows})),
            "medianFPS":median(r["fps"] for r in rows) if rows else None,
            "medianP95Ms":median(r["p95Ms"] for r in rows) if rows else None,
            "worstCalibratedUnknown":max(r["calibratedUnknownFraction"] for r in rows) if rows else None,
            "descriptiveSuccessfulRunsOnly":not matched}
    if matched and (summary["CPU"]["initialized"] != ["CPU"] or summary["AUTO"]["initialized"] != ["GPU"]):
        # AUTO fallback is useful operationally but not a GPU comparison.
        matched=False
        for item in summary.values():
            item["descriptiveSuccessfulRunsOnly"]=True
    out={"schema":"dms-backend-comparison-1","verdict":"REVIEW_REQUIRED" if matched else "BLOCKED_OR_FAILED",
        "runs":results,"summary":summary,
        "limitations":["Same portrait/host/browser, alternating order; no claim of hardware GPU acceleration or target Mac equivalence.",
                       "Calibration validity and UNKNOWN measured; no independent dynamic gaze accuracy. Do not select backend based on FPS alone."]}
    args.output.write_text(json.dumps(out,indent=2)+"\n")
    print(json.dumps(out,indent=2))
    if not matched:
        raise SystemExit(1)
if __name__=="__main__":
    main()
